"""Montage extracted frames into a contact sheet (Pillow).

Usage: python scripts/contact_sheet.py OUTPUT COLS frame1.png frame2.png ...
Why: the Remotion-bundled ffmpeg on this machine is stripped (no fps/tile/select
filters), so frames are extracted with `-ss` seeks and tiled here instead.
"""
import sys

from PIL import Image


def main() -> int:
    if len(sys.argv) < 4:
        print("usage: contact_sheet.py OUTPUT COLS frame...")
        return 2
    out, cols, paths = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
    imgs = [Image.open(p).convert("RGB") for p in paths]
    w, h = imgs[0].size
    rows = (len(imgs) + cols - 1) // cols
    gap = 8
    sheet = Image.new("RGB", (cols * w + gap * (cols + 1), rows * h + gap * (rows + 1)), (24, 24, 28))
    for i, img in enumerate(imgs):
        x = gap + (i % cols) * (w + gap)
        y = gap + (i // cols) * (h + gap)
        sheet.paste(img, (x, y))
    sheet.save(out)
    print(f"wrote {out} ({len(imgs)} frames, {sheet.size})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
