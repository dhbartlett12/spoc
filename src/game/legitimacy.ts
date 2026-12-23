import type { FactionId, Player } from "./types";

function faceName(p: Player, id: FactionId): string {
  return p.regime?.faces?.[id]?.name ?? id;
}

export interface Test {
  name: string;
  score: number;
  line: string;
}

export interface LawView {
  label: string;
  score: number;
  tests: Test[];
  summary: string;
}

export interface Perception {
  id: string;
  name: string;
  kind: "faction" | "institution";
  score: number;
  line: string;
}

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function avg(tests: Test[]) {
  return Math.round(tests.reduce((s, t) => s + t.score, 0) / tests.length);
}

/** Objective merit of one law. Propaganda does not move these numbers. */
export function lawMerit(p: Player, slot: "tax" | "vice" | "coin" | "muster"): LawView {
  const atWar = p.warWith.length > 0;
  const liberty = p.policies.includes("liberty");
  const feudal = p.order.feudal;
  if (slot === "tax") {
    if (p.tax === "tithe") {
      const tests = [
        { name: "Reasonable", score: 74, line: "A light, regular burden." },
        { name: "Common good", score: 80, line: "Households keep most of their grain." },
        { name: "Authority", score: feudal ? 58 : 76, line: feudal ? "Under feudal writ, lords collect much of the tax." : "The central government collects the tax." },
        { name: "Public", score: 82, line: "Everyone can see the rate." },
      ];
      return { label: "Tithe", score: avg(tests), tests, summary: "Tithe: a light tax." };
    }
    if (p.tax === "levy") {
      const tests = [
        { name: "Reasonable", score: atWar ? 64 : 36, line: atWar ? "Proportionate to a war." : "Heavy for a peace." },
        { name: "Common good", score: atWar ? 58 : 34, line: "Pays for the army by reducing farm output." },
        { name: "Authority", score: feudal ? 48 : 70, line: "The government has authority to levy." },
        { name: "Public", score: 72, line: "The rate is posted." },
      ];
      return { label: "Levy", score: avg(tests), tests, summary: atWar ? "Levy during war." : "Levy in peacetime: fails the common good test." };
    }
    const tests = [
      { name: "Reasonable", score: 76, line: "An ordinary assessment." },
      { name: "Common good", score: 70, line: "Funds the realm at a moderate rate." },
      { name: "Authority", score: feudal ? 55 : 80, line: "Within the writ." },
      { name: "Public", score: 78, line: "Posted and ordinary." },
    ];
    return { label: "Assessment", score: avg(tests), tests, summary: "Standard tax: the tests mostly pass." };
  }
  if (slot === "vice") {
    if (p.order.vice === "suppress") {
      const tests = [
        { name: "Reasonable", score: 60, line: "Aimed at harm, easy to overdo." },
        { name: "Common good", score: 66, line: "Defends family life." },
        { name: "Authority", score: liberty ? 40 : 62, line: liberty ? "Censorship conflicts with the Liberty creed." : "Moral regulation is within the government's authority." },
        { name: "Public", score: 74, line: "The ban is announced." },
      ];
      return { label: "Suppress vice", score: avg(tests), tests, summary: "Vice censured." };
    }
    if (p.order.vice === "indulge") {
      const tests = [
        { name: "Reasonable", score: 42, line: "Licenses what the treasury wants." },
        { name: "Common good", score: 30, line: "The revenue goes to the treasury." },
        { name: "Authority", score: 58, line: "Licensing vice goes beyond regulation." },
        { name: "Public", score: 60, line: "The license is public." },
      ];
      return { label: "Indulge vice", score: avg(tests), tests, summary: "Vice licensed: fails the tests over time." };
    }
    const tests = [
      { name: "Reasonable", score: 78, line: "A mean between censor and license." },
      { name: "Common good", score: 72, line: "Limits harm without banning it." },
      { name: "Authority", score: 76, line: "Vice is regulated." },
      { name: "Public", score: 74, line: "The rule is known." },
    ];
    return { label: "Tolerate vice", score: avg(tests), tests, summary: "Vice tolerated: a middle setting." };
  }
  if (slot === "coin") {
    if (p.stance === "hard") {
      const tests = [
        { name: "Reasonable", score: 82, line: "Stable measure of price." },
        { name: "Common good", score: 84, line: "Protects wages, rents, and contracts." },
        { name: "Authority", score: 78, line: "Maintaining the currency is the mint's role." },
        { name: "Public", score: 86, line: "The coin's value is stated." },
      ];
      return { label: "Hard coin", score: avg(tests), tests, summary: "Hard coin: sound money." };
    }
    if (p.stance === "open") {
      const tests = [
        { name: "Reasonable", score: 40, line: "Debasement acts as a hidden tax." },
        { name: "Common good", score: 32, line: "Production rises, but prices and trust suffer." },
        { name: "Authority", score: 55, line: "The mint may issue coin, but debasement goes beyond that." },
        { name: "Public", score: 28, line: "The loss is hidden in the coin, not posted." },
      ];
      return { label: "Open mint", score: avg(tests), tests, summary: "Open mint: debasement fails the public test." };
    }
    const tests = [
      { name: "Reasonable", score: 74, line: "A managed standard." },
      { name: "Common good", score: 70, line: "Predictable enough." },
      { name: "Authority", score: 78, line: "Ordinary minting." },
      { name: "Public", score: 72, line: "The rule is published." },
    ];
    return { label: "Sound standard", score: avg(tests), tests, summary: "A managed coin. The tests mostly pass." };
  }
  if (p.order.muster === "elite") {
    const tests = [
      { name: "Reasonable", score: 58, line: "A small professional host." },
      { name: "Common good", score: 42, line: "Defense kept in few households." },
      { name: "Authority", score: feudal ? 64 : 60, line: "Arms are held by lords or officers." },
      { name: "Public", score: 66, line: "Everyone can see who is armed." },
    ];
    return { label: "Household warriors", score: avg(tests), tests, summary: "Elite muster: cheaper and stronger units, weaker as a common good." };
  }
  const tests = [
    { name: "Reasonable", score: 64, line: "A levy for a common danger." },
    { name: "Common good", score: 60, line: "Commoners serve and leave the farms." },
    { name: "Authority", score: 70, line: "The government has authority to call a levy." },
    { name: "Public", score: 72, line: "The call is public." },
  ];
  return { label: "Arm the commons", score: avg(tests), tests, summary: "Mass levy: a common defense. Filling the cap reduces farm labor." };
}

