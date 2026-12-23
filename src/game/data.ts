import type { Domain, Mod, Personality, UnitClass } from "./types";

/** Tunable balance. Entity stats live beside these knobs. */
export const RULES = {
  mapW: 144,
  mapH: 144,
  startGold: 55,
  baseOrder: 8,
  popUnhappy: 1,
  cityUnhappy: 3,
  capitalUnhappy: 1,
  luxHappy: 4,
  growthBase: 14,
  growthPer: 7,
  popEat: 2,
  popCap: 14,
  goldenAt: 10,
  goldenMod: 0.15,
  unhappyProd: 0.82,
  revoltAt: -10,
  revoltProd: 0.62,
  bond: 120,
  debtCap: 360,
  repay: 60,
  lockTurns: 4,
  pantheonFaith: 12,
  tradeRange: 10,
  seaRange: 16,
  tradeTurns: 22,
  settlerGap: 3,
  raidGold: 36,
  campGold: 28,
  campCulture: 8,
  spoilGold: 12,
  defaultStreak: 3,
  inflateCap: 75,
  healWild: 5,
  healOwn: 10,
  healCity: 16,
  healFort: 5,
  cityHp: 130,
  cityHeal: 12,
  policyCosts: [20, 36, 58, 86, 120, 160, 210],
  reformTurns: 2,
  reformHappy: -2,
  occupyTurns: 12,
  occupyHappy: -3,
  warWearEvery: 8,
};

export interface TerrainDef {
  id: string;
  name: string;
  food: number;
  prod: number;
  gold: number;
  water?: boolean;
  passLand?: boolean;
}

export const TERRAIN: Record<string, TerrainDef> = {
  grassland: { id: "grassland", name: "Grassland", food: 2, prod: 0, gold: 0, passLand: true },
  plains: { id: "plains", name: "Plains", food: 1, prod: 1, gold: 0, passLand: true },
  desert: { id: "desert", name: "Desert", food: 0, prod: 0, gold: 0, passLand: true },
  tundra: { id: "tundra", name: "Tundra", food: 1, prod: 0, gold: 0, passLand: true },
  snow: { id: "snow", name: "Snow", food: 0, prod: 0, gold: 0, passLand: true },
  coast: { id: "coast", name: "Coast", food: 1, prod: 0, gold: 1, water: true },
  ocean: { id: "ocean", name: "Ocean", food: 1, prod: 0, gold: 0, water: true },
  lake: { id: "lake", name: "Lake", food: 2, prod: 0, gold: 1, water: true },
};

export const FEATURES: Record<string, { name: string; food: number; prod: number; gold: number; rough?: boolean }> = {
  none: { name: "", food: 0, prod: 0, gold: 0 },
  forest: { name: "Forest", food: 0, prod: 1, gold: 0, rough: true },
  jungle: { name: "Jungle", food: 0, prod: 0, gold: 0, rough: true },
  marsh: { name: "Marsh", food: 0, prod: 0, gold: 0, rough: true },
  floodplains: { name: "Flood plains", food: 2, prod: 0, gold: 0 },
  oasis: { name: "Oasis", food: 2, prod: 0, gold: 1 },
  ice: { name: "Ice", food: 0, prod: 0, gold: 0 },
};

export interface ResDef {
  id: string;
  name: string;
  kind: "bonus" | "luxury" | "strategic";
  food: number;
  prod: number;
  gold: number;
  imp: string;
  terrains: string[];
  hill?: boolean;
  flat?: boolean;
  features?: string[];
}

