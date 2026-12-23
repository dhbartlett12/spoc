/** Original 3/4 sprites, drawn once into an atlas and reused. */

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

export function lookOf(tribeId: string, sphere = ""): CityLook {
  if (MED.has(tribeId)) return "med";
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

function rgb(hex: string): [number, number, number] {
  const n = hex.replace("#", "");
  const v = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(hex: string, amt: number): string {
  const [r, g, b] = rgb(hex.startsWith("#") ? hex : "#888888");
  const t = (n: number) => Math.max(0, Math.min(255, n + amt));
  return `rgb(${t(r)},${t(g)},${t(b)})`;
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.fillStyle = "rgba(28, 18, 8, 0.28)";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A raised block: lit front, shaded right, top-left light. */
function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, d: number, h: number, wall: string) {
  ctx.fillStyle = mix(wall, 18);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w, y - h);
  ctx.lineTo(x + w + d, y - h - d * 0.45);
  ctx.lineTo(x + d, y - h - d * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = wall;
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = mix(wall, -32);
  ctx.beginPath();
  ctx.moveTo(x + w, y - h);
  ctx.lineTo(x + w + d, y - h - d * 0.45);
  ctx.lineTo(x + w + d, y - d * 0.45);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
}

function roof(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, d: number, look: CityLook, color: string, era: string) {
  ctx.fillStyle = color;
  if (look === "east") {
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - 14, x + w + d + 4, y - d * 0.45);
    ctx.lineTo(x + w + d, y - d * 0.45 + 3);
    ctx.quadraticCurveTo(x + w * 0.5, y - 6, x, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix(color, 30);
    ctx.fillRect(x + w * 0.42, y - 12, 3, 6);
  } else if (look === "med") {
    ctx.fillStyle = mix(color, 10);
    ctx.fillRect(x - 1, y - 4, w + 2, 5);
    ctx.fillStyle = mix(color, -20);
    ctx.fillRect(x + w, y - 6, d, 4);
  } else if (look === "africa" || (look === "steppe" && era === "tribal")) {
    ctx.beginPath();
    ctx.moveTo(x - 2, y);
    ctx.lineTo(x + w * 0.5, y - 16);
    ctx.lineTo(x + w + 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = mix(color, -30);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - 2);
    ctx.lineTo(x + w * 0.5, y - 14);
    ctx.stroke();
  } else if (look === "steppe") {
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y - 2, w * 0.55, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = mix(color, 24);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.42, y - 6, w * 0.22, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (look === "americas") {
    ctx.fillRect(x - 1, y - 3, w + 2, 4);
    ctx.fillStyle = mix(color, -18);
    ctx.fillRect(x + 2, y - 7, w - 4, 4);
  } else {
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + w * 0.5, y - 13);
    ctx.lineTo(x + w + d, y - d * 0.45);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix(color, 22);
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x + w * 0.5, y - 13);
    ctx.lineTo(x + w * 0.5, y - 9);
    ctx.lineTo(x, y);
    ctx.fill();
  }
}

function palette(look: CityLook, era: string) {
  if (era === "modern") return { wall: "#c5c0b6", roof: "#5c6570", trim: "#8d8680" };
  if (era === "industrial") return { wall: look === "med" ? "#e7d3c0" : "#b5684a", roof: "#6a4034", trim: "#7a5340" };
  if (look === "med") return { wall: "#f4efe4", roof: "#c4623a", trim: "#d9c7a2" };
  if (look === "africa") return { wall: "#c9a36a", roof: "#8a5a28", trim: "#a67c45" };
  if (look === "east") return { wall: "#f0e4c8", roof: "#8d2c28", trim: "#c4a36a" };
  if (look === "steppe") return { wall: "#efe0b8", roof: "#7a5340", trim: "#c4a36a" };
  if (look === "americas") return { wall: "#d8c49a", roof: "#6b7a3a", trim: "#b7aa78" };
  return { wall: era === "tribal" ? "#c4a574" : "#e6d3b0", roof: "#7a3428", trim: "#6b4423" };
}

function house(ctx: CanvasRenderingContext2D, x: number, y: number, look: CityLook, era: string, scale: number) {
  const pal = palette(look, era);
  const w = 16 * scale;
  const h = 12 * scale;
  const d = 6 * scale;
  shadow(ctx, x + w * 0.5, y, w * 0.55, 3);
  if (look === "steppe" && (era === "tribal" || era === "ancient")) {
    ctx.fillStyle = pal.wall;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y - 4, w * 0.55, h * 0.7, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = mix(pal.wall, -24);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.62, y - 4, w * 0.22, h * 0.55, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(x + w * 0.42, y - 8, 4, 6);
    return;
  }
  block(ctx, x, y, w, d, h, pal.wall);
  if (look === "north" && era !== "modern") {
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - h);
    ctx.lineTo(x + 2, y);
    ctx.moveTo(x + w - 2, y - h);
    ctx.lineTo(x + w - 2, y);
    ctx.moveTo(x, y - h * 0.5);
    ctx.lineTo(x + w, y - h * 0.5);
    ctx.stroke();
  }
  roof(ctx, x, y - h, w, d, look, pal.roof, era);
  ctx.fillStyle = "#3a2a18";
  ctx.fillRect(x + w * 0.38, y - h * 0.55, w * 0.22, h * 0.55);
  ctx.fillStyle = "#f0d48a";
  ctx.fillRect(x + w * 0.12, y - h * 0.62, 3, 3);
}

