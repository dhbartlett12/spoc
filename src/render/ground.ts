/** Continuous ground: terrain blended across hex borders, cached per chunk. */

import { DIRS, HEX_SIZE, hexToPixel, pixelToHex } from "../game/hex";
import { at, isWater } from "../game/model";
import type { Game, Player, Tile } from "../game/types";

interface Cam {
  x: number;
  y: number;
  z: number;
}

const SCALE = 0.8;
const CHUNK = 8;
const OVERLAP = 4;
const textures = new Map<string, { data: Uint8ClampedArray; w: number; h: number }>();

interface ChunkArt {
  canvas: HTMLCanvasElement;
  minX: number;
  minY: number;
}

const chunks = new Map<string, ChunkArt>();

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function noise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash(x0 * 19.1 + y0 * 47.7);
  const n10 = hash((x0 + 1) * 19.1 + y0 * 47.7);
  const n01 = hash(x0 * 19.1 + (y0 + 1) * 47.7);
  const n11 = hash((x0 + 1) * 19.1 + (y0 + 1) * 47.7);
  return n00 + (n10 - n00) * sx + (n01 - n00) * sy + (n00 - n10 - n01 + n11) * sx * sy;
}

function fbm(x: number, y: number): number {
  return noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;
}

function groundKind(t: Tile): string {
  if (t.terrain === "lake") return "lake";
  if (t.terrain === "ocean") return "ocean";
  if (t.terrain === "coast") return "coast";
  if (t.elev === "mountain" || t.feature === "ice") return "mountain";
  if (t.feature === "marsh") return "marsh";
  if (t.feature === "jungle") return "jungle";
  if (t.feature === "forest") return "forestfloor";
  if (t.elev === "hill") return t.terrain === "desert" ? "desert" : t.terrain === "tundra" || t.terrain === "snow" ? "tundra" : "hill";
  return t.terrain;
}

