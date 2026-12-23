import type { Game, Player, WorldChurch } from "./types";

export function freshChurches(): WorldChurch[] {
  return [
    { id: "latin", name: "The Catholic Church", rot: 8, wealth: 12, legitimacy: 70, wave: false, tick: 0 },
    { id: "orthodox", name: "The Orthodox patriarchates", rot: 6, wealth: 6, legitimacy: 68, wave: false, tick: 0 },
    { id: "ulama", name: "The ulama", rot: 6, wealth: 8, legitimacy: 66, wave: false, tick: 0 },
    { id: "sangha", name: "The Buddhist sangha", rot: 4, wealth: 4, legitimacy: 64, wave: false, tick: 0 },
    { id: "brahmin", name: "The Brahmin order", rot: 8, wealth: 8, legitimacy: 62, wave: false, tick: 0 },
  ];
}

export function ensureChurches(g: Game) {
  if (!Array.isArray(g.churches) || g.churches.length < 5) g.churches = freshChurches();
}

/** Which shared body this state faith belongs to. Early Christianity is not yet the papacy. */
export function churchIdFor(faith: string): WorldChurch["id"] | null {
  if (faith === "catholic") return "latin";
  if (faith === "orthodox") return "orthodox";
  if (faith === "sunni" || faith === "shia") return "ulama";
  if (faith === "buddhist") return "sangha";
  if (faith === "hindu") return "brahmin";
  return null;
}

export function worldChurch(g: Game, id: WorldChurch["id"]): WorldChurch {
  ensureChurches(g);
  return g.churches.find((c) => c.id === id) ?? g.churches[0];
}

export function membersOf(g: Game, id: WorldChurch["id"]): Player[] {
  return g.players.filter((p) => !p.eliminated && churchIdFor(p.stateFaith) === id);
}

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function localHeat(p: Player): number {
  const local = p.order.institutions.find((i) => i.id === "church");
  return Math.round(
    (local?.corruption ?? 0) * 0.35 +
      Math.max(0, 58 - p.order.legitimacy) +
      p.order.unrest * 0.25 +
      p.order.decadence * 0.2 +
      (p.policies.includes("liberty") ? 8 : 0),
  );
}

/** One member's sins, wealth, and thin legitimacy feed the shared body. */
export function contributeToChurch(g: Game, p: Player): string[] {
  ensureChurches(g);
  const id = churchIdFor(p.stateFaith);
  if (!id) return [];
  const body = worldChurch(g, id);
  let add = 0.22;
  if (p.gold > 70) add += 0.42;
  if (p.order.decadence > 16) add += 0.32;
  if (p.order.legitimacy < 56) add += 0.28;
  if (p.order.peaceStreak > 5) add += 0.16;
  const local = p.order.institutions.find((i) => i.id === "church");
  if (local && local.corruption > 28) add += 0.18;
  body.rot = clamp(body.rot + add);
  body.wealth = clamp(body.wealth + (p.gold > 50 ? 0.45 : 0.12));
  body.legitimacy = clamp(body.legitimacy + (p.order.legitimacy - 58) * 0.03);
  if (body.tick !== g.turn) {
    body.tick = g.turn;
    if (body.wealth > 28) body.rot = clamp(body.rot + 0.25);
  }
  if (!body.wave && body.rot >= 58) return openWave(g, body);
  if (body.wave && body.rot >= 58) return spreadWave(g, body);
  return [];
}

function openWave(g: Game, body: WorldChurch): string[] {
  if (body.rot < 58 || body.wave) return [];
  body.wave = true;
  return spreadWave(g, body, true);
}

