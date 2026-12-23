import { CIV_BY } from "./data";
import { NATIVE_FOLK, tribeOf } from "./peoples";
import type { FaithCommunity, Player } from "./types";

export interface FaithDef {
  id: string;
  name: string;
  family: string;
  /** How a ruler is legitimate under this doctrine. */
  kingship: string;
  structure: string;
  doctrine: string;
  /** Present at start somewhere, with full mechanical effects. */
  active: boolean;
}

/** Data-driven. Add a faith here, then a branch in the effect functions if it needs new numbers. */
export const FAITHS: FaithDef[] = [
  {
    id: "hindu",
    name: "Hinduism",
    family: "Hindu",
    kingship: "Dharma. The ruler is legitimate by protecting temples, pilgrimage, and right order, not by being a priest.",
    structure: "Decentralized temples and local rites. No single church speaks for the whole.",
    doctrine: "Household, festival, and duty. A mean of tolerance fits better than a censor or a license.",
    active: true,
  },
  {
    id: "catholic",
    name: "Catholic Christianity",
    family: "Christian",
    kingship: "Divine right under a universal church. The altar can bless the crown and also outrank it.",
    structure: "A centralized church with high independence from the palace.",
    doctrine: "Marriage, restraint of vice, and one altar. Reform, if it comes, splits that claim.",
    active: true,
  },
  {
    id: "orthodox",
    name: "Orthodox Christianity",
    family: "Christian",
    kingship: "Symphony. Prince and church stand together. If the prince's seal fails, the church is exposed with him.",
    structure: "Autocephalous churches tied to the ruler. Less independent than a Latin pope, harder to schism, easier to capture.",
    doctrine: "Parish, fasting, and family. The frontier parish is part of how far towns stay governed.",
    active: true,
  },
  {
    id: "confucian",
    name: "Confucian state tradition",
    family: "Chinese rites",
    kingship: "The Mandate of Heaven. Ritual correctness and care of the people, not a savior priesthood.",
    structure: "State rites and a scholar-official class. Folk Taoist and Buddhist temples sit underneath, not in command.",
    doctrine: "Filial households, examinations, and propriety. Open vice reads as a failed rite. Aggressive war spends the mandate.",
    active: true,
  },
  {
    id: "sunni",
    name: "Sunni Islam",
    family: "Islam",
    kingship: "Stewardship of the community and its law. A ruler is legitimate when he keeps faith with that law, not by blood alone.",
    structure: "Judges and scholars more than a single church. In this age, present here as a minority community with its own weight.",
    doctrine: "Trade, family, and public law. A court that funds only other temples will hear about it.",
    active: true,
  },
  {
    id: "christian",
    name: "Early Christianity",
    family: "Christian",
    kingship: "A missionary church, not yet a papacy or a patriarchate. The ruler's conversion is personal, and the folk rite is still in the houses.",
    structure: "Wandering teachers and small congregations. The institution has not yet captured the tithe.",
    doctrine: "One God, care of the poor, and a quarrel with the old shrines. Bishops and a Latin court come later, if the church hardens.",
    active: true,
  },
  {
    id: "court-rite",
    name: "Formalized rite",
    family: "Folk",
    kingship: "The old spirits, now kept by a court. Homegrown. Not a foreign church.",
    structure: "A priesthood that answers the ruler more than a distant see.",
    doctrine: "The household rite written down and taxed. Kin still recognize it. It is not Catholicism or Islam.",
    active: true,
  },
  {
    id: "protestant",
    name: "Protestant Christianity",
    family: "Christian",
    kingship: "The magistrate under scripture. Legitimacy is not a papal grant.",
    structure: "Local churches. Appears if a Latin church schisms. It is not a starting majority here.",
    doctrine: "Household religion, more room for tolerate than for a censor, and a quarrel with the old altar.",
    active: true,
  },
  { id: "buddhist", name: "Buddhism", family: "Buddhist", kingship: "Monasteries and merit.", structure: "Monastic.", doctrine: "Present as a community. Full doctrine is not yet commissioned.", active: false },
  { id: "jain", name: "Jainism", family: "Jain", kingship: "Non-harm and lay vows.", structure: "Lay and mendicant.", doctrine: "Present as a community. Full doctrine is not yet commissioned.", active: false },
  { id: "sikh", name: "Sikhism", family: "Sikh", kingship: "Guru and community.", structure: "Congregational.", doctrine: "Present as a community. Full doctrine is not yet commissioned.", active: false },
  { id: "taoist", name: "Taoist folk practice", family: "Chinese rites", kingship: "Local gods and longevity rites.", structure: "Folk temples beside the state cult.", doctrine: "Present as a community. Full doctrine is not yet commissioned.", active: false },
  { id: "lutheran", name: "Lutheran Christianity", family: "Christian", kingship: "The magistrate under scripture.", structure: "A reforming church born of a schism.", doctrine: "Starts zealous. Household faith, and a quarrel with a purchased altar.", active: true },
  { id: "reformed", name: "Reformed Christianity", family: "Christian", kingship: "Consistory and covenant.", structure: "Congregations ordered by elders.", doctrine: "Starts zealous after a schism.", active: true },
  { id: "anglican", name: "Anglican Christianity", family: "Christian", kingship: "The crown in parliament over the church.", structure: "A national church.", doctrine: "Starts zealous after a schism.", active: true },
  { id: "oldbeliever", name: "Old Believers", family: "Christian", kingship: "The old rite against a reforming court.", structure: "Communities of the unreformed rite.", doctrine: "Starts zealous after a schism.", active: true },
  { id: "sufi", name: "Sufi orders", family: "Islam", kingship: "Brotherhoods beside the jurists.", structure: "Orders, not a rival state.", doctrine: "Starts zealous after a schism. A path of devotion, not a slur on the law.", active: true },
  { id: "theravada", name: "Theravada Buddhism", family: "Buddhist", kingship: "The sangha and the ruler.", structure: "Monastic.", doctrine: "Starts zealous after a schism.", active: true },
  { id: "chan", name: "Chan Buddhism", family: "Buddhist", kingship: "A school of practice.", structure: "Monasteries.", doctrine: "Starts zealous after a schism. Zen is the later name of this road.", active: true },
  { id: "bhakti", name: "Bhakti", family: "Hindu", kingship: "Devotion beside the temple order.", structure: "Poets and congregations.", doctrine: "Starts zealous after a schism.", active: true },
  { id: "taoist-sect", name: "Taoist sects", family: "Chinese rites", kingship: "Local masters.", structure: "Sectarian temples.", doctrine: "Starts zealous after a schism.", active: true },
  { id: "shinto", name: "Shinto", family: "Island rites", kingship: "Kami and the court.", structure: "Shrines.", doctrine: "A formalized island rite. Not a starting majority on this map.", active: true },
  { id: "shia", name: "Shia Islam", family: "Islam", kingship: "Leadership of the household of the Prophet.", structure: "Scholars.", doctrine: "Not a starting community on this map. Full doctrine is not yet commissioned.", active: false },
  { id: "judaism", name: "Judaism", family: "Jewish", kingship: "Covenant and law. The faith can outlive a temple and a state.", structure: "Priests, then teachers and the community. Portrayed as a living tradition of law and learning.", doctrine: "Identity holds at half the usual decay, at home and in diaspora. Conversion of others is slow. Vice is restrained as a folk faith restrains it.", active: true },
  { id: "samaritan", name: "Samaritan faith", family: "Jewish", kingship: "Torah and the mountain sanctuary.", structure: "A small community with a related law.", doctrine: "Closely related to Judaism. Identity is unusually hard to erase.", active: true },
  { id: "jewish", name: "Judaism", family: "Jewish", kingship: "Covenant and law, usually as a minority.", structure: "Community and rabbinic courts.", doctrine: "A minority community in many realms. No hidden power, and no special burden.", active: true },
  { id: "zoroastrian", name: "Zoroastrianism", family: "Iranian", kingship: "Asha and kingship.", structure: "Fire temples.", doctrine: "Not a starting community on this map. Full doctrine is not yet commissioned.", active: false },
  { id: "folk", name: "Folk practice", family: "Folk", kingship: "Local custom.", structure: "Household and shrine.", doctrine: "A remainder, not a state church.", active: false },
  ...NATIVE_FOLK.map((f) => ({
    id: f.id,
    name: f.name,
    family: "Folk",
    kingship: "The household and the local rite. No organized church yet.",
    structure: "Shrines and kin, not a palace church.",
    doctrine: f.doctrine,
    active: true,
  })),
];

