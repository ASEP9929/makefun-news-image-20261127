// news-image-20261127 — one image summing up Friday 27 November 2026.
// Node 22 stdlib only, no network. Draws a 1024x1024 newspaper front page
// (masthead + six story panels) and writes a deterministic PNG to
// $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------- tiny 5x7 bitmap font (uppercase, digits, punctuation) ----------
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
};

// ---------- canvas ----------
const W = 1024;
const H = 1024;
const px = Buffer.alloc(W * H * 3, 255); // RGB, start white

type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [24, 28, 38];
const NAVY: RGB = [18, 38, 74];
const NAVY2: RGB = [28, 58, 108];
const RED: RGB = [178, 34, 34];
const GOLD: RGB = [212, 160, 32];
const TEAL: RGB = [14, 110, 110];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [90, 96, 108];
const LIGHT: RGB = [232, 226, 214];

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) setPx(i, j, c);
}
function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let j = 0; j < t; j++) for (let i = x0; i <= x1; i++) setPx(i, y + j, c);
}
function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let i = 0; i < t; i++) for (let j = y0; j <= y1; j++) setPx(x + i, j, c);
}
// Bresenham line
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) setPx(x + a, y + b, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPx(cx + x, cy + y, c);
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) setPx(x, y, c);
    }
}

// ---------- text ----------
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawChar(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const g = GLYPHS[ch] ?? GLYPHS["?"];
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (g[r][col] === "1") rect(x + col * scale, y + r * scale, scale, scale, c);
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): number {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(x + i * 6 * scale, y, up[i], scale, c);
  return textWidth(up, scale);
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.toUpperCase().split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length <= maxChars) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, s: string, scale: number, c: RGB, maxChars: number, lh: number): number {
  const lines = wrap(s, maxChars);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, scale, c));
  return y + lines.length * lh;
}

// ---------- PNG encode (deterministic: no ancillary chunks) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- page ----------
rect(0, 0, W, H, PAPER);

// Masthead
rect(0, 0, W, 132, NAVY);
rect(0, 126, W, 6, GOLD);
drawText(24, 26, "THE WORLD IN ONE DAY", 6, WHITE);
drawText(24, 78, "FRIDAY 27 NOVEMBER 2026", 4, GOLD);
drawText(630, 86, "SIX STORIES THAT DEFINED THE DAY", 2, WHITE);