function spreadWave(g: Game, body: WorldChurch, first = false): string[] {
  const notes: string[] = [];
  const members = membersOf(g, body.id).filter((p) => p.faithCrisis !== "settled");
  if (!members.length) return notes;
  const ranked = [...members].sort((a, b) => localHeat(b) - localHeat(a));
  const crisis = body.id === "brahmin" ? "indic-reform" : body.id === "latin" ? "reformation" : "";
  if (!crisis) return notes;
  const take = first ? ranked.filter((p) => localHeat(p) >= 16) : ranked.filter((p) => localHeat(p) >= 22);
  const chosen = take.length ? take : first ? ranked.slice(0, Math.min(members.length, 3)) : [];
  for (const p of chosen) {
    if (p.faithCrisis === crisis) continue;
    p.faithCrisis = crisis;
    notes.push(`${p.stateName} is inside the break in ${body.name}. Shared rot ${Math.round(body.rot)}. You choose your own response.`);
  }
  if (first && notes.length) {
    notes.unshift(`${body.name} has high rot across its members. Rot ${Math.round(body.rot)}, wealth ${Math.round(body.wealth)}, legitimacy ${Math.round(body.legitimacy)}.`);
  }
  return notes;
}

export function pushChurch(g: Game, p: Player, action: "donate" | "lobby" | "council" | "bishops" | "tax"): string {
  ensureChurches(g);
  const id = churchIdFor(p.stateFaith);
  if (!id) return "You are not a member of an international church.";
  const body = worldChurch(g, id);
  const local = p.order.institutions.find((i) => i.id === "church");
  const clergy = p.order.factions.find((f) => f.id === "clergy");
  if (action === "donate") {
    if (p.gold < 30) return "A donation costs 30 gold.";
    p.gold -= 30;
    body.wealth = clamp(body.wealth + 6);
    body.rot = clamp(body.rot - 2);
    if (clergy) clergy.mood = clamp(clergy.mood + 4, -100, 100);
    return `Donation to ${body.name}: -30 gold, wealth +6, rot -2, clergy mood +4. Shared rot ${Math.round(body.rot)}.`;
  }
  if (action === "lobby") {
    if (p.gold < 25) return "Lobbying costs 25 gold.";
    p.gold -= 25;
    body.legitimacy = clamp(body.legitimacy + 4);
    body.rot = clamp(body.rot + 2);
    return `Lobby ${body.name}: -25 gold, legitimacy +4, rot +2. Affects all members.`;
  }
  if (action === "council") {
    if (p.gold < 40) return "A council costs 40 gold.";
    p.gold -= 40;
    if (body.legitimacy >= 60) {
      body.rot = clamp(body.rot - 8);
      body.legitimacy = clamp(body.legitimacy + 3);
      return `Council held: -40 gold, ${body.name} rot -8, legitimacy +3. Affects all members.`;
    }
    body.rot = clamp(body.rot + 8);
    body.legitimacy = clamp(body.legitimacy - 4);
    return `Council failed: -40 gold, rot +8, legitimacy -4. Affects all members.`;
  }
  if (action === "bishops") {
    if (p.gold < 20) return "Appointing bishops costs 20 gold.";
    p.gold -= 20;
    if (local) {
      local.attitude = clamp(local.attitude + 10, -100, 100);
      local.independence = clamp(local.independence - 8);
      local.corruption = clamp(local.corruption + 4);
    }
    body.rot = clamp(body.rot + 5);
    return "Bishops appointed: -20 gold, church attitude +10, independence -8, corruption +4. International church rot +5 for all members.";
  }
  if (action === "tax") {
    p.gold += 18;
    if (clergy) clergy.mood = clamp(clergy.mood - 10, -100, 100);
    p.order.unrest = clamp(p.order.unrest + 4);
    body.rot = clamp(body.rot + 6);
    return `Clergy taxed: +18 gold, clergy mood -10, unrest +4. ${body.name} rot +6 for all members.`;
  }
  return "That action is not available.";
}

export function aiChurchPush(g: Game, p: Player, pious: boolean): string | null {
  const id = churchIdFor(p.stateFaith);
  if (!id || p.gold < 25) return null;
  const body = worldChurch(g, id);
  if (body.rot >= 45 && pious && p.gold >= 40) return pushChurch(g, p, "council");
  if (body.rot >= 40 && p.gold >= 30 && g.turn % 4 === 0) return pushChurch(g, p, "donate");
  if (!pious && p.gold < 50 && g.turn % 5 === 0) return pushChurch(g, p, "tax");
  if (pious && g.turn % 6 === 0) return pushChurch(g, p, "bishops");
  return null;
}