export const ORGANIZED_FAITHS = ["catholic", "orthodox", "hindu", "confucian", "sunni", "shia", "buddhist", "zoroastrian", "taoist"] as const;

export function isFolkFaith(id: string): boolean {
  return id === "folk" || id.startsWith("folk-");
}

export const FAITH_BY: Record<string, FaithDef> = Object.fromEntries(FAITHS.map((f) => [f.id, f]));

export function startingCommunities(civId: string): { state: string; communities: FaithCommunity[] } {
  if (civId === "hindustan") {
    return { state: "hindu", communities: [
      { id: "hindu", share: 74 },
      { id: "sunni", share: 12 },
      { id: "buddhist", share: 5 },
      { id: "jain", share: 5 },
      { id: "sikh", share: 4 },
    ] };
  }
  if (civId === "francia") {
    return { state: "catholic", communities: [
      { id: "catholic", share: 92 },
      { id: "jewish", share: 2 },
      { id: "folk", share: 6 },
    ] };
  }
  if (civId === "zhongyuan") {
    return { state: "confucian", communities: [
      { id: "confucian", share: 62 },
      { id: "taoist", share: 18 },
      { id: "buddhist", share: 16 },
      { id: "folk", share: 4 },
    ] };
  }
  if (civId === "muscovy") {
    return { state: "orthodox", communities: [
      { id: "orthodox", share: 88 },
      { id: "folk", share: 8 },
      { id: "jewish", share: 2 },
      { id: "sunni", share: 2 },
    ] };
  }
  return { state: "folk", communities: [{ id: "folk", share: 100 }] };
}

