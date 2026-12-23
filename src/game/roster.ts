import { NATIVE_FOLK, TRIBES, TRIBE_BY, type TribeDef } from "./peoples";

export interface RosterRow {
  id: string;
  name: string;
  people: string;
  sphere: string;
  home: string;
  folk: string;
  pop: number;
  mil: number;
  econ: number;
  terrain: string;
  trait: string;
  difficulty: string;
  lang: string;
  bias: TribeDef["bias"];
  region: { x: number; y: number };
  faith?: string;
}

/** The 36-people pool from the approved design. Stats are the design's 1-5 ratings. */
export const ROSTER: RosterRow[] = [
  { id: "franks", name: "Franks", people: "Germanic", sphere: "Northern Europe", home: "Rhine and Gaul", folk: "Germanic folk", pop: 4, mil: 4, econ: 3, terrain: "Rich farmland", trait: "Sword and Cross: converting to a world faith gives +20 legitimacy and Church loyalty.", difficulty: "Easy", lang: "germanic", bias: "river", region: { x: 0.42, y: 0.32 } },
  { id: "saxons", name: "Saxons", people: "Germanic", sphere: "Northern Europe", home: "North German plain, Britain", folk: "Germanic folk", pop: 3, mil: 4, econ: 2, terrain: "Forest, coast", trait: "Folkmoot: Republic and Confederation cost less.", difficulty: "Medium", lang: "germanic", bias: "forest", region: { x: 0.44, y: 0.28 } },
  { id: "norse", name: "Norse", people: "Germanic", sphere: "Northern Europe", home: "Scandinavia", folk: "Norse folk", pop: 2, mil: 4, econ: 3, terrain: "Fjords, coast", trait: "Longships: raiding and early sea travel.", difficulty: "Medium", lang: "germanic", bias: "coast", region: { x: 0.46, y: 0.18 } },
  { id: "goths", name: "Goths", people: "Germanic", sphere: "Northern Europe", home: "Black Sea to Danube", folk: "Germanic folk", pop: 3, mil: 5, econ: 2, terrain: "Plains, rivers", trait: "Federates: can serve a great empire as vassals.", difficulty: "Medium", lang: "germanic", bias: "plains", region: { x: 0.52, y: 0.34 } },
  { id: "lombards", name: "Lombards", people: "Germanic", sphere: "Southern Europe", home: "Danube to Italy", folk: "Germanic folk", pop: 2, mil: 4, econ: 3, terrain: "Hills", trait: "Duchies: the Nobility starts powerful.", difficulty: "Hard", lang: "germanic", bias: "inland", region: { x: 0.46, y: 0.36 } },
  { id: "latins", name: "Latins", people: "Latin", sphere: "Southern Europe", home: "Italy", folk: "Latin folk", pop: 3, mil: 3, econ: 4, terrain: "Hills, coast", trait: "Law and Roads: cheaper roads, +loyalty in conquered cities.", difficulty: "Easy", lang: "romance", bias: "coast", region: { x: 0.47, y: 0.40 } },
  { id: "hellenes", name: "Hellenes", people: "Greek", sphere: "Southern Europe", home: "Greece and Aegean", folk: "Hellenic folk", pop: 3, mil: 3, econ: 4, terrain: "Islands, hills", trait: "Polis: universities and culture start early.", difficulty: "Medium", lang: "greek", bias: "coast", region: { x: 0.52, y: 0.42 } },
  { id: "iberians", name: "Iberians", people: "Iberian", sphere: "Southern Europe", home: "Iberia", folk: "Iberian folk", pop: 3, mil: 3, econ: 3, terrain: "Mountains, coast", trait: "Reconquest: +faith and +military when defending home.", difficulty: "Medium", lang: "romance", bias: "coast", region: { x: 0.36, y: 0.42 } },
  { id: "gauls", name: "Gauls", people: "Celtic", sphere: "Celtic", home: "Gaul", folk: "Celtic folk", pop: 4, mil: 4, econ: 3, terrain: "Farmland, forest", trait: "Druids: the folk faith decays slowly.", difficulty: "Medium", lang: "celtic", bias: "forest", region: { x: 0.40, y: 0.34 } },
  { id: "britons", name: "Britons", people: "Celtic", sphere: "Celtic", home: "Britain and Ireland", folk: "Celtic folk", pop: 2, mil: 3, econ: 2, terrain: "Isles, hills", trait: "Island Refuge: hard to invade; slow assimilation.", difficulty: "Hard", lang: "celtic", bias: "coast", region: { x: 0.36, y: 0.26 } },
  { id: "rus", name: "Rus", people: "Slavic", sphere: "Slavic", home: "Dnieper and Novgorod", folk: "Slavic folk", pop: 3, mil: 3, econ: 3, terrain: "Rivers, forest", trait: "River Trade: the Merchants start strong.", difficulty: "Medium", lang: "slavic", bias: "river", region: { x: 0.54, y: 0.26 } },
  { id: "poles", name: "Poles", people: "Slavic", sphere: "Slavic", home: "Vistula", folk: "Slavic folk", pop: 3, mil: 3, econ: 2, terrain: "Plains", trait: "Noble Liberty: Aristocracy is cheap but unstable.", difficulty: "Medium", lang: "slavic", bias: "plains", region: { x: 0.50, y: 0.30 } },
  { id: "serbs", name: "Serbs", people: "Slavic", sphere: "Slavic", home: "Balkans", folk: "Slavic folk", pop: 2, mil: 4, econ: 2, terrain: "Mountains", trait: "Mountain Hearth: identity survives foreign rule.", difficulty: "Hard", lang: "slavic", bias: "inland", region: { x: 0.52, y: 0.38 } },
  { id: "scythians", name: "Scythians", people: "Iranian", sphere: "Steppe", home: "Pontic steppe", folk: "Steppe folk", pop: 2, mil: 5, econ: 2, terrain: "Steppe", trait: "Horse Archers: fast mounted units.", difficulty: "Hard", lang: "iranian", bias: "plains", region: { x: 0.58, y: 0.32 } },
  { id: "turks", name: "Turks", people: "Turkic", sphere: "Steppe", home: "Central Asian steppe", folk: "Steppe folk", pop: 3, mil: 5, econ: 2, terrain: "Steppe", trait: "Many Faiths: adopts neighbors' faiths easily.", difficulty: "Medium", lang: "turkic", bias: "plains", region: { x: 0.66, y: 0.32 } },
  { id: "mongols", name: "Mongols", people: "Mongolic", sphere: "Steppe", home: "Mongolian steppe", folk: "Steppe folk", pop: 2, mil: 5, econ: 1, terrain: "Steppe", trait: "Khanate: conquest is cheap; the realm can split.", difficulty: "Hard", lang: "mongolic", bias: "plains", region: { x: 0.78, y: 0.28 } },
  { id: "arabs", name: "Arabs", people: "Arab", sphere: "Arab", home: "Arabian peninsula", folk: "Arab folk", pop: 2, mil: 3, econ: 3, terrain: "Desert, oases", trait: "Caravan: desert trade; growth if united under a world faith.", difficulty: "Hard", lang: "semitic", bias: "inland", region: { x: 0.58, y: 0.50 } },
  { id: "persians", name: "Persians", people: "Persian", sphere: "Persian", home: "Iranian plateau", folk: "Persian folk", pop: 4, mil: 3, econ: 4, terrain: "Plateau, rivers", trait: "Satrapies: distant peoples cause less unrest.", difficulty: "Easy", lang: "iranian", bias: "river", region: { x: 0.62, y: 0.42 } },
  { id: "indo-aryans", name: "Indo-Aryans", people: "Indian", sphere: "Indian", home: "Ganges plain", folk: "Indian folk", pop: 5, mil: 3, econ: 3, terrain: "River plains", trait: "Dharma: order through duty; reforms are slow.", difficulty: "Easy", lang: "indic", bias: "river", region: { x: 0.70, y: 0.48 } },
  { id: "tamils", name: "Tamils", people: "Dravidian", sphere: "Indian", home: "South India", folk: "Indian folk", pop: 4, mil: 3, econ: 4, terrain: "Coast, tropics", trait: "Sea Kingdoms: sea trade; temples are economic hubs.", difficulty: "Medium", lang: "dravidian", bias: "coast", region: { x: 0.72, y: 0.56 } },
  { id: "han", name: "Han", people: "Sinitic", sphere: "East Asian", home: "Yellow River", folk: "Chinese folk", pop: 5, mil: 3, econ: 4, terrain: "River plains", trait: "Mandate of Heaven: legitimacy swings hard.", difficulty: "Easy", lang: "sinitic", bias: "river", region: { x: 0.82, y: 0.40 } },
  { id: "yamato", name: "Yamato", people: "Japonic", sphere: "East Asian", home: "Japan", folk: "Japanese folk", pop: 3, mil: 4, econ: 3, terrain: "Islands, mountains", trait: "Island Court: hard to invade.", difficulty: "Medium", lang: "japonic", bias: "coast", region: { x: 0.90, y: 0.38 } },
  { id: "koreans", name: "Koreans", people: "Koreanic", sphere: "East Asian", home: "Korea and Manchuria", folk: "Korean folk", pop: 3, mil: 4, econ: 3, terrain: "Mountains", trait: "Fortress Line: strong forts.", difficulty: "Hard", lang: "koreanic", bias: "inland", region: { x: 0.86, y: 0.36 } },
  { id: "khmer", name: "Khmer", people: "Austroasiatic", sphere: "Southeast Asian", home: "Mekong", folk: "Southeast Asian folk", pop: 3, mil: 3, econ: 3, terrain: "Rivers, jungle", trait: "Water Works: irrigation boosts food.", difficulty: "Medium", lang: "austroasiatic", bias: "river", region: { x: 0.80, y: 0.56 } },
  { id: "egyptians", name: "Egyptians", people: "Egyptian", sphere: "North Africa", home: "Nile", folk: "Egyptian folk", pop: 5, mil: 2, econ: 4, terrain: "River, desert", trait: "Gift of the Nile: huge food, fragile trade.", difficulty: "Easy", lang: "egyptian", bias: "river", region: { x: 0.52, y: 0.50 } },
  { id: "aksumites", name: "Aksumites", people: "Horn", sphere: "Horn of Africa", home: "Ethiopian highlands", folk: "Horn folk", pop: 3, mil: 3, econ: 3, terrain: "Highlands, Red Sea", trait: "Red Sea Gate and Open Hearth.", difficulty: "Medium", lang: "ethiosemitic", bias: "inland", region: { x: 0.56, y: 0.58 } },
  { id: "mande", name: "Mande", people: "West African", sphere: "Sahel", home: "Niger river", folk: "West African folk", pop: 4, mil: 3, econ: 4, terrain: "Savanna, river", trait: "Gold of the Sahel and Open Hearth.", difficulty: "Medium", lang: "mande", bias: "river", region: { x: 0.38, y: 0.54 } },
  { id: "bantu", name: "Bantu", people: "Bantu", sphere: "Bantu", home: "Central and Southern Africa", folk: "Bantu folk", pop: 4, mil: 3, econ: 2, terrain: "Forest, savanna", trait: "Iron and Migration and Open Hearth.", difficulty: "Hard", lang: "bantu", bias: "forest", region: { x: 0.48, y: 0.68 } },
  { id: "swahili", name: "Swahili", people: "Bantu-coastal", sphere: "Swahili coast", home: "East African coast", folk: "Bantu folk", pop: 2, mil: 2, econ: 4, terrain: "Coast", trait: "Monsoon Ports and Open Hearth.", difficulty: "Hard", lang: "swahili", bias: "coast", region: { x: 0.56, y: 0.66 } },
  { id: "hebrews", name: "Hebrews", people: "Hebrew", sphere: "Levant", home: "Judean and Samarian hills", folk: "Judaism", pop: 2, mil: 3, econ: 3, terrain: "Hills, small land", trait: "Covenant and Law: identity decays at half speed, including in diaspora.", difficulty: "Hard", lang: "hebrew", bias: "inland", region: { x: 0.545, y: 0.455 }, faith: "judaism" },
  { id: "phoenicians", name: "Phoenicians", people: "Canaanite", sphere: "Levant", home: "Lebanese coast", folk: "Canaanite folk", pop: 2, mil: 2, econ: 5, terrain: "Coast, cedar", trait: "Alphabet and Colonies: the best early sea trade.", difficulty: "Medium", lang: "canaanite", bias: "coast", region: { x: 0.55, y: 0.44 } },
  { id: "arameans", name: "Arameans", people: "Aramaic", sphere: "Levant", home: "Syria", folk: "Aramean folk", pop: 3, mil: 3, econ: 3, terrain: "Steppe edge, oases", trait: "Lingua Franca: shared trade speech lowers distance.", difficulty: "Medium", lang: "aramaic", bias: "inland", region: { x: 0.56, y: 0.43 } },
  { id: "philistines", name: "Philistines", people: "Aegean", sphere: "Levant", home: "Southern coast", folk: "Philistine folk", pop: 2, mil: 4, econ: 3, terrain: "Coast, plain", trait: "Sea People Iron: early iron; their culture assimilates quickly.", difficulty: "Hard", lang: "aegean", bias: "coast", region: { x: 0.535, y: 0.465 } },
  { id: "samaritans", name: "Samaritans", people: "Hebrew-related", sphere: "Levant", home: "Mount Gerizim", folk: "Samaritan faith", pop: 1, mil: 2, econ: 2, terrain: "Hills", trait: "Remnant: identity almost never decays.", difficulty: "Very hard", lang: "hebrew", bias: "inland", region: { x: 0.548, y: 0.448 }, faith: "samaritan" },
  { id: "transjordanians", name: "Transjordanians", people: "Canaanite-related", sphere: "Levant", home: "East of the Jordan", folk: "Transjordanian folk", pop: 2, mil: 3, econ: 3, terrain: "Highlands", trait: "King's Highway: taxes caravans.", difficulty: "Medium", lang: "canaanite", bias: "inland", region: { x: 0.558, y: 0.458 } },
  { id: "nabataeans", name: "Nabataeans", people: "Arab-related", sphere: "Levant", home: "Petra and the Negev", folk: "Arab folk", pop: 1, mil: 2, econ: 4, terrain: "Desert", trait: "Cisterns and Caravans.", difficulty: "Hard", lang: "semitic", bias: "inland", region: { x: 0.552, y: 0.475 } },
];