function landmark(ctx: CanvasRenderingContext2D, look: CityLook, era: string, color: string, capital: boolean, band: number) {
  const pal = palette(look, era);
  const tall = 28 + band * 10 + (capital ? 12 : 0);
  const x = 78;
  const y = 118;
  shadow(ctx, x + 10, y, 16, 5);
  if (look === "east") {
    for (let i = 0; i < 3 + (capital ? 1 : 0); i++) {
      const yy = y - i * 12;
      block(ctx, x - i, yy, 22 + i * 2, 7, 10, pal.wall);
      roof(ctx, x - 3 - i, yy - 10, 26 + i * 2, 8, "east", pal.roof, era);
    }
  } else if (look === "med") {
    block(ctx, x, y, 24, 8, tall * 0.55, pal.wall);
    ctx.fillStyle = "#efe6d2";
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 3 + i * 5, y - tall * 0.55, 3, tall * 0.42);
    ctx.fillStyle = pal.roof;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - tall * 0.55);
    ctx.lineTo(x + 12, y - tall * 0.55 - 12);
    ctx.lineTo(x + 26, y - tall * 0.55);
    ctx.fill();
  } else if (look === "africa") {
    block(ctx, x, y, 20, 7, tall * 0.45, pal.wall);
    block(ctx, x + 3, y - tall * 0.45, 14, 6, tall * 0.28, mix(pal.wall, 10));
    roof(ctx, x + 2, y - tall * 0.73, 16, 6, "africa", pal.roof, era);
  } else if (look === "steppe") {
    block(ctx, x, y, 22, 8, tall * 0.4, pal.wall);
    ctx.fillStyle = "#3d7a8c";
    ctx.beginPath();
    ctx.ellipse(x + 11, y - tall * 0.4, 14, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#d4b45a";
    ctx.fillRect(x + 10, y - tall * 0.4 - 16, 2, 8);
  } else if (look === "americas") {
    for (let i = 0; i < 4; i++) block(ctx, x + i * 3, y - i * 8, 28 - i * 6, 8, 8, pal.wall);
  } else {
    block(ctx, x, y, 20, 8, tall * 0.7, pal.trim);
    ctx.fillStyle = pal.roof;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - tall * 0.7);
    ctx.lineTo(x + 10, y - tall * 0.7 - 16);
    ctx.lineTo(x + 22, y - tall * 0.7);
    ctx.fill();
  }
  if (capital) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 10, y - tall - 8, 3, 16);
    ctx.beginPath();
    ctx.moveTo(x + 13, y - tall - 8);
    ctx.lineTo(x + 26, y - tall - 3);
    ctx.lineTo(x + 13, y - tall + 2);
    ctx.fill();
  }
}

