"""Drone pass B against pass A: what is on the ground now that was not there on the last patrol?

Needs no telemetry. Each frame of pass B is matched to the frame of pass A that shows the same ground, by image
content alone, and laid over it. What differs, and is not explained by a small shift (tree crowns seen from a
slightly different spot), is reported as a change with a before/after cut-out and its size. GPS, if the files
carry it, is a bonus, not a requirement. The comparison does not name the change: a sized cut-out is the alert.
Naming is a separate, optional step (--describe) that sends each cut-out to a vision model.

Usage:
    python drone.py --a PASS_A --b PASS_B --out out/drone/NAME [--gsd 0.03]
        PASS_A, PASS_B: a folder of photos, or a video file (one frame per second is taken)
        --gsd: metres per pixel of the original frames, if known; sizes are then given in metres
    python drone.py --selftest FOLDER --out out/drone/selftest
        pastes objects of known size into real photos and counts what is found, missed and falsely flagged
    AWS_PROFILE=... python drone.py --describe --out out/drone/NAME
        names what each change in out/drone/NAME/findings.json is (Claude on Amazon Bedrock, EU region)
"""
import argparse
import base64
import json
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

WORK_W = 1280            # frames are compared at this width
MIN_INLIERS = 40         # feature matches that must agree before two frames count as the same ground
SHIFT_PX = 10            # a difference that disappears when one frame slides this far is parallax, not change
FLOOR_DE = 14.0          # smallest colour difference (CIE Lab units) ever reported
K_MAD = 9.0              # ... and it must stand this far out of the frame's own noise
MIN_AREA_PX = 60         # at WORK_W; with 10 cm pixels that is 0.6 m2
MAX_AREA_FRAC = 0.20     # a "change" covering more of the frame than this is light or weather, not an object
IMAGE_EXT = {".jpg", ".jpeg", ".png"}


def frames(path, out):
    """Paths of the frames of a pass: the photos in a folder, or one frame per second of a video."""
    path = Path(path)
    if path.is_dir():
        return sorted(p for p in path.iterdir() if p.suffix.lower() in IMAGE_EXT)
    dest = out / f"frames_{path.stem}"
    dest.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(path), "-vf", "fps=1", "-q:v", "2",
                    str(dest / "%05d.jpg")], check=True)
    return sorted(dest.glob("*.jpg"))


def load(path):
    img = cv2.imread(str(path))
    scale = WORK_W / img.shape[1]
    return cv2.resize(img, (WORK_W, round(img.shape[0] * scale)), interpolation=cv2.INTER_AREA), scale


def thumb(img):
    """A tiny brightness fingerprint, to shortlist which frame of A a frame of B might match."""
    t = cv2.resize(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (32, 24), interpolation=cv2.INTER_AREA).astype(np.float32).ravel()
    return (t - t.mean()) / (t.std() + 1e-6)


SIFT = cv2.SIFT_create(4000)


def features(img):
    return SIFT.detectAndCompute(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), None)


def homography(fa, fb):
    """Transform laying frame A over frame B, and how many feature matches agree with it."""
    (ka, da), (kb, db) = fa, fb
    if da is None or db is None or len(ka) < 8 or len(kb) < 8:
        return None, 0
    pairs = cv2.BFMatcher().knnMatch(da, db, k=2)
    good = [m for m, n in (p for p in pairs if len(p) == 2) if m.distance < 0.75 * n.distance]
    if len(good) < 8:
        return None, 0
    src = np.float32([ka[m.queryIdx].pt for m in good])
    dst = np.float32([kb[m.trainIdx].pt for m in good])
    H, mask = cv2.findHomography(src, dst, cv2.USAC_MAGSAC, 4.0)
    return H, int(mask.sum()) if mask is not None else 0


def lab(img):
    return cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32), (0, 0), 2)


def difference(a_on_b, b, valid):
    """Per pixel: how different is B from anything A shows within SHIFT_PX of the same spot (Lab units)?
    A is first matched to B in brightness and colour, so a cloud passing between the passes is not a change."""
    la, lb = lab(a_on_b), lab(b)
    for c in range(3):
        ma, sa, mb, sb = la[..., c][valid].mean(), la[..., c][valid].std(), lb[..., c][valid].mean(), lb[..., c][valid].std()
        la[..., c] = (la[..., c] - ma) * (sb / (sa + 1e-6)) + mb
    best = np.full(b.shape[:2], np.inf, np.float32)
    for dy in range(-SHIFT_PX, SHIFT_PX + 1, 2):
        for dx in range(-SHIFT_PX, SHIFT_PX + 1, 2):
            moved = np.roll(la, (dy, dx), (0, 1))
            best = np.minimum(best, np.sqrt(((lb - moved) ** 2).sum(-1)))
    return best


