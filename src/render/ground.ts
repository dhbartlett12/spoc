/** Continuous ground: warped tile samples, smooth coasts, and a soft fog edge. */

import { HEX_SIZE, hexToPixel, pixelToHex } from "../game/hex";
import { at, isWater } from "../game/model";
import type { Game, Player, Tile } from "../game/types";

interface Cam {
  x: number;
  y: number;
  z: number;
}

const SCALE = 2;
const CHUNK = 8;
const OVERLAP = 8;
const STEP = 2;

const RGB: Record<string, [number, number, number]> = {
  grassland: [78, 154, 52],
  plains: [176, 154, 72],
  desert: [236, 214, 150],
  tundra: [142, 156, 134],
  snow: [236, 242, 246],
  coast: [62, 158, 190],
  ocean: [22, 72, 114],
  lake: [46, 132, 174],
  forestfloor: [46, 98, 48],
  jungle: [32, 86, 48],
  hill: [126, 158, 62],
  mountain: [138, 128, 114],
  marsh: [62, 92, 56],
  fog: [186, 184, 174],
};

interface ChunkArt {
  canvas: HTMLCanvasElement;
  minX: number;
  minY: number;
}

const chunks = new Map<string, ChunkArt>();

interface ShoreBits {
  kind: Uint8Array;
  seen: Uint8Array;
  water: Uint8Array;
  land: Uint8Array;
  revealed: Uint8Array;
  fog: Uint8Array;
  distLand: Float32Array;
  distRevealed: Float32Array;
  distFog: Float32Array;
  sw: number;
  sh: number;
}

const shores = new Map<string, ShoreBits>();
const NAMES = Object.keys(RGB);
let sampleCanvas: HTMLCanvasElement | null = null;
let sampleImage: ImageData | null = null;

let worstChunkMs = 0;
let lastChunkMs = 0;
let chunksPainted = 0;

function hash(n: number): number {
  let x = Math.imul(n | 0, 374761393) + 668265263;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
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

function warp(wx: number, wy: number): { x: number; y: number } {
  return {
    x: wx + Math.sin(wy * 0.052) * 5.8 + Math.sin((wx + wy) * 0.03) * 2.4,
    y: wy + Math.cos(wx * 0.047) * 5.4 + Math.sin((wx - wy) * 0.026) * 2.1,
  };
}

function blurMask(seed: Uint8Array, sw: number, sh: number, passes: number): Float32Array {
  let cur = new Float32Array(seed.length);
  for (let i = 0; i < seed.length; i++) cur[i] = seed[i];
  const radius = 3;
  const tmp = new Float32Array(seed.length);
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < sh; y++) {
      const row = y * sw;
      for (let x = 0; x < sw; x++) {
        let sum = 0;
        let n = 0;
        const x0 = Math.max(0, x - radius);
        const x1 = Math.min(sw - 1, x + radius);
        for (let nx = x0; nx <= x1; nx++) {
          sum += cur[row + nx];
          n += 1;
        }
        tmp[row + x] = sum / Math.max(1, n);
      }
    }
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        let sum = 0;
        let n = 0;
        const y0 = Math.max(0, y - radius);
        const y1 = Math.min(sh - 1, y + radius);
        for (let ny = y0; ny <= y1; ny++) {
          sum += tmp[ny * sw + x];
          n += 1;
        }
        cur[y * sw + x] = sum / Math.max(1, n);
      }
    }
  }
  return cur;
}

function chamfer(seed: Uint8Array, sw: number, sh: number): Float32Array {
  const dist = new Float32Array(sw * sh);
  for (let i = 0; i < dist.length; i++) dist[i] = seed[i] ? 0 : 1e6;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - sw] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - sw - 1] + 1.414);
      if (x + 1 < sw && y > 0) d = Math.min(d, dist[i - sw + 1] + 1.414);
      dist[i] = d;
    }
  }
  for (let y = sh - 1; y >= 0; y--) {
    for (let x = sw - 1; x >= 0; x--) {
      const i = y * sw + x;
      let d = dist[i];
      if (x + 1 < sw) d = Math.min(d, dist[i + 1] + 1);
      if (y + 1 < sh) d = Math.min(d, dist[i + sw] + 1);
      if (x + 1 < sw && y + 1 < sh) d = Math.min(d, dist[i + sw + 1] + 1.414);
      if (x > 0 && y + 1 < sh) d = Math.min(d, dist[i + sw - 1] + 1.414);
      dist[i] = d;
    }
  }
  return dist;
}

