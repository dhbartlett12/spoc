import { BLDG_BY, CIV_BY, RESOURCES, UNITS } from "../game/data";
import { itemCost } from "../game/model";
import { DIRS, HEX_SIZE, hexToPixel, pixelToHex } from "../game/hex";
import { at, human, isWater } from "../game/model";
import { tribeOf } from "../game/peoples";
import type { City, Game, Player, Tile, Unit } from "../game/types";
import { eraBand } from "../game/eras";
import { artCulture, sprite, terrainUrl, unitArtUrl } from "./art";
import { citySprite, fortSprite, lookOf, portraitFrame, treeSprite, unitSprite } from "./paint";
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

function tileArt(t: Tile): string {
  if (t.elev === "mountain" || t.feature === "ice") return "mountain";
  if (t.feature === "jungle") return "jungle";
  if (t.feature === "forest") return "forest";
  if (t.feature === "marsh") return "marsh";
  if (t.elev === "hill") return t.terrain === "desert" ? "desert" : t.terrain === "tundra" || t.terrain === "snow" ? "tundra" : "hill";
  if (t.terrain === "lake") return "coast";
  return t.terrain;
}

function seenRes(p: Player, t: Tile) {
  if (!t.resource) return false;
  if (t.resource === "horses") return p.techs.includes("animalHusbandry");
  if (t.resource === "iron") return p.techs.includes("bronzeWorking");
  return true;
}