def blobs(d, valid):
    """Connected patches where the difference stands out: [(x, y, w, h, area, mean difference)] at WORK_W."""
    inner = cv2.erode(valid.astype(np.uint8), np.ones((2 * SHIFT_PX + 5,) * 2, np.uint8)).astype(bool)
    v = d[inner]
    if v.size < 1000:
        return [], 0.0
    med = float(np.median(v))
    thr = max(FLOOR_DE, med + K_MAD * 1.4826 * float(np.median(np.abs(v - med))))
    m = ((d > thr) & inner).astype(np.uint8)
    m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    out = []
    for i in range(1, n):
        x, y, w, h, area = stats[i]
        if MIN_AREA_PX <= area <= MAX_AREA_FRAC * inner.sum():
            out.append((int(x), int(y), int(w), int(h), int(area), float(d[labels == i].mean())))
    return out, thr


def compare(a_img, b_img, fa=None, fb=None):
    """Changes in B against A: (blobs, A laid over B, inliers), or (None, None, inliers) if they don't match."""
    H, inliers = homography(fa or features(a_img), fb or features(b_img))
    if H is None or inliers < MIN_INLIERS:
        return None, None, inliers
    size = (b_img.shape[1], b_img.shape[0])
    a_on_b = cv2.warpPerspective(a_img, H, size)
    valid = cv2.warpPerspective(np.ones(a_img.shape[:2], np.uint8), H, size) > 0
    found, _ = blobs(difference(a_on_b, b_img, valid), valid)
    return found, a_on_b, inliers


def cutout(a_on_b, b, box, path, pad=40):
    """Before | after picture of one change."""
    x, y, w, h = box[:4]
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(b.shape[1], x + w + pad), min(b.shape[0], y + h + pad)
    pair = np.hstack([a_on_b[y0:y1, x0:x1], np.full((y1 - y0, 6, 3), 255, np.uint8), b[y0:y1, x0:x1]])
    cv2.imwrite(str(path), cv2.resize(pair, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC))


def run(args):
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    A, B = frames(args.a, out), frames(args.b, out)
    a_small = [load(p)[0] for p in A]
    a_thumb = np.stack([thumb(i) for i in a_small])
    a_feat = [features(i) for i in a_small]
    findings, log = [], []
    for bi, bp in enumerate(B):
        b, scale = load(bp)
        fb = features(b)
        shortlist = np.argsort(-(a_thumb @ thumb(b)))[:4]              # then let the feature matches decide
        ai, (H, inliers) = max(((int(i), homography(a_feat[i], fb)) for i in shortlist), key=lambda t: t[1][1])
        if inliers < MIN_INLIERS:
            log.append(dict(b=bp.name, a=None, inliers=inliers))
            continue
        found, a_on_b, _ = compare(a_small[ai], b, a_feat[ai], fb)
        log.append(dict(b=bp.name, a=A[ai].name, inliers=inliers, changes=len(found)))
        marked = b.copy()
        for k, box in enumerate(found):
            x, y, w, h, area, strength = box
            fid = f"{bp.stem}-{k + 1}"
            cutout(a_on_b, b, box, out / f"{fid}.jpg")
            cv2.rectangle(marked, (x, y), (x + w, y + h), (0, 220, 255), 2)
            m = args.gsd / scale if args.gsd else None                  # metres per working pixel
            findings.append(dict(id=fid, frame=bp.name, against=A[ai].name, strength=round(strength, 1),
                                 box=[round(v / scale) for v in (x, y, w, h)],        # in original pixels
                                 sizeM=[round(w * m, 1), round(h * m, 1)] if m else None,
                                 areaM2=round(area * m * m, 1) if m else None, cutout=f"{fid}.jpg"))
        cv2.imwrite(str(out / f"{bp.stem}_marked.jpg"), marked)
        print(f"{bp.name} vs {A[ai].name}: {inliers} matches, {len(found)} changes", flush=True)
    (out / "findings.json").write_text(json.dumps(dict(gsd=args.gsd, frames=log, findings=findings), indent=1))
    print(f"{len(findings)} changes in {sum(1 for l in log if l['a'])} of {len(B)} frames")


