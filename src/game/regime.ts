import { TECH_BY } from "./data";
import { citiesOf, power } from "./model";
import type { FactionId, Game, Institution, Player, RegimeId, RegimeState } from "./types";

interface Face {
  name: string;
  blurb: string;
  mood: number;
  power: number;
}

interface RegimeDef {
  id: RegimeId;
  name: string;
  basis: string;
  creed: string | null;
  locked: string[];
  tax: Player["tax"];
  vice: Player["order"]["vice"];
  stance: Player["stance"];
  muster: Player["order"]["muster"];
  feudal: boolean;
  trueLegitimacy: number;
  consent: number;
  loseTechs: number;
  resistance: number;
  resist: FactionId;
  faces: Record<FactionId, Face>;
  church: Institution;
  university: Institution;
  play: string;
}

const crownFaces: Record<FactionId, Face> = {
  nobles: { name: "Nobles", blurb: "Nobles hold estates and offices.", mood: 6, power: 30 },
  clergy: { name: "Clergy", blurb: "Clergy run the shrines and favor censuring vice.", mood: 4, power: 18 },
  merchants: { name: "Merchants", blurb: "Merchants favor sound coin and open roads.", mood: 6, power: 16 },
  commons: { name: "Commons", blurb: "Commons want food and low taxes.", mood: 10, power: 28 },
};

