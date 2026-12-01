"""Create 1200x630 Open Graph share image with centered logo mark."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
LOGO = ROOT / "public" / "images" / "share-logo.png"
OUT = ROOT / "public" / "images" / "og-share.png"

W, H = 1200, 630
BG = (250, 251, 250)  # --rd-bg


def main() -> None:
    canvas = Image.new("RGB", (W, H), BG)
    logo = Image.open(LOGO).convert("RGBA")
    max_logo = 420
    ratio = min(max_logo / logo.width, max_logo / logo.height)
    size = (int(logo.width * ratio), int(logo.height * ratio))
    logo = logo.resize(size, Image.Resampling.LANCZOS)
    x = (W - logo.width) // 2
    y = (H - logo.height) // 2
    canvas.paste(logo, (x, y), logo)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT, format="PNG", optimize=True)
    print(f"Wrote {OUT} ({W}x{H})")


if __name__ == "__main__":
    main()