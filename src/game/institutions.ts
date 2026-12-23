import { consentScore } from "./legitimacy";
import type { FaithGrade, Game, Player, UniGrade } from "./types";

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function inst(p: Player, id: "church" | "university" | "watch" | "press") {
  let body = p.order.institutions.find((i) => i.id === id);
  if (!body) {
    body = { id, founded: id === "church" || id === "watch", agenda: id === "university" ? "scholastic" : id === "press" ? "civic" : id === "watch" ? "austere" : "pastoral", power: 10, independence: 30, loyalty: 50, health: 45, corruption: 8, attitude: 0, shock: 0 };
    p.order.institutions.push(body);
  }
  body.loyalty ??= 50;
  return body;
}

export function faithGradeOf(health: number, corruption: number): FaithGrade {
  if (health < 22 || corruption > 82) return "antithetical";
  if (corruption > 58) return "hypocritical";
  if (health >= 88 && corruption < 22) return "zealous";
  if (health >= 74) return "reverent";
  if (health >= 58) return "devout";
  return "orthodox";
}

export function uniGradeOf(health: number, corruption: number, independence: number, agenda: string): UniGrade {
  if (agenda === "radical" && (health < 36 || corruption > 48 || independence > 70)) return "hotbed";
  if (agenda === "radical" || corruption > 55) return "radical";
  if (independence < 22 || corruption > 38) return "politicized";
  if (health >= 70 && corruption < 20) return "academic";
  return "scholastic";
}

export function tickInstitutions(g: Game, p: Player): string[] {
  const notes: string[] = [];
  const church = inst(p, "church");
  const uni = inst(p, "university");
  const watch = inst(p, "watch");
  const press = inst(p, "press");
  const shrines = g.cities.filter((c) => c.ownerId === p.id && c.buildings.some((b) => b === "shrine" || b === "temple")).length;
  const libraries = g.cities.filter((c) => c.ownerId === p.id && c.buildings.includes("library")).length;
  if (church.founded) {
    church.power = clamp(church.power + (shrines > 0 ? 0.35 : -0.15) + (p.policies.includes("tradition") ? 0.2 : 0), 4, 90);
    church.corruption = clamp(church.corruption + (p.order.peaceStreak > 8 ? 0.25 : 0.08) + (church.independence < 20 ? 0.2 : 0));
    church.health = clamp(church.health + (58 - church.health) * 0.04 - church.corruption * 0.02 + (p.order.feudal ? -0.6 : 0));
    if (church.independence < 25) church.loyalty = clamp((church.loyalty ?? 50) - 0.6);
    else church.loyalty = clamp((church.loyalty ?? 50) + ((church.attitude > 0 ? 0.15 : -0.1)));
    if (church.corruption > 40) {
      p.gold = Math.max(0, p.gold - 1);
      p.order.trust = clamp(p.order.trust - 0.15);
    }
    if (church.corruption > 55 && church.agenda === "pastoral" && p.order.peaceStreak > 10) church.agenda = "worldly";
    if (church.health < 28 && g.turn % 7 === 0) notes.push("The rites are thin. A generation of poor teaching shows.");
    const grade = faithGradeOf(church.health, church.corruption);
    p.faithGrade = grade;
    if (grade === "zealous") {
      p.order.cohesion = clamp(p.order.cohesion + 0.3);
      if (p.order.vice !== "suppress" && g.turn % 6 === 0) p.order.crime = clamp(p.order.crime - 0.4);
    } else if (grade === "reverent" || grade === "devout") {
      p.order.crime = clamp(p.order.crime - 0.12);
    } else if (grade === "antithetical") {
      p.order.crime = clamp(p.order.crime + 0.25);
      p.storedScience += 1;
    } else if (grade === "hypocritical") {
      p.order.trust = clamp(p.order.trust - 0.2);
    }
    if ((grade === "hypocritical" || grade === "antithetical") && church.corruption > 62 && !p.schism && g.turn % 8 === 0) {
      const born = schismOf(p);
      if (born) {
        p.schism = born.id;
        const have = p.communities.find((c) => c.id === born.id);
        if (have) have.share = Math.min(40, have.share + 12);
        else p.communities.push({ id: born.id, share: 14 });
        church.health = clamp(church.health + 8);
        notes.push(born.text);
      }
    }
  }
  if (!uni.founded && p.techs.includes("writing")) {
    uni.founded = true;
    uni.power = 16;
    uni.health = 48;
    uni.attitude = 6;
    notes.push("A school keeps the writing. The universities are a power of their own.");
  }
  if (uni.founded) {
    uni.power = clamp(uni.power + (libraries > 0 ? 0.4 : -0.1) + (p.policies.includes("liberty") ? 0.15 : 0), 4, 85);
    uni.corruption = clamp(uni.corruption + (p.order.peaceStreak > 10 ? 0.18 : 0.06));
    uni.health = clamp(uni.health + (52 - uni.health) * 0.04 - uni.corruption * 0.015 + (p.order.feudal ? -0.8 : 0.05));
    if (uni.independence < 25) uni.loyalty = clamp((uni.loyalty ?? 50) - 0.5);
    if (uni.agenda === "scholastic" && uni.independence > 60 && p.policies.includes("command")) uni.agenda = "radical";
    if (g.turn >= 221 && uni.independence > 50 && p.order.unrest > 40) uni.agenda = "radical";
    if (p.order.feudal && uni.health < 35) uni.power = clamp(uni.power - 0.4, 4, 85);
    p.uniGrade = uniGradeOf(uni.health, uni.corruption, uni.independence, uni.agenda);
    if (p.uniGrade === "hotbed" && g.turn % 10 === 0) notes.push("The universities are a revolutionary hotbed. Science has nearly stopped.");
  } else p.uniGrade = "scholastic";

  watch.founded = true;
  watch.power = clamp(watch.power + (p.gold > 20 ? 0.05 : -0.1), 4, 90);
  if (watch.power > 62) {
    church.loyalty = clamp((church.loyalty ?? 50) - 0.35);
    uni.loyalty = clamp((uni.loyalty ?? 50) - 0.35);
    p.order.trust = clamp(p.order.trust - 0.2);
    p.people = clamp((p.people ?? 50) - 0.2);
  }
  if (watch.power < 18) {
    for (const h of p.craft?.holds ?? []) h.strength = clamp(h.strength + 0.4);
  }
  if (p.techs.includes("printing") && !press.founded) {
    press.founded = true;
    notes.push("A press is loose in the towns. It is an institution, not a clerk.");
  }
  if (p.techs.includes("massMedia") && press.founded) {
    press.power = clamp(press.power + 0.3, 4, 90);
    if (press.independence > 60) p.order.consent = clamp(p.order.consent + 0.2);
    if (press.patronId) p.order.consent = clamp(p.order.consent - 0.4);
  }
  return notes;
}