export const REGIMES: Record<RegimeId, RegimeDef> = {
  crown: {
    id: "crown",
    name: "The Crown",
    basis: "Hereditary monarchy.",
    creed: null,
    locked: [],
    tax: "assessment",
    vice: "tolerate",
    stance: "sound",
    muster: "mass",
    feudal: false,
    trueLegitimacy: 64,
    consent: 58,
    loseTechs: 0,
    resistance: 0,
    resist: "nobles",
    faces: crownFaces,
    church: { id: "church", founded: true, agenda: "pastoral", power: 24, independence: 42, health: 58, corruption: 12, attitude: 10, shock: 0 },
    university: { id: "university", founded: false, agenda: "scholastic", power: 8, independence: 30, health: 40, corruption: 8, attitude: 4, shock: 0 },
    play: "No creeds are locked.",
  },
  revolution: {
    id: "revolution",
    name: "Revolutionary republic",
    basis: "The crown is overthrown. The nation continues as a republic.",
    creed: "liberty",
    locked: ["tradition"],
    tax: "levy",
    vice: "indulge",
    stance: "open",
    muster: "mass",
    feudal: false,
    trueLegitimacy: 36,
    consent: 48,
    loseTechs: 2,
    resistance: 12,
    resist: "nobles",
    faces: {
      nobles: { name: "Old houses", blurb: "Nobles keep their land but lose military power.", mood: -42, power: 16 },
      clergy: { name: "Remnant altar", blurb: "The church has little power.", mood: -36, power: 10 },
      merchants: { name: "Supply committees", blurb: "Merchants supply the revolution.", mood: 8, power: 24 },
      commons: { name: "The sections", blurb: "The commons are armed and hold power.", mood: 28, power: 50 },
    },
    church: { id: "church", founded: true, agenda: "worldly", power: 8, independence: 8, health: 22, corruption: 38, attitude: -45, shock: 6 },
    university: { id: "university", founded: true, agenda: "radical", power: 40, independence: 58, health: 48, corruption: 18, attitude: 22, shock: 0 },
    play: "Tradition creed locked. Shrines and temples removed.",
  },
  junta: {
    id: "junta",
    name: "Military directory",
    basis: "The army rules.",
    creed: "command",
    locked: ["liberty"],
    tax: "levy",
    vice: "suppress",
    stance: "sound",
    muster: "elite",
    feudal: false,
    trueLegitimacy: 40,
    consent: 44,
    loseTechs: 1,
    resistance: 10,
    resist: "commons",
    faces: {
      nobles: { name: "Officers", blurb: "Officers hold the army.", mood: 22, power: 48 },
      clergy: { name: "Chaplains", blurb: "Clergy serve as chaplains with little power.", mood: 2, power: 16 },
      merchants: { name: "Contractors", blurb: "Merchants supply the army.", mood: -8, power: 18 },
      commons: { name: "Conscripts", blurb: "Commons are conscripted.", mood: -18, power: 22 },
    },
    church: { id: "church", founded: true, agenda: "austere", power: 28, independence: 12, health: 42, corruption: 34, attitude: 18, shock: 0 },
    university: { id: "university", founded: true, agenda: "scholastic", power: 14, independence: 12, health: 28, corruption: 22, attitude: -12, shock: 0 },
    play: "Liberty creed locked. Elite muster. Libraries and amphitheaters removed.",
  },
  house: {
    id: "house",
    name: "Rival house",
    basis: "A rival noble house takes the crown.",
    creed: "tradition",
    locked: [],
    tax: "assessment",
    vice: "tolerate",
    stance: "hard",
    muster: "elite",
    feudal: false,
    trueLegitimacy: 48,
    consent: 40,
    loseTechs: 1,
    resistance: 8,
    resist: "commons",
    faces: {
      nobles: { name: "The new house", blurb: "The new house holds the palace.", mood: 18, power: 40 },
      clergy: { name: "Court clergy", blurb: "Court clergy support the new house.", mood: 10, power: 22 },
      merchants: { name: "Old creditors", blurb: "Old debts remain.", mood: -6, power: 20 },
      commons: { name: "Commons", blurb: "Commons mood is lower.", mood: -16, power: 26 },
    },
    church: { id: "church", founded: true, agenda: "pastoral", power: 36, independence: 30, health: 50, corruption: 28, attitude: 12, shock: 0 },
    university: { id: "university", founded: true, agenda: "scholastic", power: 18, independence: 28, health: 40, corruption: 14, attitude: 0, shock: 0 },
    play: "Tradition creed. Elite muster. Hard coin.",
  },
  mitre: {
    id: "mitre",
    name: "Congregation",
    basis: "The church rules.",
    creed: "tradition",
    locked: ["liberty"],
    tax: "tithe",
    vice: "suppress",
    stance: "sound",
    muster: "mass",
    feudal: false,
    trueLegitimacy: 52,
    consent: 46,
    loseTechs: 1,
    resistance: 8,
    resist: "merchants",
    faces: {
      nobles: { name: "Lay patrons", blurb: "Nobles fund the church.", mood: 4, power: 22 },
      clergy: { name: "The congregation", blurb: "Clergy set policy.", mood: 30, power: 52 },
      merchants: { name: "Licensed traders", blurb: "Merchants trade only with church approval.", mood: -14, power: 14 },
      commons: { name: "The faithful", blurb: "Commons accept censured vice.", mood: 8, power: 30 },
    },
    church: { id: "church", founded: true, agenda: "austere", power: 62, independence: 55, health: 60, corruption: 16, attitude: 28, shock: 0 },
    university: { id: "university", founded: true, agenda: "scholastic", power: 22, independence: 18, health: 44, corruption: 10, attitude: 6, shock: 0 },
    play: "Liberty creed locked. Tithe tax. Vice suppressed.",
  },
  warlord: {
    id: "warlord",
    name: "Warlordate",
    basis: "A warlord rules a fragmented realm.",
    creed: "command",
    locked: ["liberty", "tradition"],
    tax: "levy",
    vice: "tolerate",
    stance: "open",
    muster: "elite",
    feudal: true,
    trueLegitimacy: 28,
    consent: 30,
    loseTechs: 2,
    resistance: 10,
    resist: "clergy",
    faces: {
      nobles: { name: "Captains", blurb: "Captains rule their own areas.", mood: 12, power: 44 },
      clergy: { name: "Village shrines", blurb: "Village shrines remain.", mood: -10, power: 14 },
      merchants: { name: "Smugglers", blurb: "Trade is mostly smuggling.", mood: 0, power: 16 },
      commons: { name: "Villages", blurb: "Villages pay whichever captain controls them.", mood: -22, power: 24 },
    },
    church: { id: "church", founded: true, agenda: "pastoral", power: 12, independence: 50, health: 24, corruption: 20, attitude: -8, shock: 0 },
    university: { id: "university", founded: false, agenda: "scholastic", power: 4, independence: 10, health: 12, corruption: 30, attitude: -20, shock: 0 },
    play: "Liberty and Tradition creeds locked. Feudal writ. Elite muster. Libraries and temples removed.",
  },
  puppet: {
    id: "puppet",
    name: "Protectorate",
    basis: "A foreign power controls the government.",
    creed: "command",
    locked: ["liberty"],
    tax: "levy",
    vice: "tolerate",
    stance: "hard",
    muster: "elite",
    feudal: false,
    trueLegitimacy: 30,
    consent: 34,
    loseTechs: 1,
    resistance: 12,
    resist: "commons",
    faces: {
      nobles: { name: "Collaborators", blurb: "Nobles keep their estates by cooperating.", mood: 6, power: 28 },
      clergy: { name: "Licensed cult", blurb: "Clergy are allowed but watched.", mood: -8, power: 16 },
      merchants: { name: "Treaty traders", blurb: "Trade is controlled by the foreign power.", mood: 4, power: 22 },
      commons: { name: "Subjects", blurb: "Tribute is paid to the foreign power.", mood: -28, power: 34 },
    },
    church: { id: "church", founded: true, agenda: "worldly", power: 18, independence: 15, health: 30, corruption: 40, attitude: -10, shock: 0 },
    university: { id: "university", founded: true, agenda: "civic", power: 16, independence: 10, health: 26, corruption: 24, attitude: -6, shock: 0 },
    play: "Liberty creed locked. Hard coin. Levy tax. Elite muster.",
  },
};