# ---------------------------------------------------------------------------------------------------------
# Naming: what is the change? Optional, and the only step that calls a model.

DESCRIBE_MODEL = "eu.anthropic.claude-opus-5-5"     # Amazon Bedrock inference profile that keeps pictures in the EU
KINDS = ["vehicle", "machine", "person", "stored material", "structure", "ground works", "vegetation change",
         "light or shadow only", "cannot tell"]
DESCRIBE_PROMPT = (
    "This picture is two crops of the same patch of ground seen straight down from a drone, side by side: "
    "left is an earlier flight, right is today's. A power-line patrol flagged this patch because the two differ. "
    "Say what is in the right crop that was not in the left. If the only difference is light, shadow or a small "
    "shift of the camera, say so. Do not guess beyond what the pixels show.")
DESCRIBE_FORMAT = {"type": "json_schema", "schema": {
    "type": "object", "additionalProperties": False, "required": ["kind", "note"],
    "properties": {"kind": {"type": "string", "enum": KINDS},
                   "note": {"type": "string", "description": "One plain sentence, at most 20 words."}}}}


def describe(args):
    """Adds `seen` = {kind, note} to every finding in findings.json, read from its before | after cut-out."""
    from anthropic import AnthropicBedrock                    # credentials: the usual AWS chain (AWS_PROFILE)
    client = AnthropicBedrock(aws_region=os.environ.get("AWS_REGION", "eu-north-1"))
    out = Path(args.out)
    doc = json.loads((out / "findings.json").read_text())

    def one(f):
        img = base64.standard_b64encode((out / f["cutout"]).read_bytes()).decode()
        r = client.messages.create(
            model=DESCRIBE_MODEL, max_tokens=4096, output_config={"effort": "low", "format": DESCRIBE_FORMAT},
            messages=[{"role": "user", "content": [
                {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": img}},
                {"type": "text", "text": DESCRIBE_PROMPT}]}])
        # ponytail: no fallback model. A refused or cut-off answer leaves the finding unnamed; it stays in the list.
        if r.stop_reason != "end_turn":
            return None
        return json.loads(next(b.text for b in r.content if b.type == "text"))

    with ThreadPoolExecutor(6) as pool:
        for f, seen in zip(doc["findings"], pool.map(one, doc["findings"])):
            f["seen"] = seen
            print(f["id"], seen, flush=True)
    doc["describedBy"] = DESCRIBE_MODEL
    (out / "findings.json").write_text(json.dumps(doc, indent=1))


# ---------------------------------------------------------------------------------------------------------
# Self-test: objects of known size pasted into real photos. Everything it produces is SYNTHETIC.

OBJECTS = [  # name, length m, width m, colour (BGR)
    ("car", 4.5, 1.8, (200, 200, 205)), ("tarp", 3.0, 3.0, (170, 90, 30)), ("pallet", 1.2, 1.0, (120, 170, 200)),
    ("ladder", 3.0, 0.5, (60, 200, 230)), ("person", 0.6, 0.5, (40, 40, 160)),
    # hard on purpose: colours close to grass and to asphalt
    ("green tarp", 3.0, 3.0, (60, 120, 70)), ("grey crate", 1.2, 1.0, (125, 125, 125)),
]


def paste(img, m_per_px, rng):
    """Paste one of each OBJECTS at a random place and angle. Returns the picture and the true boxes."""
    out, truth = img.copy(), []
    h, w = img.shape[:2]
    for name, lm, wm, colour in OBJECTS:
        lp, wp = max(2, round(lm / m_per_px)), max(2, round(wm / m_per_px))
        for _ in range(50):                                   # keep the objects apart
            cx, cy = int(rng.integers(w * 0.15, w * 0.85)), int(rng.integers(h * 0.15, h * 0.85))
            if all(np.hypot(cx - t["c"][0], cy - t["c"][1]) > (lp + t["l"]) / 2 + 30 for t in truth):
                break
        rect = ((cx, cy), (lp, wp), float(rng.uniform(0, 180)))
        pts = cv2.boxPoints(rect).astype(np.int32)
        shadow = pts + np.array([max(1, wp // 3), max(1, wp // 3)])
        cv2.fillConvexPoly(out, shadow, tuple(int(v * 0.35) for v in out[cy, cx]))
        cv2.fillConvexPoly(out, pts, colour)
        x, y, bw, bh = cv2.boundingRect(pts)
        truth.append(dict(name=name, lengthM=lm, widthM=wm, box=[x, y, bw, bh], c=(cx, cy), l=lp))
    return cv2.GaussianBlur(out, (3, 3), 0), truth


def selftest(args):
    """Frames of one top-down flight stand in for two passes: frame i is "pass A", frame i + gap is "pass B",
    flown a little further on, as a repeated patrol never hits the same spot twice. Gap 0 is the best case:
    the same viewpoint, with only a wobble and a change of light. The offset between the passes is reported as
    a share of the flying height, which is what decides how far treetops shift against the ground."""
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    photos = frames(args.selftest, out)
    rng = np.random.default_rng(1)
    f_px = (WORK_W / 2) / np.tan(np.radians(args.hfov / 2))
    rows = []
    for gap in [int(g) for g in args.gaps.split(",")]:
        hits = {o[0]: 0 for o in OBJECTS}
        false, tried, shifts = 0, 0, []
        for i in range(0, len(photos) - gap, args.every):
            a, scale = load(photos[i])
            m_per_px = args.gsd / scale
            h, w = a.shape[:2]
            if gap == 0:
                M = cv2.getRotationMatrix2D((w / 2, h / 2), 1.5, 1.01)
                M[:, 2] += (6, -4)
                b = cv2.convertScaleAbs(cv2.warpAffine(a, M, (w, h), borderMode=cv2.BORDER_REFLECT), alpha=1.08, beta=6)
            else:
                b = load(photos[i + gap])[0]
            b, truth = paste(b, m_per_px, rng)
            found, a_on_b, inliers = compare(a, b)
            if found is None:
                continue
            tried += 1
            H, _ = homography(features(a), features(b))
            centre = cv2.perspectiveTransform(np.float32([[[w / 2, h / 2]]]), H)[0, 0]
            shifts.append(float(np.hypot(centre[0] - w / 2, centre[1] - h / 2)))
            claimed = set()
            for t in truth:
                tx, ty, tw, th = t["box"]
                for k, (x, y, bw, bh, *_) in enumerate(found):
                    if x < tx + tw and tx < x + bw and y < ty + th and ty < y + bh:
                        hits[t["name"]] += 1
                        claimed.add(k)
                        break
            false += len(found) - len(claimed)
            marked = b.copy()
            for k, (x, y, bw, bh, *_) in enumerate(found):
                cv2.rectangle(marked, (x, y), (x + bw, y + bh), (0, 220, 255) if k in claimed else (0, 0, 255), 2)
            for t in truth:
                x, y, bw, bh = t["box"]
                cv2.rectangle(marked, (x - 3, y - 3), (x + bw + 3, y + bh + 3), (255, 255, 255), 1)
            cv2.imwrite(str(out / f"gap{gap}_{photos[i].stem}.jpg"), marked)
        rows.append(dict(gap=gap, pairs=tried, offsetPctOfHeight=round(100 * float(np.mean(shifts)) / f_px, 1) if shifts else None,
                         found={k: f"{v}/{tried}" for k, v in hits.items()}, falseAlarmsPerFrame=round(false / max(1, tried), 1)))
        print(rows[-1], flush=True)
    (out / "selftest.json").write_text(json.dumps(dict(synthetic=True, gsdM=args.gsd, results=rows), indent=1))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--a")
    ap.add_argument("--b")
    ap.add_argument("--selftest")
    ap.add_argument("--describe", action="store_true", help="name the changes already in OUT/findings.json")
    ap.add_argument("--out", required=True)
    ap.add_argument("--gsd", type=float, default=None)
    ap.add_argument("--gaps", default="0,1,2,4,8", help="selftest: frame gaps to try")
    ap.add_argument("--every", type=int, default=20, help="selftest: use every Nth frame as pass A")
    ap.add_argument("--hfov", type=float, default=73, help="selftest: camera's horizontal field of view, degrees")
    args = ap.parse_args()
    if args.describe:
        describe(args)
    elif args.selftest:
        args.gsd = args.gsd or 0.025
        selftest(args)
    else:
        run(args)
