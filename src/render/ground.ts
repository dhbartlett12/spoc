/** Continuous ground: cached terrain patterns and cheap edge strokes. */

import { DIRS, HEX_SIZE, hexToPixel, pixelToHex } from "../game/hex";
import { at, isWater } from "../game/model";
import type { Game, Player, Tile } from "../game/types";

interface Cam {
  x: number;
  y: number;
  z: number;
}

const SCALE = 2;
const CHUNK = 8;
const OVERLAP = 6;

const BASE: Record<string, string> = {
  grassland: "#4f9a32",
  plains: "#d2b15a",
  desert: "#e4cc86",
  tundra: "#8f9d86",
  snow: "#eef4f7",
  coast: "#4aa8c8",
  ocean: "#164872",
  lake: "#2f86b0",
  forestfloor: "#2f6230",
  jungle: "#1f5530",
  hill: "#7ea03e",
  mountain: "#8a8174",
  marsh: "#3f5c38",
  fog: "#cbb892",
};

const patternCanvases = new Map<string, HTMLCanvasElement>();

interface ChunkArt {
  canvas: HTMLCanvasElement;
  minX: number;
  minY: number;
}

const chunks = new Map<string, ChunkArt>();

let worstChunkMs = 0;
let lastChunkMs = 0;
let chunksPainted = 0;

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function groundKind(t: Tile): string {
  if (t.terrain === "lake") return "lake";
  if (t.terrain === "ocean") return "ocean";
  if (t.terrain === "coast") return "coast";
  if (t.feature === "ice") return "snow";
  if (t.feature === "marsh") return "marsh";
  if (t.feature === "jungle") return "jungle";
  if (t.feature === "forest") return "forestfloor";
  if (t.elev === "hill") return t.terrain === "grassland" ? "grassland" : t.terrain;
  return t.terrain;
}

function paintTexture(kind: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = BASE[kind] ?? "#6aa344";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < 10; i++) {
    ctx.fillRect(hash(i + kind.length) * 64, hash(i * 3 + 2) * 64, 3, 2);
  }
  if (kind === "fog") {
    ctx.fillStyle = "rgba(236, 226, 204, 0.28)";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(hash(i + 2) * 64, hash(i * 3 + 4) * 64, 12, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === "desert") {
    ctx.strokeStyle = "rgba(168, 124, 62, 0.18)";
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.quadraticCurveTo(32, 14, 64, 22);
    ctx.stroke();
  }
  return c;
}

function patternFor(ctx: CanvasRenderingContext2D, kind: string): CanvasPattern | string {
  let canvas = patternCanvases.get(kind);
  if (!canvas) {
    canvas = paintTexture(kind);
    patternCanvases.set(kind, canvas);
  }
  return ctx.createPattern(canvas, "repeat") ?? (BASE[kind] ?? "#6aa344");
}

function hexPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const px = x + r * Math.cos(a);
    const py = y + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function chunkVis(g: Game, you: Player, cq: number, cr: number): string {
  const q0 = cq * CHUNK;
  const r0 = cr * CHUNK;
  let s = "";
  for (let r = r0 - 2; r <= r0 + CHUNK + 1; r++) {
    for (let q = q0 - 2; q <= q0 + CHUNK + 1; q++) {
      const t = at(g, q, r);
      s += t ? String(you.vis[t.i] ?? 0) : "x";
    }
  }
  return s;
}

function chunkRect(cq: number, cr: number) {
  const q0 = cq * CHUNK;
  const r0 = cr * CHUNK;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let r = r0; r < r0 + CHUNK; r++) {
    for (let q = q0; q < q0 + CHUNK; q++) {
      const p = hexToPixel(q, r);
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }
  const hx = HEX_SIZE * Math.sqrt(3) * 0.5 + OVERLAP;
  const hy = HEX_SIZE + OVERLAP;
  return { minX: minX - hx, minY: minY - hy, maxX: maxX + hx, maxY: maxY + hy };
}

function shadeColor(hex: string, shade: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * shade);
  const g = Math.round(((n >> 8) & 255) * shade);
  const b = Math.round((n & 255) * shade);
  return `rgb(${r},${g},${b})`;
}