export function crownRegime(turn = 1): RegimeState {
  const d = REGIMES.crown;
  return {
    id: d.id,
    name: d.name,
    generation: 1,
    since: turn,
    basis: d.basis,
    by: "founding",
    resistance: 0,
    resist: "nobles",
    notice: "",
    locked: [],
    faces: facesOf(d),
  };
}

function facesOf(d: RegimeDef): RegimeState["faces"] {
  return {
    nobles: { name: d.faces.nobles.name, blurb: d.faces.nobles.blurb },
    clergy: { name: d.faces.clergy.name, blurb: d.faces.clergy.blurb },
    merchants: { name: d.faces.merchants.name, blurb: d.faces.merchants.blurb },
    commons: { name: d.faces.commons.name, blurb: d.faces.commons.blurb },
  };
}

export function faceName(p: Player, id: FactionId): string {
  return p.regime?.faces?.[id]?.name ?? id;
}

export function chooseSuccessor(g: Game, p: Player, by: string): RegimeId {
  if (p.order.feudal && by !== "commons") return "warlord";
  const enemy = g.players.find((o) => p.warWith.includes(o.id) && !o.eliminated);
  if (enemy && power(g, enemy) > power(g, p) * 1.25 && by !== "commons") return "puppet";
  if (by === "commons") return "revolution";
  if (by === "clergy") return "mitre";
  if (by === "merchants") return "puppet";
  if (by === "nobles" && (p.warWith.length > 0 || p.policies.includes("command"))) return "junta";
  if (by === "nobles") return "house";
  return "junta";
}

