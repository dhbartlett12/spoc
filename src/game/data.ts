import type { Domain, Mod, Personality, UnitClass } from "./types";

/** Tunable balance. Entity stats live beside these knobs. */
export const RULES = {
  mapW: 144,
  mapH: 144,
  startGold: 55,
  baseOrder: 8,
  popUnhappy: 1,
  /** As in Civ 5, every new city, including the capital, starts with one citizen. */
  foundingPop: 1,
  cityUnhappy: 3,
  capitalUnhappy: 1,
  luxHappy: 4,
  growthBase: 10,
  growthPer: 4,
  /** Civ 5 growth curve 15 + 8(n-1) + (n-1)^1.5, scaled. */
  growthScale: 1.0,
  /** Golden Age points needed for the first Golden Age; each later one needs +50%. */
  goldenNeed: 24,
  goldenTurns: 10,
  popEat: 2,
  popCap: 28,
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
  forest: { name: "Forest", food: 1, prod: 1, gold: 0, rough: true },
  jungle: { name: "Jungle", food: 1, prod: -1, gold: 0, rough: true },
  marsh: { name: "Marsh", food: -1, prod: 0, gold: 0, rough: true },
  floodplains: { name: "Flood plains", food: 2, prod: 0, gold: 0 },
  oasis: { name: "Oasis", food: 3, prod: 0, gold: 1 },
  ice: { name: "Ice", food: 0, prod: 0, gold: 0 },
  ruin: { name: "Ruin", food: 0, prod: 0, gold: 0 },
  village: { name: "Village", food: 0, prod: 0, gold: 0 },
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
  /** Tech that reveals a strategic resource. */
  reveal?: string;
  /** Second improvement that counts as improved (offshore platform for oil). */
  impAlt?: string;
}