function shoreBits(g: Game, you: Player, cq: number, cr: number, key: string): ShoreBits {
  const hit = shores.get(key);
  if (hit) return hit;
  const rect = chunkRect(cq, cr);
  const worldW = rect.maxX - rect.minX;
  const worldH = rect.maxY - rect.minY;
  const sw = Math.max(1, Math.ceil(worldW / STEP));
  const sh = Math.max(1, Math.ceil(worldH / STEP));
  const kind = new Uint8Array(sw * sh);
  const seen = new Uint8Array(sw * sh);
  const water = new Uint8Array(sw * sh);
  const land = new Uint8Array(sw * sh);
  const revealed = new Uint8Array(sw * sh);
  const fog = new Uint8Array(sw * sh);
  const names = Object.keys(RGB);
  const indexOf = new Map(names.map((name, i) => [name, i]));

  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      const wx = rect.minX + (sx + 0.5) * STEP;
      const wy = rect.minY + (sy + 0.5) * STEP;
      const bent = warp(wx, wy);
      const hex = pixelToHex(bent.x, bent.y);
      const tile = at(g, hex.q, hex.r);
      const i = sy * sw + sx;
      const vis = tile ? (you.vis[tile.i] ?? 0) : 0;
      if (!tile || vis === 0) {
        kind[i] = indexOf.get("fog") ?? 0;
        seen[i] = 0;
        fog[i] = 1;
        continue;
      }
      const name = groundKind(tile);
      kind[i] = indexOf.get(name) ?? 0;
      seen[i] = vis;
      revealed[i] = 1;
      if (isWater(tile)) water[i] = 1;
      else land[i] = 1;
    }
  }
  const softLand = blurMask(land, sw, sh, 3);
  for (let i = 0; i < kind.length; i++) {
    if (!seen[i]) continue;
    const landish = softLand[i] >= 0.46;
    if (landish === !!land[i]) continue;
    const sx = i % sw;
    const sy = (i / sw) | 0;
    let pick = -1;
    for (let rad = 1; rad <= 4 && pick < 0; rad++) {
      for (let oy = -rad; oy <= rad && pick < 0; oy++) {
        for (let ox = -rad; ox <= rad; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== rad) continue;
          const nx = sx + ox;
          const ny = sy + oy;
          if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
          const ni = ny * sw + nx;
          if (!seen[ni]) continue;
          if (landish && land[ni]) pick = ni;
          if (!landish && water[ni]) pick = ni;
          if (pick >= 0) break;
        }
      }
    }
    if (pick < 0) continue;
    kind[i] = kind[pick];
    land[i] = landish ? 1 : 0;
    water[i] = landish ? 0 : 1;
  }
  const bits = {
    kind, seen, water, land, revealed, fog, sw, sh,
    distLand: chamfer(land, sw, sh),
    distRevealed: chamfer(revealed, sw, sh),
    distFog: chamfer(fog, sw, sh),
  };
  shores.set(key, bits);
  if (shores.size > 96) {
    const first = shores.keys().next().value;
    if (first) shores.delete(first);
  }
  return bits;
}