export function drawMap(ctx: CanvasRenderingContext2D, g: Game, cam: Cam, opts: DrawOpts) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1a2218");
  sky.addColorStop(1, "#0e1410");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const now = performance.now();
  prune(now);
  const sh = shakeOffset(now);
  ctx.save();
  ctx.translate(sh.x, sh.y);
  const you = human(g);
  const r = HEX_SIZE * cam.z * 0.98;
  for (const t of g.tiles) {
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    if (x < -r * 2 || y < -r * 2 || x > w + r * 2 || y > h + r * 2) continue;
    const vis = you.vis[t.i] ?? 0;
    if (vis === 0) {
      poly(ctx, x, y, r);
      ctx.fillStyle = "#141c16";
      ctx.fill();
      ctx.strokeStyle = "rgba(40,52,38,0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
      continue;
    }
    const art = sprite(terrainUrl(tileArt(t)));
    ctx.save();
    poly(ctx, x, y, r * 1.04);
    ctx.clip();
    if (art) {
      const side = r * 2.28;
      const j = ((t.q * 17 + t.r * 9) % 5) - 2;
      ctx.drawImage(art, x - side / 2 + j, y - side / 2, side, side);
    } else {
      ctx.fillStyle = TERRAIN_TINT[t.terrain] ?? "#888";
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 6; i++) {
      const n = step(g, t, i);
      if (!n || (you.vis[n.i] ?? 0) === 0) continue;
      if (n.terrain === t.terrain && n.feature === t.feature && n.elev === t.elev) continue;
      const a0 = (Math.PI / 180) * (60 * i - 30);
      const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
      const mx = x + r * 0.92 * Math.cos((a0 + a1) / 2);
      const my = y + r * 0.92 * Math.sin((a0 + a1) / 2);
      const bleed = ctx.createRadialGradient(mx, my, 1, mx, my, r * 0.55);
      bleed.addColorStop(0, TERRAIN_TINT[n.terrain] ?? "#888");
      bleed.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = bleed;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
    }
    if (!isWater(t)) {
      let shore = false;
      for (let i = 0; i < 6; i++) {
        const n = step(g, t, i);
        if (n && isWater(n)) shore = true;
      }
      if (shore) {
        const wet = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
        wet.addColorStop(0, "rgba(0,0,0,0)");
        wet.addColorStop(1, "rgba(90, 170, 190, 0.28)");
        ctx.fillStyle = wet;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    } else {
      const deep = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
      deep.addColorStop(0, "rgba(180, 220, 230, 0.18)");
      deep.addColorStop(1, "rgba(10, 40, 70, 0.22)");
      ctx.fillStyle = deep;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (t.elev === "hill" && t.feature !== "forest" && t.feature !== "jungle") {
      const shade = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      shade.addColorStop(0, "rgba(255,255,255,0.18)");
      shade.addColorStop(0.55, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(40,30,10,0.32)");
      ctx.fillStyle = shade;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
    if (t.riverEdges && !isWater(t) && t.elev !== "mountain") {
      ctx.strokeStyle = "rgba(92, 168, 196, 0.95)";
      ctx.lineWidth = Math.max(2.4, 3.1 * cam.z);
      ctx.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        if ((t.riverEdges & (1 << i)) === 0) continue;
        const a0 = (Math.PI / 180) * (60 * i - 30);
        const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
        const x0 = x + r * 0.9 * Math.cos(a0);
        const y0 = y + r * 0.9 * Math.sin(a0);
        const x1 = x + r * 0.9 * Math.cos(a1);
        const y1 = y + r * 0.9 * Math.sin(a1);
        const bend = ((t.q + t.r + i) % 2 === 0 ? 1 : -1) * r * 0.12;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2 - bend, x1, y1);
        ctx.stroke();
        ctx.strokeStyle = "rgba(214, 236, 232, 0.55)";
        ctx.lineWidth = Math.max(1, 1.2 * cam.z);
        ctx.stroke();
        ctx.strokeStyle = "rgba(92, 168, 196, 0.95)";
        ctx.lineWidth = Math.max(2.4, 3.1 * cam.z);
      }
    }
    if (isWater(t)) {
      for (let i = 0; i < 6; i++) {
        const n = step(g, t, i);
        if (!n || isWater(n)) continue;
        const a0 = (Math.PI / 180) * (60 * i - 30);
        const a1 = (Math.PI / 180) * (60 * (i + 1) - 30);
        ctx.strokeStyle = "rgba(244, 250, 246, 0.7)";
        ctx.lineWidth = Math.max(2, 2.4 * cam.z);
        ctx.beginPath();
        ctx.moveTo(x + r * 0.92 * Math.cos(a0), y + r * 0.92 * Math.sin(a0));
        ctx.quadraticCurveTo(x + r * 0.78 * Math.cos((a0 + a1) / 2), y + r * 0.78 * Math.sin((a0 + a1) / 2), x + r * 0.92 * Math.cos(a1), y + r * 0.92 * Math.sin(a1));
        ctx.stroke();
      }
    }
    drawImprovement(ctx, t, x, y, r, cam.z);
    if (vis >= 1 && t.resource && seenRes(you, t)) drawResource(ctx, t.resource, x - r * 0.22, y + r * 0.18, r * 0.42);
    if (t.road) {
      ctx.strokeStyle = "rgba(122, 86, 48, 0.9)";
      ctx.lineWidth = Math.max(2, 2.6 * cam.z);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - r * 0.34, y + r * 0.1);
      ctx.quadraticCurveTo(x, y - r * 0.04, x + r * 0.34, y + r * 0.02);
      ctx.stroke();
    }
    if (t.ownerId && t.ownerId !== "barb") {
      const owner = g.players.find((pl) => pl.id === t.ownerId);
      if (owner) {
        ctx.strokeStyle = ownerColor(owner);
        ctx.globalAlpha = vis === 2 ? 0.85 : 0.4;
        ctx.lineWidth = Math.max(2, 2.4 * cam.z);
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
    if (opts.hover && opts.hover.q === t.q && opts.hover.r === t.r) {
      ctx.strokeStyle = "#f6f1e4";
      ctx.lineWidth = 2;
      poly(ctx, x, y, r);
      ctx.stroke();
    }
    if (vis === 1) {
      const fog = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
      fog.addColorStop(0, "rgba(12,16,14,0.28)");
      fog.addColorStop(1, "rgba(12,16,14,0.55)");
      ctx.fillStyle = fog;
      poly(ctx, x, y, r);
      ctx.fill();
    }
  }
  type Piece = { y: number; draw: () => void };
  const pieces: Piece[] = [];
  for (const t of g.tiles) {
    const vis = you.vis[t.i] ?? 0;
    if (vis < 1) continue;
    const p = hexToPixel(t.q, t.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    if (x < -r * 3 || y < -r * 3 || x > w + r * 3 || y > h + r * 3) continue;
    const cityHere = g.cities.some((c) => c.q === t.q && c.r === t.r);
    if (!cityHere && (t.feature === "forest" || t.feature === "jungle" || t.elev === "hill" || t.elev === "mountain")) {
      const kind = t.elev === "mountain" ? "mountain" : t.feature === "jungle" ? "jungle" : t.feature === "forest" ? "forest" : "hill";
      pieces.push({
        y,
        draw: () => {
          const img = treeSprite(kind);
          const hgt = (kind === "mountain" ? 46 : 34) * cam.z;
          ctx.drawImage(img, x - hgt * 0.48, y - hgt * 0.78, hgt * 0.96, hgt);
        },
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
    pieces.push({ y: y + 2, draw: () => drawCity(ctx, g, c, x, y, cam.z, owner ? ownerColor(owner) : "#888", rising, now) });
  }
  for (const camp of g.camps) {
    const tile = at(g, camp.q, camp.r);
    if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
    const p = hexToPixel(camp.q, camp.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    pieces.push({
      y,
      draw: () => {
        ctx.fillStyle = "#5c4030";
        ctx.beginPath();
        ctx.moveTo(x, y - 10 * cam.z);
        ctx.lineTo(x + 9 * cam.z, y + 6 * cam.z);
        ctx.lineTo(x - 9 * cam.z, y + 6 * cam.z);
        ctx.fill();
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
    const military = list.find((u) => (UNITS[u.kind]?.str ?? 0) > 0) ?? list[0];
    const extras = list.filter((u) => u.id !== military.id);
    const u = military;
    const spot = unitSpot(u, cam, w, h, now);
    const housed = g.cities.some((c) => c.q === u.q && c.r === u.r);
    const ux = spot.x + (housed ? 34 * cam.z : 0);
    const uy = spot.y + (housed ? 18 * cam.z : 0);
    if (ux < -80 || uy < -80 || ux > w + 80 || uy > h + 80) continue;
    pieces.push({
      y: uy + 4,
      draw: () => {
        drawUnit(ctx, g, u, ux, uy, cam.z, opts.selected === u.id || extras.some((o) => o.id === opts.selected), opts.pulse, now);
        if (extras.length) {
          ctx.fillStyle = "#f4ead7";
          ctx.beginPath();
          ctx.arc(ux + 16 * cam.z, uy - 28 * cam.z, 8 * cam.z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#1c1914";
          ctx.font = `600 ${Math.max(10, 11 * cam.z)}px 'Source Sans 3', sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(String(extras.length + 1), ux + 16 * cam.z, uy - 24 * cam.z);
        }
      },
    });
  }
  pieces.sort((a, b) => a.y - b.y);
  for (const piece of pieces) piece.draw();
  if (settle) drawSettle(ctx, settle, cam, w, h);
  for (const gh of ghosts(now)) {
    const p = hexToPixel(gh.q, gh.r);
    const x = (p.x - cam.x) * cam.z + w / 2;
    const y = (p.y - cam.y) * cam.z + h / 2;
    const age = (now - gh.t0) / 280;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    const img = sprite(unitArtUrl(gh.culture, gh.kind));
    const hgt = 68 * cam.z * (1 - age * 0.35);
    if (img) {
      const wdt = hgt * (img.naturalWidth / img.naturalHeight);
      ctx.drawImage(img, x - wdt / 2, y - hgt, wdt, hgt);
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
  for (const fx of g.fx) {
    const born = fxSeen.get(fx) ?? now;
    if (!fxSeen.has(fx)) fxSeen.set(fx, now);
    const age = Math.min(1, (now - born) / 280);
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
  const look = lookOf(owner?.tribeId ?? "", tribe?.sphere ?? "");
  const era = eraBand(g.turn).id;
  const img = citySprite(look, era, c.pop, color, c.capital, c.buildings, coastCity(g, c) || c.buildings.includes("harbor"));
  const hgt = (c.pop <= 1 ? 124 : 108 + Math.min(28, c.pop * 2)) * z;
  const wdt = hgt * (img.width / img.height);
  const grow = Math.max(0.15, Math.min(1, rise));
  ctx.save();
  ctx.globalAlpha = 0.35 + grow * 0.65;
  ctx.drawImage(img, x - wdt / 2, y - hgt * grow + 8 * z, wdt, hgt * grow);
  ctx.restore();
  if (z > 0.55) {
    const puff = ((now / 700) % 1);
    ctx.fillStyle = `rgba(230,230,230,${0.28 * (1 - puff)})`;
    ctx.beginPath();
    ctx.arc(x + 8 * z, y - hgt * 0.72 - puff * 10 * z, (3 + puff * 4) * z, 0, Math.PI * 2);
    ctx.fill();
  }
  const q = c.queue[0];
  const prod = q ? (q.kind === "unit" ? UNITS[q.id]?.name ?? q.id : BLDG_BY[q.id]?.name ?? q.id) : "Idle";
  ctx.font = "600 14px Fraunces, Georgia, serif";
  const nameW = ctx.measureText(c.name).width;
  const bw = Math.max(108, nameW + 52);
  const bh = 28;
  const bx = Math.round(x - bw / 2);
  const by = Math.round(y - hgt * 0.92 - bh);
  ctx.fillStyle = "rgba(18, 22, 18, 0.88)";
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = color;
  ctx.fillRect(bx, by, 6, bh);
  ctx.strokeStyle = "rgba(196, 163, 106, 0.8)";
  ctx.lineWidth = 1;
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
  ctx.font = "600 11px 'Source Sans 3', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(c.pop), bx + 20, by + 14);
  ctx.textAlign = "left";
  ctx.font = "600 13px Fraunces, Georgia, serif";
  ctx.fillText(c.name, bx + 34, by + 14);
  ctx.textBaseline = "alphabetic";
  void prod;
}

function drawSettle(ctx: CanvasRenderingContext2D, settle: { q: number; r: number; t: number; name: string; color: string; pop: number }, cam: Cam, w: number, h: number) {
  const p = hexToPixel(settle.q, settle.r);
  const x = (p.x - cam.x) * cam.z + w / 2;
  const y = (p.y - cam.y) * cam.z + h / 2;
  const dust = Math.min(1, settle.t * 1.4);
  ctx.fillStyle = `rgba(196, 168, 112, ${0.35 * (1 - dust)})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 18 + dust * 28, 8 + dust * 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const unfurl = Math.max(0, Math.min(1, (settle.t - 0.35) / 0.45));
  if (unfurl > 0) {
    const bw = 150 * unfurl;
    const bh = 36;
    ctx.fillStyle = settle.color;
    ctx.fillRect(x - 2, y - 78, 3, 28);
    ctx.fillStyle = "rgba(244, 234, 215, 0.96)";
    ctx.fillRect(x + 2, y - 78, bw, bh * unfurl);
    ctx.fillStyle = "#1c1914";
    ctx.font = "600 16px Fraunces, Georgia, serif";
    ctx.textAlign = "left";
    if (unfurl > 0.7) ctx.fillText(`${settle.name}  ·  ${settle.pop}`, x + 10, y - 54);
  }
}

function drawImprovement(ctx: CanvasRenderingContext2D, t: Tile, x: number, y: number, r: number, z: number) {
  if (!t.improvement || t.pillaged) return;
  if (t.improvement === "farm" || t.improvement === "irrigation" || t.improvement === "plantation") {
    ctx.strokeStyle = t.improvement === "plantation" ? "rgba(90, 120, 40, 0.8)" : "rgba(196, 164, 64, 0.85)";
    ctx.lineWidth = Math.max(1, 1.2 * z);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.35, y + i * 3 * z);
      ctx.lineTo(x + r * 0.35, y + i * 3 * z - 2);
      ctx.stroke();
    }
  } else if (t.improvement === "mine" || t.improvement === "quarry") {
    ctx.fillStyle = "#6d6458";
    ctx.beginPath();
    ctx.moveTo(x - 6 * z, y + 4 * z);
    ctx.lineTo(x, y - 6 * z);
    ctx.lineTo(x + 7 * z, y + 4 * z);
    ctx.fill();
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(x - 2 * z, y, 4 * z, 4 * z);
  } else if (t.improvement === "pasture") {
    ctx.strokeStyle = "rgba(90, 64, 32, 0.8)";
    ctx.strokeRect(x - r * 0.28, y - r * 0.12, r * 0.56, r * 0.28);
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
  const pose = striking ? "attack" : hop ? "walk" : u.fortify > 0 ? "fortify" : u.kind === "settler" && liveSettle(now) ? "found" : "idle";
  const frame = pace === "off" ? 0 : Math.floor(pulse * (pace === "fast" ? 2 : 1)) % 2;
  const hgt = 76 * z;
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(x, y + 8 * z, 12 * z, 4.2 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(x, y + 6 * z, 10 * z, 3.4 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  if (selected) {
    const beat = pace === "off" ? 1 : 1 + 0.14 * Math.sin(pulse * 8);
    ctx.strokeStyle = `rgba(244, 236, 216, ${0.75 + 0.25 * Math.sin(pulse * 8)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * z, 15 * z * beat, 6 * z * beat, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (img) {
    const sheet = portraitFrame(img, col, pose, frame, hgt);
    ctx.drawImage(sheet, x - sheet.width / 2, y - sheet.height + 10 * z);
  } else {
    const sheet = unitSprite(u.kind, col, frame, pose);
    ctx.drawImage(sheet, x - 28 * z, y - 68 * z, 56 * z, 72 * z);
  }
  const hp = Math.max(0, Math.min(1, u.hp / 100));
  const bw = 20 * z;
  ctx.fillStyle = "rgba(20,16,12,0.8)";
  ctx.fillRect(x - bw / 2, y + 12 * z, bw, 3.5 * z);
  ctx.fillStyle = hp > 0.55 ? "#7dbe6a" : "#d06048";
  ctx.fillRect(x - bw / 2, y + 12 * z, bw * hp, 3.5 * z);
}

function drawResource(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, s: number) {
  const kind = RESOURCES[id]?.kind;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = kind === "luxury" ? "rgba(196, 154, 64, 0.55)" : kind === "strategic" ? "rgba(70, 78, 88, 0.5)" : "rgba(62, 107, 50, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.28, s * 0.7, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, s * 0.08);
  ctx.strokeStyle = "#2a2118";
  if (id === "fish") {
    ctx.fillStyle = "#d8e6ee";
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.46, s * 0.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (id === "wheat" || id === "cotton") {
    ctx.strokeStyle = id === "wheat" ? "#c4a036" : "#efe6c8";
    for (const dx of [-0.18, 0, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(s * dx, s * 0.28);
      ctx.lineTo(s * dx, -s * 0.32);
      ctx.stroke();
    }
  } else if (id === "horses" || id === "cattle" || id === "sheep" || id === "deer") {
    ctx.fillStyle = id === "horses" ? "#6b4423" : id === "sheep" ? "#efe6d2" : "#8a5a32";
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.38, s * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(s * 0.22, -s * 0.28, s * 0.12, s * 0.28);
  } else if (id === "iron" || id === "goldOre" || id === "gems" || id === "stone" || id === "marble" || id === "salt") {
    ctx.fillStyle = id === "goldOre" ? "#e0b84a" : id === "gems" ? "#6a4ea0" : id === "iron" ? "#6d7380" : "#cfc3a4";
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.4);
    ctx.lineTo(s * 0.34, s * 0.08);
    ctx.lineTo(s * 0.12, s * 0.32);
    ctx.lineTo(-s * 0.28, s * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = kind === "luxury" ? "#8a3d62" : "#3f7a38";
    ctx.beginPath();
    ctx.arc(0, -s * 0.04, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f5a28";
    ctx.fillRect(-s * 0.04, s * 0.1, s * 0.08, s * 0.22);
  }
  ctx.restore();
}

function step(g: Game, t: Tile, i: number) {
  const d = DIRS[i];
  return at(g, t.q + d[0], t.r + d[1]);
}

let miniKey = "";
let miniCanvas: HTMLCanvasElement | null = null;

export function drawMinimap(ctx: CanvasRenderingContext2D, g: Game, cam: Cam, viewW: number, viewH: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const you = human(g);
  let seen = 0;
  for (let i = 0; i < you.vis.length; i++) if (you.vis[i]) seen += 1;
  const key = `${g.turn}:${seen}:${g.cities.length}:${w}x${h}`;
  if (!miniCanvas || miniKey !== key) {
    miniCanvas = document.createElement("canvas");
    miniCanvas.width = w;
    miniCanvas.height = h;
    const m = miniCanvas.getContext("2d")!;
    m.fillStyle = "#0c1418";
    m.fillRect(0, 0, w, h);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const t of g.tiles) {
      const p = hexToPixel(t.q, t.r);
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = 4;
    const sc = Math.min((w - pad * 2) / Math.max(1, maxX - minX), (h - pad * 2) / Math.max(1, maxY - minY));
    const cell = Math.max(3, Math.ceil(sc * HEX_SIZE * 2.1));
    for (const t of g.tiles) {
      const p = hexToPixel(t.q, t.r);
      const vis = you.vis[t.i] ?? 0;
      const x = pad + (p.x - minX) * sc;
      const y = pad + (p.y - minY) * sc;
      if (t.elev === "mountain") m.fillStyle = vis ? "#9aa0aa" : "#3a4048";
      else if (t.feature === "forest" || t.feature === "jungle") m.fillStyle = vis ? "#2f6b32" : "#1a3320";
      else m.fillStyle = TERRAIN_TINT[t.terrain] ?? "#666";
      m.globalAlpha = vis ? 1 : 0.38;
      m.fillRect(x, y, cell, cell);
      m.globalAlpha = 1;
      if (vis > 0 && t.ownerId && t.ownerId !== "barb") {
        const owner = g.players.find((pl) => pl.id === t.ownerId);
        if (owner) {
          m.fillStyle = ownerColor(owner);
          m.globalAlpha = 0.45;
          m.fillRect(x, y, cell, Math.max(1, cell * 0.28));
          m.globalAlpha = 1;
        }
      }
    }
    for (const c of g.cities) {
      const tile = at(g, c.q, c.r);
      if (!tile || (you.vis[tile.i] ?? 0) < 1) continue;
      const owner = g.players.find((pl) => pl.id === c.ownerId);
      const p = hexToPixel(c.q, c.r);
      m.fillStyle = owner ? ownerColor(owner) : "#fff";
      m.beginPath();
      m.arc(pad + (p.x - minX) * sc + cell / 2, pad + (p.y - minY) * sc + cell / 2, Math.max(2.5, cell * 0.7), 0, Math.PI * 2);
      m.fill();
      m.strokeStyle = "#f6f1e4";
      m.lineWidth = 1;
      m.stroke();
    }
    miniKey = key;
    (miniCanvas as HTMLCanvasElement & { sc?: number; minX?: number; minY?: number; pad?: number }).sc = sc;
    (miniCanvas as HTMLCanvasElement & { minX?: number }).minX = minX;
    (miniCanvas as HTMLCanvasElement & { minY?: number }).minY = minY;
    (miniCanvas as HTMLCanvasElement & { pad?: number }).pad = pad;
  }
  ctx.drawImage(miniCanvas, 0, 0);
  const bag = miniCanvas as HTMLCanvasElement & { sc?: number; minX?: number; minY?: number; pad?: number };
  const sc = bag.sc ?? 1;
  const minX = bag.minX ?? 0;
  const minY = bag.minY ?? 0;
  const pad = bag.pad ?? 4;
  const worldW = viewW / cam.z;
  const worldH = viewH / cam.z;
  ctx.strokeStyle = "#f3ead6";
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + (cam.x - worldW / 2 - minX) * sc, pad + (cam.y - worldH / 2 - minY) * sc, worldW * sc, worldH * sc);
}

export function tileAtScreen(g: Game, cam: Cam, w: number, h: number, sx: number, sy: number) {
  const hr = screenHex(cam, w, h, sx, sy);
  return at(g, hr.q, hr.r) ?? null;
}

export function unitLabel(u: Unit) {
  return UNITS[u.kind]?.name ?? u.kind;
}
