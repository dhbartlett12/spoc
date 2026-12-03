import { CIV_BY, NATURALS, RESOURCES, TERRAIN, UNITS } from "../game/data";
import { tribeOf } from "../game/peoples";
import { DIRS, HEX_SIZE, hexToPixel, pixelToHex } from "../game/hex";
import { at, cityAt, human, isMil, isWater, neighborsOf, unitsAt } from "../game/model";
import type { Game, Player, Tile, Unit } from "../game/types";

export interface Cam {
  x: number;
  y: number;
  z: number;
}

export interface DrawOpts {
  hover: { q: number; r: number } | null;
  reach: Set<number>;
  attack: Set<number>;
  pulse: number;
}

const KEY = (q: number, r: number) => (q + 160) * 400 + (r + 160);

export function screenHex(cam: Cam, w: number, h: number, sx: number, sy: number) {
  const x = (sx - w / 2) / cam.z + cam.x;
  const y = (sy - h / 2) / cam.z + cam.y;
  return pixelToHex(x, y, HEX_SIZE);
}

export function centerOn(cam: Cam, q: number, r: number) {
  const p = hexToPixel(q, r);
  cam.x = p.x;
  cam.y = p.y;
}

function poly(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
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

function tone(hex: string, n: number) {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, c + n));
  const r = f((v >> 16) & 255);
  const g = f((v >> 8) & 255);
  const b = f(v & 255);
  return `rgb(${r},${g},${b})`;
}

const FILL: Record<string, string> = {
  grassland: "#6ea34a",
  plains: "#d2ae58",
  desert: "#e4cc86",
  tundra: "#c5cbb0",
  snow: "#e7eef2",
  coast: "#3f8fbe",
  ocean: "#1b4c74",
  lake: "#3a7eae",
};