export function bundleMerit(p: Player): number {
  const slots = ["tax", "vice", "coin", "muster"] as const;
  return Math.round(slots.reduce((s, slot) => s + lawMerit(p, slot).score, 0) / slots.length);
}

function interest(p: Player, id: FactionId): number {
  let n = 0;
  if (id === "commons") {
    if (p.tax === "tithe") n += 16;
    if (p.tax === "levy") n -= 22;
    if (p.order.vice === "indulge") n += 12;
    if (p.order.vice === "suppress") n -= 10;
    if (p.stance === "open") n += 6;
    if (p.order.muster === "mass") n += 8;
    if (p.order.muster === "elite") n -= 10;
  }
  if (id === "nobles") {
    if (p.tax === "tithe") n -= 12;
    if (p.tax === "levy" && !p.warWith.length) n -= 10;
    if (p.order.vice === "indulge") n -= 8;
    if (p.order.muster === "elite") n += 14;
    if (p.order.muster === "mass") n -= 12;
    if (p.stance === "hard") n += 6;
  }
  if (id === "merchants") {
    if (p.tax === "levy") n -= 16;
    if (p.stance === "hard") n += 16;
    if (p.stance === "open") n -= 18;
    if (p.order.vice === "indulge") n += 4;
  }
  if (id === "clergy") {
    if (p.order.vice === "suppress") n += 14;
    if (p.order.vice === "indulge") n -= 18;
    if (p.tax === "tithe") n += 6;
    if (p.policies.includes("tradition")) n += 8;
    if (p.policies.includes("liberty")) n -= 8;
  }
  return n;
}

function novelty(p: Player): number {
  const ages = [p.order.lawAge.tax, p.order.lawAge.vice, p.order.lawAge.stance, p.order.lawAge.muster];
  return ages.reduce((s, age) => s + (age < 8 ? (8 - age) * 2 : 0), 0);
}