export function faithOf(p: Player): FaithDef {
  return FAITH_BY[p.stateFaith] ?? FAITHS[FAITHS.length - 1];
}

export function shareOf(p: Player, id: string): number {
  return p.communities.find((c) => c.id === id)?.share ?? 0;
}

function hasTrait(p: Player, id: string): boolean {
  const tribe = tribeOf(p);
  if (tribe && p.tribeId) return tribe.mechanics.includes(id);
  return !!CIV_BY[p.civId]?.traits.some((t) => t.id === id);
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

export interface FaithMods {
  growth: number;
  prod: number;
  science: number;
  gold: number;
  faith: number;
  mil: number;
}

/** Doctrine numbers. Inactive faiths contribute only through sectarian share. */
export function faithMods(p: Player): FaithMods {
  const m: FaithMods = { growth: 1, prod: 1, science: 1, gold: 0, faith: 0, mil: 1 };
  const state = p.stateFaith;
  const sec = p.nation?.sectarian ?? 0;
  const church = p.order.institutions.find((i) => i.id === "church");
  const uni = p.order.institutions.find((i) => i.id === "university");
  if (isFolkFaith(state) || state === "court-rite") {
    m.growth *= 1.03;
    m.faith += 1;
  }
  if (state === "christian") {
    m.faith += 1;
    m.growth *= 1.02;
    if (p.order.vice === "indulge") m.growth *= 0.97;
  }
  if (state === "hindu") {
    m.faith += 1 + (p.order.vice === "suppress" ? 0 : 1);
    if (sec < 42 && p.order.vice !== "suppress") m.gold += 2;
    if (p.order.vice === "tolerate") m.growth *= 1.04;
    if (p.order.vice === "indulge") m.growth *= 0.96;
    if ((p.nation?.hierarchy ?? 0) > 60 && p.order.vice !== "indulge") m.faith += 1;
    if (p.warWith.length > 0) m.mil *= 0.97;
  }
  if (state === "catholic") {
    if (p.order.vice !== "indulge") {
      m.growth *= 1.05;
    } else m.growth *= 0.94;
    if (p.policies.includes("tradition") && (church?.attitude ?? 0) > 0) m.faith += 2;
    if (p.policies.includes("command") || p.tax === "levy") m.faith -= 1;
    if ((church?.attitude ?? 0) < -15) m.science *= 0.92;
  }
  if (state === "orthodox") {
    m.growth *= 1.03;
    m.faith += 1;
    if ((church?.attitude ?? 0) > 0) m.prod *= 1.04;
    if (p.order.legitimacy < 35) m.prod *= 0.95;
  }
  if (state === "confucian") {
    m.science *= 1.07;
    m.growth *= 1.03;
    if (p.order.vice === "indulge") m.science *= 0.94;
    if (p.warWith.length > 0) m.mil *= 0.96;
    if (shareOf(p, "taoist") + shareOf(p, "buddhist") > 25 && sec < 35) m.gold += 1;
  }
  if (shareOf(p, "sunni") >= 10) {
    m.gold += 2;
    if (state !== "sunni" && (p.policies.includes("tradition") || (p.nation?.hierarchy ?? 0) > 65)) m.faith += 0;
  }
  if (shareOf(p, "protestant") >= 8) {
    if (p.order.vice === "suppress") m.growth *= 0.97;
    else m.science *= 1.03;
  }
  if (sec > 55) m.prod *= 0.96;
  if (uni && uni.founded && uni.agenda === "radical" && state === "catholic") m.science *= 1.02;
  return m;
}

export function tickFaith(p: Player, cities: number, pop: number): string[] {
  const notes: string[] = [];
  if (!p.nation || !p.communities) return notes;
  const church = p.order.institutions.find((i) => i.id === "church");
  const minority = p.communities.filter((c) => c.id !== p.stateFaith).reduce((s, c) => s + c.share, 0);
  let sec = p.nation.sectarian;
  sec += minority * 0.04;
  if (p.stateFaith === "hindu" && (p.policies.includes("tradition") || p.nation.hierarchy > 68)) sec += 0.35;
  if (p.stateFaith === "hindu" && p.order.vice === "tolerate") sec -= 0.25;
  if (shareOf(p, "taoist") + shareOf(p, "buddhist") > 20 && p.stateFaith === "confucian" && p.order.vice !== "suppress") sec -= 0.2;
  p.nation.sectarian = clamp(sec, 0, 100);

  if (hasTrait(p, "izzat")) {
    if (p.order.vice === "indulge" || p.order.unrest > 45 || p.order.decadence > 45) {
      p.order.family = clamp(p.order.family - 0.28, 0, 100);
      p.order.legitimacy = clamp(p.order.legitimacy - 0.18, 0, 100);
    }
  }
  if (hasTrait(p, "sanitation")) {
    const works = pop > 0 ? Math.min(40, cities * 4) : 0;
    const pressure = pop * 1.4 - works;
    p.nation.sickness = clamp(p.nation.sickness * 0.85 + Math.max(0, pressure) * 0.15, 0, 80);
  }
  if (hasTrait(p, "churchCrown") && church) {
    if (p.tax === "levy" || p.policies.includes("command")) {
      church.attitude = clamp(church.attitude - 0.45, -100, 100);
      const clergy = p.order.factions.find((f) => f.id === "clergy");
      if (clergy) clergy.mood = clamp(clergy.mood - 0.35, -100, 100);
    } else if (p.tax === "tithe" || p.policies.includes("tradition")) {
      church.attitude = clamp(church.attitude + 0.25, -100, 100);
    }
    if (church.corruption > 52 && church.independence > 50 && church.shock <= 0 && shareOf(p, "protestant") < 4) {
      moveShare(p, "catholic", "protestant", 8);
      church.shock = 8;
      church.power = Math.max(10, church.power - 12);
      notes.push("Reform preaching spreads in the Latin church. One altar is now two. This is a schism, not a joke.");
    }
  }
  if (p.stateFaith === "orthodox" && church && p.order.legitimacy < 36) {
    church.health = clamp(church.health - 0.4, 0, 100);
    church.attitude = clamp(church.attitude - 0.3, -100, 100);
  }
  if (p.stateFaith === "confucian") {
    if (p.order.vice === "indulge") p.order.legitimacy = clamp(p.order.legitimacy - 0.22, 0, 100);
    if (p.warWith.length > 0) p.order.legitimacy = clamp(p.order.legitimacy - 0.12, 0, 100);
    if (hasTrait(p, "mandate") && p.order.legitimacy < 42) {
      p.nation.mandateAlarm += 1;
      if (p.nation.mandateAlarm >= 6) {
        p.nation.mandateAlarm = 0;
        p.order.legitimacy = 56;
        p.order.decadence = clamp(p.order.decadence - 12, 0, 100);
        p.order.unrest = Math.min(100, p.order.unrest + 18);
        p.gold = Math.max(0, p.gold - 25);
        notes.push("The mandate is judged. The court renews in scandal. The realm continues. The dynasty's ease does not.");
      }
    } else if (p.order.legitimacy >= 50) p.nation.mandateAlarm = 0;
  }
  if (church && church.shock > 0) church.shock -= 1;
  if (p.nation.sectarian > 60) p.order.unrest = Math.min(100, p.order.unrest + 1);
  p.order.unrest = Math.round(p.order.unrest);
  return notes;
}

export function realmAdjust(p: Player, city?: { capital: boolean; buildings: string[] }): { growth: number; prod: number; settler: number; mil: number; science: number } {
  let growth = 1;
  let prod = 1;
  let settler = 1;
  let mil = 1;
  let science = 1;
  const n = p.nation;
  if (!n) return { growth, prod, settler, mil, science };
  if (hasTrait(p, "hierarchy")) {
    growth *= 1 + (n.hierarchy - 50) / 500;
    settler *= 1 + n.hierarchy / 180;
    science *= 1 - n.hierarchy / 450;
    if (n.hierarchy > 65) prod *= 0.98;
  }
  if (hasTrait(p, "sanitation")) growth *= 1 - n.sickness / 220;
  if (hasTrait(p, "serfdom") && n.serfdom) {
    growth *= 1.08;
    prod *= 1.12;
    settler *= 1.35;
  }
  if (hasTrait(p, "fragmentation") && city && !city.capital) prod *= 0.86;
  if (hasTrait(p, "exams") && city) {
    const libs = city.buildings.filter((b) => b === "library").length;
    science *= 1 + libs * 0.06;
    mil *= 1 - libs * 0.05;
  }
  return { growth, prod, settler, mil, science };
}

export function tickRealm(p: Player, info: { cities: number; roads: number }): string[] {
  const notes: string[] = [];
  const n = p.nation;
  if (!n) return notes;
  if (hasTrait(p, "hierarchy") && n.hierarchy > 62) {
    p.order.cohesion = clamp(p.order.cohesion - 0.12, 0, 100);
    p.order.unrest = Math.max(0, p.order.unrest - 0.4);
  }
  if (hasTrait(p, "serfdom") && n.serfdom) {
    p.order.cohesion = clamp(p.order.cohesion - 0.1, 0, 100);
    const commons = p.order.factions.find((f) => f.id === "commons");
    if (commons) commons.mood = clamp(commons.mood - 0.35, -100, 100);
  }
  if (hasTrait(p, "boyars")) {
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.power = clamp(nobles.power + 0.15, 0, 80);
  }
  if (hasTrait(p, "fragmentation")) {
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    const extra = Math.max(0, info.cities - 1 - Math.floor(info.roads / 3));
    if (nobles && extra > 0) nobles.power = clamp(nobles.power + extra * 0.2, 0, 82);
  }
  if (hasTrait(p, "primogeniture")) {
    n.succession -= 1;
    if (n.succession <= 0) {
      n.succession = 16;
      if (!n.heir) {
        p.order.legitimacy = clamp(p.order.legitimacy - 12, 0, 100);
        p.order.unrest = Math.min(100, p.order.unrest + 14);
        const nobles = p.order.factions.find((f) => f.id === "nobles");
        if (nobles) nobles.mood = clamp(nobles.mood - 12, -100, 100);
        notes.push("No heir was named. The lords open a succession crisis under primogeniture.");
      } else {
        n.heir = false;
        p.order.legitimacy = clamp(p.order.legitimacy + 2, 0, 100);
        notes.push("The named heir succeeds. The crisis is a funeral, not a war.");
      }
    }
  }
  if (hasTrait(p, "steppe")) {
    n.steppe -= 1;
    if (n.steppe <= 0) {
      n.steppe = 10;
      if (n.tribute) {
        n.tribute = false;
        notes.push("Tribute goes north. The grassland stays a bargain, not a raid.");
      } else {
        p.order.legitimacy = clamp(p.order.legitimacy - 6, 0, 100);
        p.order.unrest = Math.min(100, p.order.unrest + 8);
        p.gold = Math.max(0, p.gold - 20);
        notes.push("The steppe was not paid. Herds press the frontier and the court looks careless.");
      }
    }
  }
  return notes;
}

export function easeHierarchy(p: Player, dir: "ease" | "tighten"): string {
  if (!hasTrait(p, "hierarchy")) return "This realm is not ordered by varna.";
  if (dir === "ease") {
    p.nation.hierarchy = clamp(p.nation.hierarchy - 12, 15, 95);
    p.order.legitimacy = clamp(p.order.legitimacy - 4, 0, 100);
    const nobles = p.order.factions.find((f) => f.id === "nobles");
    if (nobles) nobles.mood = clamp(nobles.mood - 10, -100, 100);
    return "Rank is eased. Movement is a little freer. Those who held the upper ranks object.";
  }
  p.nation.hierarchy = clamp(p.nation.hierarchy + 10, 15, 95);
  p.order.unrest = Math.max(0, p.order.unrest - 4);
  return "Rank is enforced. The villages are quieter. Cohesion will pay for it.";
}

export function nameHeir(p: Player): string {
  if (!hasTrait(p, "primogeniture")) return "This crown is not inherited that way.";
  if (p.gold < 40) return "Naming an heir, and paying the lords to accept it, costs 40 gold.";
  p.gold -= 40;
  p.nation.heir = true;
  p.nation.succession = 16;
  return "An heir is named. Primogeniture will be a ceremony if you are still solvent when it comes due.";
}

export function paySteppe(p: Player): string {
  if (!hasTrait(p, "steppe")) return "No steppe sits on this frontier.";
  if (p.gold < 35) return "Tribute is 35 gold.";
  if (p.nation.tribute) return "Tribute is already set aside.";
  p.gold -= 35;
  p.nation.tribute = true;
  return "The tribute is set aside. It buys quiet, not friendship.";
}

export function setSerfdom(p: Player, on: boolean): string {
  if (!hasTrait(p, "serfdom")) return "Serfdom is not the law here.";
  if (p.nation.serfdom === on) return on ? "The villages are already bound." : "The villages are already free.";
  p.nation.serfdom = on;
  const nobles = p.order.factions.find((f) => f.id === "nobles");
  const commons = p.order.factions.find((f) => f.id === "commons");
  if (on) {
    if (nobles) nobles.mood = clamp(nobles.mood + 10, -100, 100);
    if (commons) commons.mood = clamp(commons.mood - 18, -100, 100);
    return "Serfdom is restored. The harvest thickens. The village remembers the order.";
  }
  if (nobles) nobles.mood = clamp(nobles.mood - 26, -100, 100);
  if (commons) commons.mood = clamp(commons.mood + 12, -100, 100);
  p.order.legitimacy = clamp(p.order.legitimacy - 6, 0, 100);
  return "Serfdom is lifted. Boyars lose the bound harvest. This is a real injury to their power.";
}

export function patronizeSecondRite(p: Player): string {
  if (p.stateFaith !== "hindu") return "That rite is not how this court is built.";
  if (p.gold < 35) return "Patronage costs 35 gold.";
  p.gold -= 35;
  p.nation.sectarian = clamp(p.nation.sectarian - 16, 0, 100);
  const clergy = p.order.factions.find((f) => f.id === "clergy");
  if (clergy) clergy.mood = clamp(clergy.mood - 8, -100, 100);
  return "A second rite is funded. Tension eases. The temple patrons who were already favored are not pleased.";
}

function moveShare(p: Player, from: string, to: string, amount: number) {
  const a = p.communities.find((c) => c.id === from);
  if (!a) return;
  const shift = Math.min(a.share, amount);
  a.share -= shift;
  let b = p.communities.find((c) => c.id === to);
  if (!b) {
    b = { id: to, share: 0 };
    p.communities.push(b);
  }
  b.share += shift;
}

export function freshNation(civId: string) {
  return {
    hierarchy: civId === "hindustan" ? 70 : 15,
    sectarian: civId === "hindustan" ? 22 : civId === "zhongyuan" ? 12 : 6,
    sickness: 0,
    heir: civId === "francia",
    succession: civId === "francia" ? 16 : 0,
    mandateAlarm: 0,
    serfdom: civId === "muscovy",
    steppe: civId === "zhongyuan" ? 8 : 0,
    tribute: false,
  };
}

/** @deprecated Paths live in faithpath.ts. This no longer jumps a folk rite to a finished church. */
export function adoptFaith(): string {
  return "Faith does not jump. Open the path and take the next stage.";
}

export function shapeChurch(p: Player) {
  const church = p.order.institutions.find((i) => i.id === "church");
  const uni = p.order.institutions.find((i) => i.id === "university");
  if (!church || !uni) return;
  if (isFolkFaith(p.stateFaith)) {
    church.founded = true;
    church.power = 14;
    church.independence = 72;
    church.health = 50;
    church.corruption = 6;
    church.attitude = 4;
    church.agenda = "pastoral";
  }
  if (p.stateFaith === "christian") {
    church.power = 22;
    church.independence = 48;
    church.health = 52;
    church.corruption = 8;
    church.attitude = 6;
    church.agenda = "pastoral";
  }
  if (p.stateFaith === "court-rite") {
    church.power = 26;
    church.independence = 28;
    church.health = 54;
    church.corruption = 10;
    church.attitude = 10;
    church.agenda = "pastoral";
  }
  if (p.stateFaith === "hindu") {
    church.power = 20;
    church.independence = 62;
    church.health = 55;
    church.corruption = 10;
    church.attitude = 8;
    church.agenda = "pastoral";
  }
  if (p.stateFaith === "catholic") {
    church.power = 34;
    church.independence = 58;
    church.health = 60;
    church.corruption = 14;
    church.attitude = 6;
    church.agenda = "austere";
  }
  if (p.stateFaith === "orthodox") {
    church.power = 30;
    church.independence = 22;
    church.health = 58;
    church.corruption = 12;
    church.attitude = 18;
    church.agenda = "pastoral";
  }
  if (p.stateFaith === "confucian") {
    church.founded = true;
    church.power = 18;
    church.independence = 15;
    church.health = 62;
    church.corruption = 8;
    church.attitude = 12;
    church.agenda = "austere";
    uni.founded = true;
    uni.agenda = "scholastic";
    uni.power = 28;
    uni.health = 55;
    uni.independence = 25;
  }
}
