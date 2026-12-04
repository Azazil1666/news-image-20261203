// THE WORLD TODAY — Thursday 3 December 2026.
// A from-scratch news front page generator: Node 22, standard library only.
// Draws the whole page pixel by pixel (no fonts, no images, no network) and
// writes a deterministic PNG to /output/entry.png (or $MAKEFUN_OUTPUT_DIR).
// 29 sourced stories, 13 drawn scenes, 16 in brief. All times UTC.
// Every number on the page was verified against wire reports of 3 Dec 2026.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- palette (bright newspaper: white paper, navy masthead, strong colour) ----
const PAPER = [255, 253, 245];
const INK = [18, 18, 18];
const NAVY = [13, 36, 68];
const NAVY2 = [18, 52, 96];
const GOLD = [216, 169, 59];
const RED = [198, 32, 32];
const RED_DK = [150, 20, 20];
const GREY = [110, 110, 105];
const LGREY = [232, 230, 222];
const MGREY = [200, 198, 188];
const BLUE = [38, 84, 160];
const SKY = [176, 214, 240];
const SKY2 = [135, 190, 230];
const GREEN = [38, 132, 74];
const ORANGE = [232, 120, 24];
const YELLOW = [244, 200, 60];
const TEAL = [18, 130, 130];
const BROWN = [122, 84, 52];
const CREAM = [250, 240, 214];
const WHITE = [255, 255, 255];

// ---- pixel canvas ----
const px = new Uint8Array(W * H * 3);
function fill(c: number[]) {
  for (let i = 0; i < W * H; i++) { px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2]; }
}
function set(x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: number[]) {
  const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w)), y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) set(xx, yy, c);
}
function border(x: number, y: number, w: number, h: number, c: number[], t = 1) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function hline(x0: number, x1: number, y: number, c: number[], t = 1) {
  for (let t0 = 0; t0 < t; t0++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) set(x, y + t0, c);
}
function vline(x: number, y0: number, y1: number, c: number[], t = 1) {
  for (let t0 = 0; t0 < t; t0++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) set(x + t0, y, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[]) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) { set(x, y, c); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 > -dy) { err -= dy; x += sx; } if (e2 < dx) { err += dx; y += sy; } }
}
function disc(cx: number, cy: number, r: number, c: number[]) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) set(x, y, c);
}
function ring(cx: number, cy: number, r: number, c: number[], t = 2) {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]) {
  const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
  const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (cx - bx) * (ay - by) - (ax - bx) * (cy - by);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const w0 = d(x1, y1, x2, y2, x, y), w1 = d(x2, y2, x0, y0, x, y), w2 = d(x0, y0, x1, y1, x, y);
    if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) set(x, y, c);
  }
}
function poly(pts: [number, number][], c: number[]) {
  // scanline fill for a simple polygon
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) set(x, y, c);
  }
}

// ---- 5x7 bitmap font (own design). Each glyph = 7 rows of 5 bits. ----
// Bit 4 = leftmost column. Uppercase only; the renderer uppercases input.
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 6, 8, 16, 31], '3': [31, 2, 4, 2, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0],
  ';': [0, 12, 12, 0, 12, 4, 8], "'": [4, 4, 8, 0, 0, 0, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8], '-': [0, 0, 0, 31, 0, 0, 0],
  '–': [0, 0, 0, 31, 0, 0, 0], '—': [0, 0, 0, 31, 0, 0, 0],
  '%': [25, 25, 2, 4, 8, 19, 19], '$': [4, 15, 20, 14, 5, 30, 4],
  '°': [12, 18, 18, 12, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
  '→': [0, 2, 1, 31, 1, 2, 0], '×': [0, 17, 10, 4, 10, 17, 0],
  '&': [12, 18, 20, 8, 21, 18, 13], '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 6, 4, 0, 4], '"': [10, 10, 0, 0, 0, 0, 0],
  '*': [0, 4, 21, 14, 21, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0],
};
function charW(s: number) { return 6 * s; }
function textW(t: string, s: number) { return t.toUpperCase().split('').reduce((a, ch) => a + charW(s), -s); }
function drawChar(x: number, y: number, ch: string, s: number, c: number[]) {
  const g = FONT[ch] ?? FONT['?']!;
  for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
    if ((g[r] >> (4 - col)) & 1) rect(x + col * s, y + r * s, s, s, c);
}
function drawText(x: number, y: number, t: string, s: number, c: number[]) {
  let cx = x;
  for (const ch of t.toUpperCase()) { drawChar(cx, y, ch, s, c); cx += charW(s); }
  return cx;
}
function drawTextC(x: number, y: number, w: number, t: string, s: number, c: number[]) {
  drawText(x + Math.max(0, Math.floor((w - textW(t, s)) / 2)), y, t, s, c);
}
function drawTextR(x: number, y: number, t: string, s: number, c: number[]) {
  drawText(x - textW(t, s), y, t, s, c);
}
// Greedy word wrap into lines that fit maxW at scale s. Returns lines.
function wrap(t: string, s: number, maxW: number): string[] {
  const words = t.toUpperCase().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (textW(test, s) <= maxW || !cur) cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, t: string, s: number, c: number[], maxW: number, lh: number, maxLines = 99) {
  const lines = wrap(t, s, maxW).slice(0, maxLines);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, s, c));
  return lines.length;
}