export const RESOURCES: Record<string, ResDef> = {
  wheat: { id: "wheat", name: "Wheat", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "farm", terrains: ["grassland", "plains"], flat: true },
  cattle: { id: "cattle", name: "Cattle", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "pasture", terrains: ["grassland", "plains"] },
  deer: { id: "deer", name: "Deer", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "camp", terrains: ["grassland", "plains", "tundra"], features: ["forest", "none"] },
  fish: { id: "fish", name: "Fish", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "boats", terrains: ["coast"] },
  sheep: { id: "sheep", name: "Sheep", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "pasture", terrains: ["grassland", "plains", "tundra"], hill: true },
  stone: { id: "stone", name: "Stone", kind: "bonus", food: 0, prod: 1, gold: 0, imp: "quarry", terrains: ["grassland", "plains", "desert", "tundra"] },
  bananas: { id: "bananas", name: "Bananas", kind: "bonus", food: 1, prod: 0, gold: 0, imp: "plantation", terrains: ["grassland", "plains"], features: ["jungle"] },
  gems: { id: "gems", name: "Gems", kind: "luxury", food: 0, prod: 0, gold: 3, imp: "mine", terrains: ["grassland", "plains", "desert", "tundra"], hill: true },
  goldOre: { id: "goldOre", name: "Gold", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "mine", terrains: ["desert", "plains", "grassland"], hill: true },
  spices: { id: "spices", name: "Spices", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"], features: ["jungle"] },
  silk: { id: "silk", name: "Silk", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"], features: ["forest"] },
  wine: { id: "wine", name: "Wine", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"] },
  ivory: { id: "ivory", name: "Ivory", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "camp", terrains: ["plains", "grassland"], features: ["forest", "none"] },
  salt: { id: "salt", name: "Salt", kind: "luxury", food: 1, prod: 0, gold: 1, imp: "mine", terrains: ["desert", "plains"] },
  cotton: { id: "cotton", name: "Cotton", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "desert", "plains"] },
  dyes: { id: "dyes", name: "Dyes", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains"], features: ["jungle", "forest"] },
  furs: { id: "furs", name: "Furs", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "camp", terrains: ["tundra", "plains"], features: ["forest", "none"] },
  marble: { id: "marble", name: "Marble", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "quarry", terrains: ["grassland", "plains", "desert"] },
  incense: { id: "incense", name: "Incense", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["desert", "plains"] },
  horses: { id: "horses", name: "Horses", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "pasture", terrains: ["grassland", "plains"], reveal: "animalHusbandry" },
  iron: { id: "iron", name: "Iron", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "mine", terrains: ["grassland", "plains", "desert", "tundra"], hill: true, reveal: "bronzeWorking" },
  silver: { id: "silver", name: "Silver", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "mine", terrains: ["grassland", "plains", "desert", "tundra"], hill: true },
  whales: { id: "whales", name: "Whales", kind: "bonus", food: 1, prod: 0, gold: 1, imp: "boats", terrains: ["coast"] },
  coal: { id: "coal", name: "Coal", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "mine", terrains: ["grassland", "plains"], hill: true, reveal: "steam" },
  oil: { id: "oil", name: "Oil", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "oilWell", impAlt: "offshore", terrains: ["desert", "tundra", "snow", "plains", "coast"], reveal: "biology" },
  aluminum: { id: "aluminum", name: "Aluminum", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "mine", terrains: ["plains", "desert", "tundra"], hill: true, reveal: "electricity" },
  uranium: { id: "uranium", name: "Uranium", kind: "strategic", food: 0, prod: 1, gold: 0, imp: "mine", terrains: ["grassland", "plains", "tundra", "desert"], reveal: "massMedia" },
  pearls: { id: "pearls", name: "Pearls", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "boats", terrains: ["coast"] },
  sugar: { id: "sugar", name: "Sugar", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "plantation", terrains: ["grassland", "plains", "desert"], features: ["marsh", "floodplains"] },
  citrus: { id: "citrus", name: "Citrus", kind: "luxury", food: 1, prod: 0, gold: 1, imp: "plantation", terrains: ["grassland", "plains"] },
  copper: { id: "copper", name: "Copper", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "mine", terrains: ["grassland", "plains", "desert", "tundra"], hill: true },
  crab: { id: "crab", name: "Crab", kind: "luxury", food: 1, prod: 0, gold: 1, imp: "boats", terrains: ["coast"] },
  truffles: { id: "truffles", name: "Truffles", kind: "luxury", food: 0, prod: 0, gold: 2, imp: "camp", terrains: ["grassland", "plains"], features: ["forest", "jungle", "marsh"] },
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
  oilWell: { id: "oilWell", name: "Oil well", tech: "biology", turns: 7, food: 0, prod: 3, gold: 0 },
  offshore: { id: "offshore", name: "Offshore platform", tech: "biology", turns: 7, food: 0, prod: 3, gold: 0 },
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
  { id: "agriculture", name: "Agriculture", era: "ancient", cost: 0, prereqs: [], blurb: "Unlocks farms and the granary.", row: 0, col: 0, extras: ["Farms"] },
  { id: "pottery", name: "Pottery", era: "ancient", cost: 28, prereqs: ["agriculture"], blurb: "Unlocks land trade routes.", row: 1, col: 0, extras: ["Land trade routes"] },
  { id: "animalHusbandry", name: "Animal Husbandry", era: "ancient", cost: 32, prereqs: ["agriculture"], blurb: "Unlocks pastures. Reveals Horses.", row: 1, col: 2, extras: ["Reveals Horses"] },
  { id: "archery", name: "Archery", era: "ancient", cost: 32, prereqs: ["agriculture"], blurb: "Unlocks the Archer.", row: 1, col: 4, extras: [] },
  { id: "mining", name: "Mining", era: "ancient", cost: 32, prereqs: ["agriculture"], blurb: "Unlocks mines.", row: 1, col: 5, extras: [] },
  { id: "sailing", name: "Sailing", era: "ancient", cost: 48, prereqs: ["pottery"], blurb: "Unlocks the Galley and sea trade routes.", row: 2, col: 0, extras: ["Sea trade routes"] },
  { id: "calendar", name: "Calendar", era: "ancient", cost: 50, prereqs: ["pottery"], blurb: "Unlocks plantations.", row: 2, col: 1, extras: [] },
  { id: "trapping", name: "Trapping", era: "ancient", cost: 42, prereqs: ["animalHusbandry"], blurb: "Unlocks camps and trading posts.", row: 2, col: 2, extras: [] },
  { id: "wheel", name: "The Wheel", era: "ancient", cost: 48, prereqs: ["animalHusbandry"], blurb: "Unlocks roads and water mills. +1 gold on land trade.", row: 2, col: 3, extras: ["Roads", "+1 gold on land trade"] },
  { id: "masonry", name: "Masonry", era: "ancient", cost: 50, prereqs: ["mining"], blurb: "Unlocks walls and quarries.", row: 2, col: 5, extras: [] },
  { id: "bronzeWorking", name: "Bronze Working", era: "ancient", cost: 62, prereqs: ["mining", "archery"], blurb: "Unlocks the Spearman. Reveals Iron.", row: 3, col: 4, extras: ["Reveals Iron"] },
  { id: "writing", name: "Writing", era: "ancient", cost: 72, prereqs: ["pottery", "calendar"], blurb: "Unlocks the library.", row: 3, col: 1, extras: [] },
  { id: "horsebackRiding", name: "Horseback Riding", era: "classical", cost: 115, prereqs: ["wheel", "trapping"], blurb: "Unlocks the Horseman.", row: 3, col: 3, extras: [] },
  { id: "mathematics", name: "Mathematics", era: "classical", cost: 120, prereqs: ["wheel", "masonry"], blurb: "Unlocks the Catapult.", row: 3, col: 5, extras: [] },
  { id: "philosophy", name: "Philosophy", era: "classical", cost: 130, prereqs: ["writing"], blurb: "Unlocks temples and the Oracle.", row: 4, col: 1, extras: [] },
  { id: "currency", name: "Currency", era: "classical", cost: 128, prereqs: ["writing", "mathematics"], blurb: "Unlocks the market and mint. Allows public bonds.", row: 4, col: 2, extras: ["Public bonds"] },
  { id: "ironWorking", name: "Iron Working", era: "classical", cost: 125, prereqs: ["bronzeWorking"], blurb: "Unlocks the Swordsman.", row: 4, col: 4, extras: [] },
  { id: "construction", name: "Construction", era: "classical", cost: 140, prereqs: ["masonry", "mathematics"], blurb: "Unlocks the colosseum and lumber mills.", row: 4, col: 5, extras: ["Lumber mills"] },
  { id: "engineering", name: "Engineering", era: "classical", cost: 145, prereqs: ["mathematics"], blurb: "Aqueducts and forts.", row: 4, col: 3, extras: ["Forts"] },
  { id: "drama", name: "Drama", era: "classical", cost: 155, prereqs: ["philosophy"], blurb: "Unlocks amphitheaters and tourism.", row: 5, col: 1, extras: ["Tourism"] },
  { id: "optics", name: "Optics", era: "classical", cost: 148, prereqs: ["sailing", "mathematics"], blurb: "Unlocks the lighthouse and embarkation.", row: 5, col: 0, extras: ["Embarkation"] },
  { id: "metalCasting", name: "Metal Casting", era: "classical", cost: 160, prereqs: ["ironWorking", "engineering"], blurb: "Forges and workshops.", row: 5, col: 4, extras: [] },
  { id: "theology", name: "Theology", era: "medieval", cost: 185, prereqs: ["philosophy", "drama"], blurb: "Unlocks Cathedral, Garden, and theocracy.", row: 7, col: 0, extras: ["Theocracy"] },
  { id: "compass", name: "Compass", era: "medieval", cost: 190, prereqs: ["optics", "theology"], blurb: "Unlocks Harbor and Galleass.", row: 7, col: 1, extras: [] },
  { id: "feudalism", name: "Feudalism", era: "medieval", cost: 190, prereqs: ["metalCasting", "construction"], blurb: "Unlocks Knights, Castle, and feudal monarchy.", row: 7, col: 2, extras: ["Feudal monarchy"] },
  { id: "civilService", name: "Civil Service", era: "medieval", cost: 195, prereqs: ["currency", "feudalism"], blurb: "Unlocks Pikeman. +1 food on fresh-water farms.", row: 7, col: 3, extras: ["+1 food on fresh-water farms"] },
  { id: "guilds", name: "Guilds", era: "medieval", cost: 195, prereqs: ["currency", "feudalism"], blurb: "Unlocks confederation.", row: 8, col: 1, extras: ["Confederation"] },
  { id: "chivalry", name: "Chivalry", era: "medieval", cost: 200, prereqs: ["civilService", "horsebackRiding"], blurb: "Medieval mounted warfare.", row: 8, col: 3, extras: [] },
  { id: "machinery", name: "Machinery", era: "medieval", cost: 200, prereqs: ["engineering", "guilds"], blurb: "Unlocks Crossbowman.", row: 8, col: 2, extras: [] },
  { id: "physics", name: "Physics", era: "medieval", cost: 200, prereqs: ["engineering", "metalCasting"], blurb: "Unlocks Trebuchet.", row: 8, col: 4, extras: [] },
  { id: "steel", name: "Steel", era: "medieval", cost: 205, prereqs: ["metalCasting", "ironWorking"], blurb: "Unlocks Longswordsman and Armory.", row: 8, col: 5, extras: [] },
  { id: "education", name: "Education", era: "medieval", cost: 205, prereqs: ["theology", "civilService"], blurb: "Unlocks University.", row: 8, col: 0, extras: [] },
  { id: "printing", name: "Printing Press", era: "renaissance", cost: 240, prereqs: ["theology", "guilds"], blurb: "Unlocks the press and Printing house.", row: 9, col: 0, extras: ["The press"] },
  { id: "acoustics", name: "Acoustics", era: "renaissance", cost: 240, prereqs: ["education"], blurb: "Unlocks Opera House.", row: 9, col: 1, extras: [] },
  { id: "astronomy", name: "Astronomy", era: "renaissance", cost: 245, prereqs: ["compass", "education"], blurb: "Improves ocean navigation.", row: 9, col: 2, extras: ["Ocean navigation"] },
  { id: "banking", name: "Banking", era: "renaissance", cost: 245, prereqs: ["guilds", "printing"], blurb: "Unlocks Bank, absolute monarchy, and constitutional monarchy.", row: 10, col: 1, extras: ["Absolute monarchy", "Constitutional monarchy"] },
  { id: "gunpowder", name: "Gunpowder", era: "renaissance", cost: 250, prereqs: ["chivalry", "steel"], blurb: "Unlocks Musketman, Cannon, and Star fort.", row: 9, col: 3, extras: [] },
  { id: "economics", name: "Economics", era: "renaissance", cost: 250, prereqs: ["banking", "printing"], blurb: "Unlocks Windmill. +1 gold on trading posts.", row: 10, col: 0, extras: ["+1 gold on trading posts"] },
  { id: "architecture", name: "Architecture", era: "renaissance", cost: 255, prereqs: ["acoustics", "banking"], blurb: "Renaissance civic building.", row: 10, col: 2, extras: [] },
  { id: "chemistry", name: "Chemistry", era: "renaissance", cost: 255, prereqs: ["gunpowder", "physics"], blurb: "+1 production on mines and quarries.", row: 10, col: 3, extras: ["+1 production on mines and quarries"] },
  { id: "metallurgy", name: "Metallurgy", era: "renaissance", cost: 260, prereqs: ["gunpowder", "chivalry"], blurb: "Unlocks Lancer and Arsenal.", row: 10, col: 4, extras: [] },
  { id: "navigation", name: "Navigation", era: "renaissance", cost: 265, prereqs: ["astronomy", "compass"], blurb: "Unlocks Frigate and Seaport.", row: 10, col: 5, extras: [] },
  { id: "steam", name: "Steam", era: "industrial", cost: 300, prereqs: ["economics", "metallurgy"], blurb: "Unlocks Factory project. Reveals Coal.", row: 11, col: 2, extras: ["Reveals Coal"] },
  { id: "scientificTheory", name: "Scientific Theory", era: "industrial", cost: 305, prereqs: ["acoustics", "economics"], blurb: "Unlocks Public School. +1 production on lumber camps.", row: 11, col: 0, extras: ["+1 production on lumber camps"] },
  { id: "fertilizer", name: "Fertilizer", era: "industrial", cost: 310, prereqs: ["chemistry"], blurb: "+1 food on farms without fresh water and on plantations.", row: 11, col: 3, extras: ["+1 food on dry farms and plantations"] },
  { id: "biology", name: "Biology", era: "industrial", cost: 315, prereqs: ["scientificTheory"], blurb: "Unlocks Hospital, oil wells, and offshore platforms. Reveals Oil.", row: 12, col: 0, extras: ["Reveals Oil", "Oil wells", "Offshore platforms"] },
  { id: "militaryScience", name: "Military Science", era: "industrial", cost: 315, prereqs: ["economics", "metallurgy"], blurb: "Unlocks Cavalry and Military Academy.", row: 11, col: 4, extras: [] },
  { id: "industry", name: "Industry", era: "industrial", cost: 320, prereqs: ["steam"], blurb: "Unlocks Factory, Gatling Gun, Zoo, and Railroads. Industrial revolutionaries can appear.", row: 12, col: 2, extras: ["Railroads", "Industrial revolutionaries"] },
  { id: "rifling", name: "Rifling", era: "industrial", cost: 320, prereqs: ["metallurgy", "steam"], blurb: "Unlocks Rifleman.", row: 12, col: 3, extras: [] },
  { id: "dynamite", name: "Dynamite", era: "industrial", cost: 330, prereqs: ["fertilizer", "militaryScience"], blurb: "Unlocks Artillery.", row: 12, col: 4, extras: [] },
  { id: "electricity", name: "Electricity", era: "modern", cost: 360, prereqs: ["industry", "scientificTheory"], blurb: "Unlocks Stock Exchange and dictatorship. Reveals Aluminum.", row: 13, col: 1, extras: ["Dictatorship", "Reveals Aluminum"] },
  { id: "replaceableParts", name: "Replaceable Parts", era: "modern", cost: 360, prereqs: ["rifling", "electricity"], blurb: "Unlocks Great War Infantry.", row: 13, col: 3, extras: [] },
  { id: "refrigeration", name: "Refrigeration", era: "modern", cost: 365, prereqs: ["biology", "electricity"], blurb: "Unlocks Medical Lab and Stadium.", row: 13, col: 0, extras: [] },
  { id: "massMedia", name: "Mass media", era: "modern", cost: 370, prereqs: ["electricity", "printing"], blurb: "Unlocks Infantry, Research Lab, mass media, and modern ideologies. Reveals Uranium.", row: 14, col: 2, extras: ["Mass media", "Modern ideologies", "Reveals Uranium"] },
  { id: "radio", name: "Radio", era: "modern", cost: 375, prereqs: ["electricity", "acoustics"], blurb: "Unlocks Museum.", row: 14, col: 0, extras: [] },
  { id: "combustion", name: "Combustion", era: "modern", cost: 380, prereqs: ["dynamite", "replaceableParts"], blurb: "Unlocks Military Base.", row: 14, col: 3, extras: [] },
  { id: "continuityThesis", name: "The Continuity Thesis", era: "thesis", cost: 520, prereqs: ["massMedia"], blurb: "Unlocks the Continuity Engine.", row: 15, col: 2, extras: ["Continuity Engine"] },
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
  need?: "horses" | "iron" | "coal" | "oil" | "aluminum" | "uranium";
  upgradeTo?: string;
  notes: string;
  build: boolean;
}

export const UNITS: Record<string, UnitDef> = {
  settler: { id: "settler", name: "Settler", domain: "land", cls: "civilian", moves: 2, str: 0, ranged: 0, range: 0, cost: 78, maint: 0, sight: 2, tech: "agriculture", notes: "Founds a city. Consumes itself. Costs a citizen to train.", build: true },
  worker: { id: "worker", name: "Worker", domain: "land", cls: "civilian", moves: 2, str: 0, ranged: 0, range: 0, cost: 30, maint: 1, sight: 2, tech: "agriculture", notes: "Farms, mines, roads, forts. Costs 30 gold and 1 gold a turn.", build: true },
  scout: { id: "scout", name: "Scout", domain: "land", cls: "melee", moves: 3, str: 5, ranged: 0, range: 0, cost: 28, maint: 0, sight: 3, tech: "agriculture", notes: "Ignores rough terrain. Sees far.", build: true },
  warrior: { id: "warrior", name: "Warrior", domain: "land", cls: "melee", moves: 2, str: 8, ranged: 0, range: 0, cost: 40, maint: 1, sight: 2, tech: "agriculture", upgradeTo: "swordsman", notes: "Basic melee unit.", build: true },
  archer: { id: "archer", name: "Archer", domain: "land", cls: "ranged", moves: 2, str: 5, ranged: 7, range: 2, cost: 46, maint: 1, sight: 2, tech: "archery", upgradeTo: "compositeBowman", notes: "Ranged attack, range 2. Weak in melee.", build: true },
  spearman: { id: "spearman", name: "Spearman", domain: "land", cls: "melee", moves: 2, str: 11, ranged: 0, range: 0, cost: 56, maint: 1, sight: 2, tech: "bronzeWorking", upgradeTo: "pikeman", notes: "+50% combat strength against mounted units.", build: true },
  galley: { id: "galley", name: "Galley", domain: "sea", cls: "naval", moves: 3, str: 8, ranged: 0, range: 0, cost: 52, maint: 1, sight: 2, tech: "sailing", upgradeTo: "trireme", notes: "Coast, ocean, and navigable rivers. Can enter a coastal city or river port.", build: true },
  trireme: { id: "trireme", name: "Trireme", domain: "sea", cls: "naval", moves: 4, str: 10, ranged: 0, range: 0, cost: 56, maint: 1, sight: 2, tech: "optics", upgradeTo: "galleass", notes: "Fast melee ship. Sails coasts, ocean, and navigable rivers.", build: true },
  compositeBowman: { id: "compositeBowman", name: "Composite Bowman", domain: "land", cls: "ranged", moves: 2, str: 7, ranged: 11, range: 2, cost: 75, maint: 1, sight: 2, tech: "construction", upgradeTo: "crossbowman", notes: "Classical ranged unit, range 2.", build: true },
  horseman: { id: "horseman", name: "Horseman", domain: "land", cls: "mounted", moves: 4, str: 12, ranged: 0, range: 0, cost: 78, maint: 2, sight: 2, tech: "horsebackRiding", need: "horses", upgradeTo: "knight", notes: "Needs horses. Fast mounted unit.", build: true },
  swordsman: { id: "swordsman", name: "Swordsman", domain: "land", cls: "melee", moves: 2, str: 14, ranged: 0, range: 0, cost: 75, maint: 2, sight: 2, tech: "ironWorking", need: "iron", upgradeTo: "longswordsman", notes: "Needs iron. Strong melee unit.", build: true },
  catapult: { id: "catapult", name: "Catapult", domain: "land", cls: "siege", moves: 2, str: 7, ranged: 10, range: 2, cost: 75, maint: 2, sight: 2, tech: "mathematics", upgradeTo: "trebuchet", notes: "+50% against cities. Weak in melee.", build: true },
  pikeman: { id: "pikeman", name: "Pikeman", domain: "land", cls: "melee", moves: 2, str: 16, ranged: 0, range: 0, cost: 90, maint: 2, sight: 2, tech: "civilService", upgradeTo: "lancer", notes: "+50% combat strength against mounted units.", build: true },
  galleass: { id: "galleass", name: "Galleass", domain: "sea", cls: "naval", moves: 3, str: 14, ranged: 16, range: 2, cost: 95, maint: 2, sight: 2, tech: "compass", upgradeTo: "frigate", notes: "Ranged warship, range 2. Sails coasts and navigable rivers.", build: true },
  knight: { id: "knight", name: "Knight", domain: "land", cls: "mounted", moves: 4, str: 20, ranged: 0, range: 0, cost: 120, maint: 3, sight: 2, tech: "feudalism", need: "horses", upgradeTo: "cavalry", notes: "Needs horses. Heavy medieval mounted unit.", build: true },
  crossbowman: { id: "crossbowman", name: "Crossbowman", domain: "land", cls: "ranged", moves: 2, str: 13, ranged: 18, range: 2, cost: 120, maint: 2, sight: 2, tech: "machinery", upgradeTo: "gatlingGun", notes: "Medieval ranged unit, range 2.", build: true },
  trebuchet: { id: "trebuchet", name: "Trebuchet", domain: "land", cls: "siege", moves: 2, str: 12, ranged: 14, range: 2, cost: 120, maint: 2, sight: 2, tech: "physics", upgradeTo: "cannon", notes: "+50% against cities. Weak in melee.", build: true },
  longswordsman: { id: "longswordsman", name: "Longswordsman", domain: "land", cls: "melee", moves: 2, str: 21, ranged: 0, range: 0, cost: 120, maint: 2, sight: 2, tech: "steel", need: "iron", upgradeTo: "musketeer", notes: "Needs iron. Heavy medieval melee unit.", build: true },
  musketeer: { id: "musketeer", name: "Musketman", domain: "land", cls: "melee", moves: 2, str: 24, ranged: 0, range: 0, cost: 150, maint: 3, sight: 2, tech: "gunpowder", upgradeTo: "rifleman", notes: "Renaissance melee infantry.", build: true },
  cannon: { id: "cannon", name: "Cannon", domain: "land", cls: "siege", moves: 2, str: 14, ranged: 20, range: 2, cost: 160, maint: 3, sight: 2, tech: "gunpowder", upgradeTo: "artillery", notes: "Siege unit. +50% against cities.", build: true },
  frigate: { id: "frigate", name: "Frigate", domain: "sea", cls: "naval", moves: 5, str: 22, ranged: 26, range: 2, cost: 155, maint: 3, sight: 2, tech: "navigation", need: "iron", notes: "Needs iron. Fast ranged warship, range 2.", build: true },
  lancer: { id: "lancer", name: "Lancer", domain: "land", cls: "mounted", moves: 4, str: 25, ranged: 0, range: 0, cost: 175, maint: 3, sight: 2, tech: "metallurgy", need: "horses", upgradeTo: "cavalry", notes: "Needs horses. +50% against mounted units.", build: true },
  cavalry: { id: "cavalry", name: "Cavalry", domain: "land", cls: "mounted", moves: 4, str: 34, ranged: 0, range: 0, cost: 205, maint: 4, sight: 2, tech: "militaryScience", need: "horses", notes: "Needs horses. Industrial mounted unit.", build: true },
  gatlingGun: { id: "gatlingGun", name: "Gatling Gun", domain: "land", cls: "ranged", moves: 2, str: 28, ranged: 30, range: 1, cost: 205, maint: 3, sight: 2, tech: "industry", notes: "Industrial ranged unit, range 1.", build: true },
  rifleman: { id: "rifleman", name: "Rifleman", domain: "land", cls: "melee", moves: 2, str: 34, ranged: 0, range: 0, cost: 205, maint: 4, sight: 2, tech: "rifling", upgradeTo: "greatWarInfantry", notes: "Industrial melee infantry.", build: true },
  artillery: { id: "artillery", name: "Artillery", domain: "land", cls: "siege", moves: 2, str: 16, ranged: 28, range: 3, cost: 230, maint: 4, sight: 2, tech: "dynamite", notes: "Long-range siege unit, range 3. +50% against cities.", build: true },
  greatWarInfantry: { id: "greatWarInfantry", name: "Great War Infantry", domain: "land", cls: "melee", moves: 2, str: 46, ranged: 0, range: 0, cost: 250, maint: 4, sight: 2, tech: "replaceableParts", upgradeTo: "infantry", notes: "Early modern melee infantry.", build: true },
  infantry: { id: "infantry", name: "Infantry", domain: "land", cls: "melee", moves: 2, str: 60, ranged: 0, range: 0, cost: 290, maint: 5, sight: 2, tech: "massMedia", notes: "Modern melee infantry.", build: true },
  brute: { id: "brute", name: "Brigand", domain: "land", cls: "melee", moves: 2, str: 7, ranged: 0, range: 0, cost: 0, maint: 0, sight: 2, tech: null, notes: "Barbarian unit.", build: false },
};

export interface PromoDef {
  id: string;
  name: string;
  group: "melee" | "ranged" | "any";
  prereqs?: string[];
  /** At least one of these promotions is required. */
  anyOf?: string[];
  note: string;
}

export const PROMOTIONS: PromoDef[] = [
  { id: "drill1", name: "Drill I", group: "melee", note: "+15% combat strength in rough terrain (hills, forest, jungle)." },
  { id: "drill2", name: "Drill II", group: "melee", prereqs: ["drill1"], note: "+15% combat strength in rough terrain." },
  { id: "drill3", name: "Drill III", group: "melee", prereqs: ["drill2"], note: "+15% combat strength in rough terrain." },
  { id: "shock1", name: "Shock I", group: "melee", note: "+15% combat strength in open terrain." },
  { id: "shock2", name: "Shock II", group: "melee", prereqs: ["shock1"], note: "+15% combat strength in open terrain." },
  { id: "shock3", name: "Shock III", group: "melee", prereqs: ["shock2"], note: "+15% combat strength in open terrain." },
  { id: "accuracy1", name: "Accuracy I", group: "ranged", note: "+15% ranged strength against units in open terrain." },
  { id: "accuracy2", name: "Accuracy II", group: "ranged", prereqs: ["accuracy1"], note: "+15% ranged strength against units in open terrain." },
  { id: "accuracy3", name: "Accuracy III", group: "ranged", prereqs: ["accuracy2"], note: "+15% ranged strength against units in open terrain." },
  { id: "barrage1", name: "Barrage I", group: "ranged", note: "+15% ranged strength against units in rough terrain." },
  { id: "barrage2", name: "Barrage II", group: "ranged", prereqs: ["barrage1"], note: "+15% ranged strength against units in rough terrain." },
  { id: "barrage3", name: "Barrage III", group: "ranged", prereqs: ["barrage2"], note: "+15% ranged strength against units in rough terrain." },
  { id: "cover1", name: "Cover I", group: "any", anyOf: ["drill1", "shock1", "accuracy1", "barrage1"], note: "+25% defense against ranged attacks." },
  { id: "cover2", name: "Cover II", group: "any", prereqs: ["cover1"], note: "+25% defense against ranged attacks." },
  { id: "formation", name: "Formation", group: "melee", anyOf: ["drill1", "shock1"], note: "+33% combat strength against mounted units." },
  { id: "amphibious", name: "Amphibious", group: "melee", anyOf: ["drill1", "shock1"], note: "No penalty when attacking across rivers or from water." },
  { id: "medic", name: "Medic", group: "melee", anyOf: ["drill1", "shock1"], note: "+5 HP healed per turn to adjacent friendly units." },
  { id: "march", name: "March", group: "melee", anyOf: ["drill2", "shock2"], note: "Unit heals every turn, even after moving or attacking." },
  { id: "range", name: "Range", group: "ranged", anyOf: ["accuracy2", "barrage2"], note: "+1 attack range." },
  { id: "logistics", name: "Logistics", group: "ranged", anyOf: ["accuracy2", "barrage2"], note: "1 additional attack per turn." },
];

export const PROMO_BY: Record<string, PromoDef> = Object.fromEntries(PROMOTIONS.map((p) => [p.id, p]));

/** Total XP needed to reach the next promotion from the given level (1->10, 2->30, 3->60, 4->100, 5->150...). */
export function xpForLevel(level: number): number {
  const n = Math.max(1, level);
  return 5 * n * (n + 1);
}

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
  /** Building that must already stand in the city. */
  needs?: string;
  /** One of these resources must lie within 3 tiles of the city. */
  nearRes?: string[];
  /** Bonus starting XP for new military units trained in this city. */
  xpBonus?: number;
  /** Bonus production multiplier for mounted units. */
  mountedProd?: number;
  /** Removes occupation unhappiness in this city. */
  removeOccupy?: boolean;
  /** Percentage science bonus in this city. */
  sciPct?: number;
  note: string;
  onComplete?: "worker" | "freeTech" | "freePolicy" | "engine";
  mods?: Mod[];
}

export const BUILDINGS: BldgDef[] = [
  { id: "monument", name: "Monument", cost: 42, maint: 0, tech: "agriculture", cul: 2, note: "+2 culture." },
  { id: "granary", name: "Granary", cost: 40, maint: 1, tech: "agriculture", food: 2, resFood: ["wheat", "deer", "bananas"], note: "+2 food, famine protection. Upkeep 1 gold." },
  { id: "shrine", name: "Shrine", cost: 30, maint: 1, tech: "agriculture", faith: 1, note: "+faith health, vice -1. Upkeep 1 gold." },
  { id: "library", name: "Library", cost: 90, maint: 2, tech: "writing", sci: 2, note: "+2 science. Upkeep 2 gold." },
  { id: "barracks", name: "Barracks", cost: 60, maint: 2, tech: "bronzeWorking", milProd: 0.15, xpBonus: 15, note: "New units +15 experience. Army loyalty +1. Upkeep 2 gold." },
  { id: "walls", name: "Walls", cost: 80, maint: 2, tech: "masonry", cityStr: 8, note: "City defense +100%. Upkeep 2 gold." },
  { id: "watermill", name: "Water mill", cost: 58, maint: 0, tech: "wheel", food: 1, prod: 1, river: true, note: "+1 food and production. Requires a river." },
  { id: "market", name: "Market", cost: 80, maint: 1, tech: "currency", gold: 2, goldPct: 0.25, tradeSlot: true, note: "+25% gold. Merchants loyalty +1. Upkeep 1 gold." },
  { id: "mint", name: "Mint", cost: 90, maint: 1, tech: "currency", gold: 2, inflDrift: -0.22, note: "+2 gold. Slows inflation." },
  { id: "temple", name: "Temple", cost: 80, maint: 2, tech: "philosophy", faith: 2, cul: 1, note: "Vice -2, mood +1. Upkeep 2 gold." },
  { id: "castle", name: "Castle", cost: 160, maint: 4, tech: "feudalism", cityStr: 12, note: "Zone of control 2. Defense +100%. Holds 2 units. Upkeep 4 gold." },
  { id: "starfort", name: "Star fort", cost: 220, maint: 6, tech: "gunpowder", cityStr: 14, note: "Zone of control 2. +50% against artillery. Upkeep 6 gold." },
  { id: "cathedral", name: "Cathedral", cost: 180, maint: 3, tech: "theology", faith: 3, note: "Vice -3, faith health up, pilgrims bring gold. Upkeep 3." },
  { id: "university", name: "University", cost: 200, maint: 3, tech: "education", sci: 3, sciPct: 0.33, note: "+3 science, +33% science. Upkeep 3 gold." },
  { id: "bank", name: "Bank", cost: 200, maint: 2, tech: "banking", goldPct: 0.25, note: "+25% gold. Upkeep 2." },
  { id: "printing", name: "Printing house", cost: 150, maint: 2, tech: "printing", cul: 2, note: "+culture, faster spread of ideas. Upkeep 2." },
  { id: "factoryb", name: "Factory", cost: 300, maint: 4, tech: "industry", prodPct: 0.5, note: "+50% production. Vitality up, mood -1, revolutionaries up. Upkeep 4." },
  { id: "hospital", name: "Hospital", cost: 260, maint: 3, tech: "biology", food: 5, note: "+5 food. Vitality rises. Upkeep 3 gold." },
  { id: "amphitheater", name: "Amphitheater", cost: 100, maint: 1, tech: "drama", cul: 3, tour: 3, note: "+3 culture, +3 tourism." },
  { id: "colosseum", name: "Colosseum", cost: 100, maint: 1, tech: "construction", happy: 2, note: "+2 happiness. Lowers crime. Lowers family stability." },
  { id: "circus", name: "Circus", cost: 75, maint: 1, tech: "construction", happy: 2, nearRes: ["horses", "ivory"], note: "+2 happiness. Requires Horses or Ivory within 3 tiles." },
  { id: "zoo", name: "Zoo", cost: 200, maint: 2, tech: "industry", happy: 2, needs: "colosseum", note: "+2 happiness. Requires a Colosseum." },
  { id: "stadium", name: "Stadium", cost: 300, maint: 3, tech: "refrigeration", happy: 4, needs: "zoo", note: "+4 happiness. Requires a Zoo." },
  { id: "stable", name: "Stable", cost: 75, maint: 1, tech: "horsebackRiding", mountedProd: 0.15, nearRes: ["horses", "sheep", "cattle"], note: "+15% mounted unit production. Requires Horses, Sheep, or Cattle within 3 tiles." },
  { id: "courthouse", name: "Courthouse", cost: 100, maint: 2, tech: "mathematics", removeOccupy: true, note: "Removes unhappiness from city occupation." },
  { id: "garden", name: "Garden", cost: 100, maint: 1, tech: "theology", river: true, food: 1, cul: 1, note: "+1 food, +1 culture. Requires a river." },
  { id: "harbor", name: "Harbor", cost: 100, maint: 1, tech: "compass", coast: true, gold: 2, prod: 1, note: "+2 gold, +1 production. Coastal cities only." },
  { id: "armory", name: "Armory", cost: 130, maint: 1, tech: "steel", needs: "barracks", xpBonus: 15, note: "New units +15 experience. Requires a Barracks." },
  { id: "windmill", name: "Windmill", cost: 160, maint: 2, tech: "economics", prod: 2, prodPct: 0.1, note: "+2 production, +10% production." },
  { id: "operaHouse", name: "Opera House", cost: 160, maint: 1, tech: "acoustics", needs: "amphitheater", cul: 3, tour: 2, note: "+3 culture, +2 tourism. Requires an Amphitheater." },
  { id: "seaport", name: "Seaport", cost: 180, maint: 2, tech: "navigation", coast: true, needs: "harbor", gold: 2, prod: 2, note: "+2 gold, +2 production. Requires a Harbor. Coastal cities only." },
  { id: "arsenal", name: "Arsenal", cost: 210, maint: 2, tech: "metallurgy", needs: "castle", cityStr: 9, note: "+9 city defense strength. Requires a Castle." },
  { id: "publicSchool", name: "Public School", cost: 220, maint: 3, tech: "scientificTheory", needs: "university", sci: 3, sciPer2: 1, note: "+3 science, +1 science per 2 citizens. Requires a University." },
  { id: "museum", name: "Museum", cost: 240, maint: 2, tech: "radio", needs: "operaHouse", cul: 3, tour: 4, note: "+3 culture, +4 tourism. Requires an Opera House." },
  { id: "militaryAcademy", name: "Military Academy", cost: 240, maint: 2, tech: "militaryScience", needs: "armory", xpBonus: 15, note: "New units +15 experience. Requires an Armory." },
  { id: "stockExchange", name: "Stock Exchange", cost: 260, maint: 0, tech: "electricity", needs: "bank", gold: 3, goldPct: 0.33, note: "+3 gold, +33% gold. Requires a Bank." },
  { id: "medicalLab", name: "Medical Lab", cost: 280, maint: 3, tech: "refrigeration", needs: "hospital", food: 2, growthKeep: 0.25, note: "+2 food. Keeps an extra 25% of stored food on growth. Requires a Hospital." },
  { id: "researchLab", name: "Research Lab", cost: 300, maint: 3, tech: "massMedia", needs: "publicSchool", sci: 4, sciPct: 0.5, note: "+4 science, +50% science. Requires a Public School." },
  { id: "militaryBase", name: "Military Base", cost: 300, maint: 3, tech: "combustion", needs: "arsenal", cityStr: 12, note: "+12 city defense strength. Requires an Arsenal." },
  { id: "lighthouse", name: "Lighthouse", cost: 78, maint: 1, tech: "optics", coast: true, seaFood: 1, note: "+1 food on worked water tiles. Coastal cities only." },
  { id: "forge", name: "Forge", cost: 110, maint: 1, tech: "metalCasting", prodPct: 0.15, note: "+15% production." },
  { id: "aqueduct", name: "Aqueduct", cost: 110, maint: 1, tech: "engineering", growthKeep: 0.4, note: "Keeps 40% of the food bin when the city grows." },
  { id: "workshop", name: "Workshop", cost: 120, maint: 1, tech: "metalCasting", prod: 3, note: "+3 production." },
];

export const WONDERS: BldgDef[] = [
  { id: "pyramids", name: "Pyramids", cost: 175, maint: 0, tech: "masonry", wonder: true, cul: 1, onComplete: "worker", mods: [{ k: "workerSpeedPct", n: 0.25 }], note: "A free worker and +25% improvement speed. +1 culture." },
  { id: "stonehenge", name: "Stonehenge", cost: 180, maint: 0, tech: "calendar", wonder: true, faith: 4, cul: 1, note: "+4 faith, +1 culture." },
  { id: "greatLibrary", name: "Great Library", cost: 210, maint: 0, tech: "writing", wonder: true, sci: 3, onComplete: "freeTech", note: "+3 science and the technology you are researching, free." },
  { id: "oracle", name: "Oracle", cost: 220, maint: 0, tech: "philosophy", wonder: true, faith: 2, cul: 2, onComplete: "freePolicy", note: "A free social policy. +2 faith, +2 culture." },
  { id: "hangingGardens", name: "Hanging Gardens", cost: 230, maint: 0, tech: "mathematics", wonder: true, food: 4, happy: 1, note: "+4 food." },
  { id: "colossus", name: "Colossus", cost: 230, maint: 0, tech: "currency", wonder: true, gold: 5, tradeSlot: true, coast: true, note: "+5 gold and a trade slot. Must stand on the coast." },
  { id: "greatWall", name: "Great Wall", cost: 200, maint: 0, tech: "construction", wonder: true, cul: 1, mods: [{ k: "garrisonStr", n: 4 }], note: "+4 city defense in every city. +1 culture." },
  { id: "greatLighthouse", name: "Great Lighthouse", cost: 185, maint: 0, tech: "optics", wonder: true, coast: true, seaFood: 1, gold: 2, note: "+1 food on worked water and +2 gold. Must stand on the coast." },
  { id: "artemis", name: "Temple of the Hunt", cost: 175, maint: 0, tech: "archery", wonder: true, food: 2, happy: 1, note: "+2 food and faster growth." },
  { id: "concord", name: "Hall of Concord", cost: 260, maint: 0, tech: "theology", wonder: true, cul: 2, faith: 2, mods: [{ k: "happiness", n: 2 }], note: "Later wonder. +2 culture, +2 faith, and calmer cities. Counts toward Harmony victory." },
];

export const PROJECTS: BldgDef[] = [
  { id: "factory", name: "Factory", cost: 180, maint: 2, tech: "steam", prod: 4, note: "+4 production." },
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
  minEra?: "classical" | "medieval" | "renaissance";
}

export const TREES: TreeDef[] = [
  { id: "liberty", name: "Liberty", blurb: "Science and trade bonuses. Lower births, cohesion, and crisis rallies." },
  { id: "tradition", name: "Tradition", blurb: "Growth, fertility, and cohesion bonuses. Slower science." },
  { id: "command", name: "Command", blurb: "Military bonuses. Lower crime. Lower trust." },
  { id: "piety", name: "Piety", minEra: "classical", blurb: "Faith and church bonuses. Unlocks in the Classical era." },
  { id: "commerce", name: "Commerce", minEra: "medieval", blurb: "Gold, trade routes, and luxury happiness. Unlocks in the Medieval era." },
  { id: "exploration", name: "Exploration", minEra: "medieval", blurb: "Coastal and river-port cities, and naval production. Unlocks in the Medieval era." },
  { id: "rationalism", name: "Rationalism", minEra: "renaissance", blurb: "Science while happy and university output. Blocked by a hostile university. Unlocks in the Renaissance era." },
];

export const POLICIES: PolicyDef[] = [
  { id: "liberty", tree: "liberty", name: "Open square", opener: true, blurb: "+8% science, +1 gold on trade routes, +1 culture per city. Over time: lower births and cohesion.", mods: [{ k: "sciencePct", n: 0.08 }, { k: "tradeGold", n: 1 }, { k: "culturePerCity", n: 1 }] },
  { id: "libInquiry", tree: "liberty", name: "Inquiry", blurb: "+6% science.", mods: [{ k: "sciencePct", n: 0.06 }] },
  { id: "libCharter", tree: "liberty", name: "Merchants' charter", blurb: "Workers 25% faster and a free worker.", mods: [{ k: "workerSpeedPct", n: 0.25 }, { k: "freeWorker" }] },
  { id: "libPrivate", tree: "liberty", name: "Private life", blurb: "Settlers cost 25% less. +1 production per city. Suppressing vice costs more legitimacy.", mods: [{ k: "settlerCostPct", n: -0.25 }, { k: "prodPerCity", n: 1 }] },
  { id: "libFinish", tree: "liberty", name: "Open inquiry", finisher: true, blurb: "Granted with the opener and any two tenets. +5% science, -6% growth.", mods: [{ k: "sciencePct", n: 0.05 }, { k: "growthPct", n: -0.06 }] },
  { id: "tradition", tree: "tradition", name: "Hearth law", opener: true, blurb: "+8% growth, +1 faith in the capital and in every city.", mods: [{ k: "growthPct", n: 0.08 }, { k: "capitalFaith", n: 1 }, { k: "faithPerCity", n: 1 }] },
  { id: "tradHouse", tree: "tradition", name: "Fruitful households", blurb: "+3 food in the capital and +8% growth.", mods: [{ k: "capitalFood", n: 3 }, { k: "growthPct", n: 0.08 }] },
  { id: "tradCensure", tree: "tradition", name: "Censure", blurb: "+30% border growth, +2 culture in the capital.", mods: [{ k: "borderPct", n: 0.3 }, { k: "capitalCulture", n: 2 }] },
  { id: "tradParish", tree: "tradition", name: "Parish", blurb: "Shrines give +1 faith. Grants a free worker.", mods: [{ k: "shrineFaith", n: 1 }, { k: "freeWorker" }] },
  { id: "tradFinish", tree: "tradition", name: "Enduring people", finisher: true, blurb: "Granted with the opener and any two tenets. +10% growth, -6% science.", mods: [{ k: "growthPct", n: 0.1 }, { k: "sciencePct", n: -0.06 }] },
  { id: "command", tree: "command", name: "The writ", opener: true, blurb: "+10% military production and +25% strength against brigands.", mods: [{ k: "milProdPct", n: 0.1 }, { k: "combatBarb", n: 0.25 }] },
  { id: "comWatch", tree: "command", name: "Watch", blurb: "Garrisons cost nothing. +4 city strength with a garrison. Lowers crime and trust.", mods: [{ k: "garrisonFree" }, { k: "garrisonStr", n: 4 }] },
  { id: "comMuster", tree: "command", name: "Muster", blurb: "+15% strength beside a friend, and another +10% military production.", mods: [{ k: "combatFriend", n: 0.15 }, { k: "milProdPct", n: 0.1 }] },
  { id: "comPay", tree: "command", name: "Professional pay", blurb: "Unit upkeep -25%.", mods: [{ k: "upkeepPct", n: -0.25 }] },
  { id: "comFinish", tree: "command", name: "The standard", finisher: true, blurb: "Granted with the opener and any two tenets. +10% melee strength.", mods: [{ k: "meleePct", n: 0.1 }] },
  { id: "piety", tree: "piety", name: "Devotion", opener: true, blurb: "+1 faith per city and +1 faith from Shrines.", mods: [{ k: "faithPerCity", n: 1 }, { k: "shrineFaith", n: 1 }] },
  { id: "pietyClergy", tree: "piety", name: "Organized clergy", blurb: "+1 faith per city and +1 food from Shrines.", mods: [{ k: "faithPerCity", n: 1 }, { k: "shrineFood", n: 1 }] },
  { id: "pietyMandate", tree: "piety", name: "Mandate", blurb: "+2 happiness and +1 culture per city.", mods: [{ k: "happiness", n: 2 }, { k: "culturePerCity", n: 1 }] },
  { id: "pietyTolerance", tree: "piety", name: "Alms", blurb: "+8% growth and +1 faith per city.", mods: [{ k: "growthPct", n: 0.08 }, { k: "faithPerCity", n: 1 }] },
  { id: "pietyFinish", tree: "piety", name: "Sacred realm", finisher: true, blurb: "Granted with the opener and any two tenets. +2 faith per city and +2 happiness.", mods: [{ k: "faithPerCity", n: 2 }, { k: "happiness", n: 2 }] },
  { id: "commerce", tree: "commerce", name: "Guild charter", opener: true, blurb: "+2 gold on trade routes.", mods: [{ k: "tradeGold", n: 2 }] },
  { id: "comCaravans", tree: "commerce", name: "Wagon trains", blurb: "+2 gold on external trade routes and -15% unit upkeep.", mods: [{ k: "externalTradeGold", n: 2 }, { k: "upkeepPct", n: -0.15 }] },
  { id: "comMercantilism", tree: "commerce", name: "Mercantilism", blurb: "+1 happiness from Markets and +1 science per city.", mods: [{ k: "marketHappiness", n: 1 }, { k: "sciencePerCity", n: 1 }] },
  { id: "comProtectionism", tree: "commerce", name: "Protectionism", blurb: "+1 extra happiness from each unique luxury resource.", mods: [{ k: "luxHappyBonus", n: 1 }] },
  { id: "commerceFinish", tree: "commerce", name: "Free exchange", finisher: true, blurb: "Granted with the opener and any two tenets. +1 gold on trading posts and +2 trade gold.", mods: [{ k: "postGold", n: 1 }, { k: "tradeGold", n: 2 }] },
  { id: "exploration", tree: "exploration", name: "Maritime law", opener: true, blurb: "+1 production in coastal and river-port cities.", mods: [{ k: "coastalProd", n: 1 }] },
  { id: "expMaritime", tree: "exploration", name: "Harbor works", blurb: "+1 food and +1 production in coastal and river-port cities.", mods: [{ k: "coastalFood", n: 1 }, { k: "coastalProd", n: 1 }] },
  { id: "expNavigation", tree: "exploration", name: "Admiralty", blurb: "+15% military production and +2 trade gold.", mods: [{ k: "milProdPct", n: 0.15 }, { k: "tradeGold", n: 2 }] },
  { id: "expTreasure", tree: "exploration", name: "Merchant navy", blurb: "+1 happiness per coastal or river-port city.", mods: [{ k: "coastalHappy", n: 1 }] },
  { id: "explorationFinish", tree: "exploration", name: "Open seas", finisher: true, blurb: "Granted with the opener and any two tenets. +2 gold on external trade routes and +1 production per city.", mods: [{ k: "externalTradeGold", n: 2 }, { k: "prodPerCity", n: 1 }] },
  { id: "rationalism", tree: "rationalism", name: "Natural inquiry", opener: true, blurb: "+10% science while happiness is 0 or above.", mods: [{ k: "happySciencePct", n: 0.1 }] },
  { id: "ratSecularism", tree: "rationalism", name: "Secularism", blurb: "+2 science per city.", mods: [{ k: "sciencePerCity", n: 2 }] },
  { id: "ratHumanism", tree: "rationalism", name: "Humanism", blurb: "+10% science.", mods: [{ k: "sciencePct", n: 0.1 }] },
  { id: "ratSovereignty", tree: "rationalism", name: "Sovereignty", blurb: "+15% science while happiness is 0 or above.", mods: [{ k: "happySciencePct", n: 0.15 }] },
  { id: "rationalismFinish", tree: "rationalism", name: "Scientific method", finisher: true, blurb: "Granted with the opener and any two tenets. +15% science.", mods: [{ k: "sciencePct", n: 0.15 }] },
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
    blurb: "A dense river civilization with a legal hierarchy and many rites.",
    ua: "Hierarchy, family honor, many rites, and sanitation limits on growth.",
    personality: "pious",
    mods: [{ k: "faithPerCity", n: 1 }],
    bias: "river",
    traits: [
      { id: "hierarchy", name: "Varna order", text: "A legal hierarchy. High rank steadies unrest and slows settlers, science, and cohesion. Easing it angers those who hold rank." },
      { id: "izzat", name: "Family honor", text: "Public scandal — open vice, unrest, decadence — cuts family stability and legitimacy harder than it would elsewhere." },
      { id: "pluralism", name: "Many rites", text: "Shrines are plentiful and sectarian tension rises if one rite is privileged. Patronizing a second rite costs gold and the first clergy's patience." },
      { id: "sanitation", name: "The wards", text: "Each point of city population raises sickness. An aqueduct or a granary lowers that sickness. High sickness reduces growth." },
    ],
    cities: ["Pataliputra", "Kashi", "Ujjain", "Mathura", "Rajagriha", "Vidisha", "Kannauj", "Tamralipti", "Pratishthana", "Sanchi"],
    play: "Growth is limited by sanitation. Rank affects unrest. Privileging one rite raises sectarian tension.",
  },
  {
    id: "francia",
    name: "The Frankish Crown",
    leader: "The King at Paris",
    color: "#1d4e89",
    color2: "#d6c4a1",
    blurb: "A feudal crown with powerful lords and a strong church.",
    ua: "Fragmented lords, church-crown conflict, and hereditary succession.",
    personality: "mercantile",
    mods: [],
    bias: "forest",
    traits: [
      { id: "fragmentation", name: "Feudal fragmentation", text: "Cities beyond the capital work worse until roads and a real center exist. Extra cities feed noble power." },
      { id: "churchCrown", name: "Altar and palace", text: "A levy or a Command creed offends the church. Tithe and Tradition please it. A proud, corrupt church can schism." },
      { id: "primogeniture", name: "Primogeniture", text: "The crown is inherited, not elected. Name an heir or the lords will hold a crisis on their own calendar." },
    ],
    cities: ["Paris", "Orleans", "Reims", "Tours", "Lyon", "Toulouse", "Rouen", "Bordeaux", "Amiens", "Poitiers"],
    play: "Name an heir. Levy and Command policies lower church attitude. Extra cities raise noble power.",
  },
  {
    id: "zhongyuan",
    name: "Zhongyuan",
    leader: "The Court at Luoyang",
    color: "#9f1239",
    color2: "#f3e6b8",
    blurb: "An agrarian empire of rivers and registers, ruled through examinations.",
    ua: "The mandate, a scholar-official elite, and tribute or raids from the grassland frontier.",
    personality: "scholarly",
    mods: [],
    bias: "plains",
    traits: [
      { id: "mandate", name: "Mandate of Heaven", text: "If legitimacy stays low, the mandate is judged failed. The dynasty renews in scandal: unrest, a thinner treasury, decadence cut down." },
      { id: "exams", name: "Examination elite", text: "Each library adds science and subtracts military production." },
      { id: "steppe", name: "Steppe pressure", text: "On a timer, steppe nomads demand tribute. Pay, or lose legitimacy and quiet on the frontier." },
    ],
    cities: ["Luoyang", "Chang'an", "Kaifeng", "Chengdu", "Yangzhou", "Taiyuan", "Xiangyang", "Jingzhou", "Hangzhou", "Ye"],
    play: "Low legitimacy can fail the mandate. Libraries add science and reduce military production. Steppe tribute is due on a timer.",
  },
  {
    id: "muscovy",
    name: "Muscovy",
    leader: "The Grand Prince",
    color: "#3f6212",
    color2: "#e7e5e4",
    blurb: "A forest principality with a prince, boyars, and bound villages.",
    ua: "Serfdom, boyar power, and frontier cities that need garrisons.",
    personality: "aggressive",
    mods: [],
    bias: "inland",
    traits: [
      { id: "serfdom", name: "Serfdom", text: "Bound labor raises food and production and the cost of settlers. It caps the commons and drains cohesion. Freeing them enrages the boyars." },
      { id: "boyars", name: "Boyars", text: "The boyars are a second power beside the crown. A tithe or a mass levy spends extra legitimacy. They are strong even when loyal." },
      { id: "frontier", name: "The long frontier", text: "A city far from the capital yields extra food while a garrison is present. Without a garrison, that city loses the extra food." },
    ],
    cities: ["Moscow", "Vladimir", "Novgorod", "Tver", "Yaroslavl", "Smolensk", "Ryazan", "Suzdal", "Vologda", "Nizhny"],
    play: "Serfdom raises food and production and raises settler cost. Distant cities yield extra food only while garrisoned.",
  },
];

export const CIV_BY: Record<string, CivDef> = Object.fromEntries(CIVS.map((c) => [c.id, c]));

export const NATURALS: Record<string, { name: string; note: string; food: number; prod: number; gold: number; cul: number; faith: number; happy: number }> = {
  oldgrove: { name: "The Old Grove", note: "Worked: +1 food, +1 production, +2 culture. Owned: cohesion steadies.", food: 1, prod: 1, gold: 0, cul: 2, faith: 0, happy: 1 },
  quietwell: { name: "The Quiet Well", note: "Worked: +2 food, +2 faith. Owned: cohesion steadies.", food: 2, prod: 0, gold: 0, cul: 0, faith: 2, happy: 1 },
};

export const TAXES: { id: "tithe" | "assessment" | "levy"; name: string; line: string }[] = [
  { id: "tithe", name: "Tithe", line: "City gold −30%. Growth +10%. The commons prefer it. Merchants add +1 gold to each trade route." },
  { id: "assessment", name: "Assessment", line: "Baseline tax. No extra mood change." },
  { id: "levy", name: "Levy", line: "City gold +40%. Growth −25%. The commons resent a peacetime levy. Military production +15%. Each trade route loses 1 gold." },
];

export const STANCES: { id: "hard" | "sound" | "open"; name: string; line: string }[] = [
  { id: "hard", name: "Hard coin", line: "Inflation falls. Unit upkeep −15%. Production −10%. Trade gold +20%. Borrowing is cheaper." },
  { id: "sound", name: "Sound standard", line: "Inflation drifts toward 6%. No other modifiers." },
  { id: "open", name: "Open mint", line: "Production +15% and growth +10% while inflation is under 35. Inflation rises fast. Trade and pay rot with prices. Purchases are 10% cheaper." },
];

export function policyCost(index: number): number {
  const t = RULES.policyCosts;
  if (index < t.length) return t[index];
  return t[t.length - 1] + (index - t.length + 1) * 60;
}

export const RESEARCH_PREFS: Record<Personality, string[]> = {
  scholarly: ["writing", "calendar", "philosophy", "pottery", "currency", "drama", "mathematics", "optics", "engineering", "mining", "masonry", "construction", "metalCasting", "theology", "feudalism", "civilService", "education", "compass", "guilds", "printing", "acoustics", "astronomy", "banking", "economics", "architecture", "scientificTheory", "biology", "steam", "industry", "electricity", "refrigeration", "radio", "massMedia", "continuityThesis", "animalHusbandry", "archery", "bronzeWorking", "wheel", "sailing", "trapping", "horsebackRiding", "ironWorking", "steel", "physics", "machinery", "chivalry", "gunpowder", "chemistry", "metallurgy", "navigation", "fertilizer", "militaryScience", "rifling", "dynamite", "replaceableParts", "combustion"],
  aggressive: ["mining", "archery", "bronzeWorking", "animalHusbandry", "wheel", "ironWorking", "horsebackRiding", "masonry", "mathematics", "construction", "metalCasting", "pottery", "trapping", "currency", "engineering", "writing", "calendar", "sailing", "philosophy", "optics", "drama", "feudalism", "steel", "civilService", "chivalry", "physics", "machinery", "guilds", "theology", "education", "gunpowder", "metallurgy", "chemistry", "printing", "banking", "economics", "steam", "rifling", "militaryScience", "fertilizer", "dynamite", "industry", "scientificTheory", "electricity", "replaceableParts", "combustion", "massMedia", "continuityThesis"],
  mercantile: ["pottery", "animalHusbandry", "wheel", "writing", "mining", "masonry", "mathematics", "currency", "sailing", "calendar", "trapping", "optics", "philosophy", "drama", "engineering", "construction", "bronzeWorking", "archery", "horsebackRiding", "ironWorking", "metalCasting", "feudalism", "civilService", "guilds", "compass", "theology", "education", "printing", "banking", "economics", "astronomy", "navigation", "acoustics", "architecture", "steam", "scientificTheory", "industry", "biology", "electricity", "refrigeration", "massMedia", "continuityThesis"],
  pious: ["pottery", "calendar", "writing", "philosophy", "animalHusbandry", "mining", "masonry", "drama", "sailing", "trapping", "wheel", "currency", "mathematics", "optics", "engineering", "archery", "bronzeWorking", "construction", "horsebackRiding", "ironWorking", "metalCasting", "theology", "feudalism", "civilService", "education", "guilds", "printing", "acoustics", "banking", "economics", "architecture", "scientificTheory", "biology", "steam", "industry", "electricity", "radio", "massMedia", "continuityThesis"],
};

export const BUILD_PREFS: Record<Personality, string[]> = {
  scholarly: ["library", "university", "publicSchool", "researchLab", "monument", "granary", "shrine", "amphitheater", "operaHouse", "museum", "market", "bank", "stockExchange", "mint", "temple", "aqueduct", "hospital", "medicalLab", "workshop", "windmill", "colosseum", "circus", "zoo", "stadium", "garden", "walls", "barracks", "lighthouse", "harbor", "seaport", "forge", "watermill"],
  aggressive: ["barracks", "armory", "militaryAcademy", "stable", "walls", "castle", "arsenal", "militaryBase", "monument", "granary", "forge", "workshop", "windmill", "colosseum", "circus", "zoo", "stadium", "market", "bank", "library", "university", "shrine", "mint", "temple", "amphitheater", "aqueduct", "hospital", "lighthouse", "harbor", "seaport", "watermill"],
  mercantile: ["monument", "market", "bank", "stockExchange", "mint", "harbor", "seaport", "granary", "library", "university", "publicSchool", "watermill", "lighthouse", "colosseum", "circus", "zoo", "stadium", "workshop", "windmill", "shrine", "temple", "amphitheater", "operaHouse", "walls", "barracks", "forge", "aqueduct", "hospital"],
  pious: ["shrine", "monument", "granary", "temple", "cathedral", "garden", "stonehenge", "library", "university", "publicSchool", "amphitheater", "operaHouse", "museum", "colosseum", "circus", "zoo", "stadium", "market", "bank", "aqueduct", "hospital", "mint", "walls", "workshop", "barracks", "lighthouse", "harbor", "forge", "watermill"],
};
