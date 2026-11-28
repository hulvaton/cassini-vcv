"""Drone pass B against pass A: what is on the ground now that was not there on the last patrol?

Needs no telemetry. Each frame of pass B is matched to the frame of pass A that shows the same ground, by image
content alone, and laid over it. What differs, and is not explained by anything pass A shows nearby (tree crowns
seen from a slightly different spot), is a change, with a before/after cut-out and its size. Pass B is also
compared with itself a moment later, which tells tall things (treetops shift) from things on flat ground. Changes
that are the same thing in several frames are joined into one object. The comparison does not name the object:
a sized cut-out is the alert. Naming is a separate, optional step (--describe) that sends cut-outs to a vision model.

Status: Real on one site (the team's test flight of 28 Nov 2026, two passes at 100 m). The frame matching along
the route, the comparison width, the nearby-colour test and the tall check came out of H's experiment on that
footage (drone_x.py in the release footage-2026-11-28); the thresholds were chosen on the same footage.

Usage:
    python drone.py --a PASS_A --b PASS_B --out out/drone/NAME [--gsd 0.03]
        PASS_A, PASS_B: a folder of photos in flight order, or a video file (one frame per second is taken)
        --gsd: metres per pixel of the original frames, if known; sizes are then given in metres
    python drone.py --selftest FOLDER --out out/drone/selftest
        pastes objects of known size into real photos and counts what is found, missed and falsely flagged
    AWS_PROFILE=... python drone.py --describe --out out/drone/NAME
        names the flat-ground objects in out/drone/NAME/findings.json (Claude on Amazon Bedrock, EU region)
"""
import argparse
import base64
import json
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

MATCH_W = 1280           # frames are matched to each other at this width
WORK_W = 2560            # ... and compared at this one, so a backpack-sized thing is more than a few pixels
MIN_INLIERS = 40         # feature matches that must agree before two frames count as the same ground
SHIFT_PX = 40            # at WORK_W: a difference that anything pass A shows this near explains is parallax, not change
FLOOR_DE = 14.0          # smallest colour difference (CIE Lab units) ever reported
K_MAD = 9.0              # ... and it must stand this far out of the frame's own noise
MIN_AREA_PX = 60         # at WORK_W
MAX_AREA_FRAC = 0.20     # a "change" covering more of the frame than this is light or weather, not an object
NEAR = 6                 # also try the A frames this close to the last match: both passes fly the route in order
TALL_GAP = 2             # frames: pass B is checked against itself this far apart, to tell tall from flat
TALL_DE = 20.0           # colour difference that counts as "pass B disagrees with itself here"
FLAT_SHARE = 0.3         # an object with less of its box marked tall than this is on flat ground
MIN_SEEN = 3             # an object is reported when it shows in at least this many frames
LINK_PAD = 20            # px at WORK_W: how far off a change may land in the next frame and still be the same object
IMAGE_EXT = {".jpg", ".jpeg", ".png"}


def frames(path, out):
    """Paths of the frames of a pass: the photos in a folder, or one frame per second of a video at full
    resolution, named by the second (s0106.jpg is 1:46 into the clip)."""
    path = Path(path)
    if path.is_dir():
        return sorted(p for p in path.iterdir() if p.suffix.lower() in IMAGE_EXT)
    dest = out / f"frames_{path.stem}"
    dest.mkdir(parents=True, exist_ok=True)
    clip = cv2.VideoCapture(str(path))
    step, i = round(clip.get(cv2.CAP_PROP_FPS)), 0
    while True:
        if i % step == 0:
            ok, frame = clip.read()
            if not ok:
                break
            cv2.imwrite(str(dest / f"s{i // step:04d}.jpg"), frame, [cv2.IMWRITE_JPEG_QUALITY, 95])
        elif not clip.grab():
            break
        i += 1
    return sorted(dest.glob("*.jpg"))


def sized(img, w):
    return img if img.shape[1] == w else cv2.resize(img, (w, round(img.shape[0] * w / img.shape[1])), interpolation=cv2.INTER_AREA)


def load(path):
    """A frame at WORK_W, and WORK_W over its original width."""
    img = cv2.imread(str(path))
    return sized(img, WORK_W), WORK_W / img.shape[1]