// ---- PNG encoder (own code: CRC32 + zlib deflate, filter 0 scanlines) ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE.push(c >>> 0);
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- drawn scenes (one per pictured card; all art is drawn from primitives) ----
function skyBands(x: number, y: number, w: number, h: number, top: number[], mid: number[], bot: number[]) {
  rect(x, y, w, Math.ceil(h / 3), top); rect(x, y + Math.ceil(h / 3), w, Math.ceil(h / 3), mid); rect(x, y + 2 * Math.ceil(h / 3), w, h - 2 * Math.ceil(h / 3), bot);
}
function windows(x: number, y: number, cols: number, rows: number, cw: number, ch: number, gx: number, gy: number, c: number[]) {
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) rect(x + col * (cw + gx), y + r * (ch + gy), cw, ch, c);
}
function sceneMall(x: number, y: number, w: number, h: number) {
  skyBands(x, y, w, h, SKY, SKY2, [120, 170, 210]);
  rect(x, y + h - 14, w, 14, MGREY); // street
  const bw = Math.floor(w * 0.62), bh = Math.floor(h * 0.62);
  const bx = x + 8, by = y + h - 14 - bh;
  rect(bx, by, bw, bh, WHITE); rect(bx, by, bw, 6, NAVY2);
  windows(bx + 8, by + 14, 6, 4, 12, 9, 6, 6, BLUE);
  // explosion + fire on the right side of the roof
  const ex = bx + bw - 18, ey = by + 6;
  disc(ex, ey, 22, ORANGE); disc(ex, ey, 14, YELLOW); disc(ex, ey, 7, RED);
  disc(ex - 26, ey - 22, 10, [150, 150, 150]); disc(ex - 34, ey - 34, 13, [130, 130, 130]); disc(ex - 14, ey - 34, 9, [170, 170, 170]);
  disc(ex + 20, ey + 26, 8, ORANGE); disc(ex + 30, ey + 34, 5, YELLOW);
  for (let i = 0; i < 14; i++) disc(x + 12 + i * 9, y + h - 26 - (i % 3) * 4, 2, [90, 90, 90]);
}
function sceneClimate(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, NAVY);
  const bw = Math.floor((w - 58) / 12);
  const base = y + h - 12;
  for (let i = 0; i < 12; i++) {
    const bh = Math.floor(12 + i * (h - 40) / 12);
    const c = i < 4 ? YELLOW : i < 8 ? ORANGE : RED;
    rect(x + 8 + i * bw, base - bh, bw - 3, bh, c);
  }
  for (let dx = x + 8; dx < x + w - 46; dx += 8) set(dx, y + 16, GOLD);
  // thermometer
  const tx = x + w - 34, ty = y + 14, th = h - 30;
  rect(tx, ty, 12, th, WHITE); rect(tx + 3, ty + 8, 6, th - 16, RED);
  disc(tx + 6, ty + th - 2, 10, RED); disc(tx + 6, ty + th - 2, 6, [255, 90, 90]);
}
function sceneIndia(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, CREAM);
  // parliament dome, left — bigger, darker, outlined
  const cx = x + Math.floor(w * 0.22), cy = y + Math.floor(h * 0.56);
  rect(cx - 40, cy, 80, h - 14 - (cy - y), [196, 172, 128]);
  border(cx - 40, cy, 80, h - 14 - (cy - y), [160, 134, 92], 1);
  for (let i = -3; i <= 3; i++) rect(cx + i * 10 - 2, cy + 10, 5, h - 24 - (cy - y), WHITE);
  disc(cx, cy, 32, [196, 172, 128]); ring(cx, cy, 32, [160, 134, 92], 1);
  rect(cx - 32, cy - 2, 64, 6, [196, 172, 128]);
  rect(cx - 2, cy - 42, 4, 12, GOLD);
  // seat bars 550 -> 850, right — tall, labelled
  const bx = x + Math.floor(w * 0.52);
  const bw = x + w - bx - 14;
  rect(bx, y + 14, Math.floor(bw * 0.65), 22, MGREY);
  drawText(bx + 4, y + 20, '550', 1, INK);
  rect(bx, y + 44, bw, 22, BLUE);
  drawText(bx + 4, y + 50, '850', 1, WHITE);
  drawText(bx, y + 74, '177-65', 1, INK);
  drawText(bx, y + 86, 'VOTE', 1, GREY);
}
function sceneJobs(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, WHITE);
  const vals = [232, 214, 206, 198, 191, 181];
  const bw = Math.floor((w - 20) / vals.length);
  const base = y + h - 10;
  vals.forEach((v, i) => {
    const bh = Math.floor(((v - 160) / 80) * (h - 26));
    rect(x + 10 + i * bw, base - bh, bw - 4, bh, i === vals.length - 1 ? GREEN : BLUE);
  });
  line(x + 10, y + 12, x + w - 12, y + h - 22, GREEN);
  disc(x + w - 14, y + h - 24, 5, GREEN);
}
function sceneVisas(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, BLUE);
  const cx = x + Math.floor(w * 0.22), cy = y + Math.floor(h * 0.5);
  for (let i = 0; i < 12; i++) {
    const a = (i * 30 * Math.PI) / 180;
    disc(cx + Math.round(24 * Math.cos(a)), cy + Math.round(24 * Math.sin(a)), 4, YELLOW);
  }
  const px = x + Math.floor(w * 0.62), py = y + Math.floor(h * 0.2);
  rect(px, py, 48, 64, [120, 20, 30]); border(px, py, 48, 64, GOLD, 2);
  ring(px + 24, py + 32, 15, GOLD, 2);
  line(px + 12, py + 20, px + 36, py + 44, GOLD); line(px + 36, py + 20, px + 12, py + 44, GOLD);
}
function sceneChips(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, [16, 16, 20]);
  const cx = x + Math.floor(w / 2), cy = y + Math.floor(h / 2);
  for (let i = -3; i <= 3; i++) { line(cx + i * 10, cy - 34, cx + i * 10, cy - 24, GREEN); line(cx + i * 10, cy + 24, cx + i * 10, cy + 34, GREEN); }
  for (let i = -3; i <= 3; i++) { line(cx - 34, cy + i * 10, cx - 24, cy + i * 10, GREEN); line(cx + 24, cy + i * 10, cx + 34, cy + i * 10, GREEN); }
  rect(cx - 24, cy - 24, 48, 48, GREEN); rect(cx - 16, cy - 16, 32, 32, [20, 90, 50]);
  drawText(cx - 12, cy - 7, 'AI', 2, WHITE);
  tri(cx + 44, cy - 40, cx + 58, cy - 40, cx + 51, cy - 26, YELLOW);
  drawText(cx + 47, cy - 38, '!', 1, [16, 16, 20]);
}
function sceneGaza(x: number, y: number, w: number, h: number) {
  skyBands(x, y, w, h, [150, 160, 175], [170, 178, 185], [190, 195, 198]);
  tri(x, y + h, x + Math.floor(w * 0.4), y + 12, x + Math.floor(w * 0.8), y + h, [140, 140, 145]);
  tri(x + Math.floor(w * 0.5), y + h, x + Math.floor(w * 0.8), y + 24, x + w, y + h, [120, 120, 128]);
  for (let i = 0; i < 26; i++) line(x + ((i * 37) % w), y + ((i * 53) % (h - 20)), x + ((i * 37) % w) - 6, y + ((i * 53) % (h - 20)) + 12, [90, 120, 160]);
  rect(x, y + h - 22, w, 22, [70, 130, 190]);
  for (let i = 0; i < 5; i++) {
    const tx = x + 10 + i * Math.floor((w - 20) / 5);
    tri(tx, y + h - 22, tx + 16, y + h - 44, tx + 32, y + h - 22, [235, 232, 220]);
  }
}
function sceneNepal(x: number, y: number, w: number, h: number) {
  skyBands(x, y, w, h, SKY, [200, 225, 240], [220, 235, 245]);
  tri(x - 10, y + h, x + Math.floor(w * 0.3), y + 8, x + Math.floor(w * 0.62), y + h, [200, 208, 220]);
  tri(x + Math.floor(w * 0.3), y + 8, x + Math.floor(w * 0.38), y + 26, x + Math.floor(w * 0.22), y + 26, WHITE);
  tri(x + Math.floor(w * 0.45), y + h, x + Math.floor(w * 0.75), y + 20, x + w + 10, y + h, [175, 185, 200]);
  tri(x + Math.floor(w * 0.75), y + 20, x + Math.floor(w * 0.82), y + 38, x + Math.floor(w * 0.68), y + 38, WHITE);
  rect(x, y + h - 16, w, 16, [90, 140, 200]);
  for (let i = 0; i < 3; i++) rect(x + 14 + i * 26, y + h - 30, 16, 14, BROWN);
}
function sceneKim(x: number, y: number, w: number, h: number) {
  skyBands(x, y, w, h, SKY, SKY2, [200, 225, 240]);
  for (let i = 0; i < 6; i++) rect(x + 8 + i * Math.floor(w / 6), y + 10 + (i % 3) * 8, 22, 34 - (i % 3) * 8, [150, 155, 165]);
  rect(x, y + h - 26, w, 26, MGREY);
  hline(x, x + w, y + h - 18, INK, 2); hline(x, x + w, y + h - 10, INK, 2);
  const ty = y + h - 52;
  rect(x + 8, ty, w - 16, 26, [30, 90, 50]); rect(x + 8, ty, w - 16, 6, [40, 120, 65]);
  windows(x + 16, ty + 10, 8, 1, 12, 9, 8, 0, [200, 230, 240]);
  disc(x + 22, ty + 28, 5, INK); disc(x + w - 22, ty + 28, 5, INK);
}
function sceneMyanmar(x: number, y: number, w: number, h: number) {
  skyBands(x, y, w, h, SKY, SKY2, [210, 228, 240]);
  disc(x + Math.floor(w * 0.72), y + Math.floor(h * 0.3), 12, [150, 150, 150]);
  disc(x + Math.floor(w * 0.78), y + Math.floor(h * 0.18), 16, [140, 140, 140]);
  const bx = x + 10, by = y + h - 40;
  rect(bx, by, Math.floor(w * 0.6), 40, CREAM); tri(bx - 4, by, bx + Math.floor(w * 0.3), by - 18, bx + Math.floor(w * 0.6) + 4, by, RED_DK);
  windows(bx + 8, by + 12, 4, 2, 10, 8, 6, 6, BLUE);
  disc(x + w - 20, y + h - 14, 12, GREEN); disc(x + w - 40, y + h - 10, 9, GREEN);
  rect(x, y + h - 8, w, 8, [120, 160, 90]);
}
function sceneBrazil(x: number, y: number, w: number, h: number) {
  skyBands(x, y, w, h, SKY, SKY2, [210, 228, 240]);
  const cx = x + Math.floor(w / 2);
  rect(cx - 52, y + h - 46, 104, 46, WHITE);
  rect(cx - 58, y + h - 52, 10, 52, WHITE); rect(cx + 48, y + h - 52, 10, 52, WHITE);
  disc(cx, y + h - 52, 20, WHITE);
  rect(x, y + h - 10, w, 10, GREEN);
  disc(cx, y + 16, 12, GREEN); disc(cx, y + 16, 12, YELLOW); disc(cx, y + 16, 7, BLUE);
}
function sceneQuake(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, WHITE);
  const hx = x + 12, hy = y + h - 46;
  rect(hx, hy, 52, 46, CREAM); tri(hx - 6, hy, hx + 26, hy - 22, hx + 58, hy, RED);
  rect(hx + 20, hy + 22, 12, 24, BROWN); rect(hx + 8, hy + 10, 10, 10, BLUE); rect(hx + 34, hy + 10, 10, 10, BLUE);
  line(hx + 52, hy + 8, hx + 62, hy + 30, INK); line(hx + 62, hy + 30, hx + 54, hy + 46, INK);
  // seismograph trace: clean regular zigzag
  let qx = x + 72;
  line(qx, y + 24, qx + 6, y + 24, RED);
  for (let i = 0; i < 10; i++) {
    const ny = i % 2 === 0 ? y + 38 : y + 12;
    line(qx + 6, y + 24, qx + 12, ny, RED);
    line(qx + 12, ny, qx + 18, y + 24, RED);
    qx += 18;
  }
  disc(x + w - 16, y + 18, 8, RED); drawText(x + w - 19, y + 14, '5.3', 1, WHITE);
}
function sceneClipper(x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, [8, 10, 22]);
  for (let i = 0; i < 26; i++) disc(x + ((i * 53) % w), y + ((i * 29) % h), 1, WHITE);
  const ex = x + Math.floor(w * 0.24), ey = y + Math.floor(h * 0.55);
  disc(ex, ey, 26, BLUE); disc(ex - 8, ey - 6, 8, GREEN); disc(ex + 10, ey + 8, 6, GREEN); disc(ex - 4, ey + 12, 10, WHITE);
  const sx = x + Math.floor(w * 0.68), sy = y + Math.floor(h * 0.42);
  rect(sx - 30, sy - 8, 60, 16, GOLD); rect(sx - 6, sy - 4, 12, 8, [200, 160, 40]);
  line(sx + 30, sy, sx + 48, sy - 14, WHITE); disc(sx + 50, sy - 16, 7, WHITE);
  disc(x + w - 18, y + 20, 14, [220, 150, 80]); rect(x + w - 32, y + 16, 28, 3, [180, 110, 50]); rect(x + w - 32, y + 24, 28, 3, [180, 110, 50]);
}
const SCENES: Record<string, (x: number, y: number, w: number, h: number) => void> = {
  mall: sceneMall, climate: sceneClimate, india: sceneIndia, jobs: sceneJobs,
  visas: sceneVisas, chips: sceneChips, gaza: sceneGaza, nepal: sceneNepal,
  kim: sceneKim, myanmar: sceneMyanmar, brazil: sceneBrazil, quake: sceneQuake, clipper: sceneClipper,
};

