import { makeRng } from "./rng";
import type { Agenda, CraftState, CraftTarget, Game, Player } from "./types";

export function freshCraft(): CraftState {
  return { holds: [], watch: 0, loyalty: 0, pacts: [] };
}

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function ensure(p: Player) {
  if (!p.craft) p.craft = freshCraft();
  p.craft.holds ??= [];
  p.craft.pacts ??= [];
  p.craft.watch ??= 0;
  p.craft.loyalty ??= 0;
}

function hold(p: Player, target: CraftTarget, fromId?: string): number {
  ensure(p);
  return p.craft.holds
    .filter((h) => h.target === target && (fromId ? h.fromId === fromId : true))
    .reduce((s, h) => s + h.strength, 0);
}

function addHold(p: Player, fromId: string, target: CraftTarget, amount: number) {
  ensure(p);
  let row = p.craft.holds.find((h) => h.fromId === fromId && h.target === target);
  if (!row) {
    row = { fromId, target, strength: 0 };
    p.craft.holds.push(row);
  }
  row.strength = clamp(row.strength + amount);
}

const COST: Record<string, number> = {
  "fund-church": 40,
  "fund-university": 40,
  "fund-press": 28,
  "bribe-nobles": 45,
  "plant-agents": 32,
  "back-separatists": 50,
  "export-ideology": 38,
  counter: 30,
  patronage: 35,
  purge: 15,
  loyalty: 22,
  pact: 20,
};

function gain(target: Player, base: number): number {
  ensure(target);
  let n = base;
  if (target.craft.watch > 40) n *= 0.55;
  if (target.craft.loyalty > 20) n *= 0.75;
  if (hold(target, "agents") > 15) n *= 1.25;
  return Math.max(1, Math.round(n));
}

export function craftOp(g: Game, actor: Player, target: Player, op: string): string {
  ensure(actor);
  ensure(target);
  if (actor.id === target.id) return "That is your own realm.";
  if (actor.warWith.includes(target.id) && op !== "back-separatists" && op !== "plant-agents") {
    return "Open funding does not cross a battlefield. Agents and separatists still can.";
  }
  if (actor.craft.pacts.includes(target.id) || target.craft.pacts.includes(actor.id)) {
    return "A pact is in force. Break it before you buy their church.";
  }
  const cost = COST[op] ?? 0;
  if (actor.gold < cost) return `That costs ${cost} gold.`;
  if (op === "fund-church" || op === "fund-university") {
    const which = op === "fund-church" ? "church" : "university";
    const body = target.order.institutions.find((i) => i.id === which);
    if (!body?.founded && which === "university") return "They have no university to capture yet.";
    actor.gold -= cost;
    addHold(target, actor.id, which, gain(target, which === "church" && actor.stateFaith === target.stateFaith ? 18 : 12));
    if (body) {
      body.corruption = clamp(body.corruption + 4);
      body.attitude = clamp(body.attitude - 6, -100, 100);
    }
    return which === "church"
      ? "Gold reaches their rites. A foreign patron is now part of how sermons get written."
      : "Gold reaches their schools. The curriculum starts to face outward.";
  }
  if (op === "fund-press") {
    actor.gold -= cost;
    addHold(target, actor.id, "press", gain(target, 14));
    target.order.consent = clamp(target.order.consent - 4);
    return "Pamphlets in their language, paid by you. The press is not its own institution yet. The lever is real.";
  }
  if (op === "bribe-nobles") {
    actor.gold -= cost;
    addHold(target, actor.id, "nobles", gain(target, 14));
    const nobles = target.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood - 8, -100, 100);
    return "A household takes your money. Their court just became less theirs.";
  }
  if (op === "plant-agents") {
    actor.gold -= cost;
    const rng = makeRng(g.rng || 1);
    const roll = rng.next();
    g.rng = rng.state();
    if (target.craft.watch > 45 && roll < 0.45) {
      actor.order.legitimacy = clamp(actor.order.legitimacy - 3);
      target.opinion[actor.id] = (target.opinion[actor.id] ?? 0) - 12;
      return "The agents were read at the gate. Your seal looks smaller, and they know the hand.";
    }
    addHold(target, actor.id, "agents", gain(target, 16));
    return "Agents are in place. Later purchases will bite harder.";
  }
  if (op === "back-separatists") {
    if (target.order.unrest < 20 && target.order.consent > 55 && !target.order.feudal) {
      return "There is no separatist or pretender worth the gold yet. Wait for unrest, a feudal lord, or thin consent.";
    }
    actor.gold -= cost;
    addHold(target, actor.id, "separatists", gain(target, 16));
    target.order.unrest = clamp(target.order.unrest + 6);
    return "A pretender or a provincial grievance now has a foreign treasury.";
  }
  if (op === "export-ideology") {
    actor.gold -= cost;
    addHold(target, actor.id, "ideology", gain(target, actor.regime?.id === "revolution" ? 18 : 12));
    target.order.cohesion = clamp(target.order.cohesion - 2);
    return actor.regime?.id === "revolution"
      ? "A revolutionary party abroad now has your money and your pamphlets."
      : "Your creed is being preached in their streets. Their cohesion notices.";
  }
  return "That is not a tool of statecraft.";
}

