/** Original 3/4 sprites, painted once into an atlas and reused. */

export type CityLook = "med" | "north" | "steppe" | "east" | "africa" | "americas";

const atlas = new Map<string, HTMLCanvasElement>();

function sheet(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const hit = atlas.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  atlas.set(key, c);
  return c;
}

const MED = new Set(["latins", "hellenes", "iberians", "phoenicians", "hebrews", "samaritans", "philistines", "arameans", "transjordanians", "nabataeans", "egyptians"]);
const STEPPE = new Set(["scythians", "turks", "mongols", "arabs", "persians"]);
const EAST = new Set(["han", "yamato", "koreans", "khmer", "indo-aryans", "tamils"]);
const AFRICA = new Set(["aksumites", "mande", "bantu", "swahili"]);
const NORTH = new Set(["franks", "saxons", "norse", "goths", "lombards", "gauls", "britons", "rus", "poles", "serbs"]);

export function lookOf(tribeId: string, sphere = ""): CityLook {
  if (MED.has(tribeId)) return "med";
  if (NORTH.has(tribeId)) return "north";
  if (STEPPE.has(tribeId)) return "steppe";
  if (EAST.has(tribeId)) return "east";
  if (AFRICA.has(tribeId)) return "africa";
  if (/america|oceania|polynes/i.test(sphere)) return "americas";
  return "north";
}

export const LOOK_TRIBE: Record<CityLook, string> = {
  med: "latins",
  north: "franks",
  steppe: "scythians",
  east: "han",
  africa: "mande",
  americas: "franks",
};

export function sizeBand(pop: number): number {
  if (pop >= 13) return 3;
  if (pop >= 8) return 2;
  if (pop >= 4) return 1;
  return 0;
}

function rgb(hex: string): [number, number, number] {
  const n = hex.replace("#", "");
  const v = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(hex: string, amt: number): string {
  const [r, g, b] = rgb(hex.startsWith("#") ? hex : "#888888");
  const t = (n: number) => Math.max(0, Math.min(255, Math.round(n + amt)));
  return `rgb(${t(r)},${t(g)},${t(b)})`;
}

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.28) {
  ctx.fillStyle = `rgba(28, 18, 8, ${a})`;
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, d: number, h: number, wall: string) {
  const top = ctx.createLinearGradient(x, y - h - d, x + w, y - h);
  top.addColorStop(0, mix(wall, 28));
  top.addColorStop(1, mix(wall, 8));
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w, y - h);
  ctx.lineTo(x + w + d, y - h - d * 0.48);
  ctx.lineTo(x + d, y - h - d * 0.48);
  ctx.closePath();
  ctx.fill();
  const face = ctx.createLinearGradient(x, y - h, x, y);
  face.addColorStop(0, mix(wall, 10));
  face.addColorStop(1, mix(wall, -8));
  ctx.fillStyle = face;
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = mix(wall, -36);
  ctx.beginPath();
  ctx.moveTo(x + w, y - h);
  ctx.lineTo(x + w + d, y - h - d * 0.48);
  ctx.lineTo(x + w + d, y - d * 0.48);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
}

interface Pal { wall: string; roof: string; trim: string; accent: string }

function palette(look: CityLook, era: string): Pal {
  if (era === "modern") return { wall: "#c8c2b6", roof: "#5c6570", trim: "#8d8680", accent: "#d5e4f0" };
  if (era === "industrial") return { wall: look === "med" ? "#e4d0bc" : "#b5684a", roof: "#6a4034", trim: "#7a5340", accent: "#c4a36a" };
  if (era === "tribal") return { wall: look === "north" ? "#c4a574" : "#e6d3a4", roof: "#8a6232", trim: "#6b4423", accent: "#efe0b8" };
  if (era === "renaissance") return { wall: "#f0e2c4", roof: "#8a3a32", trim: "#7a5a38", accent: "#f4e2b0" };
  if (era === "medieval" || era === "classical") {
    if (look === "med") return { wall: "#d9d0c2", roof: "#6e3a32", trim: "#8a8174", accent: "#c4b49a" };
    if (look === "africa") return { wall: "#c4a06a", roof: "#5c3a22", trim: "#7a5a32", accent: "#e0c48a" };
    if (look === "east") return { wall: "#efe2c4", roof: "#6e2420", trim: "#8a7040", accent: "#d4b45a" };
    if (look === "steppe") return { wall: "#e4d2a8", roof: "#2f5c68", trim: "#8a7040", accent: "#c4a36a" };
    if (look === "americas") return { wall: "#cbb888", roof: "#4e5a30", trim: "#8a7a52", accent: "#d8c898" };
    return { wall: "#cfc0a4", roof: "#4a3028", trim: "#5c4634", accent: "#e0c890" };
  }
  if (look === "med") return { wall: era === "tribal" ? "#efe4cc" : "#f6f1e6", roof: "#c45a32", trim: "#d9c7a2", accent: "#efe6d2" };
  if (look === "africa") return { wall: "#d2ae74", roof: "#8a5a28", trim: "#a67c45", accent: "#e6d3a4" };
  if (look === "east") return { wall: "#f3e6c8", roof: "#9a2e28", trim: "#c4a36a", accent: "#f0d48a" };
  if (look === "steppe") return { wall: "#f0e2bc", roof: "#3d7a8c", trim: "#c4a36a", accent: "#d4b45a" };
  if (look === "americas") return { wall: "#dcc89a", roof: "#6b7a3a", trim: "#b7aa78", accent: "#e7d7a8" };
  return { wall: era === "tribal" ? "#c4a574" : "#ead8b4", roof: era === "tribal" ? "#8a6232" : "#7a3428", trim: "#6b4423", accent: "#f0d48a" };
}