export function citySprite(look: CityLook, era: string, pop: number, color: string, capital: boolean, buildings: string[], harbor: boolean): HTMLCanvasElement {
  const band = pop >= 12 ? 3 : pop >= 7 ? 2 : pop >= 3 ? 1 : 0;
  const marks = buildings.filter((b) => ["walls", "temple", "castle", "market", "harbor", "shrine", "cathedral", "starfort", "library"].includes(b)).sort().join(",");
  const key = `city:${look}:${era}:${band}:${color}:${capital ? 1 : 0}:${marks}:${harbor ? 1 : 0}`;
  return sheet(key, 168, 148, (ctx) => {
    const zoom = band === 0 ? 1.85 : band === 1 ? 1.45 : band === 2 ? 1.22 : 1.08;
    ctx.translate(84, 118);
    ctx.scale(zoom, zoom);
    ctx.translate(-84, -118);
    const pal = palette(look, era);
    ctx.fillStyle = "#6f9a45";
    ctx.beginPath();
    ctx.ellipse(84, 124, 70, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c4a24a";
    for (let i = 0; i < 5; i++) ctx.fillRect(18 + i * 8, 118, 5, 10);
    ctx.fillStyle = "#8fbf55";
    ctx.fillRect(128, 116, 22, 12);
    if (harbor || buildings.includes("harbor")) {
      ctx.fillStyle = "#3f7eae";
      ctx.fillRect(8, 128, 36, 12);
      ctx.fillStyle = "#8a6232";
      ctx.fillRect(14, 122, 22, 4);
      ctx.fillStyle = "#efe6d2";
      ctx.beginPath();
      ctx.moveTo(20, 122);
      ctx.lineTo(26, 112);
      ctx.lineTo(32, 122);
      ctx.fill();
    }
    const spots: [number, number, number][] = [
      [28, 108, 0.85],
      [50, 112, 0.95],
      [36, 96, 0.8],
      [108, 110, 0.9],
      [124, 100, 0.8],
      [58, 92, 0.75],
      [96, 96, 0.85],
      [44, 84, 0.7],
      [116, 86, 0.75],
      [70, 104, 1],
    ];
    const n = 3 + band * 2;
    for (let i = 0; i < n; i++) house(ctx, spots[i][0], spots[i][1], look, era, spots[i][2] + band * 0.04);
    if (buildings.includes("market") || band >= 2) {
      ctx.fillStyle = "#c4a36a";
      ctx.fillRect(62, 108, 18, 8);
      ctx.fillStyle = color;
      ctx.fillRect(62, 104, 18, 4);
    }
    if (buildings.includes("temple") || buildings.includes("shrine") || buildings.includes("cathedral")) {
      block(ctx, 22, 100, 16, 6, 16, "#f4efe4");
      ctx.fillStyle = "#c4a36a";
      ctx.fillRect(28, 76, 3, 10);
    }
    const wall = era === "tribal" && !buildings.includes("walls") ? "#8a6232" : pal.trim;
    if (band > 0 || buildings.includes("walls") || era !== "tribal") {
      ctx.strokeStyle = wall;
      ctx.lineWidth = era === "tribal" ? 3 : 5;
      ctx.beginPath();
      ctx.ellipse(84, 112, 58 + band * 4, 22 + band * 2, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
      if (era === "renaissance" || buildings.includes("starfort")) {
        ctx.fillStyle = mix(wall, 10);
        for (const bx of [30, 78, 126]) {
          ctx.beginPath();
          ctx.moveTo(bx, 124);
          ctx.lineTo(bx + 8, 136);
          ctx.lineTo(bx + 16, 124);
          ctx.fill();
        }
      }
    } else {
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const a = 0.3 + i * 0.2;
        ctx.beginPath();
        ctx.moveTo(84 + Math.cos(a) * 52, 112 + Math.sin(a) * 18);
        ctx.lineTo(84 + Math.cos(a) * 52, 104 + Math.sin(a) * 18);
        ctx.stroke();
      }
    }
    landmark(ctx, look, era, color, capital, band);
    if (buildings.includes("castle") || capital) {
      block(ctx, 112, 108, 18, 7, 26, pal.trim);
      ctx.fillStyle = color;
      ctx.fillRect(119, 74, 2, 12);
      ctx.fillRect(121, 74, 8, 5);
    }
    if (era === "industrial" || era === "modern") {
      ctx.fillStyle = "#5c5346";
      ctx.fillRect(48, 70, 7, 32);
      ctx.fillStyle = "rgba(230,230,230,0.7)";
      ctx.beginPath();
      ctx.arc(52, 64, 7, 0, Math.PI * 2);
      ctx.arc(58, 58, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (era === "modern") {
      block(ctx, 96, 108, 14, 6, 46, "#7d8b99");
      ctx.fillStyle = "#d5e4f0";
      for (let i = 0; i < 5; i++) ctx.fillRect(99, 68 + i * 8, 3, 4);
    }
  });
}

export function fortSprite(kind: string, color: string): HTMLCanvasElement {
  return sheet(`fort:${kind}:${color}`, 72, 64, (ctx) => {
    shadow(ctx, 36, 52, 20, 6);
    if (kind === "starfort") {
      ctx.fillStyle = "#d5c7a4";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rad = i % 2 ? 12 : 24;
        const x = 36 + Math.cos(a) * rad;
        const y = 34 + Math.sin(a) * rad * 0.62;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#b7aa96";
      ctx.beginPath();
      ctx.ellipse(36, 34, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === "castle") {
      block(ctx, 18, 48, 32, 10, 22, "#b7aa96");
      block(ctx, 14, 50, 10, 6, 30, "#cfc3a4");
      block(ctx, 44, 50, 10, 6, 30, "#cfc3a4");
    } else {
      block(ctx, 20, 48, 28, 8, 16, "#8a7355");
      ctx.strokeStyle = "#6b4423";
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(18 + i * 4, 48);
        ctx.lineTo(18 + i * 4, 36);
        ctx.stroke();
      }
    }
    ctx.fillStyle = color;
    ctx.fillRect(34, 10, 3, 16);
    ctx.fillRect(37, 10, 12, 7);
  });
}

export function treeSprite(kind: "forest" | "jungle" | "hill" | "mountain"): HTMLCanvasElement {
  return sheet(`feat:${kind}`, 48, 52, (ctx) => {
    shadow(ctx, 24, 46, 14, 4);
    if (kind === "mountain") {
      ctx.fillStyle = "#8d93a0";
      ctx.beginPath();
      ctx.moveTo(6, 44);
      ctx.lineTo(24, 6);
      ctx.lineTo(42, 44);
      ctx.fill();
      ctx.fillStyle = "#e7eef2";
      ctx.beginPath();
      ctx.moveTo(18, 18);
      ctx.lineTo(24, 6);
      ctx.lineTo(30, 18);
      ctx.fill();
      ctx.fillStyle = "#6d7380";
      ctx.beginPath();
      ctx.moveTo(24, 6);
      ctx.lineTo(42, 44);
      ctx.lineTo(28, 44);
      ctx.fill();
      return;
    }
    if (kind === "hill") {
      ctx.fillStyle = "#8faf55";
      ctx.beginPath();
      ctx.ellipse(24, 34, 18, 12, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#c6d98a";
      ctx.beginPath();
      ctx.ellipse(18, 30, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const leaf = kind === "jungle" ? "#1f6b38" : "#2f6b32";
    const lit = kind === "jungle" ? "#3d8a48" : "#4e8a3a";
    for (const [x, y, r] of [[16, 28, 11], [30, 26, 12], [23, 18, 13]] as const) {
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(x - 1.5, y, 3, 16);
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.arc(x - 3, y - 3, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function unitSprite(kind: string, color: string, frame: number, pose: string): HTMLCanvasElement {
  const key = `unit:${kind}:${color}:${frame}:${pose}`;
  return sheet(key, 56, 72, (ctx) => {
    const bob = pose === "walk" ? (frame % 2 === 0 ? 0 : 2) : pose === "idle" ? frame % 2 : 0;
    const lean = pose === "attack" ? 5 : pose === "hit" ? -4 : 0;
    const fall = pose === "death" ? 1 : 0;
    ctx.save();
    if (fall) {
      ctx.translate(28, 50);
      ctx.rotate(0.9);
      ctx.translate(-28, -50);
      ctx.globalAlpha = 0.75;
    }
    shadow(ctx, 28, 66, 14, 4);
    const horse = kind === "horseman" || kind === "knight";
    if (horse) {
      ctx.fillStyle = "#6b4423";
      ctx.beginPath();
      ctx.ellipse(28, 50, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(38, 42, 8, 6);
    }
    ctx.fillStyle = color;
    ctx.fillRect(20 + lean, 32 + bob - (horse ? 8 : 0), 16, 18);
    ctx.fillStyle = "#e6c8a0";
    ctx.beginPath();
    ctx.arc(28 + lean, 26 + bob - (horse ? 8 : 0), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(22 + lean, 50 + bob, 5, 12);
    ctx.fillRect(30 + lean, 50 + (pose === "walk" ? 2 - bob : bob), 5, 12);
    ctx.strokeStyle = "#e8d7b0";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const hy = 34 + bob - (horse ? 8 : 0);
    if (kind === "archer" || kind === "musketeer" || kind === "rifleman" || kind === "infantry") {
      ctx.moveTo(36 + lean, hy);
      ctx.lineTo(48 + lean, hy - 8);
    } else if (kind === "spearman" || kind === "knight") {
      ctx.moveTo(38 + lean, hy + 8);
      ctx.lineTo(46 + lean, 8);
    } else if (kind === "settler" || kind === "worker") {
      ctx.fillStyle = "#8a6232";
      ctx.fillRect(12, 40, 10, 8);
      ctx.moveTo(16, 40);
      ctx.lineTo(12, 54);
    } else if (kind === "catapult" || kind === "cannon") {
      ctx.fillStyle = "#6b4423";
      ctx.fillRect(14, 44, 28, 8);
      ctx.moveTo(20, 44);
      ctx.lineTo(40, 28);
    } else {
      ctx.moveTo(36 + lean, hy + 4);
      ctx.lineTo(46 + lean, hy - 4);
    }
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(34, 14 + bob, 3, 14);
    ctx.fillRect(37, 14 + bob + (frame % 2), 10, 6);
    if (pose === "fortify") {
      ctx.fillStyle = "#8a7044";
      ctx.fillRect(14, 46, 28, 8);
    }
    if (pose === "found") {
      ctx.fillStyle = color;
      ctx.fillRect(40, 18, 3, 28);
      ctx.fillRect(43, 18, 12, 8);
    }
    if (pose === "attack" && (kind === "musketeer" || kind === "rifleman" || kind === "cannon" || kind === "infantry")) {
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(50, 24, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pose === "hit") {
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(16, 16, 24, 40);
    }
    ctx.restore();
  });
}

const frames = new Map<string, HTMLCanvasElement>();

/** Recolor-free animation frames from an existing unit portrait, cached by pose. */
export function portraitFrame(img: HTMLImageElement, color: string, pose: string, frame: number, h: number): HTMLCanvasElement {
  const key = `pf:${img.src}:${color}:${pose}:${frame}:${Math.round(h)}`;
  const hit = frames.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  const w = Math.round(h * (img.naturalWidth / Math.max(1, img.naturalHeight)));
  c.width = Math.max(8, w + 8);
  c.height = Math.max(8, h + 10);
  const ctx = c.getContext("2d")!;
  const bob = pose === "walk" ? (frame % 2) * 2 : pose === "idle" ? frame % 2 : 0;
  ctx.save();
  if (pose === "death") {
    ctx.translate(c.width / 2, c.height - 6);
    ctx.rotate(1.05);
    ctx.globalAlpha = 0.7;
    ctx.translate(-c.width / 2, -(c.height - 6));
  }
  if (pose === "attack") ctx.translate(4, 0);
  if (pose === "hit") ctx.translate(-3, 0);
  if (pose === "fortify") ctx.translate(0, 4);
  ctx.drawImage(img, 4, 2 + bob, w, h);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(c.width - 14, 6 + bob, 3, 16);
  ctx.fillRect(c.width - 11, 6 + bob + (frame % 2), 9, 5);
  if (pose === "hit") {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = "#fff";
    ctx.fillRect(4, 2, w, h);
  }
  if (pose === "attack") {
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(c.width - 6, 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  frames.set(key, c);
  return c;
}