export function defend(g: Game, p: Player, op: string, otherId = ""): string {
  ensure(p);
  void g;
  const cost = COST[op] ?? 0;
  if (op === "loyalty") {
    if (p.gold < cost && p.culture < 15) return "Loyalty takes 22 gold or 15 culture.";
    if (p.gold >= cost) p.gold -= cost;
    else p.culture -= 15;
    p.craft.loyalty = clamp(p.craft.loyalty + 22);
    p.order.cohesion = clamp(p.order.cohesion + 2);
    return "You spend on the shared story. Foreign gold works more slowly.";
  }
  if (p.gold < cost) return `That costs ${cost} gold.`;
  p.gold -= cost;
  if (op === "counter") {
    p.craft.watch = clamp(p.craft.watch + 25);
    for (const h of p.craft.holds) h.strength = clamp(h.strength - 8);
    p.craft.holds = p.craft.holds.filter((h) => h.strength > 0);
    return "Watchers on the gates. Some foreign gold is turned around.";
  }
  if (op === "patronage") {
    for (const body of p.order.institutions) {
      body.attitude = clamp(body.attitude + 8, -100, 100);
      if (body.patronId) body.patronId = "";
    }
    for (const h of p.craft.holds) if (h.target === "church" || h.target === "university") h.strength = clamp(h.strength - 12);
    p.craft.holds = p.craft.holds.filter((h) => h.strength > 0);
    return "You endow your own institutions until they remember who feeds them.";
  }
  if (op === "purge") {
    p.order.legitimacy = clamp(p.order.legitimacy - 8);
    p.order.cohesion = clamp(p.order.cohesion - 4);
    p.order.consent = clamp(p.order.consent - 6);
    for (const body of p.order.institutions) {
      body.health = clamp(body.health - 6);
      body.patronId = "";
    }
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood - 8, -100, 100);
    p.craft.holds = [];
    return "Expulsions. The foreign networks are broken, and so is a piece of your own legitimacy.";
  }
  if (op === "pact") {
    const other = g.players.find((o) => o.id === otherId);
    if (!other) return "There is no such state.";
    if (p.warWith.includes(other.id)) return "End the war before a pact.";
    ensure(other);
    if (!p.craft.pacts.includes(other.id)) p.craft.pacts.push(other.id);
    if (!other.craft.pacts.includes(p.id)) other.craft.pacts.push(p.id);
    p.opinion[other.id] = (p.opinion[other.id] ?? 0) + 6;
    return "A pact. Neither of you funds the other's church while it holds.";
  }
  return "That defense does not exist.";
}