// ---- world map (own simplified polygons; rough lon/lat outlines) ----
const MAP_X = 10, MAP_Y = 712, MAP_W = 336, MAP_H = 268;
function mapXY(lon: number, lat: number): [number, number] {
  return [MAP_X + ((lon + 170) / 360) * MAP_W, MAP_Y + ((75 - lat) / 130) * MAP_H];
}
const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-120, 72], [-95, 80], [-80, 73], [-60, 62], [-55, 47], [-70, 42], [-80, 32], [-90, 20], [-97, 16], [-105, 20], [-115, 28], [-125, 40], [-125, 49], [-140, 60], [-155, 58], [-165, 60]],
  [[-80, 10], [-75, 5], [-60, 0], [-50, -5], [-35, -8], [-40, -20], [-50, -30], [-60, -38], [-70, -50], [-73, -40], [-70, -20], [-80, -5]],
  [[-17, 15], [-10, 30], [0, 35], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 10], [48, 0], [40, -10], [35, -20], [30, -30], [20, -35], [15, -25], [12, -10], [9, 0], [-8, 5]],
  [[-10, 36], [-9, 43], [0, 44], [-2, 48], [0, 51], [5, 53], [8, 57], [12, 55], [18, 56], [21, 55], [24, 60], [28, 70], [30, 65], [20, 60], [15, 55], [10, 50], [5, 45], [0, 40], [-5, 36]],
  [[30, 70], [40, 68], [60, 70], [80, 73], [100, 77], [120, 73], [140, 72], [160, 70], [178, 66], [170, 60], [160, 55], [150, 45], [140, 40], [130, 35], [120, 30], [110, 20], [105, 10], [100, 5], [95, 15], [90, 22], [80, 15], [75, 8], [70, 20], [60, 25], [50, 30], [40, 35], [35, 38]],
  [[113, -22], [114, -30], [120, -34], [130, -32], [140, -38], [150, -37], [153, -27], [146, -19], [142, -11], [136, -12], [130, -13], [122, -14], [114, -20]],
];
const PINS: [number, number][] = [
  [30, 50], [0, 2], [77, 28], [-77, 39], [4, 50], [-74, 41],
  [34, 31], [84, 28], [117, 39], [96, 21], [-48, -16], [149, -21], [-20, 0],
];
function drawMap() {
  rect(MAP_X, MAP_Y, MAP_W, MAP_H, [226, 232, 238]);
  for (let gx = MAP_X; gx <= MAP_X + MAP_W; gx += 28) vline(gx, MAP_Y, MAP_Y + MAP_H, [218, 224, 230], 1);
  for (let gy = MAP_Y; gy <= MAP_Y + MAP_H; gy += 28) hline(MAP_X, MAP_X + MAP_W, gy, [218, 224, 230], 1);
  for (const cont of CONTINENTS) poly(cont.map(([lo, la]) => mapXY(lo, la)), [186, 176, 148]);
  for (const cont of CONTINENTS) {
    const pts = cont.map(([lo, la]) => mapXY(lo, la));
    for (let i = 0; i < pts.length; i++) line(Math.round(pts[i][0]), Math.round(pts[i][1]), Math.round(pts[(i + 1) % pts.length][0]), Math.round(pts[(i + 1) % pts.length][1]), [150, 142, 122]);
  }
  PINS.forEach(([lo, la], i) => {
    const [px, py] = mapXY(lo, la);
    disc(px, py, 8, RED); ring(px, py, 8, WHITE, 1);
    drawTextC(px - 3, py - 3, 6, String(i + 1), 1, WHITE);
  });
}

