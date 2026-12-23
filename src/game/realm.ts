import { citiesOf } from "./model";
import { mindOf } from "./nation";
import { distanceOf, tribeOf } from "./peoples";
import { ROSTER_BY } from "./roster";
import type { Game, Player } from "./types";

export type Status = "crushed" | "tributary" | "subjects" | "partial" | "full";
export type Stance = "loyal" | "quiet" | "disloyal";
export type Tenure = "free" | "noble" | "church" | "crown";

interface Pocket {
  peopleId: string;
  status: Status;
  stance: Stance;
  identity: number;
  resentment: number;
}

interface CityRealm {
  mix: Record<string, number>;
  tenure: Tenure;
}

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function cityRealm(c: Game["cities"][number]): CityRealm {
  const bag = c as typeof c & { realm?: CityRealm; peopleId?: string };
  if (!bag.realm) bag.realm = { mix: { [bag.peopleId || "unknown"]: c.pop }, tenure: "free" };
  if (bag.realm.mix.unknown && bag.peopleId && bag.peopleId !== "unknown") {
    bag.realm.mix[bag.peopleId] = (bag.realm.mix[bag.peopleId] ?? 0) + bag.realm.mix.unknown;
    delete bag.realm.mix.unknown;
  }
  return bag.realm;
}

function pockets(p: Player): Record<string, Pocket> {
  const bag = p as Player & { pockets?: Record<string, Pocket> };
  bag.pockets ??= {};
  return bag.pockets;
}

export function ensureRealm(g: Game) {
  for (const c of g.cities) {
    const owner = g.players.find((p) => p.id === c.ownerId);
    const realm = cityRealm(c);
    const pid = owner?.tribeId || "unknown";
    if (!realm.mix[pid] && Object.keys(realm.mix).length === 1 && realm.mix.unknown) {
      realm.mix = { [pid]: c.pop };
    }
    const total = Object.values(realm.mix).reduce((s, n) => s + n, 0) || 1;
    if (c.pop > total + 0.2) {
      const host = owner?.tribeId;
      const mind = owner ? mindOf(owner) : null;
      if (host && mind && mind.identity >= 50) realm.mix[host] = (realm.mix[host] ?? 0) + (c.pop - total);
      else {
        const scale = c.pop / total;
        for (const id of Object.keys(realm.mix)) realm.mix[id] *= scale;
      }
    } else if (total > c.pop + 0.2) {
      const scale = c.pop / total;
      for (const id of Object.keys(realm.mix)) realm.mix[id] *= scale;
    }
    if (owner) {
      for (const id of Object.keys(realm.mix)) {
        if (id === owner.tribeId) continue;
        const bag = pockets(owner);
        bag[id] ??= { peopleId: id, status: "subjects", stance: "quiet", identity: 70, resentment: 10 };
      }
    }
  }
}

export function appealOf(g: Game, host: Player, peopleId: string): number {
  const mind = mindOf(host);
  const pocket = pockets(host)[peopleId];
  const rights = pocket?.status === "full" ? 18 : pocket?.status === "partial" ? 12 : pocket?.status === "subjects" ? 6 : pocket?.status === "tributary" ? 4 : 2;
  const faith = host.faithGrade === "devout" || host.faithGrade === "reverent" ? 12 : host.faithGrade === "hypocritical" ? 2 : 8;
  const cities = citiesOf(g, host.id);
  const prosperity = Math.min(16, cities.reduce((s, c) => s + c.pop, 0));
  return Math.round(prosperity + rights + faith + Math.min(10, host.order.legitimacy / 10) + (mind.meters.trust > 50 ? 6 : 2));
}

export function resistanceOf(host: Player, peopleId: string): number {
  const pocket = pockets(host)[peopleId];
  const faithGap = 8;
  return Math.round((pocket?.identity ?? 70) * 0.45 + faithGap + (pocket?.resentment ?? 0) * 0.3);
}