function message(p: Player, id: string): number {
  const church = p.order.institutions.find((i) => i.id === "church");
  const uni = p.order.institutions.find((i) => i.id === "university");
  let n = 0;
  if (church?.founded && church.power > 12) {
    const weight = (church.power / 100) * (1 - church.corruption / 160);
    let stance = 0;
    if (p.order.vice === "indulge") stance = church.agenda === "worldly" ? 4 : -14;
    else if (p.order.vice === "suppress") stance = 10;
    if (p.stance === "open") stance -= 8;
    if (p.stance === "hard") stance += 6;
    if (church.attitude < -20) stance -= 8;
    if (church.attitude > 20) stance += 4;
    n += stance * weight * (id === "clergy" || id === "commons" || id === "church" ? 1.3 : 0.6);
  }
  if (uni?.founded && uni.power > 12 && uni.health > 30) {
    const weight = uni.power / 120;
    let stance = 0;
    if (uni.agenda === "radical") {
      if (p.order.vice === "suppress" || p.policies.includes("command")) stance -= 12;
      if (p.policies.includes("liberty")) stance += 8;
    } else if (p.stance === "open") stance -= 8;
    else if (p.stance === "hard") stance += 4;
    n += stance * weight * (id === "university" || id === "merchants" ? 1.2 : 0.5);
  }
  return n;
}

export function perceptions(p: Player): Perception[] {
  const merit = bundleMerit(p);
  const novel = novelty(p);
  const poster = p.order.proclaim > 0 ? 8 : 0;
  const factions: FactionId[] = ["nobles", "clergy", "merchants", "commons"];
  const rows: Perception[] = factions.map((id) => {
    const score = clamp(Math.round(merit + interest(p, id) - novel + message(p, id) + poster));
    return {
      id,
      name: faceName(p, id),
      kind: "faction" as const,
      score,
      line: score >= merit + 8 ? "Rates this law above its merit score." : score <= merit - 8 ? "Rates this law below its merit score." : "Rates this law near its merit score.",
    };
  });
  for (const inst of p.order.institutions) {
    if (!inst.founded) continue;
    const score = clamp(Math.round(merit + message(p, inst.id) - novel * 0.5 + poster + inst.attitude / 8));
    rows.push({
      id: inst.id,
      name: inst.id === "church" ? "Church or rites" : "Universities",
      kind: "institution",
      score,
      line: inst.attitude < -15 ? "The institution opposes the law." : inst.attitude > 20 ? "The institution supports the law." : "The institution is uncommitted.",
    });
  }
  return rows;
}

export function consentScore(p: Player): number {
  const rows = perceptions(p);
  let acc = 0;
  let w = 0;
  for (const row of rows) {
    const weight = row.kind === "faction" ? (p.order.factions.find((f) => f.id === row.id)?.power ?? 20) : (p.order.institutions.find((i) => i.id === row.id)?.power ?? 15);
    acc += row.score * weight;
    w += weight;
  }
  return clamp(Math.round(w ? acc / w : bundleMerit(p)));
}

export function applyLegitimacy(p: Player) {
  const o = p.order;
  for (const key of ["tax", "vice", "stance", "muster"] as const) o.lawAge[key] = Math.min(40, (o.lawAge[key] ?? 0) + 1);
  if (o.proclaim > 0) o.proclaim -= 1;
  const health = (o.family + o.fertility + o.trust + (100 - o.crime) + (100 - o.decadence)) / 5;
  let target = bundleMerit(p) * 0.62 + health * 0.38;
  if (p.austerity > 0) target -= 8;
  if (o.feudal) target = clamp(target, 28, 54);
  o.legitimacy = clamp(o.legitimacy + (target - o.legitimacy) * 0.08);
  o.consent = consentScore(p);
  if (o.legitimacy > 64) {
    o.family = clamp(o.family + 0.05);
    o.trust = clamp(o.trust + 0.04);
  } else if (o.legitimacy < 40) {
    o.family = clamp(o.family - 0.07);
    o.crime = clamp(o.crime + 0.05);
    o.decadence = clamp(o.decadence + 0.04);
  }
}

export function proclaimLaws(p: Player): string {
  if (p.gold < 25) return "Criers cost 25 gold. They do not change the law's merit.";
  p.gold -= 25;
  p.order.proclaim = 6;
  for (const inst of p.order.institutions) if (inst.founded) inst.corruption = clamp(inst.corruption + 1);
  p.order.consent = consentScore(p);
  return "Laws proclaimed: -25 gold, consent changes for 6 turns, institution corruption +1. Merit unchanged.";
}
