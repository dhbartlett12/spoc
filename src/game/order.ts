import { applyLegitimacy } from "./legitimacy";
import type { City, CrisisKind, FactionId, FactionState, Game, OrderState, Player, Tax, ViceLaw } from "./types";

export interface FactionView {
  id: FactionId;
  name: string;
  blurb: string;
  mood: number;
  power: number;
  want: string;
  why: string;
}

export interface OrderCtx {
  cities: number;
  pop: number;
  shrines: number;
  temples: number;
  games: number;
  markets: number;
  routes: number;
  fed: boolean;
  atWar: boolean;
  landmarks: number;
  turn: number;
  strain: number;
}

export interface OrderEvent {
  kind: "regency" | "feudal" | "strike" | "embargo" | "riot" | "depose" | "revolt" | "warn" | "writ";
  text: string;
  cityId?: string;
  dropBuilding?: boolean;
  breakTrade?: boolean;
  by?: string;
}

const NAMES: Record<FactionId, { name: string; blurb: string }> = {
  nobles: { name: "Nobles", blurb: "Care about rank, land, and sound coin." },
  clergy: { name: "Clergy", blurb: "Care about shrines and censured vice." },
  merchants: { name: "Merchants", blurb: "Care about sound coin, low inflation, and open trade." },
  commons: { name: "Commons", blurb: "Care about food, low taxes, and low decadence." },
};

export function freshOrder(): OrderState {
  return {
    vice: "tolerate",
    viceLock: 0,
    muster: "mass",
    musterLock: 0,
    legitimacy: 64,
    consent: 58,
    lawAge: { tax: 12, vice: 12, stance: 12, muster: 12 },
    proclaim: 0,
    institutions: [
      { id: "church", founded: true, agenda: "pastoral", power: 24, independence: 42, loyalty: 58, health: 58, corruption: 12, attitude: 10, shock: 0 },
      { id: "university", founded: false, agenda: "scholastic", power: 8, independence: 30, loyalty: 52, health: 40, corruption: 8, attitude: 4, shock: 0 },
      { id: "watch", founded: true, agenda: "austere", power: 12, independence: 18, loyalty: 64, health: 50, corruption: 6, attitude: 8, shock: 0 },
      { id: "press", founded: false, agenda: "civic", power: 6, independence: 40, loyalty: 50, health: 44, corruption: 8, attitude: 0, shock: 0 },
    ],
    cohesion: 60,
    fertility: 54,
    family: 58,
    crime: 16,
    trust: 56,
    decadence: 10,
    factions: [
      { id: "nobles", mood: 6, power: 30 },
      { id: "clergy", mood: 4, power: 18 },
      { id: "merchants", mood: 6, power: 16 },
      { id: "commons", mood: 10, power: 28 },
    ],
    unrest: 10,
    peaceStreak: 0,
    crisis: null,
    regencies: 0,
    feudal: false,
    highUnrest: 0,
  };
}

export function ideology(p: Player): "none" | "liberty" | "tradition" | "command" {
  const libs = ["liberty", "tradition", "command"].filter((id) => p.policies.includes(id));
  if (p.policies.includes("command") && libs.length === 1) return "command";
  if (p.policies.includes("tradition") && !p.policies.includes("liberty")) return "tradition";
  if (p.policies.includes("liberty") && !p.policies.includes("tradition") && !p.policies.includes("command")) return "liberty";
  if (p.policies.includes("liberty")) return "liberty";
  if (p.policies.includes("tradition")) return "tradition";
  if (p.policies.includes("command")) return "command";
  return "none";
}