function paintTexture(kind: string, variant: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const base: Record<string, string> = {
    grassland: "#4f9a32",
    plains: "#d2b15a",
    desert: "#e4cc86",
    tundra: "#8f9d86",
    snow: "#eef4f7",
    coast: "#3aa0c4",
    ocean: "#164872",
    lake: "#2f86b0",
    forestfloor: "#2a5424",
    jungle: "#1b4a28",
    hill: "#7ea03e",
    mountain: "#8a8174",
    marsh: "#3a5534",
    fog: "#141c16",
  };
  ctx.fillStyle = base[kind] ?? "#6aa344";
  ctx.fillRect(0, 0, 128, 128);
  const img = ctx.getImageData(0, 0, 128, 128);
  const d = img.data;
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const n = fbm(x * 0.07 + variant * 3.1, y * 0.07 + variant * 1.7);
      const n2 = fbm(x * 0.18 + 8, y * 0.18 + variant);
      const i = (y * 128 + x) * 4;
      let lift = (n - 0.5) * (10 + variant * 3);
      if (variant === 1) lift += Math.sin(x * 0.11 + y * 0.04) * 3;
      if (variant === 2) lift += (n2 - 0.5) * 6;
      if (variant === 3) lift -= n > 0.62 ? 4 : 0;
      if (kind === "desert") lift = (n - 0.45) * 22 + Math.sin(y * 0.22 + n2 * 4) * 8;
      if (kind === "ocean" || kind === "coast" || kind === "lake") lift = (n - 0.5) * 16 + Math.sin(x * 0.2 + y * 0.05) * 6;
      if (kind === "snow") lift = (n - 0.5) * 10;
      if (kind === "mountain") lift = (n2 - 0.5) * 36;
      if (kind === "marsh") lift = (n - 0.5) * 18 - (n2 > 0.62 ? 12 : 0);
      if (kind === "coast") lift += 18;
      if (kind === "ocean") lift -= 8;
      d[i] = Math.max(0, Math.min(255, d[i] + lift));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + lift * 0.92));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + lift * 0.7));
      if (kind === "grassland" && n2 > 0.72) {
        d[i] -= 10;
        d[i + 1] += 8;
      }
      if (kind === "plains" && n2 > 0.78) {
        d[i] += 12;
        d[i + 1] += 6;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  if (kind === "grassland" || kind === "hill") {
    ctx.strokeStyle = kind === "hill" ? "rgba(62, 92, 32, 0.4)" : "rgba(46, 92, 34, 0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 70; i++) {
      const x = hash(i * 3 + variant * 11) * 128;
      const y = hash(i * 7 + variant * 5) * 128;
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x + (i % 2 ? 1 : -1), y);
      ctx.stroke();
    }
  }
  if (kind === "forestfloor" || kind === "jungle") {
    const dark = kind === "jungle" ? "#123820" : "#1c3e1a";
    const mid = kind === "jungle" ? "#2f7a3a" : "#3d6e30";
    const lit = kind === "jungle" ? "#4c9a48" : "#5a8a3c";
    for (let i = 0; i < 220; i++) {
      const x = hash(i * 5 + variant * 17) * 128;
      const y = hash(i * 9 + variant * 3) * 128;
      const rad = 1.4 + hash(i + variant) * 1.6;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(x + 0.6, y + 0.7, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hash(i * 2 + variant) > 0.45 ? lit : mid;
      ctx.beginPath();
      ctx.arc(x, y, rad * 0.82, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === "hill") {
    for (let i = 0; i < 18; i++) {
      const x = 8 + hash(i + variant * 4) * 112;
      const y = 10 + hash(i * 3 + variant) * 108;
      ctx.fillStyle = "rgba(48, 70, 24, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 2, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(186, 206, 96, 0.45)";
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 2.6, -0.2, Math.PI, 0);
      ctx.fill();
    }
  }
  if (kind === "plains") {
    ctx.strokeStyle = "rgba(120, 86, 36, 0.4)";
    for (let i = 0; i < 36; i++) {
      const x = hash(i + variant * 4) * 128;
      const y = hash(i * 5 + variant) * 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 3, y - 2);
      ctx.stroke();
    }
  }
  if (kind === "tundra" || kind === "snow") {
    ctx.fillStyle = kind === "snow" ? "rgba(255,255,255,0.35)" : "rgba(120, 132, 96, 0.45)";
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.arc(hash(i + variant) * 128, hash(i * 2 + 3) * 128, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (kind === "ocean" || kind === "coast" || kind === "lake") {
    ctx.strokeStyle = "rgba(210, 232, 240, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 28; i++) {
      const x = hash(i + variant * 6) * 128;
      const y = hash(i * 4 + variant) * 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y + 0.4);
      ctx.stroke();
    }
  }
  if (kind === "desert") {
    for (let i = 0; i < 26; i++) {
      const x = hash(i * 2 + variant) * 128;
      const y = hash(i * 6 + variant * 3) * 128;
      ctx.fillStyle = "rgba(168, 124, 62, 0.55)";
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x + 5, y);
      ctx.lineTo(x + 10, y + 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(236, 214, 150, 0.7)";
      ctx.beginPath();
      ctx.moveTo(x + 1, y + 2.4);
      ctx.lineTo(x + 5, y + 0.4);
      ctx.lineTo(x + 7, y + 2.4);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (kind === "marsh") {
    ctx.strokeStyle = "rgba(36, 64, 32, 0.45)";
    for (let i = 0; i < 28; i++) {
      const x = hash(i + variant * 9) * 128;
      const y = hash(i * 3 + variant) * 128;
      ctx.beginPath();
      ctx.moveTo(x, y + 7);
      ctx.lineTo(x + 1, y);
      ctx.stroke();
    }
  }
  return c;
}

function tex(kind: string, variant: number) {
  const key = `${kind}:${variant}`;
  const hit = textures.get(key);
  if (hit) return hit;
  const c = paintTexture(kind, variant);
  const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  const packed = { data, w: c.width, h: c.height };
  textures.set(key, packed);
  return packed;
}

interface Prep {
  q: number;
  r: number;
  cx: number;
  cy: number;
  vis: number;
  water: boolean;
  kind: string;
  variant: number;
  rotc: number;
  rots: number;
  ox: number;
  oy: number;
  elev: Tile["elev"];
  shade: number;
}

function prepTile(t: Tile, you: Player): Prep {
  const vis = you.vis[t.i] ?? 0;
  const rot = hash(t.q * 13 + t.r * 7) * Math.PI * 2;
  const c = hexToPixel(t.q, t.r);
  const forest = t.feature === "forest" || t.feature === "jungle";
  return {
    q: t.q,
    r: t.r,
    cx: c.x,
    cy: c.y,
    vis,
    water: isWater(t),
    kind: vis === 0 ? "fog" : groundKind(t),
    variant: (t.q * 3 + t.r * 5) & 3,
    rotc: Math.cos(rot),
    rots: Math.sin(rot),
    ox: hash(t.q * 5 + t.r) * 40,
    oy: hash(t.r * 9 + t.q) * 40,
    elev: t.elev,
    shade: (vis === 1 ? 0.64 : 1) * (forest ? 0.9 : 1),
  };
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

function paintView(g: Game, you: Player, minX: number, minY: number, worldW: number, worldH: number): HTMLCanvasElement {
  const w = Math.max(1, Math.ceil(worldW * SCALE));
  const h = Math.max(1, Math.ceil(worldH * SCALE));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const out = img.data;
  const reach = HEX_SIZE * 1.18;
  const prepared = new Map<number, Prep>();
  const edgeN = new Float32Array(w * h);
  for (let py = 0; py < h; py++) {
    const wy = minY + (py + 0.5) / SCALE;
    for (let px = 0; px < w; px++) edgeN[py * w + px] = noise((minX + (px + 0.5) / SCALE) * 0.06, wy * 0.06);
  }
  const lookup = (q: number, r: number): Prep | null => {
    const key = (q + 512) * 1024 + (r + 512);
    const hit = prepared.get(key);
    if (hit) return hit;
    const t = at(g, q, r);
    if (!t) return null;
    const prep = prepTile(t, you);
    prepared.set(key, prep);
    return prep;
  };
  for (let py = 0; py < h; py++) {
    const wy = minY + (py + 0.5) / SCALE;
    for (let px = 0; px < w; px++) {
      const wx = minX + (px + 0.5) / SCALE;
      const home = pixelToHex(wx, wy, HEX_SIZE);
      const nEdge = edgeN[py * w + px];
      let wr = 0;
      let wg = 0;
      let wb = 0;
      let ws = 0;
      let waterW = 0;
      let landW = 0;
      for (let k = -1; k < 6; k++) {
        const q = k < 0 ? home.q : home.q + DIRS[k][0];
        const r = k < 0 ? home.r : home.r + DIRS[k][1];
        const tile = lookup(q, r);
        if (!tile) continue;
        const dist = Math.hypot(wx - tile.cx, wy - tile.cy) + (nEdge - 0.5) * HEX_SIZE * 0.48;
        let wgt = 1 - dist / reach;
        if (wgt <= 0) continue;
        wgt = wgt * wgt * (3 - 2 * wgt);
        let cr = 20;
        let cg = 28;
        let cb = 22;
        if (tile.vis > 0) {
          const packed = tex(tile.kind, tile.variant);
          const sx = wx * 0.085 + tile.ox;
          const sy = wy * 0.085 + tile.oy;
          let u = (sx * tile.rotc - sy * tile.rots) % packed.w;
          let v = (sx * tile.rots + sy * tile.rotc) % packed.h;
          if (u < 0) u += packed.w;
          if (v < 0) v += packed.h;
          const i = ((v | 0) * packed.w + (u | 0)) * 4;
          cr = packed.data[i] * tile.shade;
          cg = packed.data[i + 1] * tile.shade;
          cb = packed.data[i + 2] * tile.shade;
          if (tile.elev === "hill" || tile.elev === "mountain") {
            const lx = (wx - tile.cx) / HEX_SIZE;
            const ly = (wy - tile.cy) / HEX_SIZE;
            const light = -lx * 0.42 - ly * 0.62;
            const amt = tile.elev === "mountain" ? 34 : 18;
            cr += light * amt;
            cg += light * amt * 0.92;
            cb += light * amt * 0.78;
            if (tile.elev === "mountain") {
              cr = cr * 0.72 + 118;
              cg = cg * 0.72 + 112;
              cb = cb * 0.7 + 104;
            }
          }
        }
        wr += cr * wgt;
        wg += cg * wgt;
        wb += cb * wgt;
        ws += wgt;
        if (tile.vis > 0 && tile.water) waterW += wgt;
        else if (tile.vis > 0) landW += wgt;
      }
      const o = (py * w + px) * 4;
      if (ws <= 0) {
        out[o] = 14;
        out[o + 1] = 20;
        out[o + 2] = 16;
        out[o + 3] = 255;
        continue;
      }
      let rr = wr / ws;
      let gg = wg / ws;
      let bb = wb / ws;
      if (waterW > 0.05 && landW > 0.05) {
        const foam = Math.max(0, 1 - Math.abs(waterW - landW) * 1.7);
        rr = rr * (1 - foam * 0.4) + 232 * foam * 0.4;
        gg = gg * (1 - foam * 0.36) + 236 * foam * 0.36;
        bb = bb * (1 - foam * 0.26) + 220 * foam * 0.26;
        if (landW >= waterW) {
          rr = rr * 0.8 + 214 * 0.2;
          gg = gg * 0.82 + 190 * 0.18;
          bb = bb * 0.88 + 132 * 0.12;
        }
      }
      out[o] = rr;
      out[o + 1] = gg;
      out[o + 2] = bb;
      out[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function paintChunkGround(g: Game, you: Player, cq: number, cr: number): ChunkArt {
  const rect = chunkRect(cq, cr);
  const canvas = paintView(g, you, rect.minX, rect.minY, rect.maxX - rect.minX, rect.maxY - rect.minY);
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
  const cq0 = Math.floor((minQ - 1) / CHUNK);
  const cq1 = Math.floor((maxQ + 1) / CHUNK);
  const cr0 = Math.floor((minR - 1) / CHUNK);
  const cr1 = Math.floor((maxR + 1) / CHUNK);
  ctx.imageSmoothingEnabled = false;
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
      ctx.drawImage(art.canvas, x, y, art.canvas.width / SCALE * cam.z, art.canvas.height / SCALE * cam.z);
    }
  }
  if (chunks.size > 80) {
    for (const key of chunks.keys()) {
      if (!live.has(key)) chunks.delete(key);
      if (chunks.size <= 64) break;
    }
  }
}

export function clearGround() {
  chunks.clear();
}
