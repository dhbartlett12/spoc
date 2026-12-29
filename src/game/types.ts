import type { AiState } from "./ai/types";
export type Era = "tribal" | "ancient" | "classical" | "medieval" | "renaissance" | "industrial" | "modern";
export type TelosId = "survival" | "glory-god" | "liberation" | "equality" | "excellence" | "empire" | "harmony";
export type StructureId = "chiefdom" | "monarchy" | "aristocracy" | "republic" | "theocracy" | "imperial" | "feudal" | "absolute" | "confederation" | "constitutional" | "dictatorship" | "nationalist" | "communist";
export type FaithGrade = "antithetical" | "hypocritical" | "orthodox" | "devout" | "reverent" | "zealous";
export type UniGrade = "academic" | "scholastic" | "politicized" | "radical" | "hotbed";
export type RevBelief = "nationalist" | "communist";
export type Tax = "tithe" | "assessment" | "levy";
export type Stance = "hard" | "sound" | "open";
export type ViceLaw = "suppress" | "tolerate" | "indulge";
export type Muster = "mass" | "elite";
export type FactionId = "nobles" | "clergy" | "merchants" | "commons";
export type CrisisKind = "regency" | "feudal" | "strike" | "embargo";
export type Ideology = "none" | "liberty" | "tradition" | "command";
export type Focus = "balance" | "food" | "prod" | "gold";
export type Personality = "mercantile" | "aggressive" | "pious" | "scholarly";
export type UnitClass = "civilian" | "melee" | "ranged" | "siege" | "mounted" | "naval";
export type Domain = "land" | "sea";

export type Mod =
  | { k: "happiness"; n: number }
  | { k: "culturePerCity"; n: number }
  | { k: "capitalCulture"; n: number }
  | { k: "capitalFood"; n: number }
  | { k: "capitalFaith"; n: number }
  | { k: "growthPct"; n: number }
  | { k: "prodPct"; n: number }
  | { k: "prodPerCity"; n: number }
  | { k: "milProdPct"; n: number }
  | { k: "garrisonStr"; n: number }
  | { k: "mintMaintFree" }
  | { k: "sciencePct"; n: number }
  | { k: "sciencePerCity"; n: number }
  | { k: "upkeepPct"; n: number }
  | { k: "combatFriend"; n: number }
  | { k: "combatBarb"; n: number }
  | { k: "meleePct"; n: number }
  | { k: "tradeGold"; n: number }
  | { k: "externalTradeGold"; n: number }
  | { k: "garrisonFree" }
  | { k: "settlerCostPct"; n: number }
  | { k: "borderPct"; n: number }
  | { k: "faithPerCity"; n: number }
  | { k: "marketHappiness"; n: number }
  | { k: "shrineFood"; n: number }
  | { k: "shrineFaith"; n: number }
  | { k: "libraryMaintFree" }
  | { k: "workerSpeedPct"; n: number }
  | { k: "tileFoodRes"; res: string[]; n: number }
  | { k: "tileProdImp"; imp: string; n: number }
  | { k: "tileCultureImp"; imp: string; n: number }
  | { k: "tileFoodImp"; imp: string; n: number }
  | { k: "tileCultureFeat"; feat: string; n: number }
  | { k: "tileFaithFeat"; feat: string; n: number }
  | { k: "tileGoldRiver"; n: number }
  | { k: "scienceIfTrade"; n: number }
  | { k: "freeWorker" }
  | { k: "freeSettler" }
  | { k: "inflDrift"; n: number }
  | { k: "tourismFlat"; n: number }
  | { k: "luxHappyBonus"; n: number }
  | { k: "coastalProd"; n: number }
  | { k: "coastalFood"; n: number }
  | { k: "coastalHappy"; n: number }
  | { k: "happySciencePct"; n: number }
  | { k: "postGold"; n: number };

export interface Yields {
  food: number;
  prod: number;
  gold: number;
  sci: number;
  cul: number;
  faith: number;
  tour: number;
}

export interface Tile {
  i: number;
  q: number;
  r: number;
  terrain: string;
  elev: "flat" | "hill" | "mountain";
  feature: string;
  resource: string | null;
  improvement: string | null;
  pillaged: boolean;
  road: boolean;
  riverEdges: number;
  /** Navigable river: a wide river tile that ships can travel. Absent on older saves until marked. */
  navRiver?: boolean;
  height: number;
  moist: number;
  temp: number;
  ownerId: string | null;
  cityId: string | null;
  natural: string | null;
  job: null | { kind: string; left: number; unitId: string };
}

export interface Unit {
  id: string;
  kind: string;
  ownerId: string;
  q: number;
  r: number;
  hp: number;
  moves: number;
  acted: boolean;
  fortify: number;
  sleep: boolean;
  promo: string[];
  embarked: boolean;
  marched: boolean;
  auto?: boolean;
  stuck?: number;
  gotoQ?: number;
  gotoR?: number;
  promoReady?: boolean;
  /** Combat experience points. */
  xp?: number;
  /** Promotion level (starts at 1; thresholds 10, 30, 60, 100, 150...). */
  level?: number;
  /** Remaining attacks this turn (2 for Logistics). */
  attacksLeft?: number;
}

