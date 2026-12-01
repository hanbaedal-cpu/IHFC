"""Create 1200x630 Open Graph share image with centered logo mark."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
LOGO = ROOT / "public" / "images" / "share-logo.png"
OUT_WIDE = ROOT / "public" / "images" / "og-share.png"
OUT_SQUARE = ROOT / "public" / "images" / "link-preview.png"
OUT_APP_OG = ROOT / "src" / "app" / "opengraph-image.png"

W, H = 1200, 630
SQUARE = 600
BG = (255, 255, 255)


def place_centered_logo(
    canvas: Image.Image, logo: Image.Image, max_logo: int
) -> None:
    ratio = min(max_logo / logo.width, max_logo / logo.height)
    size = (int(logo.width * ratio), int(logo.height * ratio))
    resized = logo.resize(size, Image.Resampling.LANCZOS)
    x = (canvas.width - resized.width) // 2
    y = (canvas.height - resized.height) // 2
    canvas.paste(resized, (x, y), resized)


def main() -> None:
    logo = Image.open(LOGO).convert("RGBA")
    OUT_WIDE.parent.mkdir(parents=True, exist_ok=True)

    wide = Image.new("RGB", (W, H), BG)
    place_centered_logo(wide, logo, 520)
    wide.save(OUT_WIDE, format="PNG", optimize=True)
    print(f"Wrote {OUT_WIDE} ({W}x{H})")

    # Kakao/OG scrapers require width and height >= 200px.
    square = Image.new("RGB", (SQUARE, SQUARE), BG)
    place_centered_logo(square, logo, 440)
    square.save(OUT_SQUARE, format="PNG", optimize=True)
    square.save(OUT_APP_OG, format="PNG", optimize=True)
    print(f"Wrote {OUT_SQUARE} ({SQUARE}x{SQUARE})")


if __name__ == "__main__":
    main()