import { BLDG_BY, CIV_BY, RESOURCES, UNITS } from "../game/data";
import { cityReport, gatherMods, itemCost, tileYield } from "../game/model";
import { DIRS, HEX_SIZE, hexToPixel, pixelToHex } from "../game/hex";
import { at, human, isWater } from "../game/model";
import { tribeOf } from "../game/peoples";
import type { City, Game, Player, Tile, Unit } from "../game/types";
import { eraBand } from "../game/eras";
import { artCulture, sprite, unitArtUrl } from "./art";
import { citySprite, fortSprite, lookOf, portraitFrame, treeSprite, unitSprite, type CityLook } from "./paint";
import { drawGround, groundPerf, resetGroundPerf } from "./ground";

export { groundPerf, resetGroundPerf };

let gridOn = false;
let lookForce: CityLook | null = null;

export function setGrid(on: boolean) {
  gridOn = on;
}

export function gridVisible() {
  return gridOn;
}

export function forceLook(look: CityLook | null) {
  lookForce = look;
}
import { animPace, ghosts, liveRipples, liveSettle, lungeAmount, lungeTarget, motion, prune, shakeOffset } from "../ui/juice";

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
  selected: string | null;
  worked?: Set<number>;
  yields?: boolean;
  labels?: boolean;
  path?: { q: number; r: number }[];
}

const KEY = (q: number, r: number) => (q + 512) * 1024 + (r + 512);

const TERRAIN_TINT: Record<string, string> = {
  grassland: "#6ea34a",
  plains: "#c6a15a",
  desert: "#d7bf86",
  tundra: "#b7c0a8",
  snow: "#e7eef2",
  coast: "#3f8fbe",
  ocean: "#1b4c74",
  lake: "#3a7eae",
};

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

function ownerColor(p: Player) {
  return tribeOf(p)?.color ?? CIV_BY[p.civId]?.color ?? "#ccc";
}

function seenRes(p: Player, t: Tile) {
  if (!t.resource) return false;
  if (t.resource === "horses") return p.techs.includes("animalHusbandry");
  if (t.resource === "iron") return p.techs.includes("bronzeWorking");
  return true;
}

