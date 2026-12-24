import { availableTechs, policyReady } from "./model";
import type { Game, Player } from "./types";

export interface Decision {
  kind: "event" | "unit" | "research" | "city" | "promo" | "join" | "faction" | "institution" | "policy" | "crisis" | "regime" | "faith";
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

export function nextDecision(g: Game, p: Player, skip: GuideSkip): Decision | null {
  if (g.ruinPick) {
    return { kind: "event", id: "ruin", button: "Make a decision", prompt: "Make a decision.", advice: "A ruin is waiting for a choice." };
  }
  const demand = (g.offers ?? []).find((o) => o.toId === p.id);
  if (demand) {
    return { kind: "event", id: demand.id, button: "Make a decision", prompt: "Make a decision.", advice: demand.text };
  }
  if (!p.research && availableTechs(p).length > 0) {
    return {
      kind: "research",
      id: "",
      button: "Choose research",
      prompt: "Choose research.",
      advice: "",
    };
  }
  const idle = g.cities.filter((c) => c.ownerId === p.id && c.queue.length === 0 && !skip.defer.includes(`city:${c.id}`));
  if (idle[0]) {
    return {
      kind: "city",
      id: idle[0].id,
      button: "Choose production",
      prompt: `What should ${idle[0].name} build?`,
      advice: "",
    };
  }
  const units = g.units.filter((u) => unitNeeds(g, p.id, u.id)).sort((a, b) => a.id.localeCompare(b.id));
  if (units[0]) {
    const u = units[0];
    return {
      kind: "unit",
      id: u.id,
      button: units.length > 1 ? `Unit needs orders (${units.length})` : "Unit needs orders",
      prompt: "Unit needs orders.",
      advice: "",
    };
  }
  const promo = g.units.find((u) => u.ownerId === p.id && u.promoReady);
  if (promo) {
    return { kind: "promo", id: promo.id, button: "Promotion available", prompt: "Promotion available.", advice: "" };
  }
  const join = (g.pending ?? []).find((j) => g.cities.find((c) => c.id === j.cityId)?.ownerId === p.id);
  if (join) {
    return {
      kind: "join",
      id: join.id,
      button: "Incorporation",
      prompt: `Choose terms for ${g.cities.find((c) => c.id === join.cityId)?.name ?? "the city"}.`,
      advice: "",
    };
  }
  const angry = [...p.order.factions].filter((f) => f.mood < -36 && f.power > 28).sort((a, b) => a.mood - b.mood)[0];
  if (angry && !skip.defer.includes(`faction:${angry.id}`)) {
    return {
      kind: "faction",
      id: angry.id,
      button: "Faction demand",
      prompt: "A faction is making demands.",
      advice: "",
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
      prompt: captured ? "A foreign state controls an institution." : "An institution opposes the court.",
      advice: "",
    };
  }
  if ((p.faithCrisis === "reformation" || p.faithCrisis === "indic-reform") && !skip.defer.includes("faith")) {
    return {
      kind: "faith",
      id: p.faithCrisis,
      button: p.faithCrisis === "reformation" ? "Reformation" : "Religious reform",
      prompt: p.faithCrisis === "reformation" ? "Reformation: the Catholic church has high rot." : "Religious reform: the Brahmin order has high rot.",
      advice: "",
    };
  }
  if (policyReady(p) && !skip.defer.includes("policy")) {
    return {
      kind: "policy",
      id: "",
      button: "Choose a creed",
      prompt: "A creed is ready.",
      advice: "",
    };
  }
  if (p.order.crisis && skip.crisis !== p.order.crisis.text) {
    return {
      kind: "crisis",
      id: p.order.crisis.kind,
      button: "Crisis",
      prompt: p.order.crisis.text,
      advice: "",
    };
  }
  if (p.regime?.notice) {
    return {
      kind: "regime",
      id: p.regime.id,
      button: "Regime change",
      prompt: "Regime change.",
      advice: "",
    };
  }
  return null;
}
