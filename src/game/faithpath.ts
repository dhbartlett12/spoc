import { FAITH_BY, isFolkFaith, shapeChurch } from "./faiths";
import type { Game, Player } from "./types";

export type FaithFamily = "europe-west" | "europe-east" | "indic" | "chinese" | "arab" | "iran" | "mission";

export interface FaithEdge {
  id: string;
  to: string;
  title: string;
  blurb: string;
  /** Current state faiths that may take this step. */
  from: string[];
  families: FaithFamily[];
  faithCost: number;
  goldCost: number;
  minTurn: number;
  /** A shrine or temple, or else wait longer for a missionary. */
  shrine: boolean;
  /** A met realm already on one of these faiths counts as contact. Empty means no contact needed. */
  contact: string[];
  /** Church corruption must be at least this, or the step is not the rot branch. */
  rot: number;
}

const WEST = ["folk-norse", "folk-germanic", "folk-iberian", "folk-italic"];
const EAST = ["folk-slavic", "folk-horn"];
const MISSION = ["folk-sahel", "folk-orisa", "folk-akan", "folk-swahili", "folk-bantu", "folk-norse"];

export const FAITH_EDGES: FaithEdge[] = [
  {
    id: "to-christian",
    to: "christian",
    title: "Early Christianity",
    blurb: "Missionaries, or the ruler's own conversion. The folk faction keeps its shrines. This is not yet a papacy.",
    from: [...WEST, ...EAST, ...MISSION],
    families: ["europe-west", "europe-east", "mission"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 6,
    shrine: true,
    contact: ["christian", "catholic", "orthodox"],
    rot: 0,
  },
  {
    id: "to-catholic",
    to: "catholic",
    title: "The Catholic Church",
    blurb: "The early church hardens into bishops, tithes, and a see with its own will. Folk households do not all follow.",
    from: ["christian"],
    families: ["europe-west", "mission"],
    faithCost: 10,
    goldCost: 20,
    minTurn: 12,
    shrine: true,
    contact: [],
    rot: 0,
  },
  {
    id: "to-orthodox",
    to: "orthodox",
    title: "Orthodoxy",
    blurb: "In the east the church stands with the prince. A western court needs contact with an Orthodox realm to take this road.",
    from: ["christian"],
    families: ["europe-east", "europe-west", "mission"],
    faithCost: 10,
    goldCost: 10,
    minTurn: 12,
    shrine: true,
    contact: [],
    rot: 0,
  },
  {
    id: "to-hindu",
    to: "hindu",
    title: "Hinduism",
    blurb: "Vedic household fire becomes a Brahmin order. Caste and dharma, already in the deep rules, take the court.",
    from: ["folk-vedic"],
    families: ["indic"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 6,
    shrine: true,
    contact: [],
    rot: 0,
  },
  {
    id: "to-buddhist",
    to: "buddhist",
    title: "Buddhism",
    blurb: "A reform when the Brahmin house is rotten, or a teaching that arrives by trade in China.",
    from: ["hindu", "confucian", "taoist", "folk-sinitic"],
    families: ["indic", "chinese"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 10,
    shrine: false,
    contact: ["buddhist"],
    rot: 0,
  },
  {
    id: "to-jain",
    to: "jain",
    title: "Jainism",
    blurb: "A reform of non-harm against a rotten Brahmin order. Merchants like it. The rank-holders do not.",
    from: ["hindu"],
    families: ["indic"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 10,
    shrine: false,
    contact: [],
    rot: 50,
  },
  {
    id: "to-confucian",
    to: "confucian",
    title: "Confucianism",
    blurb: "Folk rites become a state cult of scholars and registers. Taoist temples can remain beside it.",
    from: ["folk-sinitic"],
    families: ["chinese"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 6,
    shrine: true,
    contact: [],
    rot: 0,
  },
  {
    id: "to-taoist",
    to: "taoist",
    title: "Taoism",
    blurb: "The popular and mystic road. It does not erase Confucianism if that is already in the court.",
    from: ["folk-sinitic", "confucian"],
    families: ["chinese"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 6,
    shrine: false,
    contact: [],
    rot: 0,
  },
  {
    id: "to-court",
    to: "court-rite",
    title: "Formalize the rite",
    blurb: "Homegrown. The spirits get a priesthood and a due. No foreign book is required.",
    from: ["folk-sahel", "folk-orisa", "folk-akan", "folk-swahili", "folk-bantu", "folk-horn", "folk-arab", "folk-iranian", "folk-norse"],
    families: ["mission", "arab", "iran", "europe-west"],
    faithCost: 6,
    goldCost: 0,
    minTurn: 5,
    shrine: false,
    contact: [],
    rot: 0,
  },
  {
    id: "to-sunni",
    to: "sunni",
    title: "Islam",
    blurb: "For Arab folk this is a homegrown formalization. For others it is missionaries and trade, and the old rite stays in the villages.",
    from: ["folk-arab", "folk-iranian", "folk-sahel", "folk-swahili", "folk-bantu", "folk-orisa", "folk-akan", "court-rite"],
    families: ["arab", "iran", "mission"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 8,
    shrine: true,
    contact: ["sunni", "shia"],
    rot: 0,
  },
  {
    id: "to-zoroastrian",
    to: "zoroastrian",
    title: "Zoroastrianism",
    blurb: "Iranian folk fire becomes a formal cult. Islam is a later contact, not this step.",
    from: ["folk-iranian"],
    families: ["iran"],
    faithCost: 8,
    goldCost: 0,
    minTurn: 6,
    shrine: true,
    contact: [],
    rot: 0,
  },
];

export function faithFamily(root: string): FaithFamily {
  if (["folk-norse", "folk-germanic", "folk-iberian", "folk-italic"].includes(root)) return "europe-west";
  if (["folk-slavic", "folk-horn"].includes(root)) return "europe-east";
  if (root === "folk-vedic") return "indic";
  if (root === "folk-sinitic") return "chinese";
  if (root === "folk-arab") return "arab";
  if (root === "folk-iranian") return "iran";
  return "mission";
}

export function pathOutline(root: string): { title: string; note: string }[] {
  const family = faithFamily(root);
  if (family === "europe-west") {
    return [
      { title: "Folk rite", note: "Where you start. Household gods and custom." },
      { title: "Early Christianity", note: "Missionaries or a ruler's conversion. Not a papacy." },
      { title: "Catholic Church", note: "Bishops, tithes, and an institution with its own will." },
      { title: "Reformation", note: "Only if that church rots: wealth, simony, spoiled clergy, thin true legitimacy." },
    ];
  }
  if (family === "europe-east") {
    return [
      { title: "Folk rite", note: "Slavic or highland household practice." },
      { title: "Early Christianity", note: "A personal conversion. The parish is not yet the state." },
      { title: "Orthodoxy", note: "The church stands with the prince." },
    ];
  }
  if (family === "indic") {
    return [
      { title: "Vedic household rites", note: "Fire and ancestors. Not yet a Brahmin court." },
      { title: "Hinduism", note: "The Brahmin institution. Caste and dharma apply." },
      { title: "Buddhism or Jainism", note: "Reform movements if that institution rots." },
    ];
  }
  if (family === "chinese") {
    return [
      { title: "Chinese folk rites", note: "Local gods and ancestors." },
      { title: "Confucianism or Taoism", note: "State scholars, or the popular mystic road. Both can sit together." },
      { title: "Buddhism", note: "Arrives by trade or by a teacher from abroad." },
    ];
  }
  if (family === "arab") {
    return [
      { title: "Arab folk", note: "Tribal sanctuaries." },
      { title: "Islam", note: "A homegrown formalization of public law, not a copy of someone else's church." },
    ];
  }
  if (family === "iran") {
    return [
      { title: "Iranian folk", note: "Household fire." },
      { title: "Zoroastrianism", note: "The formal cult." },
      { title: "Islam", note: "By contact and trade, after the old cult, not instead of the first step." },
    ];
  }
  return [
    { title: "Traditional rite", note: "Ancestors, spirits, or the shore." },
    { title: "Formalized rite", note: "A homegrown priesthood." },
    { title: "Christianity or Islam", note: "Missionaries and trade. The old rite remains in many houses." },
  ];
}

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function hasShrine(g: Game, p: Player): boolean {
  return g.cities.some((c) => c.ownerId === p.id && c.buildings.some((b) => b === "shrine" || b === "temple"));
}

function hasContact(g: Game, p: Player, faiths: string[]): boolean {
  if (!faiths.length) return true;
  return g.players.some((o) => o.id !== p.id && !o.eliminated && p.met.includes(o.id) && faiths.includes(o.stateFaith));
}

function hasTrade(g: Game, p: Player): boolean {
  return g.routes.some((r) => r.left > 0 && (r.ownerId === p.id || r.toId && g.cities.some((c) => c.id === r.toId && c.ownerId === p.id)));
}

export function edgeStatus(g: Game, p: Player, edge: FaithEdge): { open: boolean; why: string } {
  const root = p.faithRoot || p.stateFaith;
  const family = faithFamily(root);
  if (!edge.families.includes(family)) return { open: false, why: "Not on this people's path." };
  if (!edge.from.includes(p.stateFaith)) return { open: false, why: "A later stage. The step before it is still ahead." };
  if (edge.to === "orthodox" && family !== "europe-east" && !hasContact(g, p, ["orthodox", "christian"])) {
    return { open: false, why: "Orthodoxy is the eastern road. A western court needs contact with an Orthodox realm." };
  }
  if (edge.to === "buddhist" && family === "indic" && (p.order.institutions.find((i) => i.id === "church")?.corruption ?? 0) < 50 && !hasContact(g, p, ["buddhist"])) {
    return { open: false, why: "Buddhism here is a reform. The Brahmin house has not rotted, and no teacher has arrived." };
  }
  if (edge.to === "sunni" && family !== "arab" && !hasContact(g, p, ["sunni", "shia"]) && g.turn < edge.minTurn + 10 && !hasTrade(g, p)) {
    return { open: false, why: "Islam arrives by missionaries or trade, unless this is an Arab formalization." };
  }
  if (edge.rot && (p.order.institutions.find((i) => i.id === "church")?.corruption ?? 0) < edge.rot) {
    return { open: false, why: `The institution's rot is ${Math.round(p.order.institutions.find((i) => i.id === "church")?.corruption ?? 0)}. This reform waits until it passes ${edge.rot}.` };
  }
  if (g.turn < edge.minTurn) return { open: false, why: `Too soon. The teachers need until turn ${edge.minTurn}.` };
  const shrine = hasShrine(g, p);
  if (edge.shrine && !shrine && g.turn < edge.minTurn + 8 && !hasContact(g, p, edge.contact)) {
    return { open: false, why: "Build a shrine or temple, or wait for a missionary." };
  }
  if (p.faith < edge.faithCost && p.gold < edge.goldCost + 15) {
    return { open: false, why: `Needs ${edge.faithCost} faith, or gold if the jar is empty.` };
  }
  return { open: true, why: edge.blurb };
}

export function edgesFor(g: Game, p: Player): { edge: FaithEdge; open: boolean; why: string }[] {
  return FAITH_EDGES.map((edge) => ({ edge, ...edgeStatus(g, p, edge) })).filter((row) => row.why !== "Not on this people's path." && row.why !== "A later stage. The step before it is still ahead.");
}

function pay(p: Player, faithCost: number, goldCost: number): string | null {
  if (p.faith >= faithCost) {
    p.faith -= faithCost;
    if (goldCost && p.gold >= goldCost) p.gold -= goldCost;
    return null;
  }
  const gold = goldCost + faithCost * 2;
  if (p.gold < gold) return `That stage costs ${faithCost} faith or ${gold} gold.`;
  p.gold -= gold;
  return null;
}

function shiftFaith(p: Player, next: string, keep: number) {
  const prev = p.stateFaith;
  const remain = Math.max(20, Math.min(60, keep));
  p.communities = [
    { id: next, share: 100 - remain },
    { id: prev, share: remain },
  ];
  p.stateFaith = next;
}

export function takeFaithStep(g: Game, p: Player, edgeId: string, force = false): string {
  const edge = FAITH_EDGES.find((e) => e.id === edgeId);
  if (!edge) return "That stage is not on the path.";
  const status = edgeStatus(g, p, edge);
  if (!status.open && !force) return status.why;
  const broke = pay(p, edge.faithCost, edge.goldCost);
  if (broke) return broke;
  shiftFaith(p, edge.to, isFolkFaith(p.stateFaith) ? 48 : 32);
  p.order.consent = clamp(p.order.consent - (isFolkFaith(edge.from[0] ?? "") ? 10 : 6), 0, 100);
  p.order.legitimacy = clamp(p.order.legitimacy - 2, 0, 100);
  p.order.lawAge.vice = 0;
  const clergy = p.order.factions.find((f) => f.id === "clergy");
  const commons = p.order.factions.find((f) => f.id === "commons");
  if (clergy) clergy.mood = clamp(clergy.mood + 6, -100, 100);
  if (commons) commons.mood = clamp(commons.mood - 8, -100, 100);
  shapeChurch(p);
  const name = FAITH_BY[edge.to]?.name ?? edge.title;
  return `${name}. ${edge.blurb} Households on the old rite: ${p.communities.find((c) => c.id !== edge.to)?.share ?? 0}%.`;
}

export function tickFaithPath(g: Game, p: Player): string[] {
  const notes: string[] = [];
  const church = p.order.institutions.find((i) => i.id === "church");
  if (!church) return notes;
  if (!p.faithRoot) p.faithRoot = p.stateFaith;
  if (p.stateFaith === "catholic") {
    let rot = 0.15;
    if (p.gold > 70) rot += 0.45;
    if (p.order.decadence > 16) rot += 0.35;
    if (p.order.legitimacy < 56) rot += 0.3;
    if (p.order.peaceStreak > 5) rot += 0.2;
    church.corruption = clamp(church.corruption + rot);
    if (church.corruption >= 58 && p.faithCrisis !== "reformation" && p.faithCrisis !== "settled") {
      p.faithCrisis = "reformation";
      notes.push("The Latin church is rotten: wealth, simony, and thin true legitimacy. A reformation is no longer a rumor. Back reform, back Rome, or compromise.");
    }
  }
  if (p.stateFaith === "hindu") {
    let rot = 0.1;
    if ((p.nation?.hierarchy ?? 0) > 60) rot += 0.25;
    if (p.order.decadence > 20) rot += 0.25;
    if (p.order.legitimacy < 52) rot += 0.2;
    church.corruption = clamp(church.corruption + rot);
    if (church.corruption >= 55 && !p.faithCrisis) {
      p.faithCrisis = "indic-reform";
      notes.push("The Brahmin order is rotten. Buddhism and Jainism are the reforms on offer, not a new folk costume.");
    }
  }
  return notes;
}

export function resolveReformation(g: Game, p: Player, choice: "reform" | "rome" | "compromise"): string {
  if (p.faithCrisis !== "reformation") return "The church has not rotted to a break.";
  const church = p.order.institutions.find((i) => i.id === "church");
  const clergy = p.order.factions.find((f) => f.id === "clergy");
  const commons = p.order.factions.find((f) => f.id === "commons");
  const nobles = p.order.factions.find((f) => f.id === "nobles");
  if (choice === "reform") {
    shiftFaith(p, "protestant", 36);
    if (church) {
      church.power = clamp(church.power - 16);
      church.corruption = clamp(church.corruption - 28);
      church.independence = clamp(church.independence - 18);
      church.agenda = "radical";
      church.patronId = "";
    }
    if (commons) commons.mood = clamp(commons.mood + 8, -100, 100);
    if (clergy) clergy.mood = clamp(clergy.mood - 14, -100, 100);
    p.order.unrest = clamp(p.order.unrest + 8);
    p.order.consent = clamp(p.order.consent - 6, 0, 100);
    p.faithCrisis = "settled";
    shapeChurch(p);
    if (church) church.agenda = "radical";
    return "You back the reform. Protestant congregations split off. Rome's party keeps a minority, and a civil quarrel is now in the realm.";
  }
  if (choice === "rome") {
    if (church) church.corruption = clamp(church.corruption - 6);
    if (clergy) clergy.mood = clamp(clergy.mood + 8, -100, 100);
    if (commons) commons.mood = clamp(commons.mood - 12, -100, 100);
    if (nobles) nobles.mood = clamp(nobles.mood - 4, -100, 100);
    p.order.unrest = clamp(p.order.unrest + 10);
    p.order.legitimacy = clamp(p.order.legitimacy - 4, 0, 100);
    p.order.consent = clamp(p.order.consent - 8, 0, 100);
    p.communities = [
      { id: "catholic", share: 78 },
      { id: "protestant", share: 14 },
      { id: "folk", share: 8 },
    ];
    p.faithCrisis = "settled";
    return "You back Rome. The reformers are not gone. They are angry, and the rot was not really cured.";
  }
  if (church) {
    church.corruption = clamp(church.corruption - 18);
    church.independence = clamp(church.independence - 10);
    church.attitude = clamp(church.attitude - 4, -100, 100);
  }
  p.communities = [
    { id: "catholic", share: 48 },
    { id: "protestant", share: 32 },
    { id: p.faithRoot || "folk", share: 20 },
  ];
  p.order.consent = clamp(p.order.consent - 4, 0, 100);
  p.order.cohesion = clamp(p.order.cohesion - 4, 0, 100);
  if (clergy) clergy.mood = clamp(clergy.mood - 4, -100, 100);
  if (commons) commons.mood = clamp(commons.mood + 2, -100, 100);
  p.faithCrisis = "settled";
  void g;
  return "A compromise. Both churches keep a flock. Neither is satisfied, and the institution is weaker.";
}

export function resolveIndicReform(g: Game, p: Player, choice: "buddhist" | "jain"): string {
  if (p.faithCrisis !== "indic-reform" && p.stateFaith !== "hindu") return "The Brahmin order has not broken.";
  const edge = choice === "buddhist" ? "to-buddhist" : "to-jain";
  p.faithCrisis = "";
  const text = takeFaithStep(g, p, edge, true);
  p.faithCrisis = "settled";
  return text;
}

export function aiFaithStep(g: Game, p: Player, pious: boolean): string | null {
  if (!p.faithCrisis) p.faithCrisis = "";
  if (p.faithCrisis === "reformation") {
    const choice = pious ? "rome" : p.policies.includes("liberty") ? "reform" : "compromise";
    return resolveReformation(g, p, choice);
  }
  if (p.faithCrisis === "indic-reform") {
    return resolveIndicReform(g, p, pious ? "jain" : "buddhist");
  }
  const open = edgesFor(g, p).filter((row) => row.open && row.edge.rot === 0);
  if (!open.length) return null;
  const prefer = open.find((row) => row.edge.to === "orthodox" && faithFamily(p.faithRoot || p.stateFaith) === "europe-east")
    ?? open.find((row) => row.edge.to === "catholic")
    ?? open.find((row) => row.edge.to === "hindu" || row.edge.to === "confucian" || row.edge.to === "sunni" || row.edge.to === "zoroastrian" || row.edge.to === "christian")
    ?? open[0];
  if (!pious && g.turn % 3 !== 0 && prefer.edge.to !== "christian") return null;
  return takeFaithStep(g, p, prefer.edge.id);
}

