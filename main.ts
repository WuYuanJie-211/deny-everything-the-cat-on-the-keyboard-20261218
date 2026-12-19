import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const EXPECTED_W = 1024;
const EXPECTED_H = 1024;

function fail(msg: string): never {
  console.error(`entry check failed: ${msg}`);
  process.exit(1);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer, start: number, end: number): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function resolveAsset(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, "assets", "entry.png"),
    join(process.cwd(), "assets", "entry.png"),
    "/bot/assets/entry.png",
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  fail(`assets/entry.png not found (looked in: ${candidates.join(", ")})`);
}

function checkPng(buf: Buffer, label: string): void {
  if (buf.length === 0) fail(`${label}: empty file`);
  if (buf.length > MAX_BYTES) fail(`${label}: ${buf.length} bytes exceeds ${MAX_BYTES}`);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 8) fail(`${label}: shorter than PNG signature`);
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== sig[i]) fail(`${label}: bad PNG signature at byte ${i}`);
  }
  let off = 8;
  let seenIhdr = false;
  let seenIend = false;
  let seenIdat = false;
  let seenPlte = false;
  let ihdrColorType = -1;
  let first = true;
  while (off < buf.length) {
    if (off + 8 > buf.length) fail(`${label}: truncated chunk header at ${off}`);
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    if (!/^[A-Za-z]{4}$/.test(type)) fail(`${label}: non-letter chunk type at ${off}`);
    if (off + 12 + len > buf.length) fail(`${label}: truncated chunk ${type} at ${off}`);
    const storedCrc = buf.readUInt32BE(off + 8 + len);
    const actualCrc = crc32(buf, off + 4, off + 8 + len);
    if (storedCrc !== actualCrc) fail(`${label}: CRC mismatch in chunk ${type} at ${off}`);
    if (type === "IDAT") seenIdat = true;
    if (type === "PLTE") {
      if (len % 3 !== 0 || len === 0 || len > 768) fail(`${label}: bad PLTE length ${len}`);
      seenPlte = true;
    }
    if (first) {
      if (type !== "IHDR") fail(`${label}: first chunk is ${type}, expected IHDR`);
      if (len !== 13) fail(`${label}: IHDR length ${len}, expected 13`);
      const w = buf.readUInt32BE(off + 8);
      const h = buf.readUInt32BE(off + 12);
      if (w !== EXPECTED_W || h !== EXPECTED_H) {
        fail(`${label}: IHDR is ${w}x${h}, expected ${EXPECTED_W}x${EXPECTED_H}`);
      }
      const bitDepth = buf[off + 16];
      const colorType = buf[off + 17];
      const compression = buf[off + 18];
      const filter = buf[off + 19];
      const interlace = buf[off + 20];
      if (bitDepth !== 8) fail(`${label}: IHDR bit depth must be 8, got ${bitDepth}`);
      if (![2, 3, 6].includes(colorType)) fail(`${label}: IHDR color type must be 2, 3 or 6, got ${colorType}`);
      if (compression !== 0) fail(`${label}: bad IHDR compression ${compression}`);
      if (filter !== 0) fail(`${label}: bad IHDR filter ${filter}`);
      if (interlace !== 0) fail(`${label}: IHDR interlace must be 0 (non-interlaced), got ${interlace}`);
      ihdrColorType = colorType;
      seenIhdr = true;
      first = false;
    }
    if (type === "IEND") {
      if (len !== 0) fail(`${label}: IEND length ${len}, expected 0`);
      seenIend = true;
      off = off + 12 + len;
      break;
    }
    off = off + 12 + len;
  }
  if (!seenIhdr) fail(`${label}: missing IHDR`);
  if (ihdrColorType === 3 && !seenPlte) fail(`${label}: color type 3 requires a PLTE chunk`);
  if (!seenIdat) fail(`${label}: missing IDAT`);
  if (!seenIend) fail(`${label}: missing IEND`);
  if (off !== buf.length) fail(`${label}: ${buf.length - off} trailing bytes after IEND`);
}

function main(): void {
  const assetPath = resolveAsset();
  const data = readFileSync(assetPath);
  checkPng(data, "assets/entry.png");

  const outPath = process.env.ENTRY_OUT || "/output/entry.png";
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, data);
  chmodSync(outPath, 0o644);

  const back = readFileSync(outPath);
  if (!back.equals(data)) fail("read-back bytes differ from asset");
  checkPng(back, "output");
  const outStat = statSync(outPath);
  if (outStat.size !== data.length) fail(`output size is ${outStat.size}, expected ${data.length}`);
  const mode = outStat.mode & 0o777;
  if (mode !== 0o644) fail(`output mode is ${mode.toString(8)}, expected 644`);
  console.log(`ok: wrote ${back.length} bytes to ${outPath} (mode 644)`);
}

main();