export const ROSTER_BY: Record<string, RosterRow> = Object.fromEntries(ROSTER.map((r) => [r.id, r]));

const ALIAS: Record<string, string> = {
  frankish: "franks", saxon: "saxons", lombard: "lombards", iberian: "iberians",
  hijazi: "arabs", pars: "persians", magadha: "indo-aryans", chola: "tamils",
  mali: "mande", amhara: "aksumites", kilwa: "swahili", kongo: "bantu",
};

function folkId(row: RosterRow): string {
  if (row.faith) return row.faith;
  const hit = NATIVE_FOLK.find((f) => f.name === row.folk);
  if (hit) return hit.id;
  return `folk-${row.id}`;
}

function ensureFolkNames() {
  for (const row of ROSTER) {
    const id = folkId(row);
    if (!NATIVE_FOLK.some((f) => f.id === id)) NATIVE_FOLK.push({ id, name: row.folk, doctrine: `${row.folk}. Native folk faith.` });
  }
}

const CITY_NAMES: Record<string, string[]> = {
  franks: ["Paris", "Tournai", "Reims", "Soissons"],
  saxons: ["Hamburg", "Bremen", "Verden", "Minden"],
  norse: ["Nidaros", "Kaupang", "Tunsberg", "Sarpsborg"],
  goths: ["Tyras", "Olbia", "Noviodunum", "Carsium"],
  lombards: ["Pavia", "Milan", "Verona", "Benevento"],
  latins: ["Rome", "Ostia", "Tibur", "Praeneste"],
  hellenes: ["Athens", "Corinth", "Thebes", "Argos"],
  iberians: ["Tarraco", "Saguntum", "Gades", "Emerita"],
  gauls: ["Bibracte", "Gergovia", "Alesia", "Lutetia"],
  britons: ["Camulodunum", "Eboracum", "Londinium", "Isca"],
  rus: ["Kyiv", "Chernihiv", "Pereiaslav", "Liubech"],
  poles: ["Gniezno", "Poznan", "Kruszwica", "Plock"],
  serbs: ["Ras", "Stari Bar", "Skadar", "Nis"],
  scythians: ["Kamianka", "Bilsk", "Gelonus", "Tyras"],
  turks: ["Taraz", "Balasagun", "Suyab", "Otrar"],
  mongols: ["Avarga", "Karakorum", "Kharkhorin", "Bars"],
  arabs: ["Mecca", "Medina", "Taif", "Jeddah"],
  persians: ["Istakhr", "Shiraz", "Firuzabad", "Yazd"],
  "indo-aryans": ["Pataliputra", "Rajagriha", "Varanasi", "Gaya"],
  tamils: ["Thanjavur", "Kanchi", "Madurai", "Nagapattinam"],
  han: ["Luoyang", "Chang'an", "Kaifeng", "Ye"],
  yamato: ["Nara", "Osaka", "Izumo", "Kyushu"],
  koreans: ["Pyongyang", "Gyeongju", "Buyeo", "Wirye"],
  khmer: ["Angkor", "Hariharalaya", "Vyadhapura", "Isanapura"],
  egyptians: ["Memphis", "Thebes", "Heliopolis", "Abydos"],
  aksumites: ["Axum", "Adulis", "Yeha", "Matara"],
  mande: ["Niani", "Kangaba", "Timbuktu", "Djenne"],
  bantu: ["Mbanza Kongo", "Sonyo", "Mpemba", "Nsundi"],
  swahili: ["Kilwa", "Mombasa", "Malindi", "Gedi"],
  hebrews: ["Jerusalem", "Hebron", "Bethlehem", "Shiloh"],
  phoenicians: ["Tyre", "Sidon", "Byblos", "Berytus"],
  arameans: ["Damascus", "Hamath", "Arpad", "Zobah"],
  philistines: ["Gaza", "Ashkelon", "Ashdod", "Ekron"],
  samaritans: ["Shechem", "Gerizim", "Samaria", "Tirzah"],
  transjordanians: ["Rabbah", "Heshbon", "Dibon", "Medeba"],
  nabataeans: ["Petra", "Avdat", "Hegra", "Bosra"],
};