// Panels: 2 cols x 3 rows
const M = 16, G = 12;
const PW = (W - 2 * M - G) / 2; // 490
const PH = 278;
const TOP = 148;
interface Story {
  kicker: string; accent: RGB; headline: string; body: string;
  icon: (x: number, y: number, w: number, h: number) => void;
}
const stories: Story[] = [
  {
    kicker: "UKRAINE  -  WAR IN EUROPE", accent: RED,
    headline: "UKRAINE WARNS OF NEW GRID STRIKES",
    body: "EU SPLIT OVER 45BN LOAN. US OKAYS $621.9M AID. IAEA SEEKS CEASEFIRE.",
    icon: (x, y, w, h) => {
      // gold lightning bolt on a navy disc
      const cx = x + w / 2, cy = y + h / 2;
      circle(cx, cy, 30, NAVY);
      tri(cx + 6, cy - 26, cx - 12, cy + 2, cx + 2, cy + 2, GOLD);
      tri(cx - 2, cy - 2, cx + 14, cy + 26, cx - 2, cy + 26, GOLD);
    },
  },
  {
    kicker: "USA  -  THANKSGIVING", accent: NAVY2,
    headline: "MACY'S PARADE POSTPONED",
    body: "A 100-YEAR FIRST. 56 MPH GUSTS. PARADE MOVES TO SAT 28 NOV.",
    icon: (x, y, w, h) => {
      // storm cloud + red parade balloon
      const cx = x + w / 2;
      circle(cx - 72, y + 30, 17, GREY);
      circle(cx - 46, y + 22, 20, GREY);
      circle(cx - 20, y + 30, 16, GREY);
      rect(cx - 84, y + 30, 76, 14, GREY);
      line(cx - 74, y + 48, cx - 77, y + 60, NAVY2, 3);
      line(cx - 52, y + 48, cx - 49, y + 60, NAVY2, 3);
      line(cx - 30, y + 48, cx - 33, y + 60, NAVY2, 3);
      circle(cx + 52, y + 26, 19, RED);
      tri(cx + 52, y + 43, cx + 44, y + 54, cx + 60, y + 54, RED);
      line(cx + 52, y + 54, cx + 42, y + h - 4, INK, 2);
    },
  },
  {
    kicker: "ECONOMY  -  BLACK FRIDAY", accent: TEAL,
    headline: "BLACK FRIDAY: BIGGER DISCOUNTS",
    body: "NOVEMBER DEALS DEEPER THAN LAST YEAR AS SHOPPERS HUNT BARGAINS.",
    icon: (x, y, w, h) => {
      // shopping bag + price tag
      const cx = x + w / 2;
      rect(cx - 46, y + 22, 84, 40, TEAL);
      line(cx - 28, y + 22, cx - 28, y + 10, INK, 4);
      line(cx + 16, y + 22, cx + 16, y + 10, INK, 4);
      hline(cx - 28, cx + 16, y + 10, INK, 4);
      drawText(cx - 30, y + 32, "%", 4, WHITE);
      rect(cx + 58, y + 6, 56, 26, GOLD);
      circle(cx + 64, y + 19, 4, PAPER);
      line(cx + 58, y + 6, cx + 48, y + 16, INK, 3);
    },
  },
  {
    kicker: "EGYPT  -  CAIRO", accent: RED,
    headline: "FUEL TRUCK BLAST KILLS 32 IN CAIRO",
    body: "TRUCK OVERTURNS AND EXPLODES IN THE EGYPTIAN CAPITAL.",
    icon: (x, y, w, h) => {
      // flame over a truck
      const cx = x + w / 2;
      tri(cx - 92, y + 4, cx - 112, y + 44, cx - 72, y + 44, [232, 96, 32]);
      tri(cx - 92, y + 18, cx - 104, y + 44, cx - 80, y + 44, GOLD);
      rect(cx - 30, y + 40, 118, 20, INK);
      rect(cx + 88, y + 32, 34, 28, INK);
      circle(cx - 8, y + h - 4, 8, INK);
      circle(cx + 56, y + h - 4, 8, INK);
      circle(cx + 102, y + h - 4, 8, INK);
    },
  },
  {
    kicker: "INDONESIA  -  DISASTER", accent: TEAL,
    headline: "FLOOD HITS ILLEGAL GOLD MINE",
    body: "14 DEAD, 12 MISSING AFTER FLOOD SWAMPS THE SITE.",
    icon: (x, y, w, h) => {
      // mountains + flood waves
      const cx = x + w / 2;
      tri(cx - 130, y + 54, cx - 70, y + 6, cx - 10, y + 54, NAVY2);
      tri(cx - 40, y + 54, cx + 20, y + 14, cx + 80, y + 54, GREY);
      tri(cx - 76, y + 16, cx - 70, y + 6, cx - 64, y + 16, WHITE);
      for (let i = 0; i < 3; i++) {
        hline(cx - 130 + i * 6, cx + 130 - i * 6, y + 57 + i * 5, NAVY2, 3);
      }
    },
  },
  {
    kicker: "NORTH KOREA  -  NUCLEAR", accent: NAVY2,
    headline: "KIM VOWS TO EXPAND NUCLEAR ARSENAL",
    body: "NORTH KOREA'S LEADER PLEDGES A BIGGER NUCLEAR CAPABILITY.",
    icon: (x, y, w, h) => {
      // rocket + flame
      const cx = x + w / 2;
      tri(cx, y + 2, cx - 16, y + 28, cx + 16, y + 28, INK);
      rect(cx - 12, y + 28, 24, 22, GREY);
      tri(cx - 12, y + 40, cx - 26, y + 54, cx - 12, y + 54, RED);
      tri(cx + 12, y + 40, cx + 26, y + 54, cx + 12, y + 54, RED);
      tri(cx, y + 50, cx - 7, y + 62, cx + 7, y + 62, GOLD);
      circle(cx, y + 20, 4, PAPER);
    },
  },
];

stories.forEach((s, idx) => {
  const col = idx % 2, row = Math.floor(idx / 2);
  const x = M + col * (PW + G);
  const y = TOP + row * (PH + G);
  rect(x, y, PW, PH, WHITE);
  rect(x, y, PW, 5, s.accent);
  // kicker
  drawText(x + 18, y + 18, s.kicker, 3, s.accent);
  hline(x + 18, x + PW - 18, y + 46, LIGHT, 2);
  // icon band (64 tall)
  s.icon(x + 18, y + 54, PW - 36, 64);
  hline(x + 18, x + PW - 18, y + 124, LIGHT, 2);
  // headline (scale 4, max 18 chars/line) + body (scale 3, max 24 chars/line)
  const headLines = wrap(s.headline, 18);
  headLines.forEach((ln, i) => drawText(x + 18, y + 136 + i * 32, ln, 4, INK));
  const bodyY = y + 136 + headLines.length * 32 + 6;
  drawPara(x + 18, bodyY, s.body, 3, GREY, 24, 23);
});

// ---------- write ----------
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());
