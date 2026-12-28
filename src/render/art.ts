import { tribeOf } from "../game/peoples";
import type { Player } from "../game/types";

export type ArtCulture = "norse" | "latin" | "slavic" | "west" | "indic" | "african" | "east";

const FILE: Record<string, string> = {
  settler: "settler",
  worker: "worker",
  scout: "scout",
  warrior: "warrior",
  spearman: "spearman",
  archer: "archer",
  horseman: "horseman",
  swordsman: "swordsman",
  catapult: "catapult",
  galley: "galley",
  brute: "brigand",
  missionary: "missionary",
  knight: "horseman",
  musketeer: "archer",
  cannon: "catapult",
  rifleman: "swordsman",
  infantry: "swordsman",
  trireme: "galley",
  galleass: "galley",
  frigate: "galley",
  compositeBowman: "archer",
  pikeman: "spearman",
  crossbowman: "archer",
  trebuchet: "catapult",
  longswordsman: "swordsman",
  lancer: "horseman",
  cavalry: "horseman",
  gatlingGun: "archer",
  artillery: "catapult",
  greatWarInfantry: "swordsman",
};

export function artCulture(p: Player | null | undefined): ArtCulture {
  const sphere = p ? tribeOf(p)?.sphere : "";
  if (sphere === "south") return "latin";
  if (sphere === "orthodox") return "slavic";
  if (sphere === "arab" || sphere === "persian") return "west";
  if (sphere === "indic") return "indic";
  if (sphere === "sahel" || sphere === "horn" || sphere === "swahili" || sphere === "bantu") return "african";
  if (sphere === "chinese") return "east";
  return "norse";
}

const base = ((import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) || "./";

export function terrainUrl(name: string) {
  return `${base}art/terrain/${name}.png`;
}

export function unitArtUrl(culture: string, kind: string) {
  return `${base}art/units/${culture}/${FILE[kind] ?? "warrior"}.png`;
}

const imgs = new Map<string, HTMLImageElement>();

export function sprite(url: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let img = imgs.get(url);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    img.src = url;
    imgs.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
