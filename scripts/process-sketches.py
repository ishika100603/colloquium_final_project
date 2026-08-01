"""Convert black pen sketches to white lines on transparent background."""

from PIL import Image
import os
import glob

ROOT = os.path.join(os.path.dirname(__file__), "..")
SRC_GLOB = os.path.join(ROOT, "*.jpeg")
OUT_DIR = os.path.join(ROOT, "assets", "archive")


def process_sketch(src_path, out_path):
    img = Image.open(src_path).convert("RGB")
    w, h = img.size
    px = img.load()

    rgba = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out_px = rgba.load()

    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            lum = (r + g + b) / 3
            strength = int(255 - lum)
            if strength > 8:
                out_px[x, y] = (255, 255, 255, strength)

    bbox = rgba.getbbox()
    if bbox:
        rgba = rgba.crop(bbox)

    rgba.save(out_path, optimize=True)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    files = sorted(glob.glob(SRC_GLOB), key=lambda p: int(os.path.splitext(os.path.basename(p))[0]))

    for i, src in enumerate(files, start=1):
        out = os.path.join(OUT_DIR, f"sketch-{i:02d}.png")
        process_sketch(src, out)
        print(f"processed {os.path.basename(src)} -> sketch-{i:02d}.png")

    print(f"Done. {len(files)} sketches in {OUT_DIR}")


if __name__ == "__main__":
    main()
