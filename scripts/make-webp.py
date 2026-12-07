"""Generate responsive WebP variants for every raster image the site references.

Run after adding or replacing an image in public/:

    uv run --with pillow python scripts/make-webp.py

For each /path/name.(jpg|jpeg|png) referenced from src/, writes
public/path/name-<w>.webp for each width in WIDTHS that is smaller than the
original, plus one at the original width when it is under the largest size.
<Img> (src/components/Img.astro) picks these up automatically via srcset.
Existing variants newer than their source are skipped.
"""

import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
WIDTHS = [256, 480, 960, 1440]
QUALITY = 78
# Referenced but never shown in an <img>: social/JSON-LD image and favicon.
SKIP = {"/will.jpg", "/will.png", "/will-icon.png"}

REF = re.compile(r"""["'\s(](/[\w./-]+\.(?:jpe?g|png))\b""", re.I)


def referenced() -> list[str]:
    refs: set[str] = set()
    for f in (ROOT / "src").rglob("*"):
        if f.suffix in {".astro", ".ts", ".mdx", ".md"}:
            refs.update(REF.findall(f.read_text(encoding="utf-8")))
    return sorted(r for r in refs if r not in SKIP and (PUBLIC / r.lstrip("/")).exists())


def widths_for(w: int) -> list[int]:
    out = [x for x in WIDTHS if x < w]
    if w <= WIDTHS[-1]:
        out.append(w)
    return out


def main() -> int:
    total_src = total_out = 0
    for ref in referenced():
        src = PUBLIC / ref.lstrip("/")
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
            for w in widths_for(im.width):
                dst = src.with_name(f"{src.stem}-{w}.webp")
                if not (dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime):
                    h = round(im.height * w / im.width)
                    im.resize((w, h), Image.Resampling.LANCZOS).save(dst, "WEBP", quality=QUALITY, method=6)
                total_out += dst.stat().st_size
                print(f"{dst.relative_to(PUBLIC)}  {dst.stat().st_size:>8}")
        total_src += src.stat().st_size
    print(f"sources {total_src} bytes, variants {total_out} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