function roof(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, d: number, look: CityLook, color: string, era: string) {
  ctx.fillStyle = color;
  if (era === "modern") {
    ctx.fillStyle = mix(color, 8);
    ctx.fillRect(x - 1, y - 3, w + 2, 4);
    return;
  }
  if (look === "east") {
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 1);
    ctx.quadraticCurveTo(x + w * 0.5, y - 16, x + w + d + 5, y - d * 0.48);
    ctx.lineTo(x + w + d, y - d * 0.48 + 4);
    ctx.quadraticCurveTo(x + w * 0.5, y - 6, x, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix(color, 36);
    ctx.fillRect(x + w * 0.42, y - 14, 3, 7);
  } else if (look === "med") {
    ctx.fillStyle = mix(color, 12);
    ctx.fillRect(x - 1, y - 5, w + 3, 6);
    ctx.fillStyle = mix(color, -22);
    ctx.fillRect(x + w, y - 7, d + 1, 5);
    ctx.strokeStyle = mix(color, -40);
    ctx.lineWidth = 0.8;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (w * i) / 4, y - 5);
      ctx.lineTo(x + (w * i) / 4, y + 1);
      ctx.stroke();
    }
  } else if ((look === "africa" || look === "steppe") && (era === "tribal" || era === "ancient")) {
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 1);
    ctx.lineTo(x + w * 0.5, y - 18);
    ctx.lineTo(x + w + 3, y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = mix(color, -28);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 2);
    ctx.lineTo(x + w * 0.5, y - 15);
    ctx.stroke();
  } else if (look === "steppe") {
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y - 2, w * 0.58, 9, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = mix(color, 28);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.4, y - 7, w * 0.22, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (look === "americas") {
    ctx.fillRect(x - 1, y - 4, w + 2, 5);
    ctx.fillStyle = mix(color, -18);
    ctx.fillRect(x + 2, y - 8, w - 4, 4);
  } else {
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 1);
    ctx.lineTo(x + w * 0.5, y - 15);
    ctx.lineTo(x + w + d + 1, y - d * 0.48);
    ctx.lineTo(x + w, y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix(color, 26);
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 1);
    ctx.lineTo(x + w * 0.5, y - 15);
    ctx.lineTo(x + w * 0.5, y - 10);
    ctx.lineTo(x, y + 1);
    ctx.fill();
  }
}