export interface City {
  id: string;
  name: string;
  ownerId: string;
  founderId: string;
  q: number;
  r: number;
  pop: number;
  foodBox: number;
  prodBox: number;
  cultureBox: number;
  claims: number;
  queue: QueueItem[];
  buildings: string[];
  locks: number[];
  focus: Focus;
  /** Id of the AI player that paused this city's growth. Ignored for human cities or after the city changes owner. */
  avoidGrowth?: string;
  hp: number;
  founded: number;
  capital: boolean;
  originalCapital: boolean;
  occupied: number;
  attacked: number;
  worked: number[];
  riot: number;
  feudal: boolean;
  charter: "core" | "equal" | "autonomy" | "subject";
  strain: number;
}

export interface FactionState {
  id: FactionId;
  mood: number;
  power: number;
}

export interface Crisis {
  kind: CrisisKind;
  turns: number;
  faction: FactionId;
  text: string;
}

export type Agenda = "pastoral" | "austere" | "worldly" | "scholastic" | "civic" | "radical";

export interface Institution {
  id: "church" | "university" | "watch" | "press";
  founded: boolean;
  agenda: Agenda;
  power: number;
  independence: number;
  /** Loyalty to the regime. Tight control lowers it. */
  loyalty?: number;
  health: number;
  corruption: number;
  attitude: number;
  shock: number;
  /** A foreign state that has captured this body. Empty if it answers the realm. */
  patronId?: string;
}

export type RegimeId = "crown" | "revolution" | "junta" | "house" | "mitre" | "warlord" | "puppet";

export interface RegimeFace {
  name: string;
  blurb: string;
}

export interface RegimeState {
  id: RegimeId;
  name: string;
  generation: number;
  since: number;
  basis: string;
  by: string;
  resistance: number;
  resist: FactionId;
  notice: string;
  locked: string[];
  faces: Record<FactionId, RegimeFace>;
}

export interface OrderState {
  vice: ViceLaw;
  viceLock: number;
  muster: Muster;
  musterLock: number;
  /** Long-run, objective standing of the laws. Drives social health. */
  legitimacy: number;
  /** Short-run, perceived compliance. Drives unrest and revolt. */
  consent: number;
  lawAge: { tax: number; vice: number; stance: number; muster: number };
  proclaim: number;
  institutions: Institution[];
  cohesion: number;
  fertility: number;
  family: number;
  crime: number;
  trust: number;
  decadence: number;
  factions: FactionState[];
  unrest: number;
  peaceStreak: number;
  crisis: Crisis | null;
  regencies: number;
  feudal: boolean;
  highUnrest: number;
}

export interface QueueItem {
  kind: "unit" | "bldg" | "project";
  id: string;
}

export interface LuxDeal {
  otherId: string;
  res: string;
  turns: number;
  dir: "give" | "get";
}

export interface Player {
  id: string;
  civId: string;
  isHuman: boolean;
  goalStep?: number;
  ruinsFound?: number;
  ruinGoalPaid?: boolean;
  riverGoalPaid?: boolean;
  gold: number;
  culture: number;
  cultureBank: number;
  tourism: number;
  faith: number;
  pantheon: string | null;
  policies: string[];
  techs: string[];
  progress: Record<string, number>;
  research: string | null;
  storedScience: number;
  tax: Tax;
  stance: Stance;
  taxLock: number;
  stanceLock: number;
  debt: number;
  inflation: number;
  deficitStreak: number;
  austerity: number;
  reform: number;
  opinion: Record<string, number>;
  met: string[];
  warWith: string[];
  truceUntil: Record<string, number>;
  grantsOB: Record<string, number>;
  luxDeals: LuxDeal[];
  /** Golden Age progress, turns left, and number of Golden Ages so far. */
  goldenPoints?: number;
  goldenLeft?: number;
  goldenCount?: number;
  /** Debug only: fixes happiness at this value when set. */
  debugHappiness?: number | null;
  freePolicy: boolean;
  eliminated: boolean;
  vis: number[];
  capitalId: string | null;
  originalCapitalId: string | null;
  promptedFaith: boolean;
  warTurns: Record<string, number>;
  trespassTurn: Record<string, number>;
  order: OrderState;
  regime: RegimeState;
  nation: NationState;
  stateFaith: string;
  /** The folk rite this people began with. The path is read from here. */
  faithRoot: string;
  /** Elders, godi, or household priests. Decay here is what opens the next faith. */
  folk: FolkRite;
  /** "" | "reformation" | "indic-reform" | "settled" */
  faithCrisis: string;
  communities: FaithCommunity[];
  tribeId: string;
  stateName: string;
  nameHistory: { turn: number; name: string; why: string }[];
  craft: CraftState;
  /** The People as a meter, 0–100. Not a currency. Gold stays what you spend. */
  people: number;
  peopleMood: number;
  telos: TelosId;
  structure: StructureId;
  /** Turns of anarchy after a change of telos or structure. */
  anarchy: number;
  faithGrade: FaithGrade;
  uniGrade: UniGrade;
  /** What a revolutionary crowd believes. Decides a fallen liberal regime. */
  revBelief: RevBelief;
  schism: string;
  /** Layered AI state (save-safe, initialized on demand). */
  ai?: AiState;
}