function paintChunkGround(g: Game, you: Player, cq: number, cr: number, key: string): ChunkArt {
  const t0 = performance.now();
  const rect = chunkRect(cq, cr);
  const worldW = rect.maxX - rect.minX;
  const worldH = rect.maxY - rect.minY;
  const shore = shoreBits(g, you, cq, cr, key);
  const sw = shore.sw;
  const sh = shore.sh;
  const kind = shore.kind;
  const seen = shore.seen;
  const water = shore.water;
  const land = shore.land;
  const names = NAMES;
  const distLand = shore.distLand;
  const distRevealed = shore.distRevealed;
  const distFog = shore.distFog;

  if (!sampleCanvas) sampleCanvas = document.createElement("canvas");
  if (sampleCanvas.width !== sw || sampleCanvas.height !== sh) {
    sampleCanvas.width = sw;
    sampleCanvas.height = sh;
    sampleImage = null;
  }
  const sample = sampleCanvas;
  const sctx = sample.getContext("2d")!;
  if (!sampleImage || sampleImage.width !== sw || sampleImage.height !== sh) sampleImage = sctx.createImageData(sw, sh);
  const img = sampleImage;
  const pix = img.data;
  for (let sy = 0; sy < sh; sy++) {
    for (let sx = 0; sx < sw; sx++) {
      const i = sy * sw + sx;
      const wx = rect.minX + (sx + 0.5) * STEP;
      const wy = rect.minY + (sy + 0.5) * STEP;
      let rgb = RGB[names[kind[i]] ?? "fog"] ?? RGB.fog;
      if (seen[i] === 0) {
        const paper = hash(Math.floor(wx / 5) * 17 + Math.floor(wy / 5) * 31);
        const fiber = ((sx * 13 + sy * 7) & 15) === 0;
        const contour = ((sx + sy * 3) & 31) === 0;
        const edge = Math.max(0, 1 - distRevealed[i] / 8);
        const vignette = Math.min(8, Math.round(distRevealed[i] * 0.18));
        rgb = [186 + Math.round(paper * 8) - vignette, 182 + Math.round(paper * 6) - vignette, 170 + Math.round(paper * 4) - vignette];
        if (fiber) rgb = [rgb[0] - 6, rgb[1] - 5, rgb[2] - 4];
        if (contour) rgb = [rgb[0] - 8, rgb[1] - 10, rgb[2] - 12];
        if (edge > 0) rgb = [rgb[0] + Math.round(edge * 8), rgb[1] + Math.round(edge * 6), rgb[2] + Math.round(edge * 4)];
      } else if (water[i]) {
        const foam = distLand[i] <= 2.2;
        const shallow = distLand[i] <= 5.6;
        if (foam) rgb = [226, 240, 236];
        else if (shallow) rgb = names[kind[i]] === "ocean" ? [58, 132, 168] : [118, 196, 210];
      } else {
        const n = hash(sx * 19 + sy * 47 + kind[i] * 3);
        const d = Math.round((n - 0.5) * 8);
        rgb = [rgb[0] + d, rgb[1] + d, rgb[2] + d];
        let mixR = 0;
        let mixG = 0;
        let mixB = 0;
        let mixN = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (!ox && !oy) continue;
            const nx = sx + ox;
            const ny = sy + oy;
            if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
            const ni = ny * sw + nx;
            if (!seen[ni] || kind[ni] === kind[i] || water[ni]) continue;
            const other = RGB[names[kind[ni]] ?? "fog"] ?? RGB.fog;
            const wgt = 1 / (1 + Math.hypot(ox, oy));
            mixR += other[0] * wgt;
            mixG += other[1] * wgt;
            mixB += other[2] * wgt;
            mixN += wgt;
          }
        }
        if (mixN) {
          const t = Math.min(0.48, mixN * 0.16);
          rgb = [
            Math.round(rgb[0] * (1 - t) + (mixR / mixN) * t),
            Math.round(rgb[1] * (1 - t) + (mixG / mixN) * t),
            Math.round(rgb[2] * (1 - t) + (mixB / mixN) * t),
          ];
        }
        if (names[kind[i]] === "desert") {
          const dune = Math.sin(wx * 0.16 + Math.sin(wy * 0.05) * 2.2);
          if (dune > 0.78) rgb = [rgb[0] - 22, rgb[1] - 18, rgb[2] - 10];
          else if (dune > 0.7) rgb = [rgb[0] + 6, rgb[1] + 4, rgb[2] - 2];
        }
      }
      if (seen[i] > 0 && distFog[i] < 4) {
        const mixFog = (1 - distFog[i] / 4) * 0.35;
        rgb = [
          Math.round(rgb[0] * (1 - mixFog) + 214 * mixFog),
          Math.round(rgb[1] * (1 - mixFog) + 198 * mixFog),
          Math.round(rgb[2] * (1 - mixFog) + 160 * mixFog),
        ];
      }
      if (seen[i] === 1) rgb = [Math.round(rgb[0] * 0.78), Math.round(rgb[1] * 0.78), Math.round(rgb[2] * 0.76)];
      const o = i * 4;
      pix[o] = Math.max(0, Math.min(255, rgb[0]));
      pix[o + 1] = Math.max(0, Math.min(255, rgb[1]));
      pix[o + 2] = Math.max(0, Math.min(255, rgb[2]));
      pix[o + 3] = 255;
    }
  }
  sctx.putImageData(img, 0, 0);

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(worldW * SCALE));
  canvas.height = Math.max(1, Math.ceil(worldH * SCALE));
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(sample, 0, 0, canvas.width, canvas.height);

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
        art = paintChunkGround(g, you, cq, cr, key);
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
  shores.clear();
  sampleCanvas = null;
  sampleImage = null;
}