// ---- content (all numbers verified against 3 Dec 2026 wire reports) ----
FONT['·'] = [0, 0, 4, 4, 0, 0, 0]; // middle-dot separator

type Card = { scene: string; cat: string; badge: string; title: string; deck: string; src: string; tag: string };
const TOP: Card[] = [
  { scene: 'mall', cat: 'UKRAINE · WAR', badge: '4 KILLED',
    title: 'RUSSIAN DRONE STRIKES KYIV MALL, KILLING FOUR',
    deck: "A daytime drone hit Obolon's Oasis mall minutes after an all-clear; four shoppers were killed and 30+ people hurt across Kyiv.",
    src: 'REUTERS · AP', tag: 'CONFIRMED' },
  { scene: 'climate', cat: 'GLOBAL · CLIMATE', badge: '+2.05°C',
    title: 'NOVEMBER CROSSES 2°C HEAT MARK FOR FIRST TIME',
    deck: 'Preliminary Copernicus data puts November 2.05°C above pre-industrial levels — a first for any month; the old record was 1.77°C.',
    src: 'COPERNICUS · AFP', tag: 'CONFIRMED' },
  { scene: 'india', cat: 'INDIA · PARLIAMENT', badge: '550 → 850',
    title: "INDIA'S UPPER HOUSE BACKS BILL TO ENLARGE PARLIAMENT",
    deck: 'Lawmakers voted 177-65 to allow the lower house to grow to 850 seats before 2029; state legislatures must still ratify the bill.',
    src: 'THE HINDU · DD NEWS', tag: 'CONFIRMED' },
];
const MID: Card[] = [
  { scene: 'jobs', cat: 'US · ECONOMY', badge: '181,000',
    title: 'JOBLESS CLAIMS AT 57-YEAR LOW',
    deck: 'Filings fell to 181,000, the lowest since May 1969.',
    src: 'US LABOR DEPT', tag: 'OFFICIAL' },
  { scene: 'visas', cat: 'EUROPE · DIPLOMACY', badge: 'TO A MINIMUM',
    title: 'EU CURBS RUSSIAN VISAS',
    deck: 'Tourist visas to a minimum; bans for combatants.',
    src: 'EU COUNCIL', tag: 'OFFICIAL' },
  { scene: 'chips', cat: 'US · TECH', badge: 'CHINA CHIPS',
    title: 'NVIDIA CHIEF GRILLED',
    deck: 'Huang admitted chips were smuggled into China.',
    src: 'US SENATE', tag: 'CONFIRMED' },
  { scene: 'gaza', cat: 'GAZA · HUMANITARIAN', badge: '4,902 FAMILIES',
    title: 'GAZA STORM FLOODS TENTS',
    deck: '67 sites hit; 20,000 tents flooded; a boy drowned.',
    src: 'ANADOLU', tag: 'REPORTED' },
  { scene: 'nepal', cat: 'NEPAL · DISASTER', badge: '3,915 DEAD',
    title: 'NEPAL: 3,915 MISSING DEAD',
    deck: '3,292 Nepalis and 623 foreigners among the dead.',
    src: 'CNN · AP', tag: 'CONFIRMED' },
  { scene: 'kim', cat: 'CHINA · N. KOREA', badge: 'VISIT ENDS',
    title: 'KIM WRAPS UP CHINA VISIT',
    deck: 'Toured Tianjin port, then boarded his train home.',
    src: 'AP', tag: 'CONFIRMED' },
  { scene: 'myanmar', cat: 'MYANMAR · HUMANITARIAN', badge: '143 KILLED',
    title: '144 STRIKES ON MYANMAR CLINICS',
    deck: 'At least 143 killed as the junta bombs clinics.',
    src: 'REUTERS', tag: 'CONFIRMED' },
  { scene: 'brazil', cat: 'BRAZIL · POLITICS', badge: 'ENACTED',
    title: 'BRAZIL ENACTS SECURITY LAW',
    deck: 'Unified policing enters the constitution; new ministry.',
    src: 'WASH. POST', tag: 'CONFIRMED' },
  { scene: 'quake', cat: 'AUSTRALIA · DISASTER', badge: 'M5.3 QUAKE',
    title: 'M5.3 QUAKE HITS QUEENSLAND',
    deck: 'Felt from Townsville to Gladstone; no tsunami threat.',
    src: 'GEOSCI. AUST.', tag: 'OFFICIAL' },
  { scene: 'clipper', cat: 'SPACE · SCIENCE', badge: '20:14 UTC',
    title: 'CLIPPER MAKES EARTH FLYBY',
    deck: 'Passed 3,228 km up, bound for Jupiter in 2030.',
    src: 'NASA', tag: 'OFFICIAL' },
];
const STRIP: [string, string][] = [
  ['4', 'KILLED IN KYIV SHOPPING MALL DRONE STRIKE'],
  ['+2.05°C', 'NOVEMBER GLOBAL HEAT ABOVE PRE-INDUSTRIAL'],
  ['550→850', 'INDIA LOWER-HOUSE SEAT CAP BACKED BY UPPER HOUSE'],
  ['181,000', 'NEW US JOBLESS FILINGS, LOWEST SINCE MAY 1969'],
  ['4,902', 'DISPLACED GAZA FAMILIES HIT BY WINTER FLOODING'],
  ['3,915', 'MISSING FROM NEPAL FLOOD NOW DECLARED DEAD'],
];
const ALSO: { n: number; label: string; text: string; src: string }[] = [
  { n: 14, label: 'RIYADH', text: 'Houthi missile debris injures 4 in Riyadh', src: 'REUTERS' },
  { n: 15, label: 'ISRAEL', text: "Bennett blocks Eisenkot's minority government", src: 'REUTERS' },
  { n: 16, label: 'USA', text: 'Trump demands $1.5tn military budget', src: 'REUTERS' },
  { n: 17, label: 'BANGLADESH', text: 'Hasina defers her return to Dec 31', src: 'REUTERS' },
  { n: 18, label: 'SOUTH KOREA', text: 'Ex-first lady Kim Keon Hee gets 9 years total', src: 'REUTERS' },
  { n: 19, label: 'MALAYSIA', text: 'Ex-PM Muhyiddin acquitted of sedition', src: 'REUTERS' },
  { n: 20, label: 'SERBIA', text: "Serbia's NIS seeks US sanctions waiver", src: 'REUTERS' },
  { n: 21, label: 'JAPAN', text: 'Japan services PMI 50.9, six-month low', src: 'REUTERS' },
  { n: 22, label: 'EU', text: 'Electric cars overtake petrol, 23% vs 22%', src: 'REUTERS' },
  { n: 23, label: 'USA', text: "World's largest wildlife bridge opens in LA", src: 'THE GUARDIAN' },
  { n: 24, label: 'UK', text: 'BBC launches review of Israel-Palestine coverage', src: 'THE GUARDIAN' },
  { n: 25, label: 'WEST BANK', text: 'Israel dismantles six settler outposts', src: 'REUTERS' },
  { n: 26, label: 'CLIMATE', text: 'UN agency forecasts strongest El Nino since 1950', src: 'WMO' },
  { n: 27, label: 'MARKETS', text: 'Wall St closes mixed; Nasdaq +0.34%, Dow -0.20%', src: 'NASDAQ' },
  { n: 28, label: 'JAPAN', text: 'Yen breaches 161/dollar; US-Japan hold FX talks', src: 'TREASURY' },
  { n: 29, label: 'USA', text: 'Congress sends Epstein files bill to Trump', src: 'EURONEWS' },
];