function cityNames(id: string, name: string): string[] {
  return CITY_NAMES[id] ?? [`${name} Town`, `${name} Market`, `${name} Crossing`, `${name} Hill`];
}

function synth(row: RosterRow): TribeDef {
  const faith = folkId(row);
  return {
    id: row.id,
    name: row.name,
    sphere: row.sphere,
    package: row.lang === "sinitic" ? "zhongyuan" : row.lang === "indic" || row.lang === "dravidian" ? "hindustan" : row.lang === "slavic" ? "muscovy" : "francia",
    lang: row.lang,
    dialect: row.people,
    customs: row.trait,
    law: "folk",
    faith,
    communities: [{ id: faith, share: 100 }],
    mechanics: row.sphere === "Sahel" || row.sphere === "Horn of Africa" || row.sphere === "Swahili coast" || row.sphere === "Bantu" ? ["open-hearth"] : [],
    traits: [{ id: row.id, name: row.trait.split(":")[0], text: row.trait }],
    blurb: `${row.people}. ${row.home}. ${row.trait}`,
    challenges: `${row.difficulty}. ${row.terrain}.`,
    kin: ROSTER.filter((o) => o.sphere === row.sphere && o.id !== row.id).map((o) => o.id),
    cities: cityNames(row.id, row.name),
    leader: `The ${row.name} council`,
    color: "#8a6232",
    personality: row.mil >= 5 ? "aggressive" : row.econ >= 4 ? "mercantile" : "pious",
    bias: row.bias,
    history: [row.sphere, row.home],
  };
}