function schismOf(p: Player): { id: string; text: string } | null {
  const faith = p.stateFaith;
  const sphere = p.tribeId;
  if (faith === "catholic") {
    if (sphere === "anglo") return { id: "anglican", text: "A schism. An Anglican church forms inside the realm, and it starts zealous." };
    if (p.communities.some((c) => c.id === "lutheran")) return { id: "reformed", text: "A schism. Reformed congregations form, and they start zealous." };
    return { id: "lutheran", text: "A schism. Lutheran congregations form, and they start zealous." };
  }
  if (faith === "orthodox") return { id: "oldbeliever", text: "A schism. Old Believer communities form, and they start zealous." };
  if (faith === "sunni" || faith === "shia") return { id: "sufi", text: "A schism. Sufi orders form beside the jurists, and they start zealous." };
  if (faith === "buddhist") {
    if (sphere === "han" || sphere === "wu" || sphere === "shu" || sphere === "ordos") return { id: "chan", text: "A schism. A Chan school forms, and it starts zealous." };
    return { id: "theravada", text: "A schism. A Theravada sangha forms, and it starts zealous." };
  }
  if (faith === "hindu") {
    if (p.communities.some((c) => c.id === "bhakti")) return { id: "sikh", text: "A schism. A Sikh community forms, and it starts zealous." };
    return { id: "bhakti", text: "A schism. Bhakti poets gather a following, and it starts zealous." };
  }
  if (faith === "taoist") return { id: "taoist-sect", text: "A schism. A Taoist sect forms, and it starts zealous." };
  return null;
}