function house(ctx: CanvasRenderingContext2D, x: number, y: number, look: CityLook, era: string, scale: number, seed: number) {
  const pal = palette(look, era);
  const w = (22 + hash(seed) * 8) * scale;
  const h = (16 + hash(seed + 2) * 9) * scale;
  const d = 6 * scale;
  shadow(ctx, x + w * 0.5, y, w * 0.62, 3.4, 0.3);
  if (look === "steppe" && (era === "tribal" || era === "ancient")) {
    ctx.fillStyle = pal.wall;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y - 5, w * 0.58, h * 0.72, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = mix(pal.wall, -26);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.64, y - 5, w * 0.22, h * 0.55, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(x + w * 0.4, y - 9, 4, 7);
    return;
  }
  if (look === "africa" && era === "tribal") {
    ctx.fillStyle = pal.wall;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y - 2, w * 0.5, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    roof(ctx, x, y - h * 0.35, w, d, look, pal.roof, era);
    return;
  }
  block(ctx, x, y, w, d, h, pal.wall);
  if (look === "north" && era !== "modern" && era !== "industrial") {
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - h);
    ctx.lineTo(x + 2, y);
    ctx.moveTo(x + w - 2, y - h);
    ctx.lineTo(x + w - 2, y);
    ctx.stroke();
  }
  roof(ctx, x, y - h, w, d, look, pal.roof, era);
  ctx.fillStyle = "#3a2a18";
  ctx.fillRect(x + w * 0.38, y - h * 0.52, Math.max(3, w * 0.2), h * 0.52);
  ctx.fillStyle = era === "modern" || era === "industrial" ? "#d5e4f0" : "#f0d48a";
  ctx.fillRect(x + w * 0.12, y - h * 0.62, 3, 3.2);
  if (w > 16) ctx.fillRect(x + w * 0.68, y - h * 0.62, 3, 3.2);
  if (hash(seed + 5) > 0.55 && era !== "tribal") {
    ctx.fillStyle = mix(pal.trim, -10);
    ctx.fillRect(x + w * 0.72, y - h - 10 * scale, 3.2 * scale, 10 * scale);
    ctx.fillStyle = "rgba(230,230,230,0.55)";
    ctx.beginPath();
    ctx.arc(x + w * 0.74, y - h - 12 * scale, 2.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function landmark(ctx: CanvasRenderingContext2D, look: CityLook, era: string, color: string, capital: boolean, band: number) {
  const pal = palette(look, era);
  const tall = 34 + band * 12 + (capital ? 16 : 0);
  const x = 108;
  const y = 148;
  shadow(ctx, x + 12, y, 20, 6, 0.32);
  if (era === "modern") {
    block(ctx, x, y, 22, 8, tall, "#8b97a4");
    ctx.fillStyle = "#d5e4f0";
    for (let i = 0; i < 6; i++) ctx.fillRect(x + 5, y - tall + 8 + i * 8, 4, 4);
    ctx.fillRect(x + 13, y - tall + 8 + iSafe(tall), 4, 4);
  } else if (look === "east") {
    const tiers = 3 + (capital ? 1 : 0) + (band > 1 ? 1 : 0);
    for (let i = 0; i < tiers; i++) {
      const yy = y - i * 13;
      block(ctx, x - i, yy, 24 + i * 2, 8, 11, pal.wall);
      roof(ctx, x - 4 - i, yy - 11, 28 + i * 2, 9, "east", pal.roof, era);
    }
  } else if (look === "med") {
    block(ctx, x, y, 28, 9, tall * 0.42, pal.wall);
    ctx.fillStyle = pal.accent;
    for (let i = 0; i < 5; i++) ctx.fillRect(x + 3 + i * 5, y - tall * 0.42, 3, tall * 0.34);
    ctx.fillStyle = pal.roof;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - tall * 0.42);
    ctx.lineTo(x + 14, y - tall * 0.42 - 14);
    ctx.lineTo(x + 31, y - tall * 0.42);
    ctx.fill();
    if (capital || era === "classical" || era === "medieval") {
      ctx.fillStyle = "#efe6d2";
      ctx.beginPath();
      ctx.arc(x + 14, y - tall * 0.42 - 8, 8, Math.PI, 0);
      ctx.fill();
    }
  } else if (look === "africa") {
    block(ctx, x, y, 22, 8, tall * 0.38, pal.wall);
    block(ctx, x + 4, y - tall * 0.38, 14, 6, tall * 0.28, mix(pal.wall, 12));
    roof(ctx, x + 2, y - tall * 0.66, 18, 7, "africa", pal.roof, era);
  } else if (look === "steppe") {
    block(ctx, x, y, 26, 9, tall * 0.36, pal.wall);
    ctx.fillStyle = "#3d7a8c";
    ctx.beginPath();
    ctx.ellipse(x + 13, y - tall * 0.36, 16, 13, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#d4b45a";
    ctx.fillRect(x + 12, y - tall * 0.36 - 18, 2.4, 10);
    ctx.beginPath();
    ctx.arc(x + 13.2, y - tall * 0.36 - 18, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (look === "americas") {
    for (let i = 0; i < 5; i++) block(ctx, x + i * 3.2, y - i * 8, 32 - i * 6, 8, 8, pal.wall);
  } else {
    block(ctx, x, y, 22, 8, tall * 0.72, pal.trim);
    ctx.fillStyle = pal.roof;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - tall * 0.72);
    ctx.lineTo(x + 11, y - tall * 0.72 - 18);
    ctx.lineTo(x + 25, y - tall * 0.72);
    ctx.fill();
    if (era === "medieval" || era === "renaissance" || capital) {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(x + 8, y - tall * 0.72 - 8, 6, 10);
    }
  }
  if (capital) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 12, y - tall - 10, 3, 18);
    ctx.beginPath();
    ctx.moveTo(x + 15, y - tall - 10);
    ctx.lineTo(x + 30, y - tall - 4);
    ctx.lineTo(x + 15, y - tall + 2);
    ctx.fill();
  }
}

function iSafe(tall: number) {
  return Math.min(40, tall * 0.2);
}

const SPOTS: [number, number, number][] = [
  [36, 132, 0.92], [58, 140, 1], [82, 136, 0.88], [132, 138, 0.95], [156, 128, 0.86],
  [44, 116, 0.84], [68, 118, 0.9], [148, 114, 0.82], [168, 108, 0.78], [52, 102, 0.76],
  [160, 96, 0.74], [40, 90, 0.7], [74, 96, 0.8], [150, 88, 0.72], [90, 124, 0.86],
  [120, 128, 0.9], [60, 150, 0.8], [140, 148, 0.84], [100, 108, 0.78], [128, 104, 0.8],
  [48, 146, 0.74], [170, 140, 0.7], [86, 150, 0.76], [112, 146, 0.82], [96, 88, 0.68],
];

export function citySprite(look: CityLook, era: string, pop: number, color: string, capital: boolean, buildings: string[], harbor: boolean): HTMLCanvasElement {
  const band = sizeBand(pop);
  const marks = buildings.filter((b) => ["walls", "temple", "castle", "market", "harbor", "shrine", "cathedral", "starfort", "library"].includes(b)).sort().join(",");
  const key = `city:${look}:${era}:${band}:${color}:${capital ? 1 : 0}:${marks}:${harbor ? 1 : 0}`;
  return sheet(key, 220, 196, (ctx) => {
    const pal = palette(look, era);
    const ground = ctx.createRadialGradient(104, 150, 10, 110, 156, 108);
    ground.addColorStop(0, "rgba(120, 92, 52, 0.55)");
    ground.addColorStop(0.72, "rgba(96, 78, 42, 0.28)");
    ground.addColorStop(1, "rgba(90, 120, 50, 0)");
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.ellipse(110, 160, 108, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c4a24a";
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(18 + i * 7, 150, 4, 12);
      ctx.fillStyle = i % 2 ? "#b8923e" : "#d4b45a";
    }
    ctx.fillStyle = "#3f7a38";
    for (const [ox, oy] of [[176, 148], [186, 154], [168, 156]] as const) {
      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(ox - 1, oy, 2, 6);
      ctx.fillStyle = "#3f7a38";
    }
    if (harbor || buildings.includes("harbor")) {
      ctx.fillStyle = "#3a78a4";
      ctx.fillRect(8, 164, 48, 16);
      ctx.fillStyle = "#8a6232";
      ctx.fillRect(16, 156, 28, 5);
      ctx.fillStyle = "#efe6d2";
      ctx.beginPath();
      ctx.moveTo(24, 156);
      ctx.lineTo(32, 142);
      ctx.lineTo(40, 156);
      ctx.fill();
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(46, 150, 3, 16);
    }
    const n = [8, 13, 19, 25][band];
    const order = SPOTS.slice(0, n).sort((a, b) => a[1] - b[1]);
    for (let i = 0; i < order.length; i++) {
      const [sx, sy, sc] = order[i];
      house(ctx, sx, sy, look, era, sc + band * 0.03, i * 17 + band * 3 + look.length);
    }
    if (buildings.includes("market") || band >= 2) {
      shadow(ctx, 78, 142, 16, 4);
      ctx.fillStyle = "#c4a36a";
      ctx.fillRect(64, 132, 28, 12);
      ctx.fillStyle = color;
      ctx.fillRect(62, 126, 32, 6);
      ctx.fillStyle = "#f4ead7";
      ctx.fillRect(70, 136, 6, 8);
    }
    if (buildings.includes("temple") || buildings.includes("shrine") || buildings.includes("cathedral")) {
      block(ctx, 28, 128, 18, 7, 20, pal.wall);
      roof(ctx, 26, 108, 20, 8, look, pal.roof, era);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(35, 96, 3, 12);
    }
    const walled = pop >= 4 || buildings.includes("walls") || buildings.includes("castle") || buildings.includes("starfort");
    if (band >= 1 && (era === "medieval" || era === "classical" || era === "renaissance")) {
      ctx.fillStyle = pal.trim;
      ctx.fillRect(96, 70, 28, 60);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(92, 62, 36, 10);
      ctx.fillStyle = "#efe6d2";
      ctx.fillRect(104, 78, 12, 16);
      ctx.fillStyle = color;
      ctx.fillRect(108, 36, 3, 28);
      ctx.fillRect(111, 38, 12, 8);
      ctx.fillStyle = pal.wall;
      ctx.fillRect(88, 58, 8, 18);
      ctx.fillRect(124, 58, 8, 18);
    } else if (band >= 1 && (era === "ancient" || era === "tribal")) {
      ctx.fillStyle = era === "tribal" ? "#c4a574" : pal.wall;
      ctx.fillRect(92, 108, 36, 22);
      ctx.fillStyle = pal.roof;
      ctx.beginPath();
      ctx.moveTo(88, 108);
      ctx.lineTo(110, 92);
      ctx.lineTo(132, 108);
      ctx.fill();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(100, 116, 6, 14);
      ctx.fillRect(114, 116, 6, 14);
    }
    if (walled) {
      ctx.strokeStyle = era === "tribal" ? "#8a6232" : pal.trim;
      ctx.lineWidth = era === "renaissance" || buildings.includes("starfort") ? 6 : 5;
      ctx.beginPath();
      ctx.ellipse(110, 146, 78 + band * 4, 30 + band * 2, 0, 0.12, Math.PI - 0.12);
      ctx.stroke();
      ctx.fillStyle = mix(pal.trim, 12);
      const towers = band >= 2 || era === "renaissance" || buildings.includes("starfort") ? [28, 70, 110, 150, 188] : [34, 184];
      for (const bx of towers) {
        if (era === "renaissance" || buildings.includes("starfort")) {
          ctx.beginPath();
          ctx.moveTo(bx, 158);
          ctx.lineTo(bx + 9, 172);
          ctx.lineTo(bx + 18, 158);
          ctx.fill();
        } else {
          block(ctx, bx, 158, 10, 5, band >= 2 ? 22 : 16, pal.trim);
        }
      }
    } else {
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const a = 0.25 + i * 0.16;
        ctx.beginPath();
        ctx.moveTo(110 + Math.cos(a) * 70, 148 + Math.sin(a) * 24);
        ctx.lineTo(110 + Math.cos(a) * 70, 138 + Math.sin(a) * 24);
        ctx.stroke();
      }
    }
    if (band >= 2) landmark(ctx, look, era, color, capital, band);
    if (band >= 2 && (buildings.includes("castle") || (capital && era !== "tribal"))) {
      block(ctx, 158, 140, 20, 8, 30, pal.trim);
      block(ctx, 154, 142, 8, 5, 36, mix(pal.trim, 10));
      ctx.fillStyle = color;
      ctx.fillRect(166, 96, 2.4, 14);
      ctx.fillRect(168, 96, 9, 6);
    }
    if (era === "industrial" || era === "modern") {
      ctx.fillStyle = "#5c5346";
      ctx.fillRect(62, 86, 8, 40);
      ctx.fillRect(74, 96, 7, 30);
      ctx.fillStyle = "rgba(230,230,230,0.72)";
      ctx.beginPath();
      ctx.arc(66, 78, 8, 0, Math.PI * 2);
      ctx.arc(74, 70, 6, 0, Math.PI * 2);
      ctx.arc(80, 88, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (era === "modern") {
      block(ctx, 132, 140, 16, 7, 52, "#7d8b99");
      ctx.fillStyle = "#d5e4f0";
      for (let i = 0; i < 6; i++) ctx.fillRect(136, 96 + i * 7, 3, 4);
    }
  });
}

export function fortSprite(kind: string, color: string): HTMLCanvasElement {
  return sheet(`fort:${kind}:${color}`, 88, 78, (ctx) => {
    shadow(ctx, 44, 64, 26, 7);
    if (kind === "starfort") {
      ctx.fillStyle = "#d8ccb0";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 ? 14 : 30;
        const x = 44 + Math.cos(a) * rad;
        const y = 40 + Math.sin(a) * rad * 0.62;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8a7a5c";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#b7aa96";
      ctx.beginPath();
      ctx.ellipse(44, 40, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "castle") {
      block(ctx, 22, 58, 40, 12, 26, "#c4b89a");
      block(ctx, 16, 60, 12, 7, 36, "#d5cbb0");
      block(ctx, 56, 60, 12, 7, 36, "#d5cbb0");
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(38, 46, 8, 12);
    } else {
      block(ctx, 24, 58, 36, 10, 18, "#8a7355");
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.moveTo(22 + i * 5, 58);
        ctx.lineTo(22 + i * 5, 42);
        ctx.stroke();
      }
    }
    ctx.fillStyle = color;
    ctx.fillRect(42, 12, 3, 18);
    ctx.fillRect(45, 12, 14, 8);
  });
}

export function treeSprite(kind: "forest" | "jungle" | "hill" | "mountain" | "conifer" | "palm", variant = 0): HTMLCanvasElement {
  const v = ((variant % 6) + 6) % 6;
  return sheet(`feat:${kind}:${v}`, 64, 72, (ctx) => {
    shadow(ctx, 32, 64, kind === "mountain" ? 22 : 16, 5, kind === "mountain" ? 0.32 : 0.24);
    if (kind === "mountain") {
      const peakX = 18 + (v % 4) * 7;
      const peak = 6 + (v % 3) * 3;
      const rock = ctx.createLinearGradient(4, 20, 60, 66);
      rock.addColorStop(0, "#d8cbb4");
      rock.addColorStop(0.4, "#9a8b74");
      rock.addColorStop(1, "#5a4e42");
      ctx.fillStyle = rock;
      ctx.beginPath();
      ctx.moveTo(2, 68);
      ctx.lineTo(8, 50);
      ctx.lineTo(16, 36);
      ctx.lineTo(peakX - 10, 22);
      ctx.lineTo(peakX, peak);
      ctx.lineTo(peakX + 8, 18 + (v % 3) * 3);
      ctx.lineTo(42, 30);
      ctx.lineTo(54, 42);
      ctx.lineTo(62, 68);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(62, 54, 46, 0.55)";
      ctx.beginPath();
      ctx.moveTo(peakX, peak);
      ctx.lineTo(peakX + 10, 24 + (v % 2) * 4);
      ctx.lineTo(50, 40);
      ctx.lineTo(60, 66);
      ctx.lineTo(peakX + 2, 66);
      ctx.fill();
      ctx.fillStyle = "#6f8a45";
      ctx.beginPath();
      ctx.moveTo(4, 66);
      ctx.quadraticCurveTo(18, 52, 28, 58);
      ctx.quadraticCurveTo(40, 50, 60, 66);
      ctx.fill();
      ctx.fillStyle = "#e8eef2";
      ctx.beginPath();
      ctx.moveTo(peakX - 7, peak + 11);
      ctx.lineTo(peakX, peak);
      ctx.lineTo(peakX + 6, peak + 9);
      ctx.lineTo(peakX + 1, peak + 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(40, 34, 28, 0.35)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(14 + i * 8, 48 + (i % 2) * 4);
        ctx.lineTo(18 + i * 7, 62);
        ctx.stroke();
      }
      return;
    }
    if (kind === "hill") {
      const humps = v % 2 === 0 ? 2 : 1;
      const mound = ctx.createLinearGradient(12, 24, 52, 62);
      mound.addColorStop(0, "#b7cc6a");
      mound.addColorStop(0.45, "#7ea046");
      mound.addColorStop(1, "#4d6828");
      ctx.fillStyle = mound;
      ctx.beginPath();
      ctx.ellipse(28 + (v % 3) * 3, 46, 26, 15 + (v % 2), -0.12, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = "rgba(70, 96, 36, 0.55)";
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(12 + i * 5, 50);
        ctx.lineTo(14 + i * 5, 44 - (i % 3));
        ctx.stroke();
      }
      if (humps === 2) {
        ctx.fillStyle = mound;
        ctx.beginPath();
        ctx.ellipse(42, 48, 14, 10, 0.2, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(197, 216, 136, 0.45)";
      ctx.beginPath();
      ctx.ellipse(22 + (v % 3), 40, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(60, 50, 20, 0.2)";
      ctx.beginPath();
      ctx.ellipse(40, 50, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (kind === "palm" || kind === "jungle") {
      const lean = (v % 3) - 1;
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(32, 62);
      ctx.quadraticCurveTo(30 + lean * 3, 40, 34 + lean, 26);
      ctx.stroke();
      ctx.fillStyle = kind === "jungle" ? "#1f6b38" : "#2f7a3a";
      for (let i = 0; i < 6; i++) {
        const a = -2.4 + i * 0.7 + v * 0.08;
        ctx.beginPath();
        ctx.ellipse(34 + lean + Math.cos(a) * 11, 26 + Math.sin(a) * 6, 12, 3.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (kind === "conifer") {
      const tall = 8 + (v % 3) * 2;
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(30, 46, 4, 18);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i === 0 ? "#1f5a30" : i === 1 ? "#2a6b38" : "#347844";
        ctx.beginPath();
        ctx.moveTo(32, tall + i * 11);
        ctx.lineTo(14 + i * 2 - (v % 2), 32 + i * 9);
        ctx.lineTo(50 - i * 2 + (v % 2), 32 + i * 9);
        ctx.fill();
      }
      return;
    }
    const leaf = ["#2c6830", "#3a7030", "#245828", "#347438", "#2a5c2c", "#3d7840"][v];
    const lit = v % 2 ? "#6a9a42" : "#4e8a3a";
    const spots = v === 0
      ? [[20, 38, 12], [38, 34, 14], [30, 22, 13]]
      : v === 1
        ? [[18, 36, 11], [34, 30, 15], [46, 40, 9], [28, 20, 12]]
        : v === 2
          ? [[22, 40, 14], [40, 28, 11], [30, 16, 13]]
          : v === 3
            ? [[16, 34, 10], [32, 28, 13], [44, 36, 11], [26, 18, 10]]
            : v === 4
              ? [[24, 36, 15], [40, 32, 10], [32, 18, 12]]
              : [[18, 40, 12], [36, 26, 14], [28, 16, 11], [46, 38, 8]];
    for (const [x, y, r] of spots) {
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(x - 1.6, y + 2, 3.2, 18);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (v % 2 ? 0.76 : 0.94), v * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.ellipse(x - 3, y - 3, r * 0.42, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

const hexTiles = new Map<string, HTMLCanvasElement>();

export function hexTerrain(kind: string, variant: number, radius: number): HTMLCanvasElement {
  const rad = Math.max(8, Math.round(radius));
  const key = `hex:${kind}:${variant}:${rad}`;
  const hit = hexTiles.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = rad * 2 + 4;
  c.height = rad * 2 + 4;
  const ctx = c.getContext("2d")!;
  const cx = c.width / 2;
  const cy = c.height / 2;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const px = cx + rad * Math.cos(a);
    const py = cy + rad * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.clip();
  const tex = terrainSprite(kind, variant);
  ctx.drawImage(tex, 0, 0, c.width, c.height);
  ctx.restore();
  hexTiles.set(key, c);
  return c;
}

export function terrainSprite(kind: string, variant: number): HTMLCanvasElement {
  return sheet(`terr:${kind}:${variant}`, 96, 96, (ctx) => {
    const base: Record<string, string> = {
      grassland: "#6ea34a", plains: "#c6a15a", desert: "#d7bf86", tundra: "#b7c0a8", snow: "#e7eef2",
      coast: "#4aa0c4", ocean: "#1d527c", lake: "#3a7eae", forest: "#3f7a38", jungle: "#2a6a34",
      hill: "#8aaa52", mountain: "#8d93a0", marsh: "#6a8a58",
    };
    ctx.fillStyle = base[kind] ?? "#888";
    ctx.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 70; i++) {
      const x = hash(variant * 19 + i * 3) * 96;
      const y = hash(variant * 7 + i * 5 + 2) * 96;
      const n = hash(i + variant);
      if (kind === "desert") {
        ctx.strokeStyle = `rgba(160, 120, 60, ${0.18 + n * 0.2})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 10, y - 4, x + 18, y + 1);
        ctx.stroke();
      } else if (kind === "ocean" || kind === "coast" || kind === "lake") {
        ctx.fillStyle = `rgba(220, 240, 246, ${0.08 + n * 0.12})`;
        ctx.fillRect(x, y, 8, 1.4);
      } else if (kind === "marsh") {
        ctx.strokeStyle = `rgba(40, 70, 36, ${0.35})`;
        ctx.beginPath();
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x + 1, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(255,255,255,${0.04 + n * 0.08})`;
        ctx.fillRect(x, y, 2, 2);
        ctx.fillStyle = `rgba(40, 50, 20, ${0.05 + n * 0.08})`;
        ctx.fillRect(x + 3, y + 2, 2, 2);
      }
    }
  });
}

export function unitSprite(kind: string, color: string, frame: number, pose: string, era = "ancient"): HTMLCanvasElement {
  const key = `unit:${kind}:${color}:${frame}:${pose}:${era}`;
  return sheet(key, 48, 60, (ctx) => {
    const bob = pose === "walk" ? (frame % 2 === 0 ? 0 : 2) : pose === "idle" ? frame % 2 : 0;
    const lean = pose === "attack" ? 4 : pose === "hit" ? -3 : 0;
    ctx.save();
    if (pose === "death") {
      ctx.translate(24, 44);
      ctx.rotate(0.95);
      ctx.globalAlpha = 0.72;
      ctx.translate(-24, -44);
    }
    shadow(ctx, 24, 54, 12, 3.4);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(24, 52, 11, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (era === "medieval" || era === "renaissance" || era === "industrial" || era === "modern") {
      paintMedieval(ctx, kind, color, bob, lean, pose);
      ctx.restore();
      return;
    }
    if (kind === "settler" || kind === "worker") {
      ctx.fillStyle = "#8a6232";
      ctx.fillRect(14, 36, 20, 10);
      ctx.fillStyle = kind === "worker" ? "#c4a36a" : "#6b4423";
      ctx.fillRect(kind === "worker" ? 30 : 12, 28, 6, 14);
    }
    if (kind === "galley" || kind === "trireme" || kind === "galleass" || kind === "frigate") {
      ctx.fillStyle = "#6b4423";
      ctx.beginPath();
      ctx.moveTo(8, 46);
      ctx.lineTo(40, 46);
      ctx.lineTo(34, 54);
      ctx.lineTo(14, 54);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#efe6d2";
      ctx.beginPath();
      ctx.moveTo(24, 18);
      ctx.lineTo(36, 40);
      ctx.lineTo(24, 40);
      ctx.fill();
    }
    const horse = kind === "horseman" || kind === "knight" || kind === "lancer" || kind === "cavalry";
    if (horse) {
      ctx.fillStyle = "#6b4423";
      ctx.beginPath();
      ctx.ellipse(24, 42, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const top = 28 + bob - (horse ? 7 : 0);
    ctx.fillStyle = color;
    ctx.fillRect(17 + lean, top, 14, 15);
    ctx.fillStyle = "#e6c8a0";
    ctx.beginPath();
    ctx.arc(24 + lean, top - 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(18 + lean, 43 + bob, 4, 9);
    ctx.fillRect(26 + lean, 43 + (pose === "walk" ? 2 - bob : bob), 4, 9);
    ctx.strokeStyle = "#e8d7b0";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    if (kind === "archer" || kind === "compositeBowman" || kind === "crossbowman" || kind === "gatlingGun") {
      ctx.moveTo(31 + lean, top + 2);
      ctx.lineTo(42 + lean, top - 6);
    } else if (kind === "spearman" || kind === "pikeman" || kind === "knight" || kind === "lancer") {
      ctx.moveTo(32 + lean, top + 6);
      ctx.lineTo(38 + lean, 6);
    } else if (kind === "swordsman" || kind === "longswordsman" || kind === "warrior" || kind === "musketeer" || kind === "rifleman" || kind === "greatWarInfantry" || kind === "infantry" || kind === "brute" || kind === "cavalry") {
      ctx.moveTo(30 + lean, top + 8);
      ctx.lineTo(42 + lean, top - 8);
      ctx.moveTo(36 + lean, top - 2);
      ctx.lineTo(40 + lean, top + 2);
    } else if (kind === "scout") {
      ctx.moveTo(31 + lean, top + 2);
      ctx.lineTo(40 + lean, top + 8);
    } else if (kind === "catapult" || kind === "trebuchet" || kind === "cannon" || kind === "artillery") {
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(12, 38, 24, 7);
    } else {
      ctx.moveTo(31 + lean, top + 4);
      ctx.lineTo(40 + lean, top - 2);
    }
    ctx.stroke();
    const flutter = pose === "idle" || pose === "walk" ? frame % 2 : 0;
    ctx.fillStyle = color;
    ctx.fillRect(30, 10 + bob, 2.4, 12);
    ctx.fillRect(32.4, 10 + bob + flutter, 8, 5);
    if (pose === "fortify") {
      ctx.fillStyle = "#8a7044";
      ctx.fillRect(12, 40, 24, 7);
    }
    if (pose === "found") {
      ctx.fillStyle = color;
      ctx.fillRect(34, 14, 2.4, 24);
      ctx.fillRect(36.4, 14, 10, 7);
    }
    if (pose === "attack" && (kind === "musketeer" || kind === "rifleman" || kind === "greatWarInfantry" || kind === "gatlingGun" || kind === "cannon" || kind === "artillery" || kind === "infantry" || kind === "galleass" || kind === "frigate")) {
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(42, 20, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pose === "hit") {
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(14, 12, 22, 34);
    }
    ctx.restore();
  });
}

function paintMedieval(ctx: CanvasRenderingContext2D, kind: string, color: string, bob: number, lean: number, pose: string) {
  ctx.lineJoin = "round";
  if (kind === "galley" || kind === "trireme" || kind === "galleass" || kind === "frigate") {
    ctx.fillStyle = "#4a301c";
    ctx.beginPath();
    ctx.moveTo(5, 42);
    ctx.quadraticCurveTo(24, 58, 43, 42);
    ctx.lineTo(36, 50);
    ctx.quadraticCurveTo(24, 56, 12, 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f3ead6";
    ctx.beginPath();
    ctx.moveTo(23, 8);
    ctx.quadraticCurveTo(40, 24, 34, 40);
    ctx.lineTo(23, 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#6b4423";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(22, 6, 2.2, 36);
    ctx.fillRect(24, 8, 8, 5);
    return;
  }
  if (kind === "catapult" || kind === "trebuchet" || kind === "cannon" || kind === "artillery") {
    ctx.fillStyle = "#5c4030";
    ctx.fillRect(8, 42, 32, 5);
    ctx.fillRect(12, 36, 3, 12);
    ctx.fillRect(33, 36, 3, 12);
    ctx.strokeStyle = "#3a2a18";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(14, 42);
    ctx.lineTo(18, 18);
    ctx.lineTo(36, 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, 18);
    ctx.lineTo(40, 12);
    ctx.stroke();
    ctx.fillStyle = "#8a7044";
    ctx.beginPath();
    ctx.arc(41, 12, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(20, 28, 8, 4);
    return;
  }
  const mounted = kind === "horseman" || kind === "knight";
  if (mounted) {
    ctx.fillStyle = "#5a3a24";
    ctx.beginPath();
    ctx.ellipse(23, 43, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(11, 45, 3, 8);
    ctx.fillRect(31, 45, 3, 8);
    ctx.fillStyle = "#6b4423";
    ctx.beginPath();
    ctx.ellipse(36, 38, 4, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    if (kind === "knight") {
      ctx.fillStyle = "#9aa0a8";
      ctx.fillRect(12, 38, 20, 7);
      ctx.fillStyle = color;
      ctx.fillRect(14, 40, 16, 3);
    }
  }
  const top = (mounted ? 16 : 24) + bob;
  ctx.fillStyle = "#3a2a18";
  if (!mounted) {
    ctx.fillRect(18 + lean, 42 + bob, 4, 10);
    ctx.fillRect(26 + lean, 42 + (pose === "walk" ? 2 : 0), 4, 10);
  }
  ctx.fillStyle = kind === "knight" || kind === "swordsman" ? "#c5c8ce" : "#8d939c";
  ctx.fillRect(16 + lean, top, 16, 16);
  ctx.fillStyle = color;
  ctx.fillRect(16 + lean, top + 11, 16, 4);
  ctx.fillStyle = "#e0c4a0";
  ctx.beginPath();
  ctx.arc(24 + lean, top - 5, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind === "knight" ? "#6e747c" : "#4a4036";
  ctx.beginPath();
  ctx.moveTo(18 + lean, top - 4);
  ctx.lineTo(24 + lean, top - 13);
  ctx.lineTo(30 + lean, top - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#1c1612";
  ctx.fillRect(19 + lean, top - 6, 10, 1.6);
  if (kind === "spearman" || kind === "knight") {
    ctx.strokeStyle = "#efe2c4";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(33 + lean, top + 12);
    ctx.lineTo(41 + lean, 3);
    ctx.stroke();
  } else if (kind === "archer") {
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(31 + lean, top + 1);
    ctx.lineTo(42 + lean, top + 6);
    ctx.lineTo(31 + lean, top + 12);
    ctx.stroke();
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(38 + lean, top + 5, 7, 2);
  } else if (kind === "warrior" || kind === "swordsman" || kind === "brute" || kind === "infantry") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(31 + lean, top + 3);
    ctx.lineTo(40 + lean, top + 8);
    ctx.lineTo(31 + lean, top + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f0e2b0";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(30 + lean, top + 14);
    ctx.lineTo(42 + lean, top - 4);
    ctx.stroke();
  }
  if (kind === "worker") {
    ctx.fillStyle = "#c4a36a";
    ctx.fillRect(34, 28, 3, 18);
    ctx.fillRect(31, 28, 9, 3);
  }
  if (kind === "settler") {
    ctx.fillStyle = "#8a6232";
    ctx.fillRect(10, 36, 9, 8);
    ctx.fillStyle = color;
    ctx.fillRect(11, 34, 7, 2);
  }
  if (kind === "scout") {
    ctx.strokeStyle = "#d9c7a2";
    ctx.beginPath();
    ctx.moveTo(32 + lean, top + 4);
    ctx.lineTo(40 + lean, top + 10);
    ctx.stroke();
  }
}

const frames = new Map<string, HTMLCanvasElement>();

/** Map figures drawn from the painted portrait, cached by pose and frame. */
export function portraitFrame(img: HTMLImageElement, color: string, pose: string, frame: number, h: number): HTMLCanvasElement {
  const qh = Math.max(16, Math.round(h / 4) * 4);
  const key = `pf:${img.src}:${color}:${pose}:${frame}:${qh}`;
  const hit = frames.get(key);
  if (hit) return hit;
  h = qh;
  const c = document.createElement("canvas");
  const w = Math.round(h * (img.naturalWidth / Math.max(1, img.naturalHeight)));
  c.width = Math.max(8, w + 8);
  c.height = Math.max(8, h + 12);
  const ctx = c.getContext("2d")!;
  const bob = pose === "walk" ? (frame % 2) * 3.2 : pose === "idle" ? (frame % 2) * 0.8 : 0;
  ctx.save();
  if (pose === "death") {
    ctx.translate(c.width / 2, c.height - 6);
    ctx.rotate(1.15);
    ctx.globalAlpha = 0.7;
    ctx.translate(-c.width / 2, -(c.height - 6));
  }
  if (pose === "walk") ctx.translate(frame % 2 ? 2 : -1, 0);
  if (pose === "attack") ctx.translate(8, -1);
  if (pose === "hit") ctx.translate(-5, 0);
  if (pose === "fortify") ctx.translate(0, 7);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(c.width / 2, c.height - 4, Math.max(8, w * 0.38), 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(img, 4, 2 + bob, w, h);
  const flutter = frame % 2;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(c.width - 12, 4 + bob, 2.4, 12);
  ctx.fillRect(c.width - 9.6, 4 + bob + flutter, 8, 4.5);
  if (pose === "hit") {
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = "#fff";
    ctx.fillRect(4, 2, w, h);
  }
  if (pose === "attack") {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(c.width - 5, 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pose === "fortify") {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#8a7044";
    ctx.fillRect(4, c.height - 16, c.width - 8, 6);
  }
  if (pose === "found") {
    ctx.globalAlpha = 1;
    ctx.fillStyle = color;
    ctx.fillRect(c.width - 14, 8, 2.2, 18);
    ctx.fillRect(c.width - 12, 8, 9, 6);
  }
  if (pose === "attack") {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#ffe08a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.width - 16, 18);
    ctx.lineTo(c.width - 2, 10);
    ctx.stroke();
  }
  ctx.restore();
  frames.set(key, c);
  return c;
}

export function atlasEntries(): { key: string; canvas: HTMLCanvasElement }[] {
  return [...atlas.entries()].map(([key, canvas]) => ({ key, canvas }));
}