export function tickRealmSystems(g: Game, p: Player): string[] {
  const notes: string[] = [];
  if (p.eliminated) return notes;
  ensureRealm(g);
  const mind = mindOf(p);
  for (const c of citiesOf(g, p.id)) {
    const realm = cityRealm(c);
    for (const id of Object.keys(realm.mix)) {
      if (id === p.tribeId) continue;
      const pocket = pockets(p)[id];
      if (!pocket) continue;
      const appeal = appealOf(g, p, id);
      const resist = resistanceOf(p, id);
      const dist = distanceOf(p.tribeId, id);
      let drift = (appeal - resist) * 0.02 * (1 - dist / 140);
      if (pocket.stance === "quiet") drift *= 0.75;
      if (pocket.stance === "disloyal") drift *= 0.5;
      if (pocket.status === "full") drift += 0.04;
      if (pocket.status === "crushed") {
        drift += 0.03;
        pocket.resentment = clamp(pocket.resentment + 1);
      }
      const move = Math.max(-0.08, Math.min(0.12, drift)) * c.pop * 0.05;
      if (move > 0 && realm.mix[id] > 0) {
        const take = Math.min(realm.mix[id], move);
        realm.mix[id] -= take;
        realm.mix[p.tribeId] = (realm.mix[p.tribeId] ?? 0) + take;
        pocket.identity = clamp(pocket.identity - 0.4);
      } else {
        pocket.identity = clamp(pocket.identity + 0.15);
      }
      if (pocket.identity <= 0) {
        const hostShare = realm.mix[p.tribeId] ?? 0;
        const guestShare = realm.mix[id] ?? 0;
        realm.mix[p.tribeId] = hostShare + guestShare;
        delete realm.mix[id];
        if (hostShare > 0 && guestShare > 0) {
          const a = ROSTER_BY[p.tribeId]?.name ?? p.tribeId;
          const b = ROSTER_BY[id]?.name ?? id;
          const born = `${a}-${b}`;
          const bag = p as Player & { synthesis?: string };
          if (bag.synthesis !== born) {
            bag.synthesis = born;
            notes.push(`${a} and ${b} have become one people in ${c.name}. They are called the ${born}.`);
          }
        }
      }
    }
    if (realm.tenure === "free") mind.meters.virtue = clamp(mind.meters.virtue + 0.05);
    if (realm.tenure === "noble") mind.meters.mood = clamp(mind.meters.mood - 0.05);
    if (realm.tenure === "church") mind.meters.virtue = clamp(mind.meters.virtue + 0.04);
    if (realm.tenure === "crown") mind.meters.trust = clamp(mind.meters.trust - 0.04);
  }
  if (g.turn === 121 && p.isHuman) notes.push("Town criers carry the news. The Press is now an institution.");
  const press = mind.bodies.find((b) => b.id === "press");
  if (press && g.turn >= 121) press.health = clamp(press.health + 0.1);
  if (p.uniGrade === "hotbed") mind.revolutionaries += 0.5;
  return notes;
}

export function setStatus(p: Player, peopleId: string, dir: 1 | -1): string {
  const pocket = pockets(p)[peopleId];
  if (!pocket) return "That people is not a subject here.";
  const ladder: Status[] = ["crushed", "tributary", "subjects", "partial", "full"];
  const i = ladder.indexOf(pocket.status);
  if (dir < 0) {
    pocket.status = ladder[Math.max(0, i - 1)];
    pocket.resentment = clamp(pocket.resentment + 12);
    return `${peopleId} moves down to ${pocket.status}. Resentment rises.`;
  }
  if (pocket.identity < 0) return "No community remains.";
  if (p.order.legitimacy < 8) return "Moving up costs 8 legitimacy.";
  const liberal = p.structure === "republic" || p.structure === "constitutional";
  const cost = liberal ? 4 : p.structure === "absolute" || p.structure === "dictatorship" ? 16 : 8;
  if (p.order.legitimacy < cost) return `Moving up costs ${cost} legitimacy under this structure.`;
  p.order.legitimacy -= cost;
  pocket.status = ladder[Math.min(ladder.length - 1, i + 1)];
  return `${peopleId} is now ${pocket.status}.`;
}

export function setStance(p: Player, peopleId: string, stance: Stance): string {
  const pocket = pockets(p)[peopleId];
  if (!pocket) return "No such community.";
  pocket.stance = stance;
  return `${peopleId} takes a ${stance} stance. Loyal fades fastest. Disloyal is watched.`;
}

export function setTenure(g: Game, p: Player, cityId: string, tenure: Tenure): string {
  const city = g.cities.find((c) => c.id === cityId && c.ownerId === p.id);
  if (!city) return "No city.";
  if (p.order.legitimacy < 6) return "Changing tenure costs 6 legitimacy.";
  p.order.legitimacy -= 6;
  cityRealm(city).tenure = tenure;
  return `${city.name} holds land as ${tenure}.`;
}

export function mixLine(g: Game, cityId: string): string {
  const city = g.cities.find((c) => c.id === cityId);
  if (!city) return "";
  ensureRealm(g);
  const realm = cityRealm(city);
  return Object.entries(realm.mix).map(([id, n]) => `${ROSTER_BY[id]?.name ?? id} ${Math.round((n / Math.max(1, city.pop)) * 100)}%`).join(", ");
}

