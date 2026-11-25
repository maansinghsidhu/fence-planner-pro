"""Generate the Fence Planner Pro app icons.

Run: python tools/make_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"

INK = (11, 13, 16, 255)
TIMBER = (227, 155, 61, 255)
TIMBER_DARK = (176, 112, 26, 255)
LIGHT = (232, 236, 242, 255)


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Background plate. Maskable icons need the art inside the safe zone.
    pad = int(size * (0.18 if maskable else 0.0))
    radius = 0 if maskable else int(size * 0.22)
    d.rounded_rectangle([pad, pad, size - pad, size - pad], radius=radius, fill=INK)

    # Scale the art to the safe zone for maskable variants.
    art = size - pad * 2
    ox, oy = pad, pad

    # Two horizontal rails.
    rail_h = max(2, int(art * 0.055))
    for frac in (0.40, 0.66):
        y = oy + int(art * frac)
        d.rounded_rectangle(
            [ox + int(art * 0.16), y, ox + int(art * 0.84), y + rail_h],
            radius=rail_h // 2,
            fill=TIMBER_DARK,
        )

    # Five pickets of alternating height, pointed tops.
    pickets = 5
    margin = art * 0.16
    gap = (art - margin * 2) / pickets
    pw = gap * 0.62
    for i in range(pickets):
        x0 = ox + margin + i * gap + (gap - pw) / 2
        x1 = x0 + pw
        top = oy + int(art * (0.16 if i % 2 == 0 else 0.24))
        bottom = oy + int(art * 0.84)
        # Pointed picket top.
        d.polygon(
            [(x0, top + pw * 0.55), ((x0 + x1) / 2, top), (x1, top + pw * 0.55)],
            fill=TIMBER,
        )
        d.rectangle([x0, top + pw * 0.4, x1, bottom], fill=TIMBER)

    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    for size, name in [(192, "icon-192.png"), (512, "icon-512.png")]:
        draw_icon(size).save(OUT / name, "PNG")
        print("wrote", OUT / name)

    draw_icon(512, maskable=True).save(OUT / "icon-maskable-512.png", "PNG")
    print("wrote", OUT / "icon-maskable-512.png")

    # The SVG used in the manifest and as the favicon.
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="112" fill="#0b0d10"/>
  <rect x="82" y="205" width="348" height="28" rx="14" fill="#b0701a"/>
  <rect x="82" y="338" width="348" height="28" rx="14" fill="#b0701a"/>
  <g fill="#e39b3d">
    <path d="M102 210 128 150 154 210Z"/><rect x="102" y="200" width="52" height="230"/>
    <path d="M196 174 222 114 248 174Z"/><rect x="196" y="164" width="52" height="266"/>
    <path d="M290 210 316 150 342 210Z"/><rect x="290" y="200" width="52" height="230"/>
    <path d="M384 174 410 114 436 174Z"/><rect x="384" y="164" width="52" height="266"/>
  </g>
</svg>
"""
    (OUT / "icon.svg").write_text(svg, encoding="utf-8")
    print("wrote", OUT / "icon.svg")


if __name__ == "__main__":
    main()