def thumb(img):
    """A tiny brightness fingerprint, to shortlist which frame of A a frame of B might match."""
    t = cv2.resize(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (32, 24), interpolation=cv2.INTER_AREA).astype(np.float32).ravel()
    return (t - t.mean()) / (t.std() + 1e-6)


SIFT = cv2.SIFT_create(4000)


def features(img):
    """Feature points of a frame, found at MATCH_W whatever the frame's size."""
    return SIFT.detectAndCompute(cv2.cvtColor(sized(img, MATCH_W), cv2.COLOR_BGR2GRAY), None)


def homography(fa, fb):
    """Transform laying frame A over frame B (in MATCH_W pixels), and how many feature matches agree with it."""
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


UP = np.diag([WORK_W / MATCH_W, WORK_W / MATCH_W, 1.0])


def lay(img, H, size):
    """A frame at WORK_W laid over another with a transform found at MATCH_W: (the picture, where it has data)."""
    Hw = UP @ H @ np.linalg.inv(UP)
    return cv2.warpPerspective(img, Hw, size), cv2.warpPerspective(np.ones(img.shape[:2], np.uint8), Hw, size) > 0


def difference(a_on_b, b, valid, shift=SHIFT_PX):
    """Per pixel: how far B's colour lies outside everything A shows within `shift` px of the same spot (Lab
    units). A is first matched to B in brightness and colour, so a cloud passing between the passes is not a
    change. The range is taken per colour channel (erode/dilate), which stays fast at a large shift."""
    la, lb = lab(a_on_b), lab(b)
    k = np.ones((2 * shift + 1, 2 * shift + 1), np.uint8)
    over = np.zeros(b.shape[:2], np.float32)
    for c in range(3):
        ma, sa, mb, sb = la[..., c][valid].mean(), la[..., c][valid].std(), lb[..., c][valid].mean(), lb[..., c][valid].std()
        ac = (la[..., c] - ma) * (sb / (sa + 1e-6)) + mb
        over += np.maximum(0, np.maximum(lb[..., c] - cv2.dilate(ac, k), cv2.erode(ac, k) - lb[..., c])) ** 2
    return np.sqrt(over)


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
    """Changes in B against A, both at WORK_W: (blobs, A laid over B, inliers), or (None, None, inliers)."""
    H, inliers = homography(fa or features(a_img), fb or features(b_img))
    if H is None or inliers < MIN_INLIERS:
        return None, None, inliers
    a_on_b, valid = lay(a_img, H, (b_img.shape[1], b_img.shape[0]))
    found, _ = blobs(difference(a_on_b, b_img, valid), valid)
    return found, a_on_b, inliers


def tall(b, fb, other, f_other):
    """Where pass B disagrees with itself: tall things. Another frame of the same pass, taken a moment earlier
    or later, is laid over b with one ground-plane transform. Flat things (the ground, a towel, a backpack)
    line up; treetops shift. Returns a 0/1 mask, or None if the two frames don't match."""
    H, inliers = homography(f_other, fb)
    if H is None or inliers < MIN_INLIERS:
        return None
    o_on_b, valid = lay(other, H, (b.shape[1], b.shape[0]))
    m = ((difference(o_on_b, b, valid, 6) > TALL_DE) & valid).astype(np.uint8)
    return cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((31, 31), np.uint8)).astype(np.float32)