export function subjectLine(p: Player): string {
  return Object.values(pockets(p)).map((k) => `${k.peopleId}: ${k.status}, ${k.stance}, identity ${Math.round(k.identity)}`).join(" · ") || "No subject peoples.";
}

export function crushPolicy(g: Game, p: Player, peopleId: string, kind: "enslave" | "erase", confirm: boolean): string {
  const cost = kind === "enslave"
    ? "Enslavement: +50% production and gold from that people, no rights, identity -2 a turn. Your virtue -1 and vice +1 each turn. Faith health falls one step every 20 turns. Relations -40 with related peoples. No reward."
    : "A campaign of at least 10 turns to drive that people's population in your realm to zero. Legitimacy -50 at once. Virtue -30, vice +20, trust -20. Faith health falls two steps. Every nation: relations -50. Army loyalty -20. No reward.";
  if (!confirm) return cost;
  const mind = mindOf(p);
  if (kind === "enslave") {
    const pocket = pockets(p)[peopleId];
    if (pocket) pocket.status = "crushed";
    mind.meters.virtue = clamp(mind.meters.virtue - 1);
    (p as Player & { enslaving?: string }).enslaving = peopleId;
    return "The policy is in force. The costs apply every turn. This is not a victory.";
  }
  p.order.legitimacy = clamp(p.order.legitimacy - 50);
  mind.meters.virtue = clamp(mind.meters.virtue - 30);
  mind.meters.trust = clamp(mind.meters.trust - 20);
  for (const o of g.players) if (o.id !== p.id) o.opinion[p.id] = (o.opinion[p.id] ?? 0) - 50;
  for (const c of citiesOf(g, p.id)) {
    const realm = cityRealm(c);
    if (realm.mix[peopleId]) {
      c.pop = Math.max(1, c.pop - realm.mix[peopleId]);
      delete realm.mix[peopleId];
    }
  }
  return "The campaign is ordered. The costs are paid. Survivors elsewhere, if any, keep the people alive.";
}

export function statelessExtra(g: Game, p: Player, act: "agitate" | "sabotage"): string {
  const mind = mindOf(p);
  if (!mind.stateless) return "Your people still hold a city.";
  const com = mind.communities[0];
  if (!com) return "No community remains.";
  const host = g.players.find((o) => o.id === com.hostId);
  if (!host) return "The host is gone.";
  if (act === "agitate") {
    if (p.gold < 12) return "Agitate costs 12 gold.";
    p.gold -= 12;
    mindOf(host).telosPoints.liberation = (mindOf(host).telosPoints.liberation ?? 0) + 3;
    mindOf(host).telosPoints.equality = (mindOf(host).telosPoints.equality ?? 0) + 3;
    host.order.legitimacy = clamp(host.order.legitimacy - 1);
    return "Rights campaigns. The host's Liberation and Equality tracks rise by 3. Your own identity will fade faster if rights arrive.";
  }
  if (p.gold < 16) return "Sabotage costs 16 gold.";
  p.gold -= 16;
  host.gold = Math.round(host.gold * 0.9);
  mindOf(host).crisis = mindOf(host).crisis === "calm" ? "strain" : mindOf(host).crisis;
  return "Strikes and boycotts. Host gold falls about 10% in those cities. Detection would drop the community to Crushed.";
}

export function spawnExile(g: Game, p: Player): string {
  if (g.units.some((u) => u.ownerId === p.id && u.kind === "exile")) return "The exile court already lives.";
  const city = g.cities.find((c) => c.ownerId !== p.id) ?? g.cities[0];
  if (!city) return "Nowhere to shelter.";
  g.units.push({ id: `exile-${p.id}`, kind: "scout", ownerId: p.id, q: city.q, r: city.r, hp: 100, moves: 2, acted: false, fortify: 0, sleep: false, promo: ["exile"], embarked: false, marched: false });
  return "An exile court keeps the claim. It can shelter with a friendly nation and lead an uprising.";
}

export function levantTick(g: Game, p: Player): string[] {
  const notes: string[] = [];
  if (tribeOf(p)?.sphere !== "Levant") return notes;
  const kin = g.players.filter((o) => !o.eliminated && tribeOf(o)?.sphere === "Levant");
  if (kin.length === 1 && kin[0].id === p.id && p.isHuman) notes.push("The Levant is united. Land Bridge: trade and the roads between Africa and Asia pay better.");
  return notes;
}
