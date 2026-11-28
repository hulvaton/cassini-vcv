"""EXPERIMENT: how do false alarms grow as two passes drift apart? Measured on real forest, with drone.py as it is.

One pass stands in for two. "Pass A" is the clip's frame at each whole second; "pass B" is the frame a fixed number
of video frames later, so the drone has flown on by a known distance and NOTHING on the ground has changed.
Everything drone.py then reports is a false alarm. The pairing is forced (second s against second s + offset),
unlike a real run, which picks the best-matching frame.

What this isolates: the viewpoint offset alone. Same minute, same light, same frost. What it does not show:
anything that changes between two real passes (light, frost, wind), and an offset to the side instead of along
the route (the geometry of treetops shifting is the same).

Usage: python offset_test.py CLIP.mp4 --out out/drone/offset --gsd 0.039 --height 100 [--from 40 --to 100] [--shift 8]
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np

import drone as D

OFFSETS = [1, 6, 15, 30, 60, 90]        # video frames between "pass A" and "pass B"


def grab(clip, wanted, dest):
    """Save the clip's frames with these indices, at drone.py's working width. Returns {index: path}."""
    dest.mkdir(parents=True, exist_ok=True)
    paths = {i: dest / f"f{i:06d}.jpg" for i in wanted}
    if all(p.exists() for p in paths.values()):
        return paths
    video, i = cv2.VideoCapture(str(clip)), 0
    while i <= max(wanted):
        if i in paths:
            ok, frame = video.read()
            if not ok:
                break
            cv2.imwrite(str(paths[i]), D.sized(frame, D.WORK_W), [cv2.IMWRITE_JPEG_QUALITY, 95])
        elif not video.grab():
            break
        i += 1
    return paths


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("clip")
    ap.add_argument("--out", required=True)
    ap.add_argument("--gsd", type=float, required=True, help="metres per pixel of the original frames")
    ap.add_argument("--height", type=float, required=True, help="flying height, m")
    ap.add_argument("--from", dest="t0", type=int, default=40)
    ap.add_argument("--to", dest="t1", type=int, default=100)
    ap.add_argument("--shift", type=int, default=D.SHIFT_PX, help="the nearby-colour reach to test, px at the working width")
    args = ap.parse_args()
    D.SHIFT_PX = args.shift                                             # blobs() keeps this far from the picture's edge
    out = Path(args.out)
    video = cv2.VideoCapture(args.clip)
    fps, width = round(video.get(cv2.CAP_PROP_FPS)), video.get(cv2.CAP_PROP_FRAME_WIDTH)
    m_per_px = args.gsd * width / D.WORK_W                              # metres per working pixel
    seconds = range(args.t0, args.t1)
    wanted = {fps * s + d for s in range(args.t0, args.t1 + D.TALL_GAP) for d in [0] + OFFSETS}
    paths = grab(args.clip, wanted, out / "frames")
    cache = {}

    def frame(i):                                                       # (picture, features)
        if i not in cache:
            img = cv2.imread(str(paths[i]))
            cache[i] = (img, D.features(img))
            if len(cache) > 12:
                del cache[next(iter(cache))]
        return cache[i]

    rows = []
    for d in OFFSETS:
        findings, steps, moved = [], {}, []
        for n, s in enumerate(seconds):
            a, fa = frame(fps * s)
            b, fb = frame(fps * s + d)
            if n:
                steps[n] = D.homography(frame(fps * (s - 1) + d)[1], fb)
            H, inliers = D.homography(fa, fb)
            if H is None or inliers < D.MIN_INLIERS:
                continue
            a_on_b, valid = D.lay(a, H, (b.shape[1], b.shape[0]))
            found, _ = D.blobs(D.difference(a_on_b, b, valid, args.shift), valid)
            high = D.tall(b, fb, *frame(fps * (s + D.TALL_GAP) + d))
            mid = np.float32([[[D.MATCH_W / 2, D.MATCH_W * b.shape[0] / b.shape[1] / 2]]])
            moved.append(float(np.hypot(*(cv2.perspectiveTransform(mid, H)[0, 0] - mid[0, 0]))) * D.WORK_W / D.MATCH_W * m_per_px)
            for k, (x, y, w, h, area, strength) in enumerate(found):
                findings.append(dict(id=f"{s}-{k}", frame=f"s{s:04d}.jpg", i=n, strength=round(strength, 1), cutout=None,
                                     tallShare=round(float(high[y:y + h, x:x + w].mean()), 2) if high is not None else None,
                                     sizeM=[round(w * m_per_px, 1), round(h * m_per_px, 1)],
                                     _c=(x + w / 2, y + h / 2), _box=(x, y, w, h)))
        objects = D.link(findings, steps)
        flat_frames = [f for f in findings if f["tallShare"] is not None and f["tallShare"] < D.FLAT_SHARE]
        off = float(np.median(moved))
        rows.append(dict(videoFrames=d, offsetM=round(off, 2), offsetPctOfHeight=round(100 * off / args.height, 1),
                         pairs=len(moved), changesPerFrame=round(len(findings) / len(moved), 1),
                         flatChangesPerFrame=round(len(flat_frames) / len(moved), 2),
                         objects=len(objects), flatObjects=sum(o["flat"] for o in objects),
                         flatObjectsSeen=sorted((o["framesSeen"] for o in objects if o["flat"]), reverse=True)))
        print(rows[-1], flush=True)
    (out / f"offset_test_shift{args.shift}.json").write_text(json.dumps(dict(
        status="Experiment. One real pass against itself: nothing changed on the ground, every flag is a false alarm.",
        clip=Path(args.clip).name, shiftPx=args.shift, seconds=[args.t0, args.t1], gsd=args.gsd, heightM=args.height, results=rows), indent=1))


if __name__ == "__main__":
    main()