def link(findings, steps):
    """Joins the per-frame changes that are the same thing on the ground into objects, seen in MIN_SEEN frames
    or more. A change is carried into the next frame (and the one after, in case it was missed once) with the
    transform between those frames; landing on a change found there makes the two one object. Only such short
    steps are used: a transform chained over a whole pass drifts."""
    by_frame, parent = {}, list(range(len(findings)))
    for k, f in enumerate(findings):
        by_frame.setdefault(f["i"], []).append(k)

    def root(k):
        while parent[k] != k:
            parent[k] = parent[parent[k]]
            k = parent[k]
        return k

    for k, f in enumerate(findings):
        H = np.eye(3)
        for nxt in (f["i"] + 1, f["i"] + 2):
            if nxt not in steps or steps[nxt][0] is None or steps[nxt][1] < MIN_INLIERS:
                break
            H = steps[nxt][0] @ H
            cx, cy = cv2.perspectiveTransform(np.float32([[f["_c"]]]), UP @ H @ np.linalg.inv(UP))[0, 0]
            for g in by_frame.get(nxt, []):
                x, y, w, h = findings[g]["_box"]
                if x - LINK_PAD <= cx <= x + w + LINK_PAD and y - LINK_PAD <= cy <= y + h + LINK_PAD:
                    parent[root(g)] = root(k)
    groups = {}
    for k in range(len(findings)):
        groups.setdefault(root(k), []).append(findings[k])
    objects = []
    for fs in sorted(groups.values(), key=lambda fs: fs[0]["i"]):
        seen = sorted({f["i"] for f in fs})
        if len(seen) < MIN_SEEN:
            continue
        best = max(fs, key=lambda f: f["strength"])
        shares = [f["tallShare"] for f in fs if f["tallShare"] is not None]
        share = round(float(np.median(shares)), 2) if shares else None
        sizes = [f["sizeM"] for f in fs if f["sizeM"]]
        objects.append(dict(id=f"o{len(objects) + 1}", framesSeen=len(seen), first=fs[0]["frame"], last=fs[-1]["frame"],
                            tallShare=share, flat=share is not None and share < FLAT_SHARE,
                            sizeM=[round(float(np.median([s[k] for s in sizes])), 1) for k in (0, 1)] if sizes else None,
                            strength=best["strength"], best=best["id"], cutout=best["cutout"]))
        for f in fs:
            f["object"] = objects[-1]["id"]
    return objects