export function drawMap(ctx: CanvasRenderingContext2D, g: Game, cam: Cam, opts: DrawOpts) {
  const w = ctx.canvas.clientWidth || ctx.canvas.width;
  const h = ctx.canvas.clientHeight || ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#cbb892";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#d8c7a4");
  sky.addColorStop(1, "#c4b08c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const now = performance.now();
  prune(now);
  const sh = shakeOffset(now);
  ctx.save();
  ctx.translate(sh.x, sh.y);
  const you = human(g);
  const r = HEX_SIZE * cam.z;
  drawGround(ctx, g, cam, w, h, you);
  for (const t of g.tiles) {
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    if (x < -r * 2 || y < -r * 2 || x > w + r * 2 || y > h + r * 2) continue;
    const vis = you.vis[t.i] ?? 0;
    if (vis === 0) continue;
    drawImprovement(ctx, t, x, y, r, cam.z);
    if (vis >= 1 && t.resource && seenRes(you, t)) drawResource(ctx, t.resource, x + r * 0.28, y + r * 0.34, Math.max(26, r * 0.99));
    if (vis >= 1 && g.camps.some((c) => c.q === t.q && c.r === t.r)) {
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = Math.max(1.2, 1.6 * cam.z);
      ctx.strokeRect(x - 10 * cam.z, y - 6 * cam.z, 20 * cam.z, 12 * cam.z);
    }
    if (vis >= 1 && t.feature === "village") {
      ctx.fillStyle = "#c4a36a";
      ctx.fillRect(x - 5 * cam.z, y - 2 * cam.z, 10 * cam.z, 6 * cam.z);
    }
    if (vis >= 1 && t.feature === "ruin") {
      ctx.fillStyle = "#d9c7a2";
      ctx.fillRect(x - 5 * cam.z, y - 4 * cam.z, 10 * cam.z, 7 * cam.z);
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(x - 2 * cam.z, y - 1 * cam.z, 4 * cam.z, 4 * cam.z);
    }
    if (opts.yields && vis >= 1 && !g.cities.some((c) => c.q === t.q && c.r === t.r)) {
      const yld = tileYield(g, you, t, gatherMods(g, you));
      drawYields(ctx, yld.food, yld.prod, yld.gold, x, y + r * 0.42, cam.z);
    }
    if (t.road) {
      ctx.strokeStyle = "#2a1c10";
      ctx.lineWidth = Math.max(3.4, 4.2 * cam.z);
      ctx.lineCap = "round";
      let linked = false;
      for (let i = 0; i < 6; i++) {
        const n = step(g, t, i);
        if (!n || (!n.road && !g.cities.some((c) => c.q === n.q && c.r === n.r))) continue;
        linked = true;
        const np = hexToPixel(n.q, n.r);
        const nx = (np.x - cam.x) * cam.z + w / 2;
        const ny = (np.y - cam.y) * cam.z + h / 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo((x + nx) / 2, (y + ny) / 2);
        ctx.stroke();
      }
      if (!linked) {
        ctx.beginPath();
        ctx.moveTo(x - r * 0.34, y + r * 0.1);
        ctx.quadraticCurveTo(x, y - r * 0.04, x + r * 0.34, y + r * 0.02);
        ctx.stroke();
      }
      ctx.strokeStyle = "#e6c98a";
      ctx.lineWidth = Math.max(1.6, 2.1 * cam.z);
      for (let i = 0; i < 6; i++) {
        const n = step(g, t, i);
        if (!n || (!n.road && !g.cities.some((c) => c.q === n.q && c.r === n.r))) continue;
        const np = hexToPixel(n.q, n.r);
        const nx = (np.x - cam.x) * cam.z + w / 2;
        const ny = (np.y - cam.y) * cam.z + h / 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo((x + nx) / 2, (y + ny) / 2);
        ctx.stroke();
      }
    }
    if (t.ownerId && t.ownerId !== "barb" && t.terrain !== "coast" && t.terrain !== "ocean" && t.terrain !== "lake") {
      const owner = g.players.find((pl) => pl.id === t.ownerId);
      if (owner) {
        const edge = ownerColor(owner);
        ctx.save();
        ctx.strokeStyle = edge;
        ctx.globalAlpha = vis === 2 ? 0.28 : 0.12;
        ctx.lineWidth = Math.max(5, 6 * cam.z);
        ctx.lineCap = "round";
        for (let i = 0; i < 6; i++) {
          const n = step(g, t, i);
          if (n && n.ownerId === t.ownerId) continue;
          const a0 = (Math.PI / 180) * (60 * i - 30);
          const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
          ctx.beginPath();
          ctx.moveTo(x + r * 0.92 * Math.cos(a0), y + r * 0.92 * Math.sin(a0));
          ctx.lineTo(x + r * 0.92 * Math.cos(a1), y + r * 0.92 * Math.sin(a1));
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.lineWidth = Math.max(2.6, 3.4 * cam.z);
        ctx.setLineDash([]);
        for (let i = 0; i < 6; i++) {
          const n = step(g, t, i);
          if (n && n.ownerId === t.ownerId) continue;
          const a0 = (Math.PI / 180) * (60 * i - 30);
          const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
          ctx.beginPath();
          ctx.moveTo(x + r * 0.9 * Math.cos(a0), y + r * 0.9 * Math.sin(a0));
          ctx.lineTo(x + r * 0.9 * Math.cos(a1), y + r * 0.9 * Math.sin(a1));
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    const hit = opts.attack.has(KEY(t.q, t.r));
    const mark = opts.reach.has(KEY(t.q, t.r));
    if (mark || hit) {
      ctx.fillStyle = hit ? "rgba(160,42,32,0.28)" : "rgba(255,248,230,0.16)";
      poly(ctx, x, y, r);
      ctx.fill();
    }
    if (opts.worked?.has(t.i)) {
      ctx.strokeStyle = "rgba(244, 236, 216, 0.9)";
      ctx.lineWidth = 2;
      poly(ctx, x, y, r * 0.72);
      ctx.stroke();
    }
    if (gridOn && t.terrain !== "coast" && t.terrain !== "ocean" && t.terrain !== "lake" && t.terrain !== "desert") {
      ctx.strokeStyle = "rgba(244, 236, 216, 0.18)";
      ctx.lineWidth = 1;
      poly(ctx, x, y, r);
      ctx.stroke();
    }
    if (opts.hover && opts.hover.q === t.q && opts.hover.r === t.r) {
      ctx.strokeStyle = "#f6f1e4";
      ctx.lineWidth = 2;
      poly(ctx, x, y, r);
      ctx.stroke();
    }
  }
  if (opts.path && opts.path.length) {
    ctx.strokeStyle = "rgba(246, 241, 228, 0.9)";
    ctx.lineWidth = Math.max(2, 2.4 * cam.z);
    ctx.beginPath();
    opts.path.forEach((step, i) => {
      const p = hexToPixel(step.q, step.r);
      const x = (p.x - cam.x) * cam.z + w / 2;
      const y = (p.y - cam.y) * cam.z + h / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  type Piece = { y: number; draw: () => void };
  const pieces: Piece[] = [];
  const later: Piece[] = [];
  for (const t of g.tiles) {
    const vis = you.vis[t.i] ?? 0;
    if (vis < 1) continue;
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    if (x < -r * 3 || y < -r * 3 || x > w + r * 3 || y > h + r * 3) continue;
    const cityHere = g.cities.some((c) => c.q === t.q && c.r === t.r);
    if (!cityHere && t.elev === "hill") {
      pieces.push({
        y,
        draw: () => drawHills(ctx, g, t, x, y, r, cam.z),
      });
    }
    if (t.improvement === "fort" || t.improvement === "castle" || t.improvement === "starfort") {
      const owner = g.players.find((pl) => pl.id === t.ownerId);
      pieces.push({
        y: y + 1,
        draw: () => {
          const img = fortSprite(t.improvement!, owner ? ownerColor(owner) : "#ccc");
          const hgt = 42 * cam.z;
          ctx.drawImage(img, x - hgt * 0.55, y - hgt * 0.72, hgt * 1.1, hgt);
        },
      });
    }
  }
  const settle = liveSettle(now);
  for (const c of g.cities) {
    const tile = at(g, c.q, c.r);
    if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
    const p = hexToPixel(c.q, c.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    const owner = g.players.find((pl) => pl.id === c.ownerId);
    const rising = settle && settle.q === c.q && settle.r === c.r ? settle.t : 1;
    later.push({ y: y + 2, draw: () => drawCity(ctx, g, c, x, y, cam.z, owner ? ownerColor(owner) : "#888", rising, now) });
  }
  for (const camp of g.camps) {
    const tile = at(g, camp.q, camp.r);
    if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
    const p = hexToPixel(camp.q, camp.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    later.push({
      y,
      draw: () => {
        ctx.strokeStyle = "#6b4423";
        ctx.lineWidth = Math.max(1.4, 1.8 * cam.z);
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 4 * cam.z, y + 7 * cam.z);
          ctx.lineTo(x + i * 4 * cam.z, y - 2 * cam.z);
          ctx.stroke();
        }
        ctx.fillStyle = "#8a5a32";
        ctx.beginPath();
        ctx.moveTo(x - 8 * cam.z, y + 4 * cam.z);
        ctx.lineTo(x, y - 12 * cam.z);
        ctx.lineTo(x + 8 * cam.z, y + 4 * cam.z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#3a2418";
        ctx.fillRect(x - 2 * cam.z, y - 1 * cam.z, 4 * cam.z, 5 * cam.z);
      },
    });
  }
  const stacked = new Map<string, Unit[]>();
  for (const u of g.units) {
    const tile = at(g, u.q, u.r);
    if (!tile) continue;
    const vis = you.vis[tile.i] ?? 0;
    if (u.ownerId !== you.id && vis < 2) continue;
    const key = `${u.q},${u.r}`;
    const list = stacked.get(key) ?? [];
    list.push(u);
    stacked.set(key, list);
  }
  for (const list of stacked.values()) {
    const military = list.find((u) => u.id === opts.selected) ?? list.find((u) => (UNITS[u.kind]?.str ?? 0) > 0) ?? list[0];
    const extras = list.filter((u) => u.id !== military.id);
    const housed = g.cities.some((c) => c.q === military.q && c.r === military.r);
    const u = military;
    const spot = unitSpot(u, cam, w, h, now);
    const ux = spot.x + (housed ? -r * 0.46 : 0);
    const uy = spot.y + (housed ? r * 0.58 : r * 0.16);
    if (ux < -80 || uy < -80 || ux > w + 80 || uy > h + 80) continue;
    later.push({
      y: uy + 4,
      draw: () => {
        drawUnit(ctx, g, u, ux, uy, cam.z, opts.selected === u.id || extras.some((o) => o.id === opts.selected), opts.pulse, now);
        const civilian = extras.find((o) => (UNITS[o.kind]?.str ?? 0) <= 0);
        if (civilian) drawUnit(ctx, g, civilian, ux + 22 * cam.z, uy + 8 * cam.z, cam.z * 0.92, opts.selected === civilian.id, opts.pulse, now);
      },
    });
  }
  for (const cluster of mountainClusters(g, you)) {
    let south = -Infinity;
    let visible = false;
    for (const t of cluster) {
      const p = hexToPixel(t.q, t.r);
      const x = (p.x - cam.x) * cam.z + w / 2;
      const y = (p.y - cam.y) * cam.z + h / 2;
      if (x > -r * 4 && y > -r * 4 && x < w + r * 4 && y < h + r * 4) visible = true;
      south = Math.max(south, y);
    }
    if (!visible) continue;
    pieces.push({
      y: south + 8,
      draw: () => drawMountainCluster(ctx, g, cluster, cam, w, h),
    });
  }
  pieces.sort((a, b) => a.y - b.y);
  for (const piece of pieces) piece.draw();
  for (const t of g.tiles) {
    const vis = you.vis[t.i] ?? 0;
    if (vis < 1 || (t.feature !== "forest" && t.feature !== "jungle")) continue;
    if (g.cities.some((c) => c.q === t.q && c.r === t.r)) continue;
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    if (x < -r * 2 || y < -r * 2 || x > w + r * 2 || y > h + r * 2) continue;
    drawCanopy(ctx, t, x, y, r, cam.z);
  }
  drawRivers(ctx, g, you, cam, w, h);
  drawNavigableRivers(ctx, g, you, cam, w, h);
  later.sort((a, b) => a.y - b.y);
  for (const piece of later) piece.draw();
  for (const c of g.cities) {
    const tile = at(g, c.q, c.r);
    if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
    const p = hexToPixel(c.q, c.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    const owner = g.players.find((pl) => pl.id === c.ownerId);
    drawBanner(ctx, g, c, x, y, cam.z, owner ? ownerColor(owner) : "#888");
  }
  if (settle && opts.labels !== false) drawSettle(ctx, { ...settle, name: "" }, cam, w, h);
  for (const gh of ghosts(now)) {
    const p = hexToPixel(gh.q, gh.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    const age = (now - gh.t0) / 520;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    const img = sprite(unitArtUrl(gh.culture, gh.kind));
    const hgt = 64 * cam.z * 0.6;
    if (img) {
      const sheet = portraitFrame(img, gh.color, "death", 0, hgt);
      const scaleH = hgt / Math.max(1, sheet.height - 12);
      ctx.drawImage(sheet, x - (sheet.width * scaleH) / 2, y - sheet.height * scaleH + 8 * cam.z + age * 10, sheet.width * scaleH, sheet.height * scaleH);
    }
    ctx.restore();
  }
  for (const rip of liveRipples(now)) {
    const p = hexToPixel(rip.q, rip.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    const age = (now - rip.t0) / 260;
    const rad = (rip.kind === "burst" ? 22 : 12) * cam.z * (0.35 + age * 1.7);
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.strokeStyle = rip.kind === "flash" ? `rgba(255,90,60,${1 - age})` : `rgba(244,236,216,${1 - age})`;
    ctx.lineWidth = rip.kind === "burst" ? 3 : 2;
    ctx.stroke();
    if (rip.kind !== "tile") {
      ctx.fillStyle = `rgba(255,214,120,${0.28 * (1 - age)})`;
      ctx.fill();
    }
  }
  for (const fx of opts.labels === false ? [] : g.fx) {
    const born = fxSeen.get(fx) ?? now;
    if (!fxSeen.has(fx)) fxSeen.set(fx, now);
    const age = Math.min(1, (now - born) / 2000);
    const p = hexToPixel(fx.q, fx.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2 - 18 - age * 22;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = fx.color;
    ctx.font = "600 15px 'Source Sans 3', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(fx.text, x, y);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

const fxSeen = new WeakMap<object, number>();

function unitSpot(u: { id: string; q: number; r: number }, cam: Cam, w: number, h: number, now: number) {
  const hop = motion(u.id, now);
  let wx: number;
  let wy: number;
  let lift = 0;
  if (hop) {
    const a = hexToPixel(hop.a.q, hop.a.r);
    const b = hexToPixel(hop.b.q, hop.b.r);
    const e = hop.t * hop.t * (3 - 2 * hop.t);
    wx = a.x + (b.x - a.x) * e;
    wy = a.y + (b.y - a.y) * e;
    lift = Math.sin(hop.t * Math.PI) * 10;
  } else {
    const p = hexToPixel(u.q, u.r);
    const amt = lungeAmount(u.id, now);
    const tgt = lungeTarget(u.id);
    if (amt && tgt) {
      const b = hexToPixel(tgt.tq, tgt.tr);
      wx = p.x + (b.x - p.x) * amt;
      wy = p.y + (b.y - p.y) * amt;
    } else {
      wx = p.x;
      wy = p.y;
    }
  }
  return { x: (wx - cam.x) * cam.z + w / 2, y: (wy - cam.y) * cam.z + h / 2 - lift };
}

function coastCity(g: Game, c: City) {
  const tile = at(g, c.q, c.r);
  if (!tile) return false;
  for (let i = 0; i < 6; i++) {
    const n = step(g, tile, i);
    if (n && isWater(n)) return true;
  }
  return false;
}

function drawCity(ctx: CanvasRenderingContext2D, g: Game, c: City, x: number, y: number, z: number, color: string, rise: number, now: number) {
  const owner = g.players.find((pl) => pl.id === c.ownerId);
  const tribe = owner ? tribeOf(owner) : undefined;
  const look = lookForce ?? lookOf(owner?.tribeId ?? "", tribe?.sphere ?? "");
  const era = eraBand(g.turn).id;
  const img = citySprite(look, era, c.pop, color, c.capital, c.buildings, coastCity(g, c) || c.buildings.includes("harbor"));
  const hexW = HEX_SIZE * Math.sqrt(3) * z;
  const band = c.pop >= 13 ? 3 : c.pop >= 8 ? 2 : c.pop >= 4 ? 1 : 0;
  const tier = [0.92, 1.42, 2.08, 2.28][band];
  const wdt = hexW * tier * (c.capital ? 1.04 : 1);
  const hgt = wdt * (img.height / img.width);
  const t = Math.max(0, Math.min(1, rise));
  const scale = rise >= 1 ? 1 : 0.38 + 0.62 * t;
  ctx.save();
  ctx.globalAlpha = rise >= 1 ? 1 : Math.min(1, 0.2 + t * 1.05);
  ctx.drawImage(img, x - (wdt * scale) / 2, y - hgt * scale + hexW * 0.28, wdt * scale, hgt * scale);
  ctx.restore();
  if (rise >= 1) {
    const roofs = 4 + band * 2;
    for (let i = 0; i < roofs; i++) {
      const ox = ((i * 17 + c.pop * 3) % 11) / 11 - 0.5;
      const oy = ((i * 9 + c.q) % 7) / 7;
      ctx.fillStyle = i % 2 ? "#8a4030" : "#c4a36a";
      ctx.fillRect(x + ox * wdt * 0.42, y - hgt * 0.28 + oy * hgt * 0.22, Math.max(2, wdt * 0.08), Math.max(2, hgt * 0.07));
    }
  }
  if (z > 0.55 && era !== "tribal") {
    const puff = ((now / 900) % 1);
    ctx.fillStyle = `rgba(230,230,230,${0.22 * (1 - puff)})`;
    ctx.beginPath();
    ctx.arc(x + 10 * z, y - hgt * 0.62 - puff * 12 * z, (2.4 + puff * 3.4) * z, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBanner(ctx: CanvasRenderingContext2D, g: Game, c: City, x: number, y: number, z: number, color: string) {
  const owner = g.players.find((pl) => pl.id === c.ownerId);
  const hexW = HEX_SIZE * Math.sqrt(3) * z;
  const band = c.pop >= 13 ? 3 : c.pop >= 8 ? 2 : c.pop >= 4 ? 1 : 0;
  const tier = [0.92, 1.42, 2.08, 2.28][band];
  const wdt = hexW * tier * (c.capital ? 1.04 : 1);
  const ownerTribe = owner ? tribeOf(owner) : undefined;
  const look = lookForce ?? lookOf(owner?.tribeId ?? "", ownerTribe?.sphere ?? "");
  const era = eraBand(g.turn).id;
  const img = citySprite(look, era, c.pop, color, c.capital, c.buildings, coastCity(g, c) || c.buildings.includes("harbor"));
  const hgt = wdt * (img.height / Math.max(1, img.width));
  const cityTop = y - hgt + hexW * 0.28;
  const q = c.queue[0];
  ctx.font = "600 14px Fraunces, Georgia, serif";
  const nameW = ctx.measureText(c.name).width;
  const bw = Math.max(108, nameW + 52);
  const bh = 32;
  const bx = Math.round(x - bw / 2);
  const by = Math.round(cityTop - bh - 8);
  ctx.fillStyle = color;
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = "rgba(18, 16, 12, 0.55)";
  ctx.fillRect(bx + 28, by, bw - 28, bh);
  ctx.strokeStyle = "#1a140e";
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);
  const cost = q && owner ? Math.max(1, itemCost(g, owner, q)) : 1;
  const pct = q ? Math.max(0, Math.min(1, c.prodBox / cost)) : 0;
  ctx.beginPath();
  ctx.arc(bx + 20, by + 14, 8, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(244, 234, 215, 0.35)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(bx + 20, by + 14, 8, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
  ctx.strokeStyle = "#e6c56a";
  ctx.stroke();
  ctx.fillStyle = "#f4ead7";
  ctx.font = "600 13px 'Source Sans 3', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(c.pop), bx + 20, by + 14);
  ctx.textAlign = "left";
  ctx.font = "600 13px Fraunces, Georgia, serif";
  ctx.fillText(c.name, bx + 34, by + 11);
  const ownerP = owner;
  const rep = ownerP ? cityReport(g, ownerP, c) : null;
  const grow = rep && rep.need > 0 ? Math.max(0, Math.min(1, c.foodBox / rep.need)) : 0;
  ctx.fillStyle = "rgba(244, 234, 215, 0.25)";
  ctx.fillRect(bx + 34, by + 18, bw - 42, 3);
  ctx.fillStyle = "#e6c56a";
  ctx.fillRect(bx + 34, by + 18, (bw - 42) * pct, 3);
  ctx.fillStyle = "rgba(244, 234, 215, 0.25)";
  ctx.fillRect(bx + 34, by + 23, bw - 42, 3);
  ctx.fillStyle = "#8fbf6a";
  ctx.fillRect(bx + 34, by + 23, (bw - 42) * grow, 3);
  ctx.textBaseline = "alphabetic";
}

function drawSettle(ctx: CanvasRenderingContext2D, settle: { q: number; r: number; t: number; name: string; color: string; pop: number }, cam: Cam, w: number, h: number) {
  const p = hexToPixel(settle.q, settle.r);
  const x = (p.x - cam.x) * cam.z + w / 2;
  const y = (p.y - cam.y) * cam.z + h / 2;
  const dust = Math.min(1, settle.t * 1.35);
  for (let i = 0; i < 5; i++) {
    const puff = Math.min(1, dust + i * 0.08);
    ctx.fillStyle = `rgba(196, 168, 112, ${0.28 * (1 - puff)})`;
    ctx.beginPath();
    ctx.ellipse(x - 16 + i * 8, y + 8 - puff * 10, 10 + puff * 16, 5 + puff * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (settle.t < 0.55) {
    const rise = Math.min(1, settle.t / 0.45);
    ctx.fillStyle = "#c4a574";
    for (const ox of [-22, -4, 16]) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y + 8);
      ctx.lineTo(x + ox + 12, y - 18 * rise);
      ctx.lineTo(x + ox + 24, y + 8);
      ctx.fill();
    }
  }
  const unfurl = Math.max(0, Math.min(1, (settle.t - 0.38) / 0.42));
  if (unfurl > 0 && settle.name) {
    const slide = (1 - unfurl) * 18;
    const bw = 156;
    const bh = 34;
    ctx.fillStyle = settle.color;
    ctx.fillRect(x - 78, y - 92 + slide, 4, 30);
    ctx.fillStyle = "rgba(244, 234, 215, 0.97)";
    ctx.fillRect(x - 74, y - 92 + slide, bw * unfurl, bh);
    ctx.strokeStyle = "rgba(138, 112, 68, 0.9)";
    ctx.strokeRect(x - 74, y - 92 + slide, bw * unfurl, bh);
    ctx.fillStyle = "#1c1914";
    ctx.font = "600 15px Fraunces, Georgia, serif";
    ctx.textAlign = "left";
    if (unfurl > 0.72) ctx.fillText(`${settle.name}   ${settle.pop}`, x - 64, y - 70 + slide);
  }
}

function drawImprovement(ctx: CanvasRenderingContext2D, t: Tile, x: number, y: number, r: number, z: number) {
  if (!t.improvement || t.pillaged) return;
  if (t.improvement === "farm" || t.improvement === "irrigation" || t.improvement === "plantation") {
    const tones = t.improvement === "plantation" ? ["#2f6a28", "#1e4a1c", "#3d7a30"] : ["#f0d060", "#c49220", "#ffe08a"];
    ctx.strokeStyle = "#2a1c10";
    ctx.lineWidth = Math.max(1, 1.2 * z);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillStyle = tones[(row + col) % 3];
        ctx.fillRect(x - r * 0.46 + col * r * 0.3, y - r * 0.32 + row * r * 0.22, r * 0.26, r * 0.18);
        ctx.strokeRect(x - r * 0.46 + col * r * 0.3, y - r * 0.32 + row * r * 0.22, r * 0.26, r * 0.18);
      }
    }
  } else if (t.improvement === "mine" || t.improvement === "quarry") {
    ctx.fillStyle = "#d9d0c0";
    ctx.strokeStyle = "#1a140e";
    ctx.lineWidth = Math.max(1.4, 1.8 * z);
    ctx.beginPath();
    ctx.moveTo(x - 9 * z, y + 6 * z);
    ctx.lineTo(x, y - 9 * z);
    ctx.lineTo(x + 10 * z, y + 6 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(x - 3 * z, y, 6 * z, 6 * z);
  } else if (t.improvement === "pasture") {
    ctx.strokeStyle = "rgba(90, 64, 32, 0.85)";
    ctx.lineWidth = Math.max(1, 1.2 * z);
    ctx.strokeRect(x - r * 0.3, y - r * 0.14, r * 0.6, r * 0.3);
    ctx.fillStyle = "#efe6d2";
    ctx.beginPath();
    ctx.ellipse(x - 4 * z, y, 4 * z, 2.2 * z, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 6 * z, y + 2 * z, 3.4 * z, 2 * z, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.improvement === "camp" || t.improvement === "lumber") {
    ctx.fillStyle = t.improvement === "lumber" ? "#6b4423" : "#8a6232";
    ctx.fillRect(x - 5 * z, y - 2 * z, 10 * z, 6 * z);
    ctx.fillStyle = "#d9c7a2";
    ctx.fillRect(x - 2 * z, y - 6 * z, 4 * z, 5 * z);
  } else if (t.improvement === "railroad") {
    ctx.strokeStyle = "#3a342c";
    ctx.lineWidth = Math.max(1.5, 2 * z);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.4, y);
    ctx.lineTo(x + r * 0.4, y);
    ctx.stroke();
  }
}

function round(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rad: number) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawUnit(ctx: CanvasRenderingContext2D, g: Game, u: Unit, x: number, y: number, z: number, selected: boolean, pulse = 0, now = 0) {
  const owner = g.players.find((p) => p.id === u.ownerId);
  const col = u.ownerId === "barb" ? "#6b5344" : owner ? ownerColor(owner) : "#ccc";
  const culture = u.ownerId === "barb" ? "norse" : artCulture(owner);
  const img = sprite(unitArtUrl(culture, u.kind));
  const pace = animPace();
  const hop = motion(u.id, now);
  const striking = lungeAmount(u.id, now) > 0.05;
  const flashed = liveRipples(now).some((rip) => rip.kind === "flash" && rip.q === u.q && rip.r === u.r);
  const pose = flashed ? "hit" : striking ? "attack" : hop ? "walk" : u.fortify > 0 ? "fortify" : u.kind === "settler" && liveSettle(now) ? "found" : "idle";
  const frame = pace === "off" ? 0 : Math.floor(pulse * (pace === "fast" ? 3 : 1.4)) % 2;
  const bob = pace === "off" ? 0 : Math.sin(pulse * (hop ? 10 : 3) + u.q) * (hop ? 3.2 : 1.6) * z;
  const scale = 1.5;
  const hexH = 64 * z;
  const hgt = hexH * 0.6;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + 6 * z, 12 * z * scale, 4.2 * z * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(x, y + 5 * z, 11 * z * scale, 3.8 * z * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1a140e";
  ctx.lineWidth = Math.max(1.4, 1.8 * z);
  ctx.stroke();
  if (selected) {
    const beat = pace === "off" ? 1 : 1 + 0.12 * Math.sin(pulse * 8);
    ctx.strokeStyle = `rgba(244, 236, 216, ${0.75 + 0.25 * Math.sin(pulse * 8)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * z, 10 * z * beat, 4 * z * beat, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const era = eraBand(g.turn).id;
  const medieval = era === "medieval" || era === "renaissance" || era === "industrial" || era === "modern";
  ctx.save();
  ctx.shadowColor = "#120e0a";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 1.2 * z;
  ctx.shadowOffsetY = 1.2 * z;
  if (img && !medieval) {
    const sheet = portraitFrame(img, col, pose, frame, hgt);
    const scaleH = hgt / Math.max(1, sheet.height - 12);
    const dw = sheet.width * scaleH;
    const dh = sheet.height * scaleH;
    ctx.drawImage(sheet, x - dw / 2, y - dh + 10 * z + bob, dw, dh);
  } else {
    const sheet = unitSprite(u.kind, col, frame, pose, medieval ? "medieval" : "ancient");
    ctx.drawImage(sheet, x - 11 * z * scale, y - 22 * z * scale + bob, 22 * z * scale, 24 * z * scale);
  }
  ctx.restore();
  ctx.fillStyle = col;
  ctx.fillRect(x + 6 * z, y - hgt + 2 * z, 2 * z, 8 * z);
  ctx.fillRect(x + 8 * z, y - hgt + 2 * z + (frame % 2), 6 * z, 3.4 * z);
  const hp = Math.max(0, Math.min(1, u.hp / 100));
  const bw = 16 * z * scale;
  ctx.fillStyle = "rgba(20,16,12,0.8)";
  ctx.fillRect(x - bw / 2, y + 8 * z, bw, 2.6 * z);
  ctx.fillStyle = hp > 0.55 ? "#7dbe6a" : "#d06048";
  ctx.fillRect(x - bw / 2, y + 8 * z, bw * hp, 2.6 * z);
}

function drawYields(ctx: CanvasRenderingContext2D, food: number, prod: number, gold: number, x: number, y: number, z: number) {
  const bits: { n: number; color: string; kind: "food" | "prod" | "gold" }[] = [];
  if (food) bits.push({ n: food, color: "#d7c46a", kind: "food" });
  if (prod) bits.push({ n: prod, color: "#c4a36a", kind: "prod" });
  if (gold) bits.push({ n: gold, color: "#e6c56a", kind: "gold" });
  if (!bits.length) return;
  const s = Math.max(7, 8 * z);
  let ox = x - ((bits.length - 1) * (s + 10)) / 2;
  ctx.font = `600 ${Math.max(13, 13 * z)}px 'Source Sans 3', sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const bit of bits) {
    ctx.fillStyle = bit.color;
    if (bit.kind === "food") {
      ctx.beginPath();
      ctx.ellipse(ox, y, s * 0.28, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (bit.kind === "prod") {
      ctx.beginPath();
      ctx.moveTo(ox - s * 0.35, y + s * 0.28);
      ctx.lineTo(ox, y - s * 0.38);
      ctx.lineTo(ox + s * 0.35, y + s * 0.28);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(ox, y, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f4ead7";
    ctx.fillText(String(bit.n), ox + s * 0.42, y);
    ox += s + 12;
  }
  ctx.textBaseline = "alphabetic";
}

function drawResource(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, s: number) {
  const kind = RESOURCES[id]?.kind;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(28, 22, 16, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.42, s * 0.52, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fbf6ea";
  ctx.strokeStyle = "#1a140e";
  ctx.lineWidth = Math.max(2.2, s * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = kind === "luxury" ? "#b08a3e" : kind === "strategic" ? "#5c6570" : "#3f7a38";
  ctx.lineWidth = Math.max(1.2, s * 0.06);
  ctx.stroke();
  ctx.lineWidth = Math.max(1.3, s * 0.07);
  ctx.strokeStyle = "#2a2118";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (id === "wheat") {
    ctx.strokeStyle = "#b8860b";
    ctx.fillStyle = "#e0b84a";
    for (const dx of [-0.16, 0, 0.16]) {
      ctx.beginPath();
      ctx.moveTo(s * dx, s * 0.28);
      ctx.quadraticCurveTo(s * dx + s * 0.04, 0, s * dx, -s * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(s * dx, -s * 0.22, s * 0.07, s * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === "cattle" || id === "horses" || id === "sheep" || id === "deer") {
    ctx.fillStyle = id === "horses" ? "#6b3e22" : id === "sheep" ? "#f4efe4" : id === "deer" ? "#a56a38" : "#8a4e28";
    ctx.beginPath();
    ctx.ellipse(-s * 0.04, s * 0.04, s * 0.28, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 0.22, -s * 0.1, s * 0.12, s * 0.1, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (id === "cattle" || id === "deer") {
      ctx.beginPath();
      ctx.moveTo(s * 0.18, -s * 0.16);
      ctx.lineTo(s * 0.12, -s * 0.34);
      ctx.moveTo(s * 0.28, -s * 0.14);
      ctx.lineTo(s * 0.34, -s * 0.32);
      ctx.stroke();
    }
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(-s * 0.16, s * 0.14, s * 0.05, s * 0.16);
    ctx.fillRect(s * 0.06, s * 0.14, s * 0.05, s * 0.16);
  } else if (id === "fish" || id === "whales") {
    ctx.fillStyle = id === "whales" ? "#3d5d78" : "#d5e4ee";
    ctx.beginPath();
    ctx.ellipse(id === "whales" ? -s * 0.04 : 0, 0, s * (id === "whales" ? 0.34 : 0.28), s * (id === "whales" ? 0.16 : 0.12), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.22, 0);
    ctx.lineTo(s * 0.4, -s * 0.14);
    ctx.lineTo(s * 0.4, s * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (id === "whales") {
      ctx.strokeStyle = "#d5e4ee";
      ctx.beginPath();
      ctx.moveTo(-s * 0.08, -s * 0.16);
      ctx.quadraticCurveTo(-s * 0.02, -s * 0.34, s * 0.08, -s * 0.18);
      ctx.stroke();
    }
  } else if (id === "iron" || id === "stone" || id === "marble" || id === "goldOre" || id === "silver" || id === "gems" || id === "salt") {
    ctx.fillStyle = id === "goldOre" ? "#e0b84a" : id === "silver" ? "#d5dde4" : id === "iron" ? "#6d7380" : id === "gems" ? "#6a4ea0" : id === "salt" ? "#f4f1ea" : id === "marble" ? "#efe6d6" : "#c4b49a";
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, s * 0.16);
    ctx.lineTo(-s * 0.08, -s * 0.22);
    ctx.lineTo(s * 0.16, -s * 0.18);
    ctx.lineTo(s * 0.26, s * 0.08);
    ctx.lineTo(s * 0.04, s * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.moveTo(-s * 0.04, -s * 0.08);
    ctx.lineTo(s * 0.08, -s * 0.02);
    ctx.stroke();
  } else if (id === "wine") {
    ctx.fillStyle = "#7a2040";
    ctx.beginPath();
    ctx.arc(-s * 0.1, s * 0.02, s * 0.12, 0, Math.PI * 2);
    ctx.arc(s * 0.08, s * 0.04, s * 0.12, 0, Math.PI * 2);
    ctx.arc(0, -s * 0.12, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3f7a38";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.quadraticCurveTo(s * 0.16, -s * 0.34, s * 0.22, -s * 0.18);
    ctx.stroke();
  } else if (id === "silk") {
    ctx.strokeStyle = "#c9b6e0";
    ctx.lineWidth = Math.max(2, s * 0.1);
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, s * 0.16);
    ctx.bezierCurveTo(-s * 0.1, -s * 0.28, s * 0.1, s * 0.28, s * 0.24, -s * 0.12);
    ctx.stroke();
    ctx.strokeStyle = "#7a5a9a";
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.08);
    ctx.bezierCurveTo(0, s * 0.22, s * 0.08, -s * 0.22, s * 0.2, s * 0.1);
    ctx.stroke();
  } else if (id === "spices" || id === "incense") {
    ctx.fillStyle = id === "spices" ? "#c46a28" : "#d8c48a";
    for (const [dx, dy] of [[-0.12, 0.06], [0.1, 0.08], [0, -0.1]] as const) {
      ctx.beginPath();
      ctx.ellipse(s * dx, s * dy, s * 0.1, s * 0.07, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (id === "incense") {
      ctx.strokeStyle = "#8a7044";
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.08);
      ctx.quadraticCurveTo(s * 0.08, -s * 0.28, 0, -s * 0.36);
      ctx.stroke();
    }
  } else if (id === "furs") {
    ctx.fillStyle = "#8a5a32";
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, s * 0.16);
    ctx.lineTo(-s * 0.16, -s * 0.18);
    ctx.lineTo(0, -s * 0.06);
    ctx.lineTo(s * 0.16, -s * 0.2);
    ctx.lineTo(s * 0.24, s * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === "ivory") {
    ctx.strokeStyle = "#f4efe4";
    ctx.lineWidth = Math.max(2.4, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(-s * 0.22, s * 0.16);
    ctx.quadraticCurveTo(-s * 0.28, -s * 0.2, s * 0.06, -s * 0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.02, s * 0.18);
    ctx.quadraticCurveTo(s * 0.28, 0, s * 0.18, -s * 0.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = kind === "luxury" ? "#8a3d62" : "#3f7a38";
    ctx.beginPath();
    ctx.arc(0, -s * 0.04, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f5a28";
    ctx.fillRect(-s * 0.03, s * 0.08, s * 0.06, s * 0.18);
  }
  ctx.restore();
}

function step(g: Game, t: Tile, i: number) {
  const d = DIRS[i];
  return at(g, t.q + d[0], t.r + d[1]);
}

function drawCanopy(ctx: CanvasRenderingContext2D, t: Tile, x: number, y: number, r: number, z: number) {
  const jungle = t.feature === "jungle";
  const crowns = 150;
  ctx.save();
  for (let i = 0; i < crowns; i++) {
    const hx = featHash(t.q, t.r, i + 1);
    const hy = featHash(t.q, t.r, i + 40);
    const px = x + (hx - 0.5) * r * 1.7;
    const py = y + (hy - 0.5) * r * 1.85;
    if (Math.hypot(px - x, py - y) > r * 1.12) continue;
    const rad = (1.5 + featHash(t.q, t.r, i + 80) * 1.4) * Math.max(1, z);
    ctx.fillStyle = jungle ? "#123820" : "#1a3c18";
    ctx.beginPath();
    ctx.arc(px + 0.7 * z, py + 0.8 * z, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = jungle ? (i % 3 ? "#2f7a42" : "#3d9150") : (i % 3 ? "#3f7340" : "#528a48");
    ctx.beginPath();
    ctx.arc(px - 0.35 * z, py - 0.35 * z, rad * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function hillTone(t: Tile) {
  if (t.terrain === "desert") return { base: "#d2b56e", lit: "#ead59a", shade: "#b08948" };
  if (t.terrain === "plains") return { base: "#c9a85a", lit: "#e0c57a", shade: "#9a7840" };
  if (t.terrain === "tundra") return { base: "#a8b49a", lit: "#c5d0b6", shade: "#7d8a72" };
  if (t.terrain === "snow") return { base: "#d5dee4", lit: "#eef4f7", shade: "#a8b6be" };
  return { base: "#6aa344", lit: "#8fbf58", shade: "#4a7a32" };
}

function drawHills(ctx: CanvasRenderingContext2D, g: Game, t: Tile, x: number, y: number, r: number, z: number) {
  const tone = hillTone(t);
  const spots: { px: number; py: number; rw: number; rh: number }[] = [{
    px: x + (featHash(t.q, t.r, 2) - 0.5) * r * 0.28,
    py: y + (featHash(t.q, t.r, 3) - 0.5) * r * 0.16,
    rw: r * 1.15,
    rh: r * 0.62,
  }];
  if (featHash(t.q, t.r, 1) > 0.55) {
    spots.push({
      px: x + (featHash(t.q, t.r, 5) - 0.5) * r * 0.7,
      py: y + r * 0.18,
      rw: r * 0.78,
      rh: r * 0.42,
    });
  }
  for (let i = 0; i < 6; i++) {
    const n = step(g, t, i);
    if (!n || n.elev !== "hill" || n.i < t.i) continue;
    const a = (Math.PI / 180) * (60 * i);
    spots.push({
      px: x + Math.cos(a) * r * 0.72,
      py: y + Math.sin(a) * r * 0.72,
      rw: r * 0.7,
      rh: r * 0.38,
    });
  }
  spots.sort((a, b) => a.py - b.py);
  ctx.save();
  ctx.globalAlpha = 0.72;
  for (const spot of spots) {
    const body = ctx.createRadialGradient(spot.px - spot.rw * 0.38, spot.py - spot.rh * 0.48, 1, spot.px + spot.rw * 0.08, spot.py + spot.rh * 0.12, spot.rw);
    body.addColorStop(0, tone.lit);
    body.addColorStop(0.42, tone.base);
    body.addColorStop(0.78, tone.shade);
    body.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(spot.px, spot.py, spot.rw, spot.rh, -0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPeak(ctx: CanvasRenderingContext2D, px: number, py: number, ph: number, pw: number, lean: number, snow: boolean, jag: number) {
  const tipX = px + lean;
  const tipY = py - ph;
  const left = px - pw * (0.95 + jag * 0.35);
  const right = px + pw * (0.7 + (1 - jag) * 0.45);
  const base = py + ph * 0.08;
  const shoulder = py - ph * (0.28 + jag * 0.22);
  ctx.fillStyle = "rgba(92, 78, 62, 0.28)";
  ctx.beginPath();
  ctx.ellipse(px + pw * 0.06, py + ph * 0.16, pw * 1.15, ph * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2c3844";
  ctx.beginPath();
  ctx.moveTo(px + pw * 0.02, base);
  ctx.lineTo(right, base - ph * 0.02);
  ctx.lineTo(px + pw * (0.28 + jag * 0.2), shoulder);
  ctx.lineTo(tipX + pw * 0.1, tipY + ph * 0.26);
  ctx.lineTo(tipX, tipY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#8d7358";
  ctx.beginPath();
  ctx.moveTo(left, base);
  ctx.lineTo(px + pw * 0.08, base - ph * 0.02);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(px - pw * (0.18 + jag * 0.2), shoulder);
  ctx.lineTo(px - pw * 0.62, py - ph * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#c4a888";
  ctx.beginPath();
  ctx.moveTo(px - pw * 0.62, py + ph * 0.02);
  ctx.lineTo(px - pw * 0.18, py - ph * 0.3);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(px - pw * 0.28, py - ph * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(58, 46, 36, 0.5)";
  ctx.lineWidth = Math.max(1, ph * 0.025);
  ctx.beginPath();
  ctx.moveTo(px - pw * 0.18, py - ph * 0.18);
  ctx.lineTo(px - pw * 0.4, py + ph * 0.1);
  ctx.moveTo(px + pw * 0.12, py - ph * 0.26);
  ctx.lineTo(px + pw * 0.34, py + ph * 0.06);
  ctx.moveTo(px - pw * 0.05, py - ph * 0.42);
  ctx.lineTo(px - pw * 0.22, py - ph * 0.08);
  ctx.stroke();
  if (snow) {
    ctx.fillStyle = "#f3f6f8";
    ctx.beginPath();
    ctx.moveTo(tipX - pw * 0.2, tipY + ph * 0.34);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX + pw * 0.24, tipY + ph * 0.3);
    ctx.lineTo(tipX + pw * 0.06, tipY + ph * 0.18);
    ctx.lineTo(tipX - pw * 0.04, tipY + ph * 0.26);
    ctx.closePath();
    ctx.fill();
  }
}

function mountainClusters(g: Game, you: Player): Tile[][] {
  const seen = new Set<number>();
  const out: Tile[][] = [];
  for (const t of g.tiles) {
    if (t.elev !== "mountain" || (you.vis[t.i] ?? 0) < 1 || seen.has(t.i)) continue;
    const stack = [t];
    const group: Tile[] = [];
    seen.add(t.i);
    while (stack.length) {
      const cur = stack.pop()!;
      group.push(cur);
      for (let i = 0; i < 6; i++) {
        const n = step(g, cur, i);
        if (!n || n.elev !== "mountain" || seen.has(n.i) || (you.vis[n.i] ?? 0) < 1) continue;
        seen.add(n.i);
        stack.push(n);
      }
    }
    out.push(group);
  }
  return out;
}

function farthestMountain(g: Game, start: Tile, allow: Set<number>) {
  const prev = new Map<number, Tile | null>();
  const queue = [start];
  prev.set(start.i, null);
  let last = start;
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    last = cur;
    for (let d = 0; d < 6; d++) {
      const n = step(g, cur, d);
      if (!n || !allow.has(n.i) || prev.has(n.i)) continue;
      prev.set(n.i, cur);
      queue.push(n);
    }
  }
  return { tile: last, prev };
}

function clusterSpine(g: Game, cluster: Tile[]): Tile[] {
  if (cluster.length === 1) return cluster;
  const allow = new Set(cluster.map((t) => t.i));
  const a = farthestMountain(g, cluster[0], allow).tile;
  const walk = farthestMountain(g, a, allow);
  const path: Tile[] = [];
  let cur: Tile | null = walk.tile;
  while (cur) {
    path.push(cur);
    cur = walk.prev.get(cur.i) ?? null;
  }
  return path;
}

function drawMountainCluster(ctx: CanvasRenderingContext2D, g: Game, cluster: Tile[], cam: Cam, w: number, h: number) {
  const z = cam.z;
  const screen = (t: Tile) => {
    const p = hexToPixel(t.q, t.r);
    return { x: (p.x - cam.x) * z + w / 2, y: (p.y - cam.y) * z + h / 2 };
  };
  const spineTiles = clusterSpine(g, cluster);
  const raw = spineTiles.map(screen);
  const spine: { x: number; y: number }[] = [];
  if (raw.length === 1) {
    spine.push(raw[0]);
  } else {
    for (let i = 0; i < raw.length - 1; i++) {
      spine.push(raw[i]);
      spine.push({ x: (raw[i].x + raw[i + 1].x) * 0.5, y: (raw[i].y + raw[i + 1].y) * 0.5 });
    }
    spine.push(raw[raw.length - 1]);
  }
  const seed = cluster[0].q * 19 + cluster[0].r * 7;
  for (let i = 0; i < spine.length; i++) {
    const a = spine[Math.max(0, i - 1)];
    const b = spine[Math.min(spine.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const jitter = (featHash(seed, i, 3) - 0.5) * 11 * z;
    spine[i] = { x: spine[i].x + (-dy / len) * jitter, y: spine[i].y + (dx / len) * jitter };
  }
  for (const t of cluster) {
    const p = screen(t);
    const skirt = ctx.createRadialGradient(p.x - 6 * z, p.y - 2 * z, 2, p.x + 4 * z, p.y + 8 * z, HEX_SIZE * z * 1.35);
    skirt.addColorStop(0, "rgba(168, 146, 118, 0.55)");
    skirt.addColorStop(0.45, "rgba(122, 104, 84, 0.38)");
    skirt.addColorStop(0.78, "rgba(96, 82, 66, 0.16)");
    skirt.addColorStop(1, "rgba(96, 82, 66, 0)");
    ctx.fillStyle = skirt;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8 * z, HEX_SIZE * z * 1.32, HEX_SIZE * z * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  type Peak = { px: number; py: number; scale: number; wide: number; jag: number };
  const peaks: Peak[] = [];
  const sizes = [0.62, 0.86, 1.12];
  for (const t of cluster) {
    const p = screen(t);
    const count = 2 + (featHash(t.q, t.r, 2) > 0.42 ? 1 : 0);
    for (let k = 0; k < count; k++) {
      peaks.push({
        px: p.x + (featHash(t.q, t.r, 4 + k) - 0.5) * HEX_SIZE * z * 0.7,
        py: p.y + (k === 0 ? 2 : 8) * z,
        scale: sizes[k] * (0.78 + featHash(t.q, t.r, 12 + k) * 0.42),
        wide: 0.58 + featHash(t.q, t.r, 20 + k) * 0.46,
        jag: featHash(t.q, t.r, 28 + k),
      });
    }
  }
  peaks.sort((a, b) => a.py - b.py || a.scale - b.scale);
  for (const spot of peaks) {
    const ph = HEX_SIZE * z * 1.02 * spot.scale;
    const pw = ph * spot.wide;
    const lean = (spot.jag - 0.5) * pw * 0.28;
    drawPeak(ctx, spot.px, spot.py, ph, pw, lean, true, spot.jag);
  }
}

function featHash(q: number, r: number, n: number) {
  const x = Math.sin(q * 127.1 + r * 311.7 + n * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

function riverWidth(t: Tile, n: Tile | null, z: number) {
  const mouth = isWater(t) || (!!n && isWater(n));
  const high = Math.max(t.height, n?.height ?? t.height);
  const flow = mouth ? 1 : Math.max(0.34, Math.min(1, 1.02 - high));
  return (2.1 + flow * 2.6) * z;
}

/** Wide deep-blue channels through navigable river tiles, with lighter banks. */
function drawNavigableRivers(ctx: CanvasRenderingContext2D, g: Game, you: Player, cam: Cam, w: number, h: number) {
  const z = cam.z;
  const rad = HEX_SIZE * z;
  const D: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  type Seg = { x0: number; y0: number; x1: number; y1: number };
  const segs: Seg[] = [];
  const dots: { x: number; y: number }[] = [];
  for (const t of g.tiles) {
    if (!t.navRiver) continue;
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * z + w / 2;
    const y = (p.y - cam.y) * z + h / 2;
    if (x < -rad * 3 || y < -rad * 3 || x > w + rad * 3 || y > h + rad * 3) continue;
    if ((you.vis[t.i] ?? 0) < 1) continue;
    let links = 0;
    for (const [dq, dr] of D) {
      const n = at(g, t.q + dq, t.r + dr);
      if (!n) continue;
      const sea = n.terrain === "coast" || n.terrain === "ocean";
      if (!n.navRiver && !sea) continue;
      if (n.navRiver && n.i < t.i) { links += 1; continue; }
      const q = hexToPixel(n.q, n.r);
      const nx = (q.x - cam.x) * z + w / 2;
      const ny = (q.y - cam.y) * z + h / 2;
      // Stop at the shoreline for sea neighbors so the channel meets the coast.
      // Draw the whole span to the neighbor center so consecutive tiles join without gaps.
      const ex = sea ? x + (nx - x) * 0.7 : nx;
      const ey = sea ? y + (ny - y) * 0.7 : ny;
      segs.push({ x0: x, y0: y, x1: ex, y1: ey });
      links += 1;
    }
    if (!links) dots.push({ x, y });
  }
  if (!segs.length && !dots.length) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const stroke = (color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const s of segs) {
      ctx.moveTo(s.x0, s.y0);
      ctx.lineTo(s.x1, s.y1);
    }
    ctx.stroke();
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, width / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  stroke("rgba(176, 206, 214, 0.85)", Math.max(3, 17 * z));
  stroke("#1d4f86", Math.max(2, 12 * z));
  stroke("rgba(92, 150, 196, 0.7)", Math.max(1, 4 * z));
  ctx.restore();
}

function drawRivers(ctx: CanvasRenderingContext2D, g: Game, you: Player, cam: Cam, w: number, h: number) {
  const z = cam.z;
  const rad = HEX_SIZE * z;
  type Pt = { x: number; y: number };
  type Edge = { mid: Pt; width: number; v0: string; v1: string; c0: Pt; c1: Pt };
  const edges: Edge[] = [];
  const byVertex = new Map<string, number[]>();
  const vkey = (x: number, y: number) => `${Math.round(x * 2)}:${Math.round(y * 2)}`;
  for (const t of g.tiles) {
    if (!t.riverEdges) continue;
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * z + w / 2;
    const y = (p.y - cam.y) * z + h / 2;
    if (x < -rad * 3 || y < -rad * 3 || x > w + rad * 3 || y > h + rad * 3) continue;
    for (let i = 0; i < 6; i++) {
      if ((t.riverEdges & (1 << i)) === 0) continue;
      const n = step(g, t, i);
      if (n && n.i < t.i && (n.riverEdges & (1 << ((i + 3) % 6)))) continue;
      if ((you.vis[t.i] ?? 0) < 1 && (!n || (you.vis[n.i] ?? 0) < 1)) continue;
      const a0 = (Math.PI / 180) * (60 * i - 30);
      const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
      const c0 = { x: x + rad * Math.cos(a0), y: y + rad * Math.sin(a0) };
      const c1 = { x: x + rad * Math.cos(a1), y: y + rad * Math.sin(a1) };
      const idx = edges.length;
      const v0 = vkey(p.x + HEX_SIZE * Math.cos(a0), p.y + HEX_SIZE * Math.sin(a0));
      const v1 = vkey(p.x + HEX_SIZE * Math.cos(a1), p.y + HEX_SIZE * Math.sin(a1));
      edges.push({
        mid: { x: (c0.x + c1.x) / 2, y: (c0.y + c1.y) / 2 },
        width: riverWidth(t, n ?? null, z),
        v0,
        v1,
        c0,
        c1,
      });
      const list0 = byVertex.get(v0);
      if (list0) list0.push(idx);
      else byVertex.set(v0, [idx]);
      const list1 = byVertex.get(v1);
      if (list1) list1.push(idx);
      else byVertex.set(v1, [idx]);
    }
  }
  type Link = { a: number; b: number; cx: number; cy: number };
  const links: Link[] = [];
  const linked = new Set<string>();
  const degree = new Array(edges.length).fill(0);
  const addLink = (a: number, b: number, cx: number, cy: number) => {
    const id = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (linked.has(id)) return;
    linked.add(id);
    links.push({ a, b, cx, cy });
    degree[a] += 1;
    degree[b] += 1;
  };
  for (const [vk, ids] of byVertex) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i];
        const b = ids[j];
        const ea = edges[a];
        const eb = edges[b];
        const corner = ea.v0 === vk ? ea.c0 : ea.c1;
        const mx = (ea.mid.x + eb.mid.x) / 2;
        const my = (ea.mid.y + eb.mid.y) / 2;
        addLink(a, b, corner.x * 0.22 + mx * 0.78, corner.y * 0.22 + my * 0.78);
      }
    }
  }
  const shareVertex = (a: number, b: number) => {
    const ea = edges[a];
    const eb = edges[b];
    return ea.v0 === eb.v0 || ea.v0 === eb.v1 || ea.v1 === eb.v0 || ea.v1 === eb.v1;
  };
  for (const t of g.tiles) {
    if (!t.riverEdges) continue;
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * z + w / 2;
    const y = (p.y - cam.y) * z + h / 2;
    const ids: number[] = [];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const d = Math.hypot(e.mid.x - x, e.mid.y - y);
      if (d > rad * 0.78 && d < rad * 0.96) ids.push(i);
    }
    if (ids.length < 2) continue;
    ids.sort((ia, ib) => Math.atan2(edges[ia].mid.y - y, edges[ia].mid.x - x) - Math.atan2(edges[ib].mid.y - y, edges[ib].mid.x - x));
    for (let i = 0; i < ids.length; i++) {
      const a = ids[i];
      const b = ids[(i + 1) % ids.length];
      if (ids.length === 2 && i === 1) continue;
      if (shareVertex(a, b)) continue;
      const ea = edges[a];
      const eb = edges[b];
      const corners = [ea.c0, ea.c1, eb.c0, eb.c1];
      let best = corners[0];
      let bestD = Infinity;
      for (const c of corners) {
        const d = Math.hypot(c.x - ea.mid.x, c.y - ea.mid.y) + Math.hypot(c.x - eb.mid.x, c.y - eb.mid.y);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      addLink(a, b, best.x * 0.18 + ((ea.mid.x + eb.mid.x) / 2) * 0.82, best.y * 0.18 + ((ea.mid.y + eb.mid.y) / 2) * 0.82);
    }
  }
  const strokeLinks = (scale: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const link of links) {
      const a = edges[link.a];
      const b = edges[link.b];
      ctx.lineWidth = Math.max(1.1, ((a.width + b.width) / 2) * scale);
      ctx.beginPath();
      ctx.moveTo(a.mid.x, a.mid.y);
      ctx.quadraticCurveTo(link.cx, link.cy, b.mid.x, b.mid.y);
      ctx.stroke();
    }
    for (let i = 0; i < edges.length; i++) {
      if (degree[i] > 0) continue;
      const e = edges[i];
      ctx.lineWidth = Math.max(1.1, e.width * scale);
      ctx.beginPath();
      ctx.moveTo(e.c0.x, e.c0.y);
      ctx.quadraticCurveTo(e.mid.x, e.mid.y, e.c1.x, e.c1.y);
      ctx.stroke();
    }
  };
  strokeLinks(1.7, "rgba(92, 108, 62, 0.38)");
  strokeLinks(1.18, "rgba(18, 52, 86, 0.98)");
  strokeLinks(0.72, "rgba(36, 92, 138, 0.96)");
  strokeLinks(0.28, "rgba(186, 220, 228, 0.88)");
}

let miniKey = "";
let miniCanvas: HTMLCanvasElement | null = null;
let miniBoundsCache: { minX: number; minY: number; maxX: number; maxY: number } | null = null;

function miniRevealCount(you: Player) {
  let seen = 0;
  for (let i = 0; i < you.vis.length; i++) if (you.vis[i]) seen += 1;
  return seen;
}

function miniUnitStamp(g: Game) {
  let s = 0;
  for (const u of g.units) s = (s + u.q * 73856093 + u.r * 19349663 + u.hp) | 0;
  return s;
}

function miniBounds(g: Game, you: Player) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let any = false;
  for (const t of g.tiles) {
    if ((you.vis[t.i] ?? 0) < 1) continue;
    const p = hexToPixel(t.q, t.r);
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
    any = true;
  }
  if (!any) {
    for (const t of g.tiles) {
      const p = hexToPixel(t.q, t.r);
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }
  const margin = HEX_SIZE * 3;
  return { minX: minX - margin, minY: minY - margin, maxX: maxX + margin, maxY: maxY + margin };
}

export function drawMinimap(ctx: CanvasRenderingContext2D, g: Game, cam: Cam, viewW: number, viewH: number) {
  const you = human(g);
  const seen = miniRevealCount(you);
  const stamp = `${g.seed}:${g.turn}:${seen}:${g.cities.length}:${miniUnitStamp(g)}`;
  if (stamp !== miniKey || !miniBoundsCache) {
    miniBoundsCache = miniBounds(g, you);
    miniKey = "";
  }
  const bounds = miniBoundsCache;
  const aspect = Math.max(0.7, (bounds.maxX - bounds.minX) / Math.max(1, bounds.maxY - bounds.minY));
  const fitH = 148;
  const fitW = Math.max(120, Math.round(fitH * aspect));
  if (ctx.canvas.width !== fitW || ctx.canvas.height !== fitH) {
    ctx.canvas.width = fitW;
    ctx.canvas.height = fitH;
    ctx.canvas.style.width = `${fitW}px`;
    ctx.canvas.style.height = `${fitH}px`;
    miniKey = "";
  }
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const key = `${stamp}:${w}x${h}`;
  if (!miniCanvas || miniKey !== key) {
    miniCanvas = document.createElement("canvas");
    miniCanvas.width = w;
    miniCanvas.height = h;
    const m = miniCanvas.getContext("2d")!;
    m.fillStyle = "#10160f";
    m.fillRect(0, 0, w, h);
    const pad = 4;
    const sc = Math.min((w - pad * 2) / Math.max(1, bounds.maxX - bounds.minX), (h - pad * 2) / Math.max(1, bounds.maxY - bounds.minY));
    const cell = Math.max(3, Math.ceil(sc * HEX_SIZE * 1.85));
    const plot = (q: number, r: number) => {
      const p = hexToPixel(q, r);
      return { x: pad + (p.x - bounds.minX) * sc, y: pad + (p.y - bounds.minY) * sc };
    };
    for (const t of g.tiles) {
      const vis = you.vis[t.i] ?? 0;
      if (vis < 1) continue;
      const atp = plot(t.q, t.r);
      if (t.elev === "mountain") m.fillStyle = "#9aa0aa";
      else if (t.feature === "forest" || t.feature === "jungle") m.fillStyle = "#2f6b32";
      else m.fillStyle = TERRAIN_TINT[t.terrain] ?? "#6ea34a";
      m.globalAlpha = vis >= 2 ? 1 : 0.55;
      m.fillRect(atp.x - cell / 2, atp.y - cell / 2, cell, cell);
      m.globalAlpha = 1;
    }
    m.strokeStyle = "#1f5fa8";
    m.lineWidth = Math.max(2, cell * 0.45);
    m.lineCap = "round";
    for (const t of g.tiles) {
      if (!t.navRiver || (you.vis[t.i] ?? 0) < 1) continue;
      const atp = plot(t.q, t.r);
      let linked = false;
      for (const [dq, dr] of [[1, 0], [0, 1], [-1, 1]] as [number, number][]) {
        const n = at(g, t.q + dq, t.r + dr);
        if (!n || (you.vis[n.i] ?? 0) < 1) continue;
        if (!n.navRiver && n.terrain !== "coast" && n.terrain !== "ocean") continue;
        const bp = plot(n.q, n.r);
        m.beginPath();
        m.moveTo(atp.x, atp.y);
        m.lineTo(bp.x, bp.y);
        m.stroke();
        linked = true;
      }
      for (const [dq, dr] of [[-1, 0], [0, -1], [1, -1]] as [number, number][]) {
        const n = at(g, t.q + dq, t.r + dr);
        if (n && n.navRiver) linked = true;
      }
      if (!linked) {
        m.fillStyle = "#1f5fa8";
        m.fillRect(atp.x - cell / 3, atp.y - cell / 3, cell * 0.66, cell * 0.66);
      }
    }
    for (const c of g.cities) {
      const tile = at(g, c.q, c.r);
      if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
      const owner = g.players.find((pl) => pl.id === c.ownerId);
      const atp = plot(c.q, c.r);
      m.fillStyle = owner ? ownerColor(owner) : "#f4ead7";
      m.beginPath();
      m.arc(atp.x, atp.y, Math.max(3.2, cell * 0.55), 0, Math.PI * 2);
      m.fill();
      m.strokeStyle = "#fff8ea";
      m.lineWidth = 1.2;
      m.stroke();
    }
    for (const u of g.units) {
      const tile = at(g, u.q, u.r);
      if (!tile || (you.vis[tile.i] ?? 0) < 2) continue;
      const owner = g.players.find((pl) => pl.id === u.ownerId);
      const atp = plot(u.q, u.r);
      m.fillStyle = u.ownerId === "barb" ? "#6b5344" : owner ? ownerColor(owner) : "#f4ead7";
      m.beginPath();
      m.arc(atp.x, atp.y, Math.max(1.6, cell * 0.28), 0, Math.PI * 2);
      m.fill();
    }
    miniKey = key;
    const bag = miniCanvas as HTMLCanvasElement & { sc?: number; minX?: number; minY?: number; pad?: number };
    bag.sc = sc;
    bag.minX = bounds.minX;
    bag.minY = bounds.minY;
    bag.pad = pad;
  }
  ctx.drawImage(miniCanvas, 0, 0);
  const bag = miniCanvas as HTMLCanvasElement & { sc?: number; minX?: number; minY?: number; pad?: number };
  const sc = bag.sc ?? 1;
  const minX = bag.minX ?? 0;
  const minY = bag.minY ?? 0;
  const pad = bag.pad ?? 4;
  const worldW = viewW / cam.z;
  const worldH = viewH / cam.z;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad + (cam.x - worldW / 2 - minX) * sc, pad + (cam.y - worldH / 2 - minY) * sc, worldW * sc, worldH * sc);
}

export function miniJump(cam: Cam, mini: HTMLCanvasElement, sx: number, sy: number) {
  const bag = miniCanvas as (HTMLCanvasElement & { sc?: number; minX?: number; minY?: number; pad?: number }) | null;
  if (!bag) return;
  const sc = bag.sc ?? 1;
  const minX = bag.minX ?? 0;
  const minY = bag.minY ?? 0;
  const pad = bag.pad ?? 4;
  const rect = mini.getBoundingClientRect();
  const x = ((sx - rect.left) / Math.max(1, rect.width)) * mini.width;
  const y = ((sy - rect.top) / Math.max(1, rect.height)) * mini.height;
  cam.x = (x - pad) / sc + minX;
  cam.y = (y - pad) / sc + minY;
}

export function tileAtScreen(g: Game, cam: Cam, w: number, h: number, sx: number, sy: number) {
  const hr = screenHex(cam, w, h, sx, sy);
  return at(g, hr.q, hr.r) ?? null;
}

export function unitLabel(u: Unit) {
  return UNITS[u.kind]?.name ?? u.kind;
}