export type CraftTarget = "church" | "university" | "press" | "nobles" | "agents" | "separatists" | "ideology";

export interface CraftHold {
  fromId: string;
  target: CraftTarget;
  strength: number;
}

export interface CraftState {
  holds: CraftHold[];
  watch: number;
  loyalty: number;
  pacts: string[];
}

export interface PendingJoin {
  id: string;
  cityId: string;
  fromId: string;
  fromName: string;
  distance: number;
  charter?: "equal" | "autonomy" | "subject";
  name?: "keep" | "merged" | "grand";
}

export interface FaithCommunity {
  id: string;
  share: number;
}

export interface NationState {
  hierarchy: number;
  sectarian: number;
  sickness: number;
  heir: boolean;
  succession: number;
  mandateAlarm: number;
  serfdom: boolean;
  steppe: number;
  tribute: boolean;
}

export interface Camp {
  id: string;
  q: number;
  r: number;
  spawn: number;
}

export interface Route {
  id: string;
  ownerId: string;
  fromId: string;
  toId: string;
  left: number;
  food: number;
  prod: number;
  baseGold: number;
  science: number;
  tourism: number;
  sea: boolean;
}

export interface Offer {
  id: string;
  fromId: string;
  toId: string;
  goldGive: number;
  goldAsk: number;
  luxGive: string | null;
  luxGet: string | null;
  peace: boolean;
  borders: boolean;
  text: string;
  expires: number;
}

export interface LogLine {
  turn: number;
  text: string;
  kind: "info" | "good" | "bad" | "war" | "gold";
  toast: boolean;
  id?: string;
}

export interface FolkRite {
  office: string;
  name: string;
  health: number;
  /** 0–100. The next organized faith stays shut until this crosses the threshold. */
  corruption: number;
  belief: number;
  /** Organized faith pressing in from neighbors. Empty if none. */
  pressure: string;
  omens: number;
  /** Turns of slower growth and science after propping the rite up. */
  propped: number;
  noted: boolean;
}

export interface Fx {
  q: number;
  r: number;
  text: string;
  color: string;
}

export interface Victory {
  kind: "domination" | "science" | "defeat" | "score";
  winnerId: string;
  text: string;
}

export interface Game {
  version: number;
  seed: number;
  turn: number;
  w: number;
  h: number;
  tiles: Tile[];
  units: Unit[];
  cities: City[];
  players: Player[];
  camps: Camp[];
  routes: Route[];
  offers: Offer[];
  log: LogLine[];
  wonders: Record<string, string>;
  rng: number;
  nextId: number;
  victory: Victory | null;
  humanId: string;
  fx: Fx[];
  pending: PendingJoin[];
  quests?: { id: string; kind: "camp"; q: number; r: number; reward: number; text: string; done: boolean }[];
  ruinPick?: { q: number; r: number; a: "gold" | "map" | "science" | "unit"; b: "gold" | "map" | "science" | "unit"; c?: "gold" | "map" | "science" | "unit" } | null;
  herdPick?: { city: string } | null;
  herdBusyUntil?: number;
  /** First-contact records. Each nation pair appears once. */
  contacts?: { key: string; a: string; b: string; turn: number }[];
  /** Pair keys whose first-contact prompt the player has already closed. */
  contactAck?: string[];
  demands?: { fromId: string; toId: string; gold: number; state: "open" | "paid" | "refused"; turn?: number }[];
  earlyRaid?: boolean;
  incomeNet?: number;
  incomeDelta?: number;
  /** Net gold shown on the chip after the last forecast. */
  chipNet?: number;
  combats?: number;
  /** Shared international religious bodies. Not owned by any one realm. */
  churches: WorldChurch[];
  index?: Map<number, Tile>;
}

export interface WorldChurch {
  id: "latin" | "orthodox" | "ulama" | "sangha" | "brahmin";
  name: string;
  rot: number;
  wealth: number;
  legitimacy: number;
  /** The shared rot has already opened a regional break. */
  wave: boolean;
  tick: number;
}

export interface Part {
  label: string;
  value: number;
}

export interface Ledger {
  science: number;
  culture: number;
  faith: number;
  tourism: number;
  legitimacy: number;
  cohesion: number;
  unrest: number;
  fertility: number;
  viceGold: number;
  cityGold: number;
  cityGoldTaxed: number;
  tradeGold: number;
  connGold: number;
  gross: number;
  taxedGross: number;
  afterInflation: number;
  unitUpkeep: number;
  bldgUpkeep: number;
  interest: number;
  roadUpkeep: number;
  courtUpkeep: number;
  churchDrain: number;
  viceDrain: number;
  craftDrain: number;
  rate: number;
  net: number;
  prodMod: number;
  growthNote: string;
  inflFactor: number;
  effects: string[];
}

/** Game object version. Bump only when the shape changes, and add a step in `migrateGame`. */
export const SAVE_VERSION = 2;