export const RESOURCES: Record<string, ResDef> = {
  wheat: { id: "wheat", name: "Wheat", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "farm", terrains: ["grassland", "plains"], flat: true },
  cattle: { id: "cattle", name: "Cattle", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "pasture", terrains: ["grassland", "plains"] },
  deer: { id: "deer", name: "Deer", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "camp", terrains: ["grassland", "plains", "tundra"], features: ["forest", "none"] },
  fish: { id: "fish", name: "Fish", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "boats", terrains: ["coast"] },
  sheep: { id: "sheep", name: "Sheep", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "pasture", terrains: ["grassland", "plains", "tundra"], hill: true },
  stone: { id: "stone", name: "Stone", kind: "bonus", food: 0, prod: 1, gold: 0, imp: "quarry", terrains: ["grassland", "plains", "desert", "tundra"] },
  bananas: { id: "bananas", name: "Bananas", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "plantation", terrains: ["grassland", "plains"], features: ["jungle"] },
  gems: { id: "gems", name: "Gems", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "mine", terrains: ["grassland", "plains", "desert", "tundra"], hill: true },
  goldOre: { id: "goldOre", name: "Gold", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "mine", terrains: ["desert", "plains", "grassland"], hill: true },
  spices: { id: "spices", name: "Spices", kind: "luxury", food: 1, prod: 0, gold: 1, imp: "plantation", terrains: ["grassland", "plains"], features: ["jungle"] },
  silk: { id: "silk", name: "Silk", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"], features: ["forest"] },
  wine: { id: "wine", name: "Wine", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"] },
  ivory: { id: "ivory", name: "Ivory", kind: "luxury", food: 0, prod: 1, gold: 1, imp: "camp", terrains: ["plains", "grassland"], features: ["forest", "none"] },
  salt: { id: "salt", name: "Salt", kind: "luxury", food: 1, prod: 0, gold: 1, imp: "mine", terrains: ["desert", "plains"] },
  cotton: { id: "cotton", name: "Cotton", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "desert", "plains"] },
  dyes: { id: "dyes", name: "Dyes", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"], features: ["jungle", "forest"] },
  furs: { id: "furs", name: "Furs", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "camp", terrains: ["tundra", "plains"], features: ["forest", "none"] },
  marble: { id: "marble", name: "Marble", kind: "luxury", food: 0, prod: 1, gold: 1, imp: "quarry", terrains: ["grassland", "plains", "desert"] },
  incense: { id: "incense", name: "Incense", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["desert", "plains"] },
  horses: { id: "horses", name: "Horses", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "pasture", terrains: ["grassland", "plains"] },
  iron: { id: "iron", name: "Iron", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "mine", terrains: ["grassland", "plains", "desert", "tundra"], hill: true },
};

export interface ImpDef {
  id: string;
  name: string;
  tech: string;
  turns: number;
  food: number;
  prod: number;
  gold: number;
}

export const IMPROVEMENTS: Record<string, ImpDef> = {
  farm: { id: "farm", name: "Farm", tech: "agriculture", turns: 5, food: 1, prod: 0, gold: 0 },
  irrigation: { id: "irrigation", name: "Irrigation", tech: "agriculture", turns: 6, food: 1, prod: 0, gold: 0 },
  mine: { id: "mine", name: "Mine", tech: "mining", turns: 7, food: 0, prod: 2, gold: 0 },
  quarry: { id: "quarry", name: "Quarry", tech: "masonry", turns: 6, food: 0, prod: 1, gold: 0 },
  pasture: { id: "pasture", name: "Pasture", tech: "animalHusbandry", turns: 5, food: 1, prod: 0, gold: 0 },
  camp: { id: "camp", name: "Camp", tech: "trapping", turns: 4, food: 0, prod: 0, gold: 1 },
  plantation: { id: "plantation", name: "Plantation", tech: "calendar", turns: 6, food: 0, prod: 0, gold: 2 },
  boats: { id: "boats", name: "Fishing boats", tech: "sailing", turns: 4, food: 1, prod: 0, gold: 1 },
  post: { id: "post", name: "Trading post", tech: "currency", turns: 5, food: 0, prod: 0, gold: 1 },
  lumber: { id: "lumber", name: "Lumber camp", tech: "mining", turns: 6, food: 0, prod: 1, gold: 0 },
  fort: { id: "fort", name: "Fort", tech: "masonry", turns: 5, food: 0, prod: 0, gold: 0 },
  castle: { id: "castle", name: "Castle", tech: "feudalism", turns: 8, food: 0, prod: 0, gold: 0 },
  starfort: { id: "starfort", name: "Star fort", tech: "gunpowder", turns: 8, food: 0, prod: 0, gold: 0 },
  railroad: { id: "railroad", name: "Railroad", tech: "industry", turns: 4, food: 0, prod: 1, gold: 0 },
  canal: { id: "canal", name: "Canal", tech: "banking", turns: 10, food: 0, prod: 0, gold: 0 },
};

export interface TechDef {
  id: string;
  name: string;
  era: "tribal" | "ancient" | "classical" | "medieval" | "renaissance" | "industrial" | "modern" | "thesis";
  cost: number;
  prereqs: string[];
  blurb: string;
  row: number;
  col: number;
  extras: string[];
}

export const TECHS: TechDef[] = [
  { id: "agriculture", name: "Agriculture", era: "ancient", cost: 0, prereqs: [], blurb: "The first surplus. Farms and the granary.", row: 0, col: 0, extras: ["Farms"] },
  { id: "pottery", name: "Pottery", era: "ancient", cost: 28, prereqs: ["agriculture"], blurb: "Jars, shrines, and the first barter routes.", row: 1, col: 0, extras: ["Land trade routes"] },
  { id: "animalHusbandry", name: "Animal Husbandry", era: "ancient", cost: 32, prereqs: ["agriculture"], blurb: "Herds, horses, and pastures.", row: 1, col: 2, extras: ["Reveals Horses"] },
  { id: "archery", name: "Archery", era: "ancient", cost: 32, prereqs: ["agriculture"], blurb: "A shot from the second hex.", row: 1, col: 4, extras: [] },
  { id: "mining", name: "Mining", era: "ancient", cost: 32, prereqs: ["agriculture"], blurb: "Hills start paying in hammers.", row: 1, col: 5, extras: [] },
  { id: "sailing", name: "Sailing", era: "ancient", cost: 48, prereqs: ["pottery"], blurb: "Boats, galleys, and longer sea trade.", row: 2, col: 0, extras: ["Sea trade routes"] },
  { id: "calendar", name: "Calendar", era: "ancient", cost: 50, prereqs: ["pottery"], blurb: "Plantations and a reason to watch the sky.", row: 2, col: 1, extras: [] },
  { id: "trapping", name: "Trapping", era: "ancient", cost: 42, prereqs: ["animalHusbandry"], blurb: "Camps and trading posts on the rough edge.", row: 2, col: 2, extras: [] },
  { id: "wheel", name: "The Wheel", era: "ancient", cost: 48, prereqs: ["animalHusbandry"], blurb: "Roads, water wheels, and a faster muster.", row: 2, col: 3, extras: ["Roads", "+1 gold on land trade"] },
  { id: "masonry", name: "Masonry", era: "ancient", cost: 50, prereqs: ["mining"], blurb: "Walls, quarries, and stone that outlasts a king.", row: 2, col: 5, extras: [] },
  { id: "bronzeWorking", name: "Bronze Working", era: "ancient", cost: 62, prereqs: ["mining", "archery"], blurb: "Spears in a line, and iron in the hills.", row: 3, col: 4, extras: ["Reveals Iron"] },
  { id: "writing", name: "Writing", era: "ancient", cost: 72, prereqs: ["pottery", "calendar"], blurb: "Libraries. The record becomes a weapon.", row: 3, col: 1, extras: [] },
  { id: "horsebackRiding", name: "Horseback Riding", era: "classical", cost: 115, prereqs: ["wheel", "trapping"], blurb: "Horsemen. Distance stops being a defense.", row: 3, col: 3, extras: [] },
  { id: "mathematics", name: "Mathematics", era: "classical", cost: 120, prereqs: ["wheel", "masonry"], blurb: "Catapults and the hanging gardens' geometry.", row: 3, col: 5, extras: [] },
  { id: "philosophy", name: "Philosophy", era: "classical", cost: 130, prereqs: ["writing"], blurb: "Temples, the Oracle, and a second look at the law.", row: 4, col: 1, extras: [] },
  { id: "currency", name: "Currency", era: "classical", cost: 128, prereqs: ["writing", "mathematics"], blurb: "Markets, a mint, and the right to borrow.", row: 4, col: 2, extras: ["Public bonds"] },
  { id: "ironWorking", name: "Iron Working", era: "classical", cost: 125, prereqs: ["bronzeWorking"], blurb: "Swords. The line gets shorter and meaner.", row: 4, col: 4, extras: [] },
  { id: "construction", name: "Construction", era: "classical", cost: 140, prereqs: ["masonry", "mathematics"], blurb: "Colosseums and mills. Order you can sit in.", row: 4, col: 5, extras: ["Lumber mills"] },
  { id: "engineering", name: "Engineering", era: "classical", cost: 145, prereqs: ["mathematics"], blurb: "Aqueducts and forts.", row: 4, col: 3, extras: ["Forts"] },
  { id: "drama", name: "Drama", era: "classical", cost: 155, prereqs: ["philosophy"], blurb: "Amphitheaters. Strangers start to know your songs.", row: 5, col: 1, extras: ["Tourism"] },
  { id: "optics", name: "Optics", era: "classical", cost: 148, prereqs: ["sailing", "mathematics"], blurb: "Lighthouses, and the nerve to embark.", row: 5, col: 0, extras: ["Embarkation"] },
  { id: "metalCasting", name: "Metal Casting", era: "classical", cost: 160, prereqs: ["ironWorking", "engineering"], blurb: "Forges and workshops.", row: 5, col: 4, extras: [] },
  { id: "feudalism", name: "Feudalism", era: "medieval", cost: 190, prereqs: ["metalCasting", "construction"], blurb: "Lords, oaths, and a knight who is also a landlord.", row: 7, col: 2, extras: ["Knights", "Feudal monarchy"] },
  { id: "theology", name: "Theology", era: "medieval", cost: 185, prereqs: ["philosophy", "drama"], blurb: "Schools argue the faith in public. Universities thicken.", row: 7, col: 0, extras: ["Theocracy"] },
  { id: "chivalry", name: "Chivalry", era: "medieval", cost: 200, prereqs: ["feudalism", "horsebackRiding"], blurb: "A mounted code. Glory becomes a purpose a court can name.", row: 8, col: 3, extras: [] },
  { id: "guilds", name: "Guilds", era: "medieval", cost: 195, prereqs: ["currency", "feudalism"], blurb: "Towns bargain. A confederation of cities becomes thinkable.", row: 8, col: 1, extras: ["Confederation"] },
  { id: "printing", name: "Printing", era: "renaissance", cost: 240, prereqs: ["theology", "guilds"], blurb: "A press. Reform and rumor travel faster than a bishop.", row: 9, col: 0, extras: ["The press"] },
  { id: "gunpowder", name: "Gunpowder", era: "renaissance", cost: 250, prereqs: ["chivalry", "metalCasting"], blurb: "Muskets and cannon. Walls stop being the whole argument.", row: 9, col: 3, extras: ["Musketeers", "Cannon"] },
  { id: "banking", name: "Banking", era: "renaissance", cost: 245, prereqs: ["guilds", "printing"], blurb: "Credit across reigns. Absolute courts borrow, and so do republics.", row: 10, col: 1, extras: ["Absolute monarchy", "Constitutional monarchy"] },
  { id: "steam", name: "Steam", era: "industrial", cost: 300, prereqs: ["banking", "gunpowder"], blurb: "Mills leave the river. The People leave the village.", row: 11, col: 2, extras: ["Factories"] },
  { id: "industry", name: "Industry", era: "industrial", cost: 320, prereqs: ["steam"], blurb: "Rifles, rails, and a revolutionary habit in the new towns.", row: 12, col: 2, extras: ["Riflemen", "Industrial revolutionaries"] },
  { id: "electricity", name: "Electricity", era: "modern", cost: 360, prereqs: ["industry"], blurb: "Light, wire, and a state that can watch at night.", row: 13, col: 1, extras: ["Dictatorship"] },
  { id: "massMedia", name: "Mass media", era: "modern", cost: 370, prereqs: ["electricity", "printing"], blurb: "Radio and the daily sheet. Ideologies speak to the whole People.", row: 14, col: 2, extras: ["Mass media", "Modern ideologies"] },
  { id: "continuityThesis", name: "The Continuity Thesis", era: "thesis", cost: 520, prereqs: ["massMedia"], blurb: "A theory of the state that can be built in stone and gearwork. Unlocks the Continuity Engine.", row: 15, col: 2, extras: ["Continuity Engine"] },
];

export const TECH_BY: Record<string, TechDef> = Object.fromEntries(TECHS.map((t) => [t.id, t]));

export interface UnitDef {
  id: string;
  name: string;
  domain: Domain;
  cls: UnitClass;
  moves: number;
  str: number;
  ranged: number;
  range: number;
  cost: number;
  maint: number;
  sight: number;
  tech: string | null;
  need?: "horses" | "iron";
  notes: string;
  build: boolean;
}

export const UNITS: Record<string, UnitDef> = {
  settler: { id: "settler", name: "Settler", domain: "land", cls: "civilian", moves: 2, str: 0, ranged: 0, range: 0, cost: 78, maint: 0, sight: 2, tech: "agriculture", notes: "Founds a city. Consumes itself. Costs a citizen to train.", build: true },
  worker: { id: "worker", name: "Worker", domain: "land", cls: "civilian", moves: 2, str: 0, ranged: 0, range: 0, cost: 30, maint: 1, sight: 2, tech: "agriculture", notes: "Farms, mines, roads, forts. Costs 30 gold and 1 gold a turn.", build: true },
  scout: { id: "scout", name: "Scout", domain: "land", cls: "melee", moves: 3, str: 5, ranged: 0, range: 0, cost: 28, maint: 0, sight: 3, tech: "agriculture", notes: "Ignores rough terrain. Sees far.", build: true },
  warrior: { id: "warrior", name: "Warrior", domain: "land", cls: "melee", moves: 2, str: 8, ranged: 0, range: 0, cost: 40, maint: 1, sight: 2, tech: "agriculture", notes: "The first line. Cheap, and it stays expensive to replace.", build: true },
  archer: { id: "archer", name: "Archer", domain: "land", cls: "ranged", moves: 2, str: 5, ranged: 7, range: 2, cost: 46, maint: 1, sight: 2, tech: "archery", notes: "Strikes at two hexes. Weak if caught.", build: true },
  spearman: { id: "spearman", name: "Spearman", domain: "land", cls: "melee", moves: 2, str: 11, ranged: 0, range: 0, cost: 56, maint: 1, sight: 2, tech: "bronzeWorking", notes: "Stronger against mounted units.", build: true },
  galley: { id: "galley", name: "Galley", domain: "sea", cls: "naval", moves: 3, str: 8, ranged: 0, range: 0, cost: 52, maint: 1, sight: 2, tech: "sailing", notes: "Coast and ocean. Can enter a coastal city.", build: true },
  horseman: { id: "horseman", name: "Horseman", domain: "land", cls: "mounted", moves: 4, str: 12, ranged: 0, range: 0, cost: 78, maint: 2, sight: 2, tech: "horsebackRiding", need: "horses", notes: "Needs horses. Punishes open ground and soft flanks.", build: true },
  swordsman: { id: "swordsman", name: "Swordsman", domain: "land", cls: "melee", moves: 2, str: 15, ranged: 0, range: 0, cost: 82, maint: 2, sight: 2, tech: "ironWorking", need: "iron", notes: "Needs iron. The honest way through a wall.", build: true },
  catapult: { id: "catapult", name: "Catapult", domain: "land", cls: "siege", moves: 2, str: 4, ranged: 12, range: 2, cost: 85, maint: 2, sight: 2, tech: "mathematics", notes: "Bonus against cities. Helpless in a melee.", build: true },
  knight: { id: "knight", name: "Knight", domain: "land", cls: "mounted", moves: 3, str: 18, ranged: 0, range: 0, cost: 110, maint: 3, sight: 2, tech: "feudalism", need: "horses", notes: "A medieval charge. Needs horses. Costly to keep.", build: true },
  musketeer: { id: "musketeer", name: "Musketeer", domain: "land", cls: "ranged", moves: 2, str: 14, ranged: 18, range: 2, cost: 120, maint: 3, sight: 2, tech: "gunpowder", notes: "Shot from the second hex. The old armor is a liability.", build: true },
  cannon: { id: "cannon", name: "Cannon", domain: "land", cls: "siege", moves: 2, str: 8, ranged: 22, range: 2, cost: 140, maint: 3, sight: 2, tech: "gunpowder", notes: "Breaks walls. Slow, and poor in a melee.", build: true },
  rifleman: { id: "rifleman", name: "Rifleman", domain: "land", cls: "ranged", moves: 2, str: 20, ranged: 24, range: 2, cost: 160, maint: 4, sight: 2, tech: "industry", notes: "The industrial line. Draws a levy the village feels.", build: true },
  infantry: { id: "infantry", name: "Infantry", domain: "land", cls: "melee", moves: 2, str: 28, ranged: 0, range: 0, cost: 190, maint: 4, sight: 2, tech: "massMedia", notes: "A modern cohort. The host is now a national institution.", build: true },
  brute: { id: "brute", name: "Brigand", domain: "land", cls: "melee", moves: 2, str: 7, ranged: 0, range: 0, cost: 0, maint: 0, sight: 2, tech: null, notes: "No flag. A debt the roads pay.", build: false },
};

export interface BldgDef {
  id: string;
  name: string;
  cost: number;
  maint: number;
  tech: string;
  wonder?: boolean;
  project?: boolean;
  food?: number;
  prod?: number;
  gold?: number;
  goldPct?: number;
  sci?: number;
  sciPer2?: number;
  cul?: number;
  faith?: number;
  tour?: number;
  happy?: number;
  prodPct?: number;
  cityStr?: number;
  tradeSlot?: boolean;
  inflDrift?: number;
  seaFood?: number;
  growthKeep?: number;
  milProd?: number;
  river?: boolean;
  coast?: boolean;
  resFood?: string[];
  note: string;
  onComplete?: "worker" | "freeTech" | "freePolicy" | "engine";
  mods?: Mod[];
}

export const BUILDINGS: BldgDef[] = [
  { id: "monument", name: "Monument", cost: 42, maint: 0, tech: "pottery", cul: 2, note: "+2 culture. Borders and policies both eat this." },
  { id: "granary", name: "Granary", cost: 40, maint: 1, tech: "agriculture", food: 2, resFood: ["wheat", "deer", "bananas"], note: "+2 food, famine protection. Upkeep 1 gold." },
  { id: "shrine", name: "Shrine", cost: 30, maint: 1, tech: "pottery", faith: 1, note: "+faith health, vice -1. Upkeep 1 gold." },
  { id: "library", name: "Library", cost: 90, maint: 2, tech: "writing", sci: 2, note: "+2 science. Upkeep 2 gold." },
  { id: "barracks", name: "Barracks", cost: 60, maint: 2, tech: "bronzeWorking", milProd: 0.15, note: "New units +15 experience. Army loyalty +1. Upkeep 2 gold." },
  { id: "walls", name: "Walls", cost: 80, maint: 2, tech: "masonry", cityStr: 8, note: "City defense +100%. Upkeep 2 gold." },
  { id: "watermill", name: "Water mill", cost: 58, maint: 0, tech: "wheel", food: 1, prod: 1, river: true, note: "+1 food and production. Requires a river." },
  { id: "market", name: "Market", cost: 80, maint: 1, tech: "currency", gold: 2, goldPct: 0.25, tradeSlot: true, note: "+25% gold. Merchants loyalty +1. Upkeep 1 gold." },
  { id: "mint", name: "Mint", cost: 90, maint: 1, tech: "currency", gold: 2, inflDrift: -0.22, note: "+2 gold. Slows inflation. Institutions are a kind of money." },
  { id: "temple", name: "Temple", cost: 80, maint: 2, tech: "philosophy", faith: 2, cul: 1, note: "Vice -2, mood +1. Upkeep 2 gold." },
  { id: "castle", name: "Castle", cost: 160, maint: 4, tech: "feudalism", cityStr: 12, note: "Zone of control 2. Defense +100%. Holds 2 units. Upkeep 4 gold." },
  { id: "starfort", name: "Star fort", cost: 220, maint: 6, tech: "gunpowder", cityStr: 14, note: "Zone of control 2. +50% against artillery. Upkeep 6 gold." },
  { id: "cathedral", name: "Cathedral", cost: 180, maint: 3, tech: "theology", faith: 3, note: "Vice -3, faith health up, pilgrims bring gold. Upkeep 3." },
  { id: "university", name: "University", cost: 200, maint: 3, tech: "theology", sci: 3, note: "+50% science. Upkeep 3 gold." },
  { id: "bank", name: "Bank", cost: 200, maint: 2, tech: "banking", goldPct: 0.25, note: "+25% gold. Merchants grow, and so can corruption. Upkeep 2." },
  { id: "printing", name: "Printing house", cost: 150, maint: 2, tech: "printing", cul: 2, note: "+culture, faster spread of ideas. Upkeep 2." },
  { id: "factoryb", name: "Factory", cost: 300, maint: 4, tech: "industry", prodPct: 0.5, note: "+50% production. Vitality up, mood -1, revolutionaries up. Upkeep 4." },
  { id: "hospital", name: "Hospital", cost: 300, maint: 4, tech: "electricity", food: 1, note: "Vitality rises. Upkeep 4 gold." },
  { id: "amphitheater", name: "Amphitheater", cost: 100, maint: 1, tech: "drama", cul: 3, tour: 3, note: "+3 culture, +3 tourism." },
  { id: "colosseum", name: "Colosseum", cost: 100, maint: 1, tech: "construction", happy: 2, note: "Blood sport. Commons cheer and crime eases. Family life and elite restraint both slip." },
  { id: "lighthouse", name: "Lighthouse", cost: 78, maint: 1, tech: "optics", coast: true, seaFood: 1, note: "+1 food on worked water tiles. Coastal cities only." },
  { id: "forge", name: "Forge", cost: 110, maint: 1, tech: "metalCasting", prodPct: 0.15, note: "+15% production." },
  { id: "aqueduct", name: "Aqueduct", cost: 110, maint: 1, tech: "engineering", growthKeep: 0.4, note: "Keeps 40% of the food bin when the city grows." },
  { id: "workshop", name: "Workshop", cost: 120, maint: 1, tech: "metalCasting", prod: 3, note: "+3 production." },
];

export const WONDERS: BldgDef[] = [
  { id: "pyramids", name: "Pyramids", cost: 175, maint: 0, tech: "masonry", wonder: true, cul: 1, onComplete: "worker", mods: [{ k: "workerSpeedPct", n: 0.25 }], note: "A free worker and +25% improvement speed. +1 culture." },
  { id: "stonehenge", name: "Stonehenge", cost: 180, maint: 0, tech: "calendar", wonder: true, faith: 4, cul: 1, note: "+4 faith, +1 culture. A fast pantheon, then a temple problem." },
  { id: "greatLibrary", name: "Great Library", cost: 210, maint: 0, tech: "writing", wonder: true, sci: 3, onComplete: "freeTech", note: "+3 science and the technology you are researching, free." },
  { id: "oracle", name: "Oracle", cost: 220, maint: 0, tech: "philosophy", wonder: true, faith: 2, cul: 2, onComplete: "freePolicy", note: "A free social policy. +2 faith, +2 culture." },
  { id: "hangingGardens", name: "Hanging Gardens", cost: 230, maint: 0, tech: "mathematics", wonder: true, food: 4, happy: 1, note: "+4 food. A wonder of plenty, which is also how decadence starts." },
  { id: "colossus", name: "Colossus", cost: 230, maint: 0, tech: "currency", wonder: true, gold: 5, tradeSlot: true, coast: true, note: "+5 gold and a trade slot. Must stand on the coast." },
];

export const PROJECTS: BldgDef[] = [
  { id: "factory", name: "Factory", cost: 180, maint: 2, tech: "steam", prod: 4, note: "+4 production. The town fills with people who did not grow the food." },
  { id: "continuityEngine", name: "Continuity Engine", cost: 480, maint: 0, tech: "continuityThesis", project: true, onComplete: "engine", note: "Capital only. Completing it wins a science victory, and only in the modern age." },
];

export const BLDG_BY: Record<string, BldgDef> = Object.fromEntries(
  [...BUILDINGS, ...WONDERS, ...PROJECTS].map((b) => [b.id, b]),
);

export interface PolicyDef {
  id: string;
  tree: string;
  name: string;
  opener?: boolean;
  finisher?: boolean;
  blurb: string;
  mods: Mod[];
}

export interface TreeDef {
  id: string;
  name: string;
  blurb: string;
}

export const TREES: TreeDef[] = [
  { id: "liberty", name: "Liberty", blurb: "Secular and open. Science and trade run hot. Births, cohesion, and crisis rallies run cold. No creed is the right one." },
  { id: "tradition", name: "Tradition", blurb: "Household and altar. Fertility and cohesion last. Innovation slows, and merchants chafe. It can still rot into clerical comfort." },
  { id: "command", name: "Command", blurb: "The writ is a weapon. Crime falls and armies form. Trust thins, and the commons remember. A second coup ends you." },
];

export const POLICIES: PolicyDef[] = [
  { id: "liberty", tree: "liberty", name: "Open square", opener: true, blurb: "Personal freedom is the public creed. +8% science, +1 gold on trade routes, +1 culture per city. Over time: weaker births, thinner cohesion, a people who will not be censored.", mods: [{ k: "sciencePct", n: 0.08 }, { k: "tradeGold", n: 1 }, { k: "culturePerCity", n: 1 }] },
  { id: "libInquiry", tree: "liberty", name: "Inquiry", blurb: "+6% science. The schools answer to argument, not to the altar.", mods: [{ k: "sciencePct", n: 0.06 }] },
  { id: "libCharter", tree: "liberty", name: "Merchants' charter", blurb: "Workers 25% faster and a free worker. Merchants gain a permanent friend.", mods: [{ k: "workerSpeedPct", n: 0.25 }, { k: "freeWorker" }] },
  { id: "libPrivate", tree: "liberty", name: "Private life", blurb: "Settlers cost less and each city works a little harder. Suppressing vice will cost more legitimacy than this creed can afford.", mods: [{ k: "settlerCostPct", n: -0.25 }, { k: "prodPerCity", n: 1 }] },
  { id: "libFinish", tree: "liberty", name: "The open record", finisher: true, blurb: "Granted with the opener and any two tenets. Further science, and a lasting drag on the birth rate.", mods: [{ k: "sciencePct", n: 0.05 }, { k: "growthPct", n: -0.06 }] },
  { id: "tradition", tree: "tradition", name: "Hearth law", opener: true, blurb: "The household is the polity. +8% growth, +1 faith in the capital and in every city. Clergy gain power. Merchants are second.", mods: [{ k: "growthPct", n: 0.08 }, { k: "capitalFaith", n: 1 }, { k: "faithPerCity", n: 1 }] },
  { id: "tradHouse", tree: "tradition", name: "Fruitful households", blurb: "+3 food in the capital and another +8% growth. Families hold. The street fills.", mods: [{ k: "capitalFood", n: 3 }, { k: "growthPct", n: 0.08 }] },
  { id: "tradCensure", tree: "tradition", name: "Censure", blurb: "Borders grow faster and the capital keeps the culture. Suppressing vice angers fewer people. Indulging it angers the altar.", mods: [{ k: "borderPct", n: 0.3 }, { k: "capitalCulture", n: 2 }] },
  { id: "tradParish", tree: "tradition", name: "Parish", blurb: "Shrines give more faith. A free worker comes from the parish rolls.", mods: [{ k: "shrineFaith", n: 1 }, { k: "freeWorker" }] },
  { id: "tradFinish", tree: "tradition", name: "Enduring people", finisher: true, blurb: "Granted with the opener and any two tenets. Growth holds. Science pays a toll.", mods: [{ k: "growthPct", n: 0.1 }, { k: "sciencePct", n: -0.06 }] },
  { id: "command", tree: "command", name: "The writ", opener: true, blurb: "Order is a command, not a mood. +10% military production and +25% against brigands. The commons feel the hand.", mods: [{ k: "milProdPct", n: 0.1 }, { k: "combatBarb", n: 0.25 }] },
  { id: "comWatch", tree: "command", name: "Watch", blurb: "Garrisons cost nothing and cities with a garrison are harder. Crime will fall. Trust will too.", mods: [{ k: "garrisonFree" }, { k: "garrisonStr", n: 4 }] },
  { id: "comMuster", tree: "command", name: "Muster", blurb: "+15% strength beside a friend, and another +10% military production.", mods: [{ k: "combatFriend", n: 0.15 }, { k: "milProdPct", n: 0.1 }] },
  { id: "comPay", tree: "command", name: "Professional pay", blurb: "Unit upkeep −25%. A standing army that does not have to love you.", mods: [{ k: "upkeepPct", n: -0.25 }] },
  { id: "comFinish", tree: "command", name: "The standard", finisher: true, blurb: "Granted with the opener and any two tenets. +10% melee strength. Rally harder. Rot faster if the wars ever stop.", mods: [{ k: "meleePct", n: 0.1 }] },
];

export const POLICY_BY: Record<string, PolicyDef> = Object.fromEntries(POLICIES.map((p) => [p.id, p]));

export interface PantheonDef {
  id: string;
  name: string;
  blurb: string;
  mods: Mod[];
}

export const PANTHEONS: PantheonDef[] = [
  { id: "sunFestival", name: "Sun Festival", blurb: "+1 food from Wheat and Bananas.", mods: [{ k: "tileFoodRes", res: ["wheat", "bananas"], n: 1 }] },
  { id: "godOfCraft", name: "God of Craft", blurb: "+1 production from Mines.", mods: [{ k: "tileProdImp", imp: "mine", n: 1 }] },
  { id: "huntress", name: "The Huntress", blurb: "+1 food from Camps.", mods: [{ k: "tileFoodImp", imp: "camp", n: 1 }] },
  { id: "openSky", name: "Open Sky", blurb: "+1 culture from Pastures.", mods: [{ k: "tileCultureImp", imp: "pasture", n: 1 }] },
  { id: "sacredPath", name: "Sacred Path", blurb: "+1 culture from Forest and Jungle.", mods: [{ k: "tileCultureFeat", feat: "forest", n: 1 }, { k: "tileCultureFeat", feat: "jungle", n: 1 }] },
  { id: "oralTradition", name: "Oral Tradition", blurb: "+1 culture from Plantations.", mods: [{ k: "tileCultureImp", imp: "plantation", n: 1 }] },
  { id: "messenger", name: "Messenger", blurb: "+2 science in each city that has a trade route.", mods: [{ k: "scienceIfTrade", n: 2 }] },
  { id: "hearth", name: "Hearth", blurb: "+1 faith in the capital. Shrines give +1 faith and +1 food.", mods: [{ k: "capitalFaith", n: 1 }, { k: "shrineFaith", n: 1 }, { k: "shrineFood", n: 1 }] },
  { id: "riverRites", name: "River Rites", blurb: "+1 gold on river tiles.", mods: [{ k: "tileGoldRiver", n: 1 }] },
];

export interface TraitDef {
  id: string;
  name: string;
  text: string;
}

export interface CivDef {
  id: string;
  name: string;
  leader: string;
  color: string;
  color2: string;
  blurb: string;
  ua: string;
  personality: Personality;
  mods: Mod[];
  cities: string[];
  play: string;
  /** Geographic start preference. Not a people. A landscape. */
  bias: "river" | "plains" | "forest" | "inland";
  traits: TraitDef[];
}

export const CIVS: CivDef[] = [
  {
    id: "hindustan",
    name: "Hindustan",
    leader: "Samrat of the Middle Country",
    color: "#b45309",
    color2: "#f6d48a",
    blurb: "A dense river civilization. Rank holds the villages together and keeps people in their place.",
    ua: "Hierarchy, family honor, many rites, and cities that sicken when they grow faster than the drains.",
    personality: "pious",
    mods: [{ k: "faithPerCity", n: 1 }],
    bias: "river",
    traits: [
      { id: "hierarchy", name: "Varna order", text: "A legal hierarchy. High rank steadies unrest and slows settlers, science, and cohesion. Easing it angers those who hold rank." },
      { id: "izzat", name: "Family honor", text: "Public scandal — open vice, unrest, decadence — cuts family stability and legitimacy harder than it would elsewhere." },
      { id: "pluralism", name: "Many rites", text: "Shrines are plentiful and sectarian tension rises if one rite is privileged. Patronizing a second rite costs gold and the first clergy's patience." },
      { id: "sanitation", name: "The wards", text: "Population itself is a health problem. Aqueducts and granaries are sanitation, not luxuries. Sickness steals growth." },
    ],
    cities: ["Pataliputra", "Kashi", "Ujjain", "Mathura", "Rajagriha", "Vidisha", "Kannauj", "Tamralipti", "Pratishthana", "Sanchi"],
    play: "Grow carefully. Rank is stable until it is a cage. Do not pretend one shrine speaks for every street.",
  },
  {
    id: "francia",
    name: "The Frankish Crown",
    leader: "The King at Paris",
    color: "#1d4e89",
    color2: "#d6c4a1",
    blurb: "A feudal crown in a forest of lords, with an altar that believes it outranks the palace.",
    ua: "Fragmented lords, church against crown, and a succession that arrives whether the heir is named or not.",
    personality: "mercantile",
    mods: [],
    bias: "forest",
    traits: [
      { id: "fragmentation", name: "Feudal fragmentation", text: "Cities beyond the capital work worse until roads and a real center exist. Extra cities feed noble power." },
      { id: "churchCrown", name: "Altar and palace", text: "A levy or a Command creed offends the church. Tithe and Tradition please it. A proud, corrupt church can schism." },
      { id: "primogeniture", name: "Primogeniture", text: "The crown is inherited, not elected. Name an heir or the lords will hold a crisis on their own calendar." },
    ],
    cities: ["Paris", "Orleans", "Reims", "Tours", "Lyon", "Toulouse", "Rouen", "Bordeaux", "Amiens", "Poitiers"],
    play: "Name the heir. Do not pick a fight with the altar and the dukes in the same decade.",
  },
  {
    id: "zhongyuan",
    name: "Zhongyuan",
    leader: "The Court at Luoyang",
    color: "#9f1239",
    color2: "#f3e6b8",
    blurb: "An agrarian empire of rivers and registers. The court rules by examination, and the steppe does not care.",
    ua: "The mandate, a scholar-official elite, and tribute or raid from the grassland frontier.",
    personality: "scholarly",
    mods: [],
    bias: "plains",
    traits: [
      { id: "mandate", name: "Mandate of Heaven", text: "If legitimacy stays low, the mandate is judged failed. The dynasty renews in scandal: unrest, a thinner treasury, decadence cut down." },
      { id: "exams", name: "Examination elite", text: "Libraries are powerful and politically expensive. Each one adds science and subtracts military production. Scholars are not a barracks." },
      { id: "steppe", name: "Steppe pressure", text: "On a timer, the grassland asks for tribute. Pay, or lose legitimacy and quiet on the frontier." },
    ],
    cities: ["Luoyang", "Chang'an", "Kaifeng", "Chengdu", "Yangzhou", "Taiyuan", "Xiangyang", "Jingzhou", "Hangzhou", "Ye"],
    play: "Keep the mandate readable. Fund the examinations. Budget for the steppe before it invoices you.",
  },
  {
    id: "muscovy",
    name: "Muscovy",
    leader: "The Grand Prince",
    color: "#3f6212",
    color2: "#e7e5e4",
    blurb: "A forest principality stretched over cold distance. The prince, the boyars, and the bound village are three governments.",
    ua: "Serfdom, boyar power, and frontiers that feed you only when someone stands on them.",
    personality: "aggressive",
    mods: [],
    bias: "inland",
    traits: [
      { id: "serfdom", name: "Serfdom", text: "Bound labor raises food and production and the cost of settlers. It caps the commons and drains cohesion. Freeing them enrages the boyars." },
      { id: "boyars", name: "Boyars", text: "The nobility is the other court. A tithe or a mass levy spends extra legitimacy. They are strong even when loyal." },
      { id: "frontier", name: "The long frontier", text: "Cities far from the capital yield extra food if garrisoned and lose it if empty. Distance is arable and dangerous." },
    ],
    cities: ["Moscow", "Vladimir", "Novgorod", "Tver", "Yaroslavl", "Smolensk", "Ryazan", "Suzdal", "Vologda", "Nizhny"],
    play: "Serfdom is a harvest and a grudge. Garrison the far towns or they do not pay.",
  },
];

export const CIV_BY: Record<string, CivDef> = Object.fromEntries(CIVS.map((c) => [c.id, c]));

export const NATURALS: Record<string, { name: string; note: string; food: number; prod: number; gold: number; cul: number; faith: number; happy: number }> = {
  oldgrove: { name: "The Old Grove", note: "Worked: +1 food, +1 production, +2 culture. Owned: cohesion steadies.", food: 1, prod: 1, gold: 0, cul: 2, faith: 0, happy: 1 },
  quietwell: { name: "The Quiet Well", note: "Worked: +2 food, +2 faith. Owned: cohesion steadies.", food: 2, prod: 0, gold: 0, cul: 0, faith: 2, happy: 1 },
};

export const TAXES: { id: "tithe" | "assessment" | "levy"; name: string; line: string }[] = [
  { id: "tithe", name: "Tithe", line: "City gold −30%. Growth +10%. The commons prefer it. Merchants add +1 gold to each trade route." },
  { id: "assessment", name: "Assessment", line: "The baseline. No one is grateful. No one is in the street." },
  { id: "levy", name: "Levy", line: "City gold +40%. Growth −25%. The commons resent a peacetime levy. Military production +15%. Each trade route loses 1 gold." },
];

export const STANCES: { id: "hard" | "sound" | "open"; name: string; line: string }[] = [
  { id: "hard", name: "Hard coin", line: "Inflation falls. Unit upkeep −15%. Production −10%. Trade gold +20%. Borrowing is cheaper and rarer in spirit." },
  { id: "sound", name: "Sound standard", line: "Inflation drifts toward 6%. No other gift, no other bill." },
  { id: "open", name: "Open mint", line: "Production +15% and growth +10% while inflation is under 35. Inflation rises fast. Trade and pay rot with prices. Purchases are 10% cheaper." },
];

export function policyCost(index: number): number {
  const t = RULES.policyCosts;
  if (index < t.length) return t[index];
  return t[t.length - 1] + (index - t.length + 1) * 60;
}

export const RESEARCH_PREFS: Record<Personality, string[]> = {
  scholarly: ["writing", "calendar", "philosophy", "pottery", "currency", "drama", "mathematics", "optics", "engineering", "mining", "masonry", "construction", "metalCasting", "feudalism", "theology", "chivalry", "guilds", "printing", "gunpowder", "banking", "steam", "industry", "electricity", "massMedia", "continuityThesis", "animalHusbandry", "archery", "bronzeWorking", "wheel", "sailing", "trapping", "horsebackRiding", "ironWorking", "feudalism", "chivalry", "gunpowder", "steam", "industry", "electricity", "massMedia"],
  aggressive: ["mining", "archery", "bronzeWorking", "animalHusbandry", "wheel", "ironWorking", "horsebackRiding", "masonry", "mathematics", "construction", "metalCasting", "pottery", "trapping", "currency", "engineering", "writing", "calendar", "sailing", "philosophy", "optics", "drama", "feudalism", "theology", "chivalry", "guilds", "printing", "gunpowder", "banking", "steam", "industry", "electricity", "massMedia", "continuityThesis"],
  mercantile: ["pottery", "animalHusbandry", "wheel", "writing", "mining", "masonry", "mathematics", "currency", "sailing", "calendar", "trapping", "optics", "philosophy", "drama", "engineering", "construction", "bronzeWorking", "archery", "horsebackRiding", "ironWorking", "metalCasting", "feudalism", "guilds", "printing", "banking", "steam", "industry", "electricity", "massMedia", "continuityThesis"],
  pious: ["pottery", "calendar", "writing", "philosophy", "animalHusbandry", "mining", "masonry", "drama", "sailing", "trapping", "wheel", "currency", "mathematics", "optics", "engineering", "archery", "bronzeWorking", "construction", "horsebackRiding", "ironWorking", "metalCasting", "theology", "feudalism", "printing", "banking", "steam", "industry", "electricity", "massMedia", "continuityThesis"],
};

export const BUILD_PREFS: Record<Personality, string[]> = {
  scholarly: ["library", "monument", "granary", "shrine", "amphitheater", "market", "mint", "temple", "aqueduct", "workshop", "colosseum", "walls", "barracks", "lighthouse", "forge", "watermill"],
  aggressive: ["barracks", "walls", "monument", "granary", "forge", "workshop", "colosseum", "market", "library", "shrine", "mint", "temple", "amphitheater", "aqueduct", "lighthouse", "watermill"],
  mercantile: ["monument", "market", "mint", "granary", "library", "watermill", "lighthouse", "colosseum", "workshop", "shrine", "temple", "amphitheater", "walls", "barracks", "forge", "aqueduct"],
  pious: ["shrine", "monument", "granary", "temple", "stonehenge", "library", "amphitheater", "colosseum", "market", "aqueduct", "mint", "walls", "workshop", "barracks", "lighthouse", "forge", "watermill"],
};
