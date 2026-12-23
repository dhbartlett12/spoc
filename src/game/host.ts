import { UNITS } from "./data";
import { citiesOf, isMil, supplyOf, unitsOf } from "./model";
import { peopleLevyFactor } from "./people";
import { ideology } from "./order";
import type { Game, Player } from "./types";

/** Soldiers represented by one cohort. Civilians are not manpower. */
const MEN: Record<string, number> = {
  scout: 180,
  warrior: 900,
  archer: 850,
  spearman: 1500,
  galley: 240,
  horseman: 700,
  swordsman: 1600,
  catapult: 400,
  brute: 450,
  knight: 500,
  musketeer: 1200,
  cannon: 350,
  rifleman: 1400,
  infantry: 1600,
};

export type HostMode = "imperial" | "levy" | "feudal";

export interface Host {
  cap: number;
  fielded: number;
  mode: HostMode;
  label: string;
  detail: string;
  iron: number;
  horses: number;
  food: number;
  quality: number;
}

export function cohortMen(kind: string): number {
  return MEN[kind] ?? 0;
}

export function formatMen(n: number): string {
  if (n >= 100000) return `${Math.round(n / 1000)}k`;
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
}

function roadsOf(g: Game, p: Player): number {
  return g.tiles.filter((t) => t.ownerId === p.id && t.road).length;
}

function marketsOf(g: Game, p: Player): number {
  return citiesOf(g, p.id).filter((c) => c.buildings.includes("market")).length;
}

export function hostOf(g: Game, p: Player): Host {
  const cities = citiesOf(g, p.id);
  const pop = cities.reduce((s, c) => s + c.pop, 0);
  const iron = Math.floor(supplyOf(g, p, "iron") / 2);
  const horses = Math.floor(supplyOf(g, p, "horses") / 2);
  let food = 0;
  for (const c of cities) food += Math.max(0, 4 + c.pop - c.pop * 2 + (c.buildings.includes("granary") ? 3 : 0) + (c.buildings.includes("hangingGardens") ? 4 : 0));
  // A rough surplus: granaries and pop. Real tile surplus is in the city report; this keeps the cap stable.
  food = Math.max(0, food);
  for (const c of cities) if (c.buildings.includes("granary")) food += 2;
  const idea = ideology(p);
  const roads = roadsOf(g, p);
  const markets = marketsOf(g, p);
  const nobles = p.order.factions.find((f) => f.id === "nobles");
  const commons = p.order.factions.find((f) => f.id === "commons");
  const fielded = unitsOf(g, p.id).reduce((s, u) => s + (isMil(u) ? cohortMen(u.kind) : 0), 0);

  if (p.order.feudal) {
    let elite = 2800 + (nobles?.power ?? 20) * 55;
    if ((nobles?.mood ?? 0) > 5) elite += 1800;
    if ((nobles?.mood ?? 0) < -20) elite *= 0.55;
    let peasant = 0;
    if (p.order.muster === "mass" && (commons?.mood ?? 0) >= 0) peasant = 2200;
    else if (p.order.muster === "mass") peasant = 600;
    const cap = Math.round(Math.max(1500, Math.min(10000, elite + peasant)));
    return {
      cap,
      fielded,
      mode: "feudal",
      label: "Feudal retainers",
      detail: "Metal and command are broken. The lords field knights, not a nation in arms. Ten thousand is the ceiling, and only if they consent.",
      iron,
      horses,
      food,
      quality: 1.08,
    };
  }

  let org = idea === "command" ? 1 : idea === "tradition" ? 0.66 : idea === "liberty" ? 0.58 : 0.48;
  org += Math.min(0.24, markets * 0.08);
  org += Math.min(0.28, roads * 0.03);
  const imperial = idea === "command" || (markets >= 1 && roads >= 5 && org >= 0.7);
  const bodies = pop * 2800 * org;
  const metal = iron > 0 ? bodies + iron * 14000 : bodies * 0.58;
  const mounted = horses * 3500;
  const foodCap = pop * 3600 + food * 5000 + 6000;
  let cap = Math.min(metal + mounted * 0.25, foodCap);
  if (p.order.muster === "elite") cap *= 0.45;
  if (p.gold < 0) cap *= 0.75;
  const ceiling = imperial ? 180000 : 45000;
  const floor = pop > 0 ? 2200 : 1200;
  cap = Math.round(Math.max(floor, Math.min(ceiling, cap * peopleLevyFactor(p))));
  const mode: HostMode = imperial && p.order.muster === "mass" ? "imperial" : "levy";
  return {
    cap,
    fielded,
    mode,
    label: mode === "imperial" ? "Imperial host" : p.order.muster === "elite" ? "Household warriors" : "City levy",
    detail:
      mode === "imperial"
        ? "Bureaucracy, tax, and roads can put a nation in the field. Iron arms them. Food and gold decide how long they stay."
        : p.order.muster === "elite"
          ? "A small warrior class. Cheaper, sharper, and it leaves the lords in charge of violence."
          : "A militia raised from the harvest. Larger than a warband, nowhere near a imperial host until the writ and the metal deepen.",
    iron,
    horses,
    food,
    quality: p.order.muster === "elite" ? 1.06 : fielded > cap ? 0.82 : 1,
  };
}

export function hostRoom(g: Game, p: Player, kind: string): boolean {
  const men = cohortMen(kind);
  if (men <= 0) return true;
  const host = hostOf(g, p);
  let queued = 0;
  for (const c of citiesOf(g, p.id)) {
    for (const q of c.queue) if (q.kind === "unit") queued += cohortMen(q.id);
  }
  return host.fielded + queued + men <= host.cap;
}

export function shedHost(g: Game, p: Player, remove: (id: string) => void): string[] {
  const gone: string[] = [];
  let guard = 14;
  while (guard-- > 0) {
    const host = hostOf(g, p);
    if (host.fielded <= host.cap) break;
    const victim = unitsOf(g, p.id)
      .filter(isMil)
      .sort((a, b) => cohortMen(b.kind) - cohortMen(a.kind))[0];
    if (!victim) break;
    gone.push(UNITS[victim.kind]?.name ?? victim.kind);
    remove(victim.id);
  }
  return gone;
}