function paintChunkGround(g: Game, you: Player, cq: number, cr: number): ChunkArt {
  const t0 = performance.now();
  const rect = chunkRect(cq, cr);
  const worldW = rect.maxX - rect.minX;
  const worldH = rect.maxY - rect.minY;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(worldW * SCALE));
  canvas.height = Math.max(1, Math.ceil(worldH * SCALE));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.fillStyle = BASE.fog;
  ctx.fillRect(0, 0, worldW, worldH);

  const q0 = cq * CHUNK;
  const r0 = cr * CHUNK;
  const tiles: Tile[] = [];
  for (let r = r0 - 1; r <= r0 + CHUNK; r++) {
    for (let q = q0 - 1; q <= q0 + CHUNK; q++) {
      const t = at(g, q, r);
      if (t) tiles.push(t);
    }
  }

  const radius = HEX_SIZE + 1.2;
  for (const t of tiles) {
    const vis = you.vis[t.i] ?? 0;
    const kind = vis === 0 ? "fog" : groundKind(t);
    const p = hexToPixel(t.q, t.r);
    const x = p.x - rect.minX;
    const y = p.y - rect.minY;
    ctx.save();
    hexPath(ctx, x, y, vis === 0 ? radius + 3 : radius + 1.5);
    ctx.clip();
    ctx.fillStyle = patternFor(ctx, kind);
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    if (vis === 1) {
      ctx.fillStyle = "rgba(20, 16, 12, 0.28)";
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const t of tiles) {
    const vis = you.vis[t.i] ?? 0;
    const kind = vis === 0 ? "fog" : groundKind(t);
    const p = hexToPixel(t.q, t.r);
    const x = p.x - rect.minX;
    const y = p.y - rect.minY;
    for (let i = 0; i < 6; i++) {
      const n = at(g, t.q + DIRS[i][0], t.r + DIRS[i][1]);
      if (!n || n.i < t.i) continue;
      const nVis = you.vis[n.i] ?? 0;
      const nKind = nVis === 0 ? "fog" : groundKind(n);
      if (nKind === kind && nVis === vis) continue;
      const a0 = (Math.PI / 180) * (60 * i - 30);
      const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
      const x0 = x + HEX_SIZE * Math.cos(a0);
      const y0 = y + HEX_SIZE * Math.sin(a0);
      const x1 = x + HEX_SIZE * Math.cos(a1);
      const y1 = y + HEX_SIZE * Math.sin(a1);
      const bend = ((t.i + i) % 2 === 0 ? 1 : -1) * HEX_SIZE * 0.12;
      const cx = (x0 + x1) / 2 + bend * 0.15;
      const cy = (y0 + y1) / 2 - bend;
      const water = (vis > 0 && isWater(t)) || (nVis > 0 && isWater(n));
      const fogEdge = vis === 0 || nVis === 0;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      if (fogEdge) {
        ctx.strokeStyle = "rgba(214, 198, 164, 0.85)";
        ctx.lineWidth = HEX_SIZE * 0.28;
        ctx.stroke();
        ctx.strokeStyle = "rgba(236, 226, 204, 0.55)";
        ctx.lineWidth = HEX_SIZE * 0.12;
        ctx.stroke();
      } else if (water) {
        ctx.strokeStyle = "rgba(92, 176, 196, 0.7)";
        ctx.lineWidth = HEX_SIZE * 0.16;
        ctx.stroke();
        ctx.strokeStyle = "rgba(236, 244, 236, 0.9)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.strokeStyle = shadeColor(BASE[nKind] ?? "#6aa344", 1);
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = HEX_SIZE * 0.14;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  lastChunkMs = performance.now() - t0;
  worstChunkMs = Math.max(worstChunkMs, lastChunkMs);
  chunksPainted += 1;
  return { canvas, minX: rect.minX, minY: rect.minY };
}

export function drawGround(ctx: CanvasRenderingContext2D, g: Game, cam: Cam, viewW: number, viewH: number, you: Player) {
  const left = cam.x - viewW / 2 / cam.z - HEX_SIZE * 2;
  const top = cam.y - viewH / 2 / cam.z - HEX_SIZE * 2;
  const right = cam.x + viewW / 2 / cam.z + HEX_SIZE * 2;
  const bottom = cam.y + viewH / 2 / cam.z + HEX_SIZE * 2;
  const corners = [pixelToHex(left, top), pixelToHex(right, top), pixelToHex(left, bottom), pixelToHex(right, bottom)];
  let minQ = Infinity;
  let maxQ = -Infinity;
  let minR = Infinity;
  let maxR = -Infinity;
  for (const c of corners) {
    minQ = Math.min(minQ, c.q);
    maxQ = Math.max(maxQ, c.q);
    minR = Math.min(minR, c.r);
    maxR = Math.max(maxR, c.r);
  }
  const cq0 = Math.floor((minQ - 2) / CHUNK);
  const cq1 = Math.floor((maxQ + 2) / CHUNK);
  const cr0 = Math.floor((minR - 2) / CHUNK);
  const cr1 = Math.floor((maxR + 2) / CHUNK);
  ctx.imageSmoothingEnabled = true;
  const live = new Set<string>();
  for (let cr = cr0; cr <= cr1; cr++) {
    for (let cq = cq0; cq <= cq1; cq++) {
      const key = `${g.seed}:${cq}:${cr}:${chunkVis(g, you, cq, cr)}`;
      live.add(key);
      let art = chunks.get(key);
      if (!art) {
        art = paintChunkGround(g, you, cq, cr);
        chunks.set(key, art);
      }
      const x = (art.minX - cam.x) * cam.z + viewW / 2;
      const y = (art.minY - cam.y) * cam.z + viewH / 2;
      ctx.drawImage(art.canvas, x, y, (art.canvas.width / SCALE) * cam.z, (art.canvas.height / SCALE) * cam.z);
    }
  }
  if (chunks.size > 96) {
    for (const key of chunks.keys()) {
      if (!live.has(key)) chunks.delete(key);
      if (chunks.size <= 72) break;
    }
  }
}

export function groundPerf() {
  return { worstChunkMs, lastChunkMs, chunksPainted };
}

export function resetGroundPerf() {
  worstChunkMs = 0;
  lastChunkMs = 0;
  chunksPainted = 0;
}

export function clearGround() {
  chunks.clear();
}