export function influenceInstitution(p: Player, which: "church" | "university" | "watch" | "press", action: string): string {
  const body = inst(p, which);
  if (which === "university" && !body.founded && action !== "found") return "There is no university yet. Writing founds one, or you may endow a hall for 45 gold.";
  if (action === "found" && which === "university") {
    if (body.founded) return "The universities already exist.";
    if (p.gold < 45) return "A hall costs 45 gold.";
    p.gold -= 45;
    body.founded = true;
    body.power = 18;
    body.health = 50;
    body.attitude = 12;
    body.independence = 36;
    return "You endow a hall. It will not stay your clerk's office.";
  }
  if (!body.founded) return "That institution is not standing.";
  if (which === "watch" && action === "fund") {
    if (p.gold < 35) return "A wider watch costs 35 gold.";
    p.gold -= 35;
    body.power = clamp(body.power + 10);
    body.loyalty = clamp((body.loyalty ?? 50) + 4);
    return "You fund the watch. Foreign hands find the church and the schools harder to buy. Past a point, the watch starts watching you.";
  }
  const cost = action === "endow" ? 40 : action === "appoint" ? 30 : action === "pressure" ? 15 : action === "buy-loyalty" ? 25 : 20;
  if (p.gold < cost) return `That costs ${cost} gold.`;
  p.gold -= cost;
  if (action === "buy-loyalty") {
    body.loyalty = clamp((body.loyalty ?? 50) + 12);
    body.corruption = clamp(body.corruption + 10);
    body.health = clamp(body.health - 2);
    p.order.trust = clamp(p.order.trust - 3);
    return "You buy loyalty with state money. The meter rises. Corruption rises with it, and the People trust the seal less.";
  }
  if (action === "endow") {
    body.health = clamp(body.health + 8);
    body.power = clamp(body.power + 4);
    body.independence = clamp(body.independence + 4);
    body.attitude = clamp(body.attitude + 8, -100, 100);
    body.corruption = clamp(body.corruption + 6);
    p.order.consent = consentScore(p);
    return which === "church" ? "You endow the rites. They are healthier, and state money slides them toward hypocrisy." : "You endow the schools. Research speeds up. So does their independence, and the chance of radicals.";
  }
  if (action === "appoint") {
    body.attitude = clamp(body.attitude + 16, -100, 100);
    body.independence = clamp(body.independence - 10);
    body.loyalty = clamp((body.loyalty ?? 50) - 6);
    body.corruption = clamp(body.corruption + 12);
    body.health = clamp(body.health - 3);
    p.order.legitimacy = clamp(p.order.legitimacy - 2);
    p.order.consent = consentScore(p);
    return "A friend takes the chair. The institution will speak for you. Its competence will not, and tighter control costs loyalty.";
  }
  if (action === "pressure") {
    body.attitude = clamp(body.attitude - 14, -100, 100);
    body.independence = clamp(body.independence - 8);
    body.loyalty = clamp((body.loyalty ?? 50) - 8);
    body.health = clamp(body.health - 6);
    p.order.legitimacy = clamp(p.order.legitimacy - 5);
    p.order.cohesion = clamp(p.order.cohesion - 3);
    p.order.consent = consentScore(p);
    return which === "church" ? "You lean on the rites. They go quiet, and the seal looks smaller." : "You censor the schools. The books thin. So does goodwill.";
  }
  if (action === "privilege") {
    body.independence = clamp(body.independence + 12);
    body.attitude = clamp(body.attitude + 10, -100, 100);
    body.power = clamp(body.power + 4);
    p.order.legitimacy = clamp(p.order.legitimacy + 1);
    p.order.consent = consentScore(p);
    return "You grant a privilege. They will bless more of your laws, and ignore more of your orders.";
  }
  p.gold += cost;
  return "That is not a lever this institution has.";
}

export function hostileBlock(p: Player, kind: "law" | "science"): string | null {
  const church = inst(p, "church");
  const uni = inst(p, "university");
  if (kind === "law" && church.founded && church.attitude < -40 && church.power > 35) {
    return "The rites withhold their name. Fund them, appoint a friend, or grant a privilege before this law will be cried.";
  }
  if (kind === "science" && uni.founded && uni.attitude < -35 && uni.power > 30) return "hostile";
  return null;
}