export function installSuccessor(g: Game, p: Player, by: string): string {
  const id = chooseSuccessor(g, p, by);
  const def = REGIMES[id];
  const gen = (p.regime?.generation ?? 1) + 1;
  p.regime = {
    id,
    name: def.name,
    generation: gen,
    since: g.turn,
    basis: def.basis,
    by,
    resistance: def.resistance,
    resist: def.resist,
    notice: "",
    locked: [...def.locked],
    faces: facesOf(def),
  };
  const o = p.order;
  o.crisis = null;
  o.regencies = 0;
  o.feudal = def.feudal;
  p.taxLock = g.turn;
  p.stanceLock = g.turn;
  o.viceLock = g.turn;
  o.musterLock = g.turn;
  o.vice = def.vice;
  o.muster = def.muster;
  o.legitimacy = def.trueLegitimacy;
  o.consent = def.consent;
  o.lawAge = { tax: 0, vice: 0, stance: 0, muster: 0 };
  o.proclaim = 0;
  o.cohesion = clamp(o.cohesion - 22, 8, 100);
  o.family = clamp(o.family - 14, 5, 100);
  o.trust = clamp(o.trust - 18, 5, 100);
  o.crime = clamp(o.crime + 16, 0, 100);
  o.fertility = clamp(o.fertility - 8, 5, 100);
  o.decadence = clamp(o.decadence * 0.45, 0, 100);
  o.unrest = Math.max(o.unrest, 48);
  o.peaceStreak = 0;
  o.institutions = [
    { ...def.church },
    { ...def.university },
  ];
  for (const faceId of ["nobles", "clergy", "merchants", "commons"] as FactionId[]) {
    const face = def.faces[faceId];
    const f = o.factions.find((x) => x.id === faceId);
    if (f) {
      f.mood = face.mood;
      f.power = face.power;
    }
  }
  p.tax = def.tax;
  p.stance = def.stance;
  p.policies = [];
  p.freePolicy = false;
  p.culture = Math.floor(p.culture / 2);
  if (def.creed) p.policies.push(def.creed);
  p.gold = Math.max(12, Math.round(p.gold * (id === "puppet" ? 0.35 : 0.5)));
  const lost = forgetTechs(p, def.loseTechs);
  for (const c of citiesOf(g, p.id)) {
    c.feudal = def.feudal && !c.capital;
    c.queue = c.queue.filter((q) => {
      if (q.kind !== "bldg") return true;
      if (id === "revolution" && (q.id === "temple" || q.id === "shrine")) return false;
      if (id === "junta" && (q.id === "library" || q.id === "amphitheater")) return false;
      if (id === "warlord" && (q.id === "library" || q.id === "university")) return false;
      return true;
    });
    if (id === "revolution") c.buildings = c.buildings.filter((b) => b !== "temple" && b !== "shrine");
    if (id === "junta") c.buildings = c.buildings.filter((b) => b !== "library" && b !== "amphitheater");
    if (id === "warlord") c.buildings = c.buildings.filter((b) => b !== "library" && b !== "temple");
  }
  const lostText = lost.length ? ` Buildings lost: ${lost.join(", ")}.` : "";
  const text = `${def.name} takes power. ${def.basis} ${def.play}${lostText} Counter-revolution: ${def.resistance} turns.`;
  p.regime.notice = text;
  return text;
}

function forgetTechs(p: Player, n: number): string[] {
  if (n <= 0) return [];
  const ranked = p.techs
    .filter((id) => id !== "agriculture")
    .map((id) => TECH_BY[id])
    .filter((t) => !!t)
    .sort((a, b) => b.cost - a.cost);
  const drop = new Set(ranked.slice(0, n).map((t) => t.id));
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of p.techs) {
      if (id === "agriculture" || drop.has(id)) continue;
      const def = TECH_BY[id];
      if (def && def.prereqs.some((r) => drop.has(r) || !p.techs.includes(r))) {
        drop.add(id);
        changed = true;
      }
    }
  }
  p.techs = p.techs.filter((id) => !drop.has(id));
  if (p.research && !p.techs.includes(p.research) && !availableAfter(p, p.research)) p.research = null;
  if (p.research && TECH_BY[p.research] && !TECH_BY[p.research].prereqs.every((r) => p.techs.includes(r))) p.research = null;
  return [...drop].map((id) => TECH_BY[id]?.name ?? id);
}

function availableAfter(p: Player, id: string) {
  const def = TECH_BY[id];
  return !!def && def.prereqs.every((r) => p.techs.includes(r));
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}