export function creedCount(p: Player): number {
  return ["liberty", "tradition", "command"].filter((id) => p.policies.includes(id)).length;
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function fac(p: Player, id: FactionId): FactionState {
  return p.order.factions.find((f) => f.id === id) ?? { id, mood: 0, power: 10 };
}

export function faceOf(p: Player, id: FactionId): string {
  return p.regime?.faces?.[id]?.name ?? NAMES[id].name;
}

export function canLegislate(p: Player): boolean {
  return p.order.crisis?.kind !== "regency";
}

export function factionReport(p: Player, ctx: OrderCtx): FactionView[] {
  const o = p.order;
  const idea = ideology(p);
  return (["nobles", "clergy", "merchants", "commons"] as FactionId[]).map((id) => {
    let target = 0;
    const why: string[] = [];
    if (id === "nobles") {
      target = 8;
      if (p.tax === "levy" && !ctx.atWar) {
        target -= 26;
        why.push("Peacetime levy: -26.");
      } else if (p.tax === "levy") {
        target += 8;
        why.push("Wartime levy: +8.");
      }
      if (p.tax === "tithe") {
        target -= 12;
        why.push("Tithe: -12.");
      }
      if (o.vice === "indulge") {
        target -= 16;
        why.push("Vice licensed: -16.");
      }
      if (o.vice === "suppress") target += 6;
      if (p.inflation > 16) {
        target -= 18;
        why.push("Inflation over 16%: -18.");
      }
      if (o.decadence > 50) target += 8;
      if (idea === "command") target += 12;
      if (idea === "liberty") target -= 8;
      if (o.muster === "mass") {
        target -= 10;
        why.push("Mass levy: -10.");
      }
      if (o.muster === "elite") {
        target += 12;
        why.push("Elite muster: +12.");
      }
      if (o.feudal) {
        target += 14;
        why.push("Feudal writ: +14.");
      }
      if (!why.length) why.push("No major grievance.");
    }
    if (id === "clergy") {
      target = 2;
      if (o.vice === "suppress") {
        target += 18;
        why.push("Vice censured: +18.");
      } else if (o.vice === "indulge") {
        target -= 30;
        why.push("Vice licensed: -30.");
      } else target += 4;
      if (idea === "tradition") {
        target += 16;
        why.push("Tradition creed: +16.");
      }
      if (idea === "liberty") {
        target -= 16;
        why.push("Liberty creed: -16.");
      }
      if (ctx.shrines + ctx.temples > 0) target += 10;
      else if (ctx.turn > 16) {
        target -= 12;
        why.push("No shrine or temple after turn 16: -12.");
      }
      if (idea === "command") target += 4;
      if (!why.length) why.push("No major grievance.");
    }
    if (id === "merchants") {
      target = 4;
      if (p.tax === "levy") {
        target -= 22;
        why.push("Levy: -22.");
      }
      if (p.tax === "tithe") target += 6;
      if (p.stance === "hard") {
        target += 14;
        why.push("Hard coin: +14.");
      }
      if (p.stance === "open") {
        target -= 12;
        why.push("Open mint: -12.");
      }
      if (p.inflation > 12) {
        target -= Math.min(28, p.inflation);
        why.push(`Inflation over 12%: -${Math.min(28, Math.round(p.inflation))}.`);
      }
      if (ctx.routes > 0) target += 10;
      if (ctx.markets > 0) target += 8;
      if (ctx.atWar) {
        target -= 14;
        why.push("At war: -14.");
      }
      if (idea === "liberty") target += 8;
      if (idea === "tradition") target -= 6;
      if (o.crisis?.kind === "embargo") target -= 8;
      if (!why.length) why.push("No major grievance.");
    }
    if (id === "commons") {
      target = 8;
      if (p.tax === "levy") {
        target -= 26;
        why.push("Levy: -26.");
      } else if (p.tax === "tithe") {
        target += 14;
        why.push("Tithe: +14.");
      } else target += 4;
      if (o.vice === "indulge") {
        target += 12;
        why.push("Vice licensed: +12.");
      } else if (o.vice === "tolerate") target += 6;
      else {
        target -= 8;
        if (idea === "liberty") {
          target -= 16;
          why.push("Vice censured under Liberty: -24.");
        } else why.push("Vice censured: -8.");
      }
      if (p.inflation > 18) {
        target -= 16;
        why.push("Inflation over 18%: -16.");
      }
      if (o.decadence > 40) {
        target -= 18;
        why.push("Decadence over 40: -18.");
      }
      if (o.crime > 45) target -= 12;
      if (ctx.fed) target += 10;
      else {
        target -= 10;
        why.push("Capital not fed: -10.");
      }
      if (ctx.games > 0) target += 10;
      if (idea === "command") target -= 8;
      if (o.muster === "mass") {
        target += 8;
        why.push("Mass levy: +8.");
      }
      if (o.muster === "elite") {
        target -= 10;
        why.push("Elite muster: -10.");
      }
      if (ctx.strain > 0.8) {
        target -= 12;
        why.push("Host strain over 80%: -12.");
      }
      if (o.feudal) {
        target -= 12;
        why.push("Feudal writ: -12.");
      }
      if (!why.length) why.push("No major grievance.");
    }
    target = clamp(target, -80, 80);
    const cur = fac(p, id);
    return {
      id,
      name: faceOf(p, id),
      blurb: p.regime?.faces?.[id]?.blurb ?? NAMES[id].blurb,
      mood: cur.mood,
      power: cur.power,
      want: why[0],
      why: why.slice(0, 3).join(" "),
    };
  });
}

function powerOf(p: Player, ctx: OrderCtx, id: FactionId): number {
  const o = p.order;
  const idea = ideology(p);
  let n = 16;
  if (id === "nobles") n = 20 + o.decadence * 0.32 + (o.feudal ? 18 : 0) + (idea === "command" ? 6 : 0) + (o.muster === "elite" ? 10 : 0);
  if (id === "clergy") n = 12 + ctx.shrines * 4 + ctx.temples * 6 + (idea === "tradition" ? 10 : 0);
  if (id === "merchants") n = 12 + ctx.routes * 5 + ctx.markets * 4 + (idea === "liberty" ? 6 : 0);
  if (id === "commons") n = 16 + ctx.pop * 0.7 + o.unrest * 0.22 + (o.muster === "mass" ? 12 : 0);
  return clamp(n, 8, 82);
}

export function growthFactor(p: Player, riot: boolean): number {
  const o = p.order;
  let m = 0.55 + o.fertility / 100;
  if (o.unrest > 42) m *= 0.78;
  if (o.unrest > 68) m *= 0.45;
  if (o.cohesion < 34) m *= 0.9;
  if (ideology(p) === "tradition") m *= 1.06;
  if (ideology(p) === "liberty") m *= 0.94;
  if (riot) return Math.min(0, m);
  return m;
}

export function prodFactor(p: Player, city: { riot: number; feudal: boolean } | null): number {
  const o = p.order;
  let m = 0.84 + o.cohesion / 300 + o.trust / 520;
  if (o.unrest > 52) m *= 0.84;
  if (o.crime > 55) m *= 0.93;
  if (o.vice === "indulge") m *= 1.06;
  if (o.vice === "suppress") m *= 0.97;
  if (o.feudal && city?.feudal) m *= 0.5;
  else if (o.feudal) m *= 0.9;
  if ((city?.riot ?? 0) > 0) m *= 0.38;
  if (o.crisis?.kind === "regency") m *= 0.94;
  return m;
}

export function sciFactor(p: Player): number {
  const o = p.order;
  let m = 0.86 + o.trust / 250;
  if (ideology(p) === "liberty") m *= 1.12;
  if (ideology(p) === "tradition") m *= 0.9;
  if (o.crisis?.kind === "strike") m *= 0.42;
  if (o.unrest > 60) m *= 0.9;
  return m;
}

export function milFactor(p: Player): number {
  const o = p.order;
  let m = 0.9 + o.cohesion / 420 + o.family / 520;
  if (ideology(p) === "command") m *= 1.06;
  if (o.cohesion < 30) m *= 0.86;
  if (o.family < 32) m *= 0.9;
  if (o.unrest > 70) m *= 0.9;
  return m;
}

export function viceGold(p: Player, cities: number): number {
  if (cities <= 0) return 0;
  if (p.order.vice === "suppress") {
    const devout = p.faithGrade === "zealous" || p.faithGrade === "reverent" || p.faithGrade === "devout";
    return devout ? -1 * cities : -3 * cities;
  }
  if (p.order.vice === "indulge") return 4 * cities;
  return cities;
}

export function tradeFactor(p: Player): number {
  return p.order.crisis?.kind === "embargo" ? 0.4 : 1;
}

export function goldCut(p: Player): number {
  return p.order.feudal ? 0.72 : 1;
}

export function canExpand(p: Player): boolean {
  return p.order.unrest < 60 && p.order.legitimacy > 26 && p.order.crisis?.kind !== "regency";
}

export function lawOpposition(
  p: Player,
  ctx: OrderCtx,
  patch: Partial<{ tax: Tax; vice: ViceLaw; stance: Player["stance"] }>,
): { hit: number; names: string[]; line: string } {
  const ghost: Player = {
    ...p,
    tax: patch.tax ?? p.tax,
    stance: patch.stance ?? p.stance,
    order: { ...p.order, vice: patch.vice ?? p.order.vice },
  };
  const names: string[] = [];
  let weight = 0;
  for (const id of ["nobles", "clergy", "merchants", "commons"] as FactionId[]) {
    const now = readTarget(p, ctx, id);
    const next = readTarget(ghost, ctx, id);
    if (next < now - 8) {
      names.push(faceOf(p, id));
      weight += fac(p, id).power;
    }
  }
  const hit = clamp(Math.round(weight * 0.055), 0, 20);
  const line = names.length
    ? `${names.join(" and ")} oppose this law. Consent falls by ${hit}.`
    : "No faction opposes this.";
  return { hit, names, line };
}

function readTarget(p: Player, ctx: OrderCtx, id: FactionId): number {
  // Recompute the same targets without depending on stored mood.
  const o = p.order;
  const idea = ideology(p);
  if (id === "nobles") {
    let t = 8;
    if (p.tax === "levy" && !ctx.atWar) t -= 26;
    else if (p.tax === "levy") t += 8;
    if (p.tax === "tithe") t -= 12;
    if (o.vice === "indulge") t -= 16;
    if (o.vice === "suppress") t += 6;
    if (p.inflation > 16) t -= 18;
    if (o.decadence > 50) t += 8;
    if (idea === "command") t += 12;
    if (idea === "liberty") t -= 8;
    if (o.muster === "mass") t -= 10;
    if (o.muster === "elite") t += 12;
    if (o.feudal) t += 14;
    return t;
  }
  if (id === "clergy") {
    let t = 2;
    if (o.vice === "suppress") t += 18;
    else if (o.vice === "indulge") t -= 30;
    else t += 4;
    if (idea === "tradition") t += 16;
    if (idea === "liberty") t -= 16;
    if (ctx.shrines + ctx.temples > 0) t += 10;
    else if (ctx.turn > 16) t -= 12;
    if (idea === "command") t += 4;
    return t;
  }
  if (id === "merchants") {
    let t = 4;
    if (p.tax === "levy") t -= 22;
    if (p.tax === "tithe") t += 6;
    if (p.stance === "hard") t += 14;
    if (p.stance === "open") t -= 12;
    if (p.inflation > 12) t -= Math.min(28, p.inflation);
    if (ctx.routes > 0) t += 10;
    if (ctx.markets > 0) t += 8;
    if (ctx.atWar) t -= 14;
    if (idea === "liberty") t += 8;
    if (idea === "tradition") t -= 6;
    return t;
  }
  let t = 8;
  if (p.tax === "levy") t -= 26;
  else if (p.tax === "tithe") t += 14;
  else t += 4;
  if (o.vice === "indulge") t += 12;
  else if (o.vice === "tolerate") t += 6;
  else {
    t -= 8;
    if (idea === "liberty") t -= 16;
  }
  if (p.inflation > 18) t -= 16;
  if (o.decadence > 40) t -= 18;
  if (o.crime > 45) t -= 12;
  if (ctx.fed) t += 10;
  else t -= 10;
  if (ctx.games > 0) t += 10;
  if (idea === "command") t -= 8;
  if (o.muster === "mass") t += 8;
  if (o.muster === "elite") t -= 10;
  if (ctx.strain > 0.8) t -= 12;
  if (o.feudal) t -= 12;
  return t;
}

export function applyLawShock(p: Player, hit: number, names: string[]) {
  if (hit <= 0) return;
  p.order.consent = clamp(p.order.consent - hit, 0, 100);
  p.order.unrest = clamp(p.order.unrest + Math.round(hit * 0.6), 0, 100);
  for (const f of p.order.factions) {
    if (names.includes(NAMES[f.id].name) || names.includes(p.regime?.faces?.[f.id]?.name ?? "")) f.mood = clamp(f.mood - 8, -100, 100);
  }
}

export function onCreed(p: Player, opener: boolean, tree: string): string | null {
  if (!opener) return null;
  const others = ["liberty", "tradition", "command"].filter((id) => id !== tree && p.policies.includes(id));
  if (!others.length) return null;
  p.order.legitimacy = clamp(p.order.legitimacy - 14, 0, 100);
  p.order.cohesion = clamp(p.order.cohesion - 4, 0, 100);
  for (const f of p.order.factions) f.mood = clamp(f.mood - 6, -100, 100);
  return "Two creeds adopted: legitimacy -14, cohesion -4, all faction moods -6.";
}

export function appease(p: Player, id: FactionId): { cost: number; ok: boolean; text: string } {
  const f = p.order.factions.find((x) => x.id === id);
  if (!f) return { cost: 0, ok: false, text: "No such faction." };
  const cost = 28 + Math.round(f.power * 0.55);
  if (p.gold < cost) return { cost, ok: false, text: "The treasury cannot buy this favor." };
  p.gold -= cost;
  f.mood = clamp(f.mood + 24, -100, 100);
  for (const o of p.order.factions) if (o.id !== id) o.mood = clamp(o.mood - 4, -100, 100);
  if (id === "nobles") p.order.decadence = clamp(p.order.decadence + 2, 0, 100);
  p.order.legitimacy = clamp(p.order.legitimacy - 2, 0, 100);
  return { cost, ok: true, text: `${NAMES[id].name} bought off: -${cost} gold, mood +24, other factions -4, legitimacy -2.` };
}

export function restoreWrit(p: Player): { ok: boolean; text: string } {
  if (!p.order.feudal) return { ok: false, text: "The writ is already central." };
  if (p.order.crisis?.kind === "regency") return { ok: false, text: "A regency is in power." };
  const commons = fac(p, "commons");
  if (commons.mood < 0) return { ok: false, text: "Commons mood must be 0 or higher." };
  if (p.order.legitimacy < 40) return { ok: false, text: "Legitimacy must be at least 40." };
  if (p.gold < 90) return { ok: false, text: "Restoring the writ costs 90 gold." };
  p.gold -= 90;
  p.order.feudal = false;
  p.order.decadence = clamp(p.order.decadence - 10, 0, 100);
  p.order.legitimacy = clamp(p.order.legitimacy + 4, 0, 100);
  p.order.cohesion = clamp(p.order.cohesion + 4, 0, 100);
  fac(p, "nobles").mood = clamp(fac(p, "nobles").mood - 18, -100, 100);
  commons.mood = clamp(commons.mood + 12, -100, 100);
  return { ok: true, text: "Central writ restored: legitimacy +4, cohesion +4, nobles mood -18, commons mood +12." };
}

export function tickOrder(p: Player, ctx: OrderCtx, cities: City[]): OrderEvent[] {
  const o = p.order;
  const events: OrderEvent[] = [];
  const idea = ideology(p);
  if (p.regime?.resistance > 0) {
    p.regime.resistance -= 1;
    o.unrest = Math.min(100, o.unrest + 8);
    const foe = o.factions.find((f) => f.id === p.regime.resist);
    if (foe) foe.mood = Math.min(foe.mood, -24);
    if (p.regime.resistance === 0) {
      events.push({ kind: "warn", text: "The counter-revolution has ended." });
    } else if (p.regime.resistance % 4 === 0) {
      const city = [...cities].sort((a, b) => b.pop - a.pop)[0];
      if (city) {
        city.riot = Math.max(city.riot, 3);
        events.push({ kind: "riot", cityId: city.id, text: `${faceOf(p, p.regime.resist)} still resist. ${city.name} riots.` });
      }
    }
  }
  if (o.crisis?.kind === "regency") {
    p.tax = "assessment";
    p.stance = "sound";
    o.vice = "tolerate";
  }
  o.peaceStreak = ctx.atWar ? 0 : o.peaceStreak + 1;

  for (const f of o.factions) {
    const target = clamp(readTarget(p, ctx, f.id), -80, 80);
    f.mood = clamp(f.mood + (target - f.mood) * 0.22, -100, 100);
    f.power = powerOf(p, ctx, f.id);
  }

  if (o.vice === "suppress") {
    o.cohesion += 0.28;
    o.family += 0.2;
    o.crime -= 0.3;
    o.fertility += 0.08;
    if (o.crime < 6) {
      o.crime = 6;
      p.gold = Math.max(0, p.gold - 1);
    }
    const devout = p.faithGrade === "zealous" || p.faithGrade === "reverent" || p.faithGrade === "devout";
    if (idea === "liberty" && devout) o.cohesion += 0.22;
    else if (idea === "liberty") o.legitimacy -= 0.35;
  } else if (o.vice === "indulge") {
    o.cohesion -= 0.42;
    o.family -= 0.3;
    o.fertility -= 0.2;
    o.crime += 0.32;
    o.decadence += 0.16;
  } else {
    o.cohesion -= 0.05;
    o.family -= 0.04;
    o.crime += 0.04;
  }
  if (idea === "tradition") {
    o.cohesion += 0.24;
    o.fertility += 0.26;
    o.family += 0.16;
  }
  if (idea === "liberty") {
    o.cohesion -= 0.12;
    o.fertility -= 0.16;
    o.trust += 0.06;
  }
  if (idea === "command") {
    o.crime -= 0.22;
    o.trust -= 0.08;
    if (ctx.atWar) o.cohesion += 0.32;
  } else if (ctx.atWar) o.cohesion += idea === "liberty" ? 0.06 : 0.12;

  if (o.peaceStreak > 12) {
    o.decadence += 0.3;
    o.cohesion -= 0.1;
    o.family -= 0.06;
  } else o.decadence += 0.04;
  if (p.stance === "open") {
    o.decadence += 0.12;
    o.trust -= 0.18;
  }
  if (p.stance === "hard") {
    o.decadence -= 0.08;
    o.trust += 0.16;
  }
  o.trust -= p.inflation * 0.028;
  o.crime += p.inflation * 0.03;
  if (p.austerity > 0) o.trust -= 0.45;
  if (ctx.games > 0) {
    o.crime -= 0.1;
    o.family -= 0.06;
    o.decadence += 0.08;
  }
  if (ctx.landmarks > 0) o.cohesion += 0.12;
  if (fac(p, "nobles").mood > 28 && o.peaceStreak > 8) o.decadence += 0.12;
  if (o.muster === "elite" && o.peaceStreak > 8) o.decadence += 0.14;
  if (ctx.strain > 0.75) {
    o.cohesion -= 0.22 * ctx.strain;
    o.fertility -= 0.08 * ctx.strain;
    o.family -= 0.06;
  }
  if (o.unrest > 62) o.decadence -= 0.15;

  o.fertility += (o.family - 50) * 0.015 - Math.max(0, o.decadence - 28) * 0.015;
  o.family += (o.cohesion - 50) * 0.01;
  o.crime += (50 - o.trust) * 0.012 + (o.feudal ? 0.08 : 0);
  o.cohesion += (o.family - 50) * 0.02 - Math.max(0, o.decadence - 18) * 0.035 - Math.max(0, o.crime - 24) * 0.015;

  applyLegitimacy(p);
  o.unrest = clamp(
    Math.round(
      (46 - o.consent) * 1.15 +
        o.crime * 0.16 +
        Math.max(0, -fac(p, "commons").mood) * 0.14 +
        p.inflation * 0.28 +
        Math.max(0, o.decadence - 45) * 0.12 -
        (o.cohesion - 42) * 0.16,
    ),
    0,
    100,
  );
  o.highUnrest = o.unrest > 70 ? o.highUnrest + 1 : 0;

  for (const key of ["cohesion", "fertility", "family", "crime", "trust", "decadence"] as const) {
    o[key] = clamp(o[key], 0, 100);
  }

  for (const c of cities) if (c.riot > 0) c.riot -= 1;

  if (o.crisis) {
    o.crisis.turns -= 1;
    if (o.crisis.turns <= 0) {
      events.push({ kind: "warn", text: `The ${o.crisis.kind} has ended. Faction moods +8.` });
      o.crisis = null;
      for (const f of o.factions) f.mood = clamp(f.mood + 8, -100, 100);
    }
  } else {
    const angry = [...o.factions].filter((f) => f.mood < -44 && f.power > 32).sort((a, b) => a.mood * a.power - b.mood * b.power);
    const top = angry[0];
    if (o.consent < 12 && o.regencies >= 1) {
      events.push({ kind: "depose", by: "nobles", text: "Consent below 12 after a regency: the ruler is deposed." });
    } else if (!o.feudal && ctx.cities >= 2 && (o.highUnrest >= 3 || (top?.id === "commons" && o.unrest > 72))) {
      o.feudal = true;
      o.legitimacy = clamp(Math.max(o.legitimacy, 32), 0, 48);
      const lord = [...cities].filter((c) => !c.capital).sort((a, b) => b.founded - a.founded)[0];
      if (lord) lord.feudal = true;
      events.push({
        kind: "feudal",
        text: `${lord ? lord.name : "A province"} comes under local lords. The realm is now feudal.`,
        cityId: lord?.id,
        dropBuilding: true,
        breakTrade: true,
      });
    } else if (o.consent <= 10 && o.unrest > 80) {
      events.push({ kind: "depose", by: top?.id ?? "commons", text: "Consent 10 or less and unrest over 80: the ruler is deposed." });
    } else if (top && (o.consent < 34 || top.mood < -58)) {
      const ev = openCrisis(o, top.id, cities);
      events.push(ev);
    } else if (o.unrest > 64 && !cities.some((c) => c.riot > 0)) {
      const city = [...cities].sort((a, b) => b.pop - a.pop)[0];
      if (city) {
        city.riot = 4;
        if (city.pop > 1 && o.unrest > 80) city.pop -= 1;
        events.push({ kind: "riot", cityId: city.id, text: `${city.name} riots. Production stops.` });
      }
    }
  }

  if (o.feudal && o.decadence > 72 && o.peaceStreak > 6) {
    const lord = cities.find((c) => c.feudal);
    if (lord) {
      events.push({
        kind: "revolt",
        cityId: lord.id,
        text: `${lord.name}: the local lords revolted. The province is lost.`,
      });
      o.decadence = clamp(o.decadence - 18, 0, 100);
    }
  }
  return events;
}

function openCrisis(o: OrderState, id: FactionId, cities: City[]): OrderEvent {
  const kind: CrisisKind = id === "nobles" ? "regency" : id === "clergy" ? "strike" : id === "merchants" ? "embargo" : "regency";
  if (id === "commons") {
    const city = [...cities].sort((a, b) => b.pop - a.pop)[0];
    if (city) city.riot = 5;
    o.crisis = {
      kind: "embargo",
      turns: 5,
      faction: "commons",
      text: "The commons strike. Mills stop and caravans are turned around.",
    };
    return { kind: "embargo", text: o.crisis.text, breakTrade: true, cityId: city?.id };
  }
  if (kind === "regency") {
    o.regencies += 1;
    if (o.regencies >= 2) {
      return { kind: "depose", by: "nobles", text: "The officers seize power." };
    }
    o.crisis = {
      kind: "regency",
      turns: 8,
      faction: "nobles",
      text: "Regency: the nobles hold power for 8 turns. Laws cannot be changed.",
    };
    return { kind: "regency", text: o.crisis.text };
  }
  if (kind === "strike") {
    o.crisis = {
      kind: "strike",
      turns: 6,
      faction: "clergy",
      text: "Strike: the clergy close the schools for 6 turns.",
    };
    return { kind: "strike", text: o.crisis.text };
  }
  o.crisis = {
    kind: "embargo",
    turns: 6,
    faction: "merchants",
    text: "Embargo: merchants block trade for 6 turns.",
  };
  return { kind: "embargo", text: o.crisis.text, breakTrade: true };
}

export function orderCtx(g: Game, p: Player, cities: City[], fed: boolean): OrderCtx {
  let shrines = 0;
  let temples = 0;
  let games = 0;
  let markets = 0;
  let pop = 0;
  let landmarks = 0;
  for (const c of cities) {
    pop += c.pop;
    if (c.buildings.includes("shrine")) shrines += 1;
    if (c.buildings.includes("temple")) temples += 1;
    if (c.buildings.includes("colosseum")) games += 1;
    if (c.buildings.includes("market")) markets += 1;
  }
  for (const t of g.tiles) if (t.ownerId === p.id && t.natural) landmarks += 1;
  const routes = g.routes.filter((r) => r.ownerId === p.id && r.left > 0).length;
  return {
    cities: cities.length,
    pop,
    shrines,
    temples,
    games,
    markets,
    routes,
    fed,
    atWar: p.warWith.length > 0,
    landmarks,
    turn: g.turn,
    strain: 0,
  };
}