function agendaFor(actor: Player): Agenda {
  if (actor.regime?.id === "revolution" || actor.policies.includes("liberty")) return "radical";
  if (actor.regime?.id === "mitre" || actor.policies.includes("tradition")) return "pastoral";
  if (actor.policies.includes("command") || actor.regime?.id === "junta") return "austere";
  return "worldly";
}

export function tickCraft(g: Game, p: Player): string[] {
  ensure(p);
  const notes: string[] = [];
  if (p.craft.watch > 0) p.craft.watch = clamp(p.craft.watch - 1);
  if (p.craft.loyalty > 0) p.craft.loyalty = clamp(p.craft.loyalty - 1);
  for (const h of p.craft.holds) {
    const decay = p.craft.watch > 50 ? 2 : p.craft.loyalty > 20 ? 1.5 : h.target === "agents" ? 0.4 : 1;
    h.strength = clamp(h.strength - decay);
  }
  p.craft.holds = p.craft.holds.filter((h) => h.strength > 0);
  for (const which of ["church", "university"] as const) {
    const body = p.order.institutions.find((i) => i.id === which);
    if (!body) continue;
    const best = p.craft.holds.filter((h) => h.target === which).sort((a, b) => b.strength - a.strength)[0];
    if (best && best.strength >= 48) {
      const patron = g.players.find((o) => o.id === best.fromId);
      body.patronId = best.fromId;
      if (patron) body.agenda = which === "university" && agendaFor(patron) === "radical" ? "radical" : agendaFor(patron) === "pastoral" ? (which === "university" ? "scholastic" : "pastoral") : agendaFor(patron);
      body.attitude = clamp(body.attitude - 0.4, -100, 100);
      if (p.gold > 0) {
        p.gold = Math.max(0, p.gold - 2);
        if (patron) patron.gold += 2;
      }
      if (best.strength >= 48 && best.strength < 50) notes.push(`${which === "church" ? "The rites" : "The schools"} answer to a foreign court.`);
    } else if (body.patronId) body.patronId = "";
  }
  if (hold(p, "press") >= 35) p.order.consent = clamp(p.order.consent - 0.4);
  if (hold(p, "separatists") >= 40) p.order.unrest = clamp(p.order.unrest + 1);
  if (hold(p, "nobles") >= 30) {
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood - 0.3, -100, 100);
  }
  if (hold(p, "ideology") >= 30) p.order.cohesion = clamp(p.order.cohesion - 0.15);
  for (const c of g.cities) {
    if (c.ownerId !== p.id) continue;
    if (c.charter === "autonomy" && p.order.peaceStreak > 8) p.order.unrest = clamp(p.order.unrest + 0.15 * (1 + (c.strain ?? 0) / 20));
    if (c.charter === "subject") {
      p.order.legitimacy = clamp(p.order.legitimacy - 0.05);
      p.order.crime = clamp(p.order.crime + 0.04);
    }
  }
  return notes;
}

export function aiCraft(g: Game, p: Player) {
  ensure(p);
  if (p.craft.holds.some((h) => h.strength > 28) && p.gold >= 30) {
    defend(g, p, p.order.legitimacy < 40 ? "loyalty" : "counter");
    return;
  }
  const rivals = g.players.filter((o) => o.id !== p.id && !o.eliminated && p.met.includes(o.id) && !p.craft.pacts.includes(o.id));
  rivals.sort((a, b) => (p.opinion[a.id] ?? 0) - (p.opinion[b.id] ?? 0));
  const target = rivals[0];
  if (!target || p.gold < 40) return;
  if ((p.opinion[target.id] ?? 0) > 15 && p.gold > 60) {
    defend(g, p, "pact", target.id);
    return;
  }
  const op = p.regime?.id === "revolution" ? "export-ideology" : target.order.unrest > 35 ? "back-separatists" : p.stateFaith === target.stateFaith ? "fund-church" : "bribe-nobles";
  craftOp(g, p, target, op);
}