export function drawMap(ctx: CanvasRenderingContext2D, g: Game, cam: Cam, opts: DrawOpts) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = "#121810";
  ctx.fillRect(0, 0, w, h);
  const you = human(g);
  const r = HEX_SIZE * cam.z * 0.98;
  for (const t of g.tiles) {
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue;
    const vis = you.vis[t.i] ?? 0;
    poly(ctx, x, y, r);
    if (vis === 0) {
      ctx.fillStyle = "#1a2118";
      ctx.fill();
      ctx.strokeStyle = "#2a3326";
      ctx.lineWidth = 1;
      ctx.stroke();
      continue;
    }
    const base = FILL[t.terrain] ?? "#888";
    const j = ((t.q * 13 + t.r * 7) % 5) - 2;
    ctx.fillStyle = t.elev === "hill" ? tone(base, -18) : tone(base, j * 4);
    ctx.fill();
    if (t.elev === "mountain") {
      ctx.fillStyle = "#8d93a0";
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.65);
      ctx.lineTo(x + r * 0.38, y + r * 0.15);
      ctx.lineTo(x - r * 0.08, y + r * 0.05);
      ctx.fill();
      ctx.fillStyle = "#f4f7fb";
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.65);
      ctx.lineTo(x + r * 0.16, y - r * 0.28);
      ctx.lineTo(x - r * 0.1, y - r * 0.3);
      ctx.fill();
    }
    if (vis === 2 && isWater(t)) {
      ctx.strokeStyle = `rgba(255,255,255,${0.15 + 0.1 * Math.sin(opts.pulse + t.i)})`;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.35, y);
      ctx.quadraticCurveTo(x, y - 3, x + r * 0.35, y + 1);
      ctx.stroke();
    }
    if (t.feature === "forest" || t.feature === "jungle") {
      ctx.fillStyle = t.feature === "jungle" ? "#1d6a45" : "#2f6a32";
      for (const [dx, dy] of [[-0.22, 0.05], [0.05, -0.12], [0.18, 0.12]] as const) {
        ctx.beginPath();
        ctx.moveTo(x + dx * r, y + dy * r - r * 0.28);
        ctx.lineTo(x + dx * r + r * 0.14, y + dy * r + r * 0.08);
        ctx.lineTo(x + dx * r - r * 0.14, y + dy * r + r * 0.08);
        ctx.fill();
      }
    }
    if (t.feature === "marsh") {
      ctx.fillStyle = "rgba(40,70,40,0.35)";
      ctx.fillRect(x - 4, y, 8, 3);
    }
    if (t.riverEdges && !isWater(t) && t.elev !== "mountain") {
      ctx.strokeStyle = "#d8f3ff";
      ctx.lineWidth = Math.max(1.5, 2 * cam.z);
      for (let i = 0; i < 6; i++) {
        if ((t.riverEdges & (1 << i)) === 0) continue;
        const a0 = (Math.PI / 180) * (60 * i - 30);
        const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
        ctx.beginPath();
        ctx.moveTo(x + r * 0.78 * Math.cos(a0), y + r * 0.78 * Math.sin(a0));
        ctx.lineTo(x + r * 0.78 * Math.cos(a1), y + r * 0.78 * Math.sin(a1));
        ctx.stroke();
      }
    }
    if (vis >= 1 && t.resource && seenRes(you, t)) {
      const res = RESOURCES[t.resource];
      ctx.fillStyle = res?.kind === "luxury" ? "#f2d15a" : res?.kind === "strategic" ? "#d0d4dc" : "#f4e2b0";
      ctx.beginPath();
      ctx.arc(x + r * 0.28, y + r * 0.22, Math.max(2.5, 3.2 * cam.z), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#2a2418";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (t.road) {
      ctx.strokeStyle = "#c4a36a";
      ctx.lineWidth = Math.max(1.5, 2.2 * cam.z);
      ctx.beginPath();
      ctx.moveTo(x - r * 0.2, y);
      ctx.lineTo(x + r * 0.2, y);
      ctx.stroke();
    }
    if (t.improvement && !t.pillaged && t.improvement !== "road") {
      ctx.fillStyle = "#6b4a28";
      ctx.fillRect(x - 4, y - r * 0.05, 8, 3);
    }
    if (t.ownerId && t.ownerId !== "barb") {
      const owner = g.players.find((pl) => pl.id === t.ownerId);
      if (owner) {
        ctx.strokeStyle = ownerColor(owner);
        ctx.globalAlpha = vis === 2 ? 0.9 : 0.45;
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const n = step(g, t, i);
          if (n && n.ownerId === t.ownerId) continue;
          const a0 = (Math.PI / 180) * (60 * i - 30);
          const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
          ctx.beginPath();
          ctx.moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0));
          ctx.lineTo(x + r * Math.cos(a1), y + r * Math.sin(a1));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    const mark = opts.reach.has(KEY(t.q, t.r));
    const hit = opts.attack.has(KEY(t.q, t.r));
    if (mark || hit) {
      ctx.fillStyle = hit ? "rgba(180,40,32,0.28)" : "rgba(255,255,255,0.14)";
      poly(ctx, x, y, r);
      ctx.fill();
    }
    if (opts.hover && opts.hover.q === t.q && opts.hover.r === t.r) {
      ctx.strokeStyle = "#f4ecd8";
      ctx.lineWidth = 2;
      poly(ctx, x, y, r);
      ctx.stroke();
    }
    if (vis === 1) {
      ctx.fillStyle = "rgba(10,14,12,0.45)";
      poly(ctx, x, y, r);
      ctx.fill();
    }
    if (t.natural && vis >= 1 && NATURALS[t.natural]) {
      ctx.fillStyle = "#f7f1c8";
      ctx.font = `${Math.max(9, 11 * cam.z)}px Georgia`;
      ctx.textAlign = "center";
      ctx.fillText("✦", x, y - 2);
    }
  }
  for (const c of g.cities) {
    const tile = at(g, c.q, c.r);
    if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
    const p = hexToPixel(c.q, c.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    const owner = g.players.find((pl) => pl.id === c.ownerId);
    const col = owner ? ownerColor(owner) : "#888";
    const n = Math.min(6, 1 + Math.floor(c.pop / 2));
    for (let i = 0; i < n; i++) {
      const dx = ((i % 3) - 1) * 7 * cam.z;
      const dy = (Math.floor(i / 3) - 0.2) * 6 * cam.z;
      ctx.fillStyle = "#efe6d2";
      ctx.fillRect(x + dx - 4 * cam.z, y + dy - 7 * cam.z, 8 * cam.z, 8 * cam.z);
      ctx.fillStyle = c.feudal ? "#6d5a3a" : "#8d3a32";
      ctx.fillRect(x + dx - 5 * cam.z, y + dy - 9 * cam.z, 10 * cam.z, 3 * cam.z);
    }
    if (c.buildings.includes("walls")) {
      ctx.strokeStyle = "#d9d3c4";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 12 * cam.z, y - 12 * cam.z, 24 * cam.z, 16 * cam.z);
    }
    ctx.fillStyle = col;
    ctx.fillRect(x - 1, y - 16 * cam.z, 2, 10 * cam.z);
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * cam.z);
    ctx.lineTo(x + 8 * cam.z, y - 13 * cam.z);
    ctx.lineTo(x, y - 10 * cam.z);
    ctx.fill();
    if (c.riot > 0) {
      ctx.fillStyle = "#e23b2f";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", x + 12, y - 10);
    }
  }
  for (const camp of g.camps) {
    const tile = at(g, camp.q, camp.r);
    if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
    const p = hexToPixel(camp.q, camp.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    ctx.fillStyle = "#5a4030";
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 8, y + 4);
    ctx.lineTo(x - 8, y + 4);
    ctx.fill();
  }
  for (const u of g.units) {
    const tile = at(g, u.q, u.r);
    if (!tile) continue;
    const vis = you.vis[tile.i] ?? 0;
    if (u.ownerId !== you.id && vis < 2) continue;
    const p = hexToPixel(u.q, u.r);
    const bob = Math.sin(opts.pulse * 3 + u.q) * 1.2;
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2 + bob;
    drawUnit(ctx, u, x, y - 6, cam.z, g);
  }
  for (const fx of g.fx) {
    const p = hexToPixel(fx.q, fx.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2 - 16;
    ctx.fillStyle = fx.color;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(fx.text, x, y);
  }
}

