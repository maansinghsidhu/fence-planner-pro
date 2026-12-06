#!/usr/bin/env python3
"""Generate labeled contact sheets for button E2E and 13-language i18n screenshots."""
import glob
import math
import os
import sys
from PIL import Image, ImageDraw, ImageFont


def make_contact_sheet(pattern: str, out_path: str, cols: int = 6, thumb_w: int = 340) -> int:
    paths = sorted(glob.glob(pattern))
    if not paths:
        print(f"No screenshots found for {pattern}, skipping {out_path}")
        return 0

    sample = Image.open(paths[0])
    aspect = sample.height / max(sample.width, 1)
    thumb_h = int(thumb_w * aspect)
    label_h = 34
    pad = 14
    rows = math.ceil(len(paths) / cols)

    sheet_w = cols * thumb_w + (cols + 1) * pad
    sheet_h = rows * (thumb_h + label_h) + (rows + 1) * pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (20, 22, 26))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()

    for idx, p in enumerate(paths):
        r = idx // cols
        c = idx % cols
        x = pad + c * (thumb_w + pad)
        y = pad + r * (thumb_h + label_h + pad)
        img = Image.open(p).convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        sheet.paste(img, (x, y))
        name = os.path.basename(p)
        draw.rectangle([x, y + thumb_h, x + thumb_w, y + thumb_h + label_h], fill=(34, 38, 46))
        draw.text((x + 8, y + thumb_h + 10), name, fill=(240, 240, 240), font=font)

    sheet.save(out_path, optimize=True)
    print(f"Saved {out_path} ({len(paths)} screenshots, {sheet_w}x{sheet_h})")
    return len(paths)


if __name__ == "__main__":
    btn_count = make_contact_sheet(
        "maestro-artifacts/buttons/*.png", "maestro-artifacts/buttons_contact_sheet.png", cols=6
    )
    i18n_count = make_contact_sheet(
        "maestro-artifacts/i18n/*.png", "maestro-artifacts/i18n_contact_sheet.png", cols=6
    )
    if btn_count == 0 or i18n_count == 0:
        sys.exit(1)