// ---- layout ----
function tagColor(tag: string) { return tag === 'CONFIRMED' ? GREEN : tag === 'OFFICIAL' ? BLUE : TEAL; }

function drawBigCard(cx: number, cy: number, w: number, h: number, c: Card) {
  rect(cx, cy, w, h, WHITE); border(cx, cy, w, h, MGREY, 1);
  SCENES[c.scene]!(cx + 1, cy + 1, w - 2, 150);
  const bw = textW(c.badge, 1) + 12;
  rect(cx + w - 4 - bw, cy + 5, bw, 14, RED);
  drawText(cx + w - 4 - bw + 6, cy + 8, c.badge, 1, WHITE);
  drawText(cx + 8, cy + 158, c.cat, 1, RED);
  drawPara(cx + 8, cy + 170, c.title, 2, INK, w - 16, 16, 2);
  drawPara(cx + 8, cy + 206, c.deck, 1, INK, w - 16, 9, 3);
  drawText(cx + 8, cy + h - 16, c.src, 1, GREY);
  const tw = textW(c.tag, 1) + 10;
  rect(cx + w - 8 - tw, cy + h - 19, tw, 12, tagColor(c.tag));
  drawText(cx + w - 8 - tw + 5, cy + h - 16, c.tag, 1, WHITE);
}