def sheet(objects, out, per_row=6, cell=(420, 240)):
    """One picture of every flat-ground object's best before | after cut-out, for a person to check."""
    flat = [o for o in objects if o["flat"]]
    if not flat:
        return
    rows = -(-len(flat) // per_row)
    page = np.full((rows * (cell[1] + 26), per_row * cell[0], 3), 255, np.uint8)
    for n, o in enumerate(flat):
        img = cv2.imread(str(out / o["cutout"]))
        k = min(cell[0] / img.shape[1], cell[1] / img.shape[0])
        img = cv2.resize(img, (max(1, int(img.shape[1] * k)), max(1, int(img.shape[0] * k))))
        x, y = (n % per_row) * cell[0], (n // per_row) * (cell[1] + 26)
        page[y + 26:y + 26 + img.shape[0], x:x + img.shape[1]] = img
        cv2.putText(page, f"{o['id']} {o['first'][:-4]}-{o['last'][:-4]} x{o['framesSeen']} {o['sizeM'] or ''}", (x + 4, y + 18),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1, cv2.LINE_AA)
    cv2.imwrite(str(out / "review.jpg"), page, [cv2.IMWRITE_JPEG_QUALITY, 88])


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
    a_feat, a_thumb = [], []
    for p in A:                                             # pass A is kept as feature points and fingerprints
        img = sized(cv2.imread(str(p)), MATCH_W)
        a_feat.append(features(img))
        a_thumb.append(thumb(img))
    a_thumb = np.stack(a_thumb)
    near_b = {}                                             # pass B frames around the current one: (picture, features, scale)

    def b_frame(i):
        if i not in near_b:
            img, scale = load(B[i])
            near_b[i] = (img, features(img), scale)
            for old in [k for k in near_b if k < i - 2 * TALL_GAP]:
                del near_b[old]
        return near_b[i]

    findings, log, steps, last = [], [], {}, None
    for bi, bp in enumerate(B):
        b, fb, scale = b_frame(bi)
        if bi:
            steps[bi] = homography(near_b[bi - 1][1], fb)   # how the frame before lies on this one
        cand = set(int(i) for i in np.argsort(-(a_thumb @ thumb(sized(b, MATCH_W))))[:4])
        if last is not None:
            cand |= set(range(max(0, last - NEAR), min(len(A), last + NEAR + 1)))
        ai, (H, inliers) = max(((i, homography(a_feat[i], fb)) for i in sorted(cand)), key=lambda t: t[1][1])
        if H is None or inliers < MIN_INLIERS:
            log.append(dict(b=bp.name, a=None, inliers=inliers))
            continue
        last = ai
        a_on_b, valid = lay(load(A[ai])[0], H, (b.shape[1], b.shape[0]))
        found, thr = blobs(difference(a_on_b, b, valid), valid)
        j = bi + TALL_GAP if bi + TALL_GAP < len(B) else bi - TALL_GAP
        high = tall(b, fb, *b_frame(j)[:2]) if j >= 0 else None
        mid = np.float32([[[MATCH_W / 2, MATCH_W * b.shape[0] / b.shape[1] / 2]]])
        off = (cv2.perspectiveTransform(mid, H)[0, 0] - mid[0, 0]) * WORK_W / MATCH_W / scale    # original pixels
        log.append(dict(b=bp.name, a=A[ai].name, inliers=inliers, changes=len(found), threshold=round(thr, 1),
                        # where pass A's picture centre lands in this frame: [across, along] the picture
                        offsetM=[round(float(v) * args.gsd, 1) for v in off] if args.gsd else None))
        marked = b.copy()
        for n, (x, y, w, h, area, strength) in enumerate(found):
            fid = f"{bp.stem}-{n + 1}"
            cutout(a_on_b, b, (x, y, w, h), out / f"{fid}.jpg")
            cv2.rectangle(marked, (x, y), (x + w, y + h), (0, 220, 255), 2)
            m = args.gsd / scale if args.gsd else None                  # metres per working pixel
            findings.append(dict(id=fid, frame=bp.name, i=bi, against=A[ai].name, strength=round(strength, 1),
                                 tallShare=round(float(high[y:y + h, x:x + w].mean()), 2) if high is not None else None,
                                 box=[round(v / scale) for v in (x, y, w, h)],        # in original pixels
                                 sizeM=[round(w * m, 1), round(h * m, 1)] if m else None,
                                 areaM2=round(area * m * m, 2) if m else None, cutout=f"{fid}.jpg", object=None,
                                 _c=(x + w / 2, y + h / 2), _box=(x, y, w, h)))
        cv2.imwrite(str(out / f"{bp.stem}_marked.jpg"), sized(marked, 1920), [cv2.IMWRITE_JPEG_QUALITY, 85])
        print(f"{bp.name} vs {A[ai].name}: {inliers} matches, {len(found)} changes", flush=True)
    objects = link(findings, steps)
    for f in findings:
        del f["_c"], f["_box"]
    sheet(objects, out)
    matched = sum(1 for l in log if l["a"])
    flat = sum(o["flat"] for o in objects)
    (out / "findings.json").write_text(json.dumps(dict(
        gsd=args.gsd, params=dict(matchW=MATCH_W, workW=WORK_W, shiftPx=SHIFT_PX, minAreaPx=MIN_AREA_PX, tallGap=TALL_GAP,
                                  flatShare=FLAT_SHARE, minSeen=MIN_SEEN),
        frames=log, objects=objects, findings=findings), indent=1))
    print(f"{len(findings)} changes in {matched} of {len(B)} frames; {len(objects)} objects seen in {MIN_SEEN}+ frames, "
          f"{flat} of them on flat ground (review.jpg)")
    across = [abs(l["offsetM"][0]) for l in log if l.get("offsetM")]
    if across:                      # along the picture the offset is mostly which second each frame was taken
        print(f"the passes were {np.median(across):.1f} m apart across the picture (median; largest {max(across):.1f} m)")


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
    """Adds `seen` = {kind, note} to every flat-ground object in findings.json, read from its before | after
    cut-out. An AI model's reading: label it so wherever it is shown."""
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

    todo = [o for o in doc["objects"] if o["flat"]]
    with ThreadPoolExecutor(6) as pool:
        for f, seen in zip(todo, pool.map(one, todo)):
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
    f_px = (MATCH_W / 2) / np.tan(np.radians(args.hfov / 2))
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
            mid = np.float32([[[w / 2, h / 2]]]) * MATCH_W / w
            shifts.append(float(np.hypot(*(cv2.perspectiveTransform(mid, H)[0, 0] - mid[0, 0]))))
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
