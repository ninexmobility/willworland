import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, parse } from "node:path";

// WebP variants written by scripts/make-webp.py next to the source image
// (public/path/name-<w>.webp), smallest first. Empty for remote URLs or when none exist.
export function webpVariants(src: string | undefined): { src: string; width: number }[] {
  if (!src || !src.startsWith("/")) return [];
  const { dir, name } = parse(src);
  let files: string[];
  try {
    files = readdirSync(join(process.cwd(), "public", dir));
  } catch {
    return [];
  }
  const re = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)\\.webp$`);
  return files
    .map((f) => re.exec(f))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ src: join(dirname(src), m[0]), width: Number(m[1]) }))
    .sort((a, b) => a.width - b.width);
}

// Build-time intrinsic size of an image in public/ (JPEG or PNG), so <img> tags can
// carry width/height. Returns undefined for remote URLs or unknown formats.
export function publicImageSize(src: string | undefined): { width: number; height: number } | undefined {
  if (!src || !src.startsWith("/")) return undefined;
  let buf: Buffer;
  try {
    buf = readFileSync(join(process.cwd(), "public", src));
  } catch {
    return undefined;
  }
  // PNG: IHDR width/height at bytes 16-23
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // JPEG: walk segments to the first SOFn marker
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return undefined;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  }
  return undefined;
}