export function installRoster() {
  ensureFolkNames();
  for (const row of ROSTER) {
    if (TRIBE_BY[row.id]) continue;
    const alias = Object.entries(ALIAS).find(([, v]) => v === row.id)?.[0];
    const base = alias && TRIBE_BY[alias] ? { ...TRIBE_BY[alias], id: row.id, name: row.name } : synth(row);
    TRIBES.push(base);
    TRIBE_BY[row.id] = base;
  }
}

installRoster();

export function rosterId(id: string): string {
  if (ROSTER_BY[id]) return id;
  if (ALIAS[id]) return ALIAS[id];
  if (id === "hindustan") return "indo-aryans";
  if (id === "zhongyuan") return "han";
  if (id === "francia") return "franks";
  if (id === "muscovy") return "rus";
  return "franks";
}

/** 30 of 36 on Normal, 20 on Small, 36 on Large. Every sphere kept. Related tribes stay. */
export function pickRoster(playerId: string, count: number): string[] {
  const player = rosterId(playerId);
  const picked = [player];
  const spheres = [...new Set(ROSTER.map((r) => r.sphere))];
  for (const sphere of spheres) {
    if (picked.length >= count) break;
    const row = ROSTER.find((r) => r.sphere === sphere && !picked.includes(r.id));
    if (row) picked.push(row.id);
  }
  for (const row of ROSTER) {
    if (picked.length >= count) break;
    if (!picked.includes(row.id)) picked.push(row.id);
  }
  return picked.slice(0, count);
}

export function mapSpec(size: "small" | "normal" | "large") {
  if (size === "small") return { w: 112, h: 112, tribes: 20 };
  if (size === "large") return { w: 176, h: 176, tribes: 36 };
  return { w: 144, h: 144, tribes: 30 };
}