function seenRes(p: Player, t: Tile) {
  if (!t.resource) return false;
  if (t.resource === "horses") return p.techs.includes("animalHusbandry");
  if (t.resource === "iron") return p.techs.includes("bronzeWorking");
  return true;
}

function step(g: Game, t: Tile, i: number) {
  const d = DIRS[i];
  return at(g, t.q + d[0], t.r + d[1]);
}

function ownerColor(p: Player) {
  return tribeOf(p)?.color ?? CIV_BY[p.civId]?.color ?? "#ccc";
}

function drawUnit(ctx: CanvasRenderingContext2D, u: Unit, x: number, y: number, z: number, g: Game) {
  const owner = g.players.find((p) => p.id === u.ownerId);
  const col = u.ownerId === "barb" ? "#6b5344" : owner ? ownerColor(owner) : "#ccc";
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 10 * z, 7 * z, 3 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, 6.5 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1c140e";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = "#f6f1e4";
  ctx.lineWidth = Math.max(1, 1.4 * z);
  const kind = u.kind;
  ctx.beginPath();
  if (kind === "archer" || kind === "scout") {
    ctx.arc(x + 1, y, 4 * z, Math.PI * 0.2, Math.PI * 1.2);
  } else if (kind === "horseman") {
    ctx.moveTo(x - 7 * z, y + 2);
    ctx.lineTo(x + 7 * z, y - 1);
  } else if (kind === "galley") {
    ctx.moveTo(x - 7 * z, y + 2);
    ctx.lineTo(x + 6 * z, y + 2);
    ctx.lineTo(x + 3 * z, y - 3);
  } else if (kind === "worker") {
    ctx.moveTo(x - 4 * z, y + 3);
    ctx.lineTo(x + 4 * z, y - 4);
  } else if (kind === "settler") {
    ctx.strokeRect(x - 4 * z, y - 3 * z, 8 * z, 6 * z);
  } else {
    ctx.moveTo(x, y - 6 * z);
    ctx.lineTo(x, y + 6 * z);
  }
  ctx.stroke();
  const hp = u.hp / 100;
  ctx.fillStyle = "#2a2018";
  ctx.fillRect(x - 7, y + 12 * z, 14, 3);
  ctx.fillStyle = hp > 0.5 ? "#7dbe6a" : "#d06048";
  ctx.fillRect(x - 7, y + 12 * z, 14 * hp, 3);
}

export function tileAtScreen(g: Game, cam: Cam, w: number, h: number, sx: number, sy: number) {
  const hr = screenHex(cam, w, h, sx, sy);
  return at(g, hr.q, hr.r) ?? null;
}

export function unitLabel(u: Unit) {
  return UNITS[u.kind]?.name ?? u.kind;
}

export function stackAt(g: Game, q: number, r: number) {
  return unitsAt(g, q, r);
}

export function cityHere(g: Game, q: number, r: number) {
  return cityAt(g, q, r);
}

void neighborsOf;
void isMil;
void TERRAIN;