function drawSmallCard(cx: number, cy: number, w: number, h: number, c: Card) {
  rect(cx, cy, w, h, WHITE); border(cx, cy, w, h, MGREY, 1);
  SCENES[c.scene]!(cx + 1, cy + 1, w - 2, 52);
  const bw = textW(c.badge, 1) + 10;
  rect(cx + w - 3 - bw, cy + 4, bw, 12, RED);
  drawText(cx + w - 3 - bw + 5, cy + 7, c.badge, 1, WHITE);
  drawText(cx + 6, cy + 57, c.cat, 1, RED);
  drawPara(cx + 6, cy + 67, c.title, 2, INK, w - 12, 15, 2);
  drawPara(cx + 6, cy + 99, c.deck, 1, INK, w - 12, 9, 2);
  drawText(cx + 6, cy + h - 9, c.src, 1, GREY);
  drawTextR(cx + w - 6, cy + h - 9, c.tag, 1, tagColor(c.tag));
}

function build() {
  fill(PAPER);
  // masthead
  rect(0, 0, W, 96, NAVY);
  drawText(16, 10, 'THE WORLD TODAY', 2, GOLD);
  drawText(16, 30, 'THURSDAY 3 DECEMBER 2026', 4, WHITE);
  drawTextR(1008, 12, '29 SOURCED STORIES · 13 DRAWN SCENES · 16 IN BRIEF', 1, GOLD);
  drawTextR(1008, 24, 'ALL TIMES UTC', 1, GOLD);
  hline(16, 1008, 64, GOLD, 2);
  drawText(16, 74, 'KYIV SHOPPING MALL HIT BY RUSSIAN DRONE · NOVEMBER BREACHES 2°C WARMING MARK · INDIA BACKS 850-SEAT HOUSE · EUROPA CLIPPER FLIES PAST EARTH', 1, WHITE);
  // numbers strip
  hline(8, 1016, 96, RED, 2);
  const cellW = 168;
  STRIP.forEach(([num, cap], i) => {
    const x0 = 8 + i * cellW;
    if (i > 0) vline(x0, 100, 156, MGREY, 1);
    const ns = textW(num, 4) <= cellW - 8 ? 4 : 3;
    drawTextC(x0, ns === 4 ? 104 : 107, cellW, num, ns, RED_DK);
    drawPara(x0 + 6, 136, cap, 1, GREY, cellW - 12, 9, 2);
  });
  hline(8, 1016, 160, INK, 1);
  // top row: 3 big cards
  drawBigCard(10, 164, 330, 268, TOP[0]);
  drawBigCard(346, 164, 332, 268, TOP[1]);
  drawBigCard(684, 164, 330, 268, TOP[2]);
  // middle rows: 10 small cards, 2 x 5
  MID.forEach((c, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    drawSmallCard(10 + col * 202, 438 + row * 134, 196, 128, c);
  });
  // bottom section headers
  drawText(10, 702, 'THE DAY ON THE MAP', 1, INK);
  drawTextR(346, 702, 'PINS 1-13', 1, GREY);
  drawText(356, 702, 'ALSO ON THURSDAY 3 DECEMBER', 1, INK);
  drawTextR(1014, 702, '16 MORE STORIES · ALL SOURCED', 1, GREY);
  drawMap();
  ALSO.forEach((a, i) => {
    const col = i < 8 ? 0 : 1, row = i % 8;
    const ax = 356 + col * 334, ay = 716 + row * 33;
    drawText(ax, ay, `${a.n} · ${a.label}`, 1, RED);
    drawTextR(ax + 324, ay, a.src, 1, GREY);
    drawText(ax, ay + 10, a.text, 1, INK);
    hline(ax, ax + 324, ay + 24, LGREY, 1);
  });
  // footer
  hline(10, 1014, 986, INK, 1);
  rect(10, 990, 132, 12, RED);
  drawText(14, 993, 'EXCLUDED – NOT 3 DEC', 1, WHITE);
  drawText(148, 993, '2 DEC: KYIV EMBASSY BLAST, 24 KILLED IN WED ATTACKS; MAURITANIA BOAT CAPSIZE; DR CONGO REBEL ADVANCE', 1, INK);
  drawText(10, 1002, '2 DEC: BHP/LUNDIN MINE APPROVAL; UAE QUITS SUDAN QUAD · 1 DEC: BUFFETT DIES; MICHAEL CAINE DIES; KIM ARRIVES BEIJING', 1, INK);
  drawText(10, 1011, '1 DEC: ESTONIA BORDER CLOSURE; FRANCE POVERTY REPORT · OCT: CHINA SPACE-WEAPON TEST · ALL 29 STORIES OCCURRED OR BROKE ON THU 3 DEC 2026 (ANY TIME ZONE).', 1, INK);
  drawText(10, 1020, 'ILLUSTRATIONS ARE DRAWN EDITORIAL ARTWORK. CONFIRMED 2+ OUTLETS · OFFICIAL AGENCY/DATA · REPORTED AID/LOCAL TALLY.', 1, INK);
}

// ---- main: render + write + own size gate ----
build();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
const ok = png.length <= 1048576;
console.log(`entry.png: ${png.length} bytes, 1024x1024, ${ok ? 'WITHIN' : 'OVER'} 1 MiB cap`);
if (!ok) { console.error('picture cap: entry.png over 1 MiB'); process.exit(1); }
