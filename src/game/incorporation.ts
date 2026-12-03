import { distanceOf, tribeOf } from "./peoples";
import type { Game, PendingJoin, Player } from "./types";

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

export function queueJoin(g: Game, taker: Player, prev: Player, cityId: string) {
  if (!g.pending) g.pending = [];
  if (g.pending.some((p) => p.cityId === cityId && p.fromId === prev.id)) return;
  const city = g.cities.find((c) => c.id === cityId);
  g.pending.push({
    id: `join-${cityId}-${g.turn}`,
    cityId,
    fromId: prev.id,
    fromName: prev.stateName || tribeOf(prev)?.name || prev.civId,
    distance: distanceOf(taker.tribeId || taker.civId, prev.tribeId || prev.civId),
  });
  if (city) city.charter = city.charter || "subject";
}

export function chooseCharter(g: Game, p: Player, id: string, charter: PendingJoin["charter"]): string {
  const item = g.pending?.find((x) => x.id === id);
  if (!item || !charter) return "That city is no longer waiting.";
  item.charter = charter;
  return finishIfReady(g, p, item);
}

export function chooseName(g: Game, p: Player, id: string, name: PendingJoin["name"]): string {
  const item = g.pending?.find((x) => x.id === id);
  if (!item || !name) return "That city is no longer waiting.";
  item.name = name;
  return finishIfReady(g, p, item);
}

function finishIfReady(g: Game, p: Player, item: PendingJoin): string {
  if (!item.charter || !item.name) {
    return item.charter
      ? "The terms are chosen. The state's name is still open."
      : "The name is chosen. The terms of incorporation are still open.";
  }
  const city = g.cities.find((c) => c.id === item.cityId);
  const d = item.distance;
  const scale = d / 40;
  if (city) {
    city.charter = item.charter;
    city.strain = Math.round(d / 5);
  }
  if (item.charter === "equal") {
    if (city) city.occupied = 1;
    p.order.consent = clamp(p.order.consent + 6);
    p.order.legitimacy = clamp(p.order.legitimacy + 2);
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood - Math.round(6 + scale * 6), -100, 100);
    const commons = p.order.factions.find((f) => f.id === "commons");
    if (commons) commons.mood = clamp(commons.mood + 4, -100, 100);
  } else if (item.charter === "autonomy") {
    p.order.unrest = clamp(p.order.unrest - 2);
    p.order.cohesion = clamp(p.order.cohesion - Math.round(2 + scale));
  } else {
    const pop = city?.pop ?? 1;
    p.gold += 12 + pop * 4;
    p.order.legitimacy = clamp(p.order.legitimacy - Math.round(4 + scale * 4));
    p.order.consent = clamp(p.order.consent - Math.round(6 + scale * 5));
    p.order.unrest = clamp(p.order.unrest + Math.round(4 + scale * 6));
    const commons = p.order.factions.find((f) => f.id === "commons");
    if (commons) commons.mood = clamp(commons.mood - 10, -100, 100);
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood + 4, -100, 100);
  }
  const named = applyName(g, p, item);
  g.pending = g.pending.filter((x) => x.id !== item.id);
  const terms = item.charter === "equal" ? "full political rights" : item.charter === "autonomy" ? "autonomy" : "subjection";
  return `${city?.name ?? "The city"} is incorporated on terms of ${terms}. Cultural distance ${d}. ${named}`;
}

function applyName(g: Game, p: Player, item: PendingJoin): string {
  const core = tribeOf(p)?.name ?? p.stateName ?? "The realm";
  const other = item.fromName;
  let next = p.stateName || core;
  let why = "The old name was kept.";
  if (item.name === "keep") {
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood + 4, -100, 100);
    p.order.consent = clamp(p.order.consent - 2);
    why = `Kept ${next}. The core is pleased. The newcomers are less attached.`;
  } else if (item.name === "merged") {
    next = `${core}–${other}`.slice(0, 42);
    p.order.legitimacy = clamp(p.order.legitimacy - 2);
    p.order.consent = clamp(p.order.consent + 4);
    p.order.lawAge.tax = 0;
    why = `A merged name. Union is easier. Custom takes a small hit.`;
  } else {
    const strong = p.order.legitimacy >= 50 || g.cities.filter((c) => c.ownerId === p.id).length >= 2;
    next = `Realm of ${core}`.slice(0, 42);
    if (strong) {
      p.order.legitimacy = clamp(p.order.legitimacy + 4);
      p.order.consent = clamp(p.order.consent + 2);
      why = `A grand title, and the realm is strong enough to bear it. Custom is broken on purpose.`;
    } else {
      p.order.legitimacy = clamp(p.order.legitimacy - 3);
      p.order.consent = clamp(p.order.consent - 3);
      why = `A grand title proclaimed too early. It sounds like a boast.`;
    }
    p.order.lawAge = { tax: 0, vice: 0, stance: 0, muster: 0 };
  }
  if (!p.nameHistory) p.nameHistory = [];
  if (p.stateName !== next || item.name !== "keep") {
    p.nameHistory.push({ turn: g.turn, name: next, why });
  }
  p.stateName = next;
  return why;
}

export function settleAi(g: Game, p: Player) {
  if (!g.pending) return;
  for (const item of [...g.pending]) {
    const city = g.cities.find((c) => c.id === item.cityId);
    if (!city || city.ownerId !== p.id) continue;
    if (!item.charter) {
      const close = item.distance < 28;
      const mid = item.distance < 48;
      const mood = tribeOf(p)?.personality ?? "mercantile";
      if (mood === "aggressive" && !close) item.charter = "subject";
      else if (close) item.charter = "equal";
      else if (mid) item.charter = "autonomy";
      else item.charter = "subject";
    }
    if (!item.name) {
      if (item.distance < 24) item.name = "merged";
      else if (p.order.legitimacy > 62 && item.distance < 40) item.name = "grand";
      else item.name = "keep";
    }
    finishIfReady(g, p, item);
  }
}
