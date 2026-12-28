#!/usr/bin/env python3
"""Gives every event photo the Society's one look, as set out in CLAUDE.md (Photo standards).

    python3 tools/polish_photos.py <folder with the original photos> [name ...]

tools/photos.json lists the photos: the original's file name, the crop, the shape and the name it gets on the website.
It crops, straightens, balances colour and light, calms colour noise, sharpens a little and removes hidden data such as
location. It never adds, removes or invents anything. Needs Pillow and NumPy.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/assets/photos/past'
SHAPES = {'banner': (4 / 3, (1920, 960)), 'card': (4 / 3, (1200, 640)), 'tall': (3 / 4, (960, 480)), 'square': (1, (1080, 440))}  # width / height, saved widths
NAVY = np.array([0, 33, 71]) / 255
LUMA = np.array([.2126, .7152, .0722])


def frame(im, spec, ratio):
    """Straighten, then cut the largest piece of the right shape that fits inside the chosen crop, around its centre."""
    if spec.get('turn'):
        im = im.rotate(spec['turn'], Image.BICUBIC)
    x0, y0, x1, y1 = (v * s for v, s in zip(spec.get('crop', [0, 0, 1, 1]), im.size * 2))
    w = min(x1 - x0, (y1 - y0) * ratio)
    h = w / ratio
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return im.crop(tuple(round(v) for v in (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)))


def calm(im):
    """Colour noise from phone cameras: smooth the colour, leave the detail alone."""
    y, cb, cr = im.convert('YCbCr').split()
    blur = ImageFilter.GaussianBlur(max(1, im.width / 700))
    return Image.merge('YCbCr', (y, cb.filter(blur), cr.filter(blur))).convert('RGB')


def grade(im, spec):
    a = np.asarray(im, float) / 255
    # white balance: part of the way to neutral, never a visible shift
    mean = (a.reshape(-1, 3) ** 4).mean(0) ** .25
    a = a * np.clip(1 + (mean.mean() / mean - 1) * spec.get('balance', .5), .9, 1.1)
    # full range without clipping, then an even middle brightness
    lum = a @ LUMA
    lo, hi = np.percentile(lum, [.5, 99.5])
    lo, hi = min(lo, .06), max(hi, .86)
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    middle = np.clip(np.median(a @ LUMA), .05, .95)
    a = a ** np.clip(np.log(spec.get('light', .44)) / np.log(middle), .72, 1.04)  # lifts dark photos, hardly touches bright ones
    # soft contrast, steady colour
    a = a + .10 * (a * a * (3 - 2 * a) - a)
    lum = (a @ LUMA)[..., None]
    chroma = np.abs(a - lum).mean()
    a = lum + (a - lum) * np.clip(.085 / max(chroma, .01), .9, 1.12)
    # the shared finish: a breath of Oxford blue in the shadows, a little warmth in the lights
    a = a + (1 - lum) ** 3 * .07 * (NAVY - a) + lum ** 2 * np.array([.012, .004, -.012])
    return Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8'))


def main(folder, only):
    OUT.mkdir(parents=True, exist_ok=True)
    for spec in json.loads((ROOT / 'tools/photos.json').read_text()):
        if only and spec['name'] not in only:
            continue
        ratio, widths = SHAPES[spec['shape']]
        im = frame(ImageOps.exif_transpose(Image.open(Path(folder) / spec['from'])).convert('RGB'), spec, ratio)
        im = grade(calm(im), spec)
        full = min(widths[0], round(im.width * 1.25))  # a small photo may grow by a quarter at most
        for w, end in ((full, ''), (widths[1], f'-{widths[1]}')):
            out = im.resize((w, round(w / ratio)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.1, 55, 3))
            out.save(OUT / f"{spec['name']}{end}.webp", quality=80, method=6)
        kb = (OUT / f"{spec['name']}.webp").stat().st_size // 1024
        print(f"{spec['name']:34} {full}x{round(full / ratio)} {kb} KB")


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
