import { availableTechs, policyReady } from "./model";
import type { Game, Player } from "./types";

export interface Decision {
  kind: "unit" | "research" | "city" | "join" | "faction" | "institution" | "policy" | "crisis" | "regime" | "faith";
  id: string;
  button: string;
  prompt: string;
  advice: string;
}

export interface GuideSkip {
  defer: string[];
  crisis: string;
}

function unitNeeds(g: Game, id: string, unitId: string): boolean {
  const u = g.units.find((x) => x.id === unitId);
  if (!u || u.ownerId !== id || u.moves <= 0 || u.sleep || u.fortify > 0) return false;
  const tile = g.tiles.find((t) => t.q === u.q && t.r === u.r);
  if (u.kind === "worker" && tile?.job?.unitId === u.id) return false;
  return true;
}

function unitAdvice(kind: string): string {
  if (kind === "settler") return "Found on fresh water if the ring can feed a city. A settler spent in a desert is a lost people.";
  if (kind === "worker") return "An improvement is a surplus walking does not give you. Skip only if this tile is not worth the turns.";
  if (kind === "scout") return "Fog is the price of a wrong road. One more hex of vision is usually worth more than a village.";
  return "Move, strike, or fortify the ground you mean to hold. Sleep if this unit should stop asking.";
}

export function nextDecision(g: Game, p: Player, skip: GuideSkip): Decision | null {
  const units = g.units.filter((u) => unitNeeds(g, p.id, u.id)).sort((a, b) => a.id.localeCompare(b.id));
  if (units[0]) {
    const u = units[0];
    return {
      kind: "unit",
      id: u.id,
      button: units.length > 1 ? `Unit needs orders (${units.length})` : "Unit needs orders",
      prompt: "Where should this unit go?",
      advice: unitAdvice(u.kind),
    };
  }
  if (!p.research && availableTechs(p).length > 0) {
    return {
      kind: "research",
      id: "",
      button: "Choose research",
      prompt: "What should the realm study?",
      advice: "A technology is a tool and a faction. Writing feeds schools. Bronze reveals iron and arms the line. You cannot end the turn with the jar unopened.",
    };
  }
  const idle = g.cities.filter((c) => c.ownerId === p.id && c.queue.length === 0 && !skip.defer.includes(`city:${c.id}`));
  if (idle[0]) {
    return {
      kind: "city",
      id: idle[0].id,
      button: "Choose production",
      prompt: `What should ${idle[0].name} build?`,
      advice: "A worker makes the land pay. A unit spends men you may not have. Leaving the workshops idle is allowed, and it is a choice.",
    };
  }
  const join = (g.pending ?? []).find((j) => g.cities.find((c) => c.id === j.cityId)?.ownerId === p.id);
  if (join) {
    return {
      kind: "join",
      id: join.id,
      button: "Incorporation",
      prompt: `How is ${g.cities.find((c) => c.id === join.cityId)?.name ?? "the city"} brought in?`,
      advice: `Cultural distance ${join.distance}. Equality shares power and angers your own grandees. Autonomy keeps the peace and a separate identity. A crush pays now and writes a nationalist memory.`,
    };
  }
  const angry = [...p.order.factions].filter((f) => f.mood < -36 && f.power > 28).sort((a, b) => a.mood - b.mood)[0];
  if (angry && !skip.defer.includes(`faction:${angry.id}`)) {
    return {
      kind: "faction",
      id: angry.id,
      button: "Faction demand",
      prompt: "A faction is done waiting.",
      advice: "Buying favor spends gold and dirties the seal. Refusing keeps your hands clean and leaves the grievance for a riot, a strike, or a coup.",
    };
  }
  const church = p.order.institutions.find((i) => i.id === "church");
  const uni = p.order.institutions.find((i) => i.id === "university");
  const captured = p.order.institutions.find((i) => i.patronId);
  if (!skip.defer.includes("institution") && ((church && church.founded && church.attitude < -40 && church.power > 35) || captured || (uni && uni.patronId))) {
    return {
      kind: "institution",
      id: captured?.id ?? "church",
      button: "Institution",
      prompt: captured ? "A foreign state has a hold on an institution." : "An institution is refusing the court.",
      advice: "Patronage and counter-intelligence cost gold. A purge expels the foreign hand and spends legitimacy. Ignoring it lets them write your sermons or your syllabus.",
    };
  }
  if ((p.faithCrisis === "reformation" || p.faithCrisis === "indic-reform") && !skip.defer.includes("faith")) {
    return {
      kind: "faith",
      id: p.faithCrisis,
      button: p.faithCrisis === "reformation" ? "Reformation" : "Religious reform",
      prompt: p.faithCrisis === "reformation" ? "The Latin church has rotted." : "The Brahmin order has rotted.",
      advice: "This is the institution's decay coming due. Back the reform, back the old house, or compromise. Households on the old rite do not vanish.",
    };
  }
  if (policyReady(p) && !skip.defer.includes("policy")) {
    return {
      kind: "policy",
      id: "",
      button: "Choose a creed",
      prompt: "A creed is ready.",
      advice: "Liberty, Tradition, and Command can each carry a realm, and each can rot it. Opening a second creed is expensive. Not this turn is allowed.",
    };
  }
  if (p.order.crisis && skip.crisis !== p.order.crisis.text) {
    return {
      kind: "crisis",
      id: p.order.crisis.kind,
      button: "Crisis",
      prompt: p.order.crisis.text,
      advice: "This is not a rumor. A regency takes the pen out of your hand. A strike stops the schools. An embargo cuts trade. You can hear them and still not be able to fix it this turn.",
    };
  }
  if (p.regime?.notice) {
    return {
      kind: "regime",
      id: p.regime.id,
      button: "Regime change",
      prompt: "The seal has changed hands.",
      advice: "You are the nation's continuity, not the person who fell. The new regime locks creeds, renames factions, and scars the institutions. Read it before the next order.",
    };
  }
  return null;
}
