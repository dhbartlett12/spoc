import type { Personality } from "./types";

export interface SphereDef {
  id: string;
  name: string;
  blurb: string;
}

export interface TribeDef {
  id: string;
  name: string;
  sphere: string;
  /** Existing mechanical package. Traits fire only from `mechanics`, not from this id. */
  package: string;
  lang: string;
  dialect: string;
  customs: string;
  law: "folk" | "roman" | "custom" | "sharia" | "dharma" | "rite" | "kin";
  faith: string;
  communities: { id: string; share: number }[];
  mechanics: string[];
  traits: { id: string; name: string; text: string }[];
  blurb: string;
  challenges: string;
  kin: string[];
  cities: string[];
  leader: string;
  color: string;
  personality: Personality;
  bias: "river" | "plains" | "forest" | "inland" | "coast";
  /** Sits on the border of this other sphere. */
  mixed?: string;
  history: string[];
}

export const SPHERES: SphereDef[] = [
  { id: "north", name: "Northern Europe", blurb: "Germanic languages, customary law, rye and beer. Later more open to reform preaching." },
  { id: "south", name: "Southern Europe", blurb: "Romance languages, Roman law, a Latin church, wine, olive, and wheat." },
  { id: "orthodox", name: "Orthodox East", blurb: "Slavic speech and custom. Folk rites at the start. An autocephalous church is a later adoption." },
  { id: "arab", name: "Arab", blurb: "Arabic speech, tribal sanctuaries, and caravan trade. Islam as public law is a later adoption." },
  { id: "persian", name: "Persian", blurb: "Iranian languages, old kingship traditions, and a plateau of cities and fire temples." },
  { id: "chinese", name: "Chinese", blurb: "Sinitic speech, the written standard, and a state that rules by rite and register." },
  { id: "indic", name: "Indic", blurb: "Indic languages, many rites in one social order, and dense river settlement." },
  { id: "sahel", name: "West African and Sahel", blurb: "Mali, Songhai, Hausa, Yoruba, Akan. Islam and older rites, and gold across the desert." },
  { id: "horn", name: "Horn of Africa", blurb: "Highland traditional rites, Ge'ez as a later learned script, and old claims of kingship. A monastic church is adopted later." },
  { id: "swahili", name: "Swahili coast", blurb: "Coastal Bantu towns facing the Indian Ocean. Folk rites first. Islam is a later house." },
  { id: "bantu", name: "Bantu central and southern", blurb: "Kinship chiefdoms, cattle, and ancestors. Kongo, the Zimbabwe plateau, and later kingdoms." },
];

const LEGACY: Record<string, string> = {
  hindustan: "magadha",
  francia: "frankish",
  zhongyuan: "han",
  muscovy: "muscovite",
};

function tribe(
  partial: Omit<TribeDef, "communities"> & { communities: { id: string; share: number }[] },
): TribeDef {
  return partial;
}

export const TRIBES: TribeDef[] = [
  tribe({
    id: "norse", name: "Norse", sphere: "north", package: "francia", lang: "germanic", dialect: "Old Norse",
    customs: "Thing assemblies, oaths, and ship-levy", law: "folk", faith: "folk",
    communities: [{ id: "folk", share: 88 }, { id: "catholic", share: 12 }],
    mechanics: [],
    traits: [{ id: "ships", name: "Ship levy", text: "Ship levy." }],
    blurb: "Norse. Speech: Old Norse. Starting faith: folk.",
    challenges: "Related peoples: saxon, anglo, frankish.",
    kin: ["saxon", "anglo", "frankish"],
    cities: ["Nidaros", "Kaupang", "Tunsberg", "Sarpsborg"],
    leader: "A speaker of the thing", color: "#1d4e89", personality: "aggressive", bias: "coast", history: ["germanic", "north-sea"],
  }),
  tribe({
    id: "frankish", name: "Salian Franks", sphere: "north", package: "francia", lang: "germanic", dialect: "Frankish",
    customs: "Salic custom and household rites", law: "folk", faith: "folk-germanic",
    communities: [{ id: "catholic", share: 90 }, { id: "folk", share: 8 }, { id: "jewish", share: 2 }],
    mechanics: ["fragmentation", "churchCrown", "primogeniture"],
    traits: [
      { id: "fragmentation", name: "Feudal fragmentation", text: "Feudal fragmentation." },
      { id: "churchCrown", name: "Altar and palace", text: "Altar and palace." },
      { id: "primogeniture", name: "Primogeniture", text: "Primogeniture." },
    ],
    blurb: "Salian Franks. Speech: Frankish. Starting faith: folk-germanic.",
    challenges: "Related peoples: burgundian, saxon, lombard.",
    kin: ["burgundian", "saxon", "lombard"],
    cities: ["Paris", "Tournai", "Reims", "Soissons"],
    leader: "King of the Salian Franks", color: "#1e3a5f", personality: "mercantile", bias: "forest", history: ["germanic", "latin-church"],
  }),
  tribe({
    id: "saxon", name: "Saxons", sphere: "north", package: "francia", lang: "germanic", dialect: "Old Saxon",
    customs: "Local custom and a distrust of southern kings", law: "folk", faith: "folk",
    communities: [{ id: "folk", share: 70 }, { id: "catholic", share: 30 }],
    mechanics: [],
    traits: [{ id: "custom", name: "Unwritten law", text: "Unwritten law." }],
    blurb: "Saxons. Speech: Old Saxon. Starting faith: folk.",
    challenges: "Related peoples: norse, anglo, frankish.",
    kin: ["norse", "anglo", "frankish"],
    cities: ["Hamburg", "Bremen", "Verden", "Minden"],
    leader: "A Saxon duke", color: "#3f6212", personality: "aggressive", bias: "plains", history: ["germanic", "north-sea"],
  }),
  tribe({
    id: "anglo", name: "Anglo-Saxons", sphere: "north", package: "francia", lang: "germanic", dialect: "Old English",
    customs: "Shire, hundred, and bookland", law: "folk", faith: "catholic",
    communities: [{ id: "catholic", share: 84 }, { id: "folk", share: 16 }],
    mechanics: [],
    traits: [{ id: "shire", name: "Shire courts", text: "Shire courts." }],
    blurb: "Anglo-Saxons. Speech: Old English. Starting faith: catholic.",
    challenges: "Related peoples: saxon, norse, frankish.",
    kin: ["saxon", "norse", "frankish"],
    cities: ["Winchester", "York", "London", "Canterbury"],
    leader: "King of the West Saxons", color: "#7c2d12", personality: "scholarly", bias: "coast", history: ["germanic", "latin-church", "north-sea"],
  }),
  tribe({
    id: "burgundian", name: "Burgundians", sphere: "north", package: "francia", lang: "germanic", dialect: "Burgundian",
    customs: "A Germanic people settled in a Romance countryside", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 93 }, { id: "folk", share: 7 }],
    mechanics: ["fragmentation"],
    traits: [{ id: "mixed", name: "Border people", text: "Border people." }],
    blurb: "Burgundians. Speech: Burgundian. Starting faith: catholic.",
    challenges: "Related peoples: frankish, lombard, occitan.",
    kin: ["frankish", "lombard", "occitan"],
    cities: ["Lyon", "Geneva", "Chalon", "Besançon"],
    leader: "A Burgundian count", color: "#6b21a8", personality: "mercantile", bias: "forest", mixed: "south", history: ["germanic", "latin-church", "romance-border"],
  }),
  tribe({
    id: "iberian", name: "Iberians", sphere: "south", package: "francia", lang: "romance", dialect: "Iberian Romance",
    customs: "Old towns, household gods, and Roman law", law: "roman", faith: "folk-iberian",
    communities: [{ id: "catholic", share: 88 }, { id: "jewish", share: 6 }, { id: "folk", share: 6 }],
    mechanics: ["churchCrown"],
    traits: [{ id: "councils", name: "Church councils", text: "Church councils." }],
    blurb: "Iberians. Speech: Iberian Romance. Starting faith: folk-iberian.",
    challenges: "Related peoples: occitan, tuscan, lombard.",
    kin: ["occitan", "tuscan", "lombard"],
    cities: ["Toledo", "Seville", "Zaragoza", "León"],
    leader: "A Gothic-Roman king", color: "#b45309", personality: "pious", bias: "plains", history: ["romance", "latin-church", "rome"],
  }),
  tribe({
    id: "lombard", name: "Lombards", sphere: "south", package: "francia", lang: "romance", dialect: "Lombard",
    customs: "A Germanic settlement that now speaks a Romance dialect", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 94 }, { id: "jewish", share: 3 }, { id: "folk", share: 3 }],
    mechanics: ["fragmentation"],
    traits: [{ id: "mixed", name: "Lombard border", text: "Lombard border." }],
    blurb: "Lombards. Speech: Lombard. Starting faith: catholic.",
    challenges: "Related peoples: frankish, tuscan, burgundian.",
    kin: ["frankish", "tuscan", "burgundian"],
    cities: ["Pavia", "Milan", "Verona", "Benevento"],
    leader: "King at Pavia", color: "#9f1239", personality: "mercantile", bias: "river", mixed: "north", history: ["romance", "germanic", "latin-church", "rome"],
  }),
  tribe({
    id: "tuscan", name: "Tuscans", sphere: "south", package: "francia", lang: "romance", dialect: "Tuscan",
    customs: "City communes and Roman municipal law", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 95 }, { id: "jewish", share: 3 }, { id: "folk", share: 2 }],
    mechanics: [],
    traits: [{ id: "communes", name: "City communes", text: "City communes." }],
    blurb: "Tuscans. Speech: Tuscan. Starting faith: catholic.",
    challenges: "Related peoples: lombard, occitan, iberian.",
    kin: ["lombard", "occitan", "iberian"],
    cities: ["Florence", "Lucca", "Pisa", "Siena"],
    leader: "A Tuscan bishop's ally", color: "#c2410c", personality: "scholarly", bias: "plains", history: ["romance", "latin-church", "rome"],
  }),
  tribe({
    id: "occitan", name: "Occitans", sphere: "south", package: "francia", lang: "romance", dialect: "Occitan",
    customs: "Written custom and a dense small nobility", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 92 }, { id: "jewish", share: 4 }, { id: "folk", share: 4 }],
    mechanics: [],
    traits: [{ id: "custom-write", name: "Written custom", text: "Written custom." }],
    blurb: "Occitans. Speech: Occitan. Starting faith: catholic.",
    challenges: "Related peoples: iberian, tuscan, burgundian.",
    kin: ["iberian", "tuscan", "burgundian"],
    cities: ["Toulouse", "Narbonne", "Albi", "Carcassonne"],
    leader: "Count of Toulouse", color: "#a16207", personality: "mercantile", bias: "plains", history: ["romance", "latin-church", "rome"],
  }),
  tribe({
    id: "muscovite", name: "Muscovites", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "East Slavic",
    customs: "Prince, boyar, and bound village", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 88 }, { id: "folk", share: 8 }, { id: "sunni", share: 2 }, { id: "jewish", share: 2 }],
    mechanics: ["serfdom", "boyars", "frontier"],
    traits: [
      { id: "serfdom", name: "Serfdom", text: "Serfdom." },
      { id: "boyars", name: "Boyars", text: "Boyars." },
      { id: "frontier", name: "The long frontier", text: "The long frontier." },
    ],
    blurb: "Muscovites. Speech: East Slavic. Starting faith: orthodox.",
    challenges: "Related peoples: novgorod, ryazan, vladimir.",
    kin: ["novgorod", "ryazan", "vladimir"],
    cities: ["Moscow", "Vladimir", "Tver", "Ryazan"],
    leader: "The Grand Prince", color: "#365314", personality: "aggressive", bias: "inland", history: ["slavic", "byzantine"],
  }),
  tribe({
    id: "novgorod", name: "Novgorodians", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "Novgorodian",
    customs: "Veche assembly and river trade", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 86 }, { id: "folk", share: 10 }, { id: "catholic", share: 4 }],
    mechanics: [],
    traits: [{ id: "veche", name: "The veche", text: "The veche." }],
    blurb: "Novgorodians. Speech: Novgorodian. Starting faith: orthodox.",
    challenges: "Related peoples: muscovite, vladimir, ryazan.",
    kin: ["muscovite", "vladimir", "ryazan"],
    cities: ["Novgorod", "Pskov", "Ladoga", "Torzhok"],
    leader: "Posadnik of Novgorod", color: "#0f766e", personality: "mercantile", bias: "forest", history: ["slavic", "byzantine", "hanse-edge"],
  }),
  tribe({
    id: "ryazan", name: "Ryazan", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "East Slavic",
    customs: "Frontier principality toward the steppe", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 80 }, { id: "folk", share: 12 }, { id: "sunni", share: 8 }],
    mechanics: ["frontier"],
    traits: [{ id: "steppe-edge", name: "Steppe edge", text: "Steppe edge." }],
    blurb: "Ryazan. Speech: East Slavic. Starting faith: orthodox.",
    challenges: "Related peoples: muscovite, vladimir, novgorod.",
    kin: ["muscovite", "vladimir", "novgorod"],
    cities: ["Ryazan", "Pereyaslavl", "Pronsk", "Kolomna"],
    leader: "Prince of Ryazan", color: "#3f6212", personality: "aggressive", bias: "plains", history: ["slavic", "byzantine"],
  }),
  tribe({
    id: "vladimir", name: "Vladimir", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "East Slavic",
    customs: "Grand-princely court and monastery land", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 90 }, { id: "folk", share: 10 }],
    mechanics: ["boyars"],
    traits: [{ id: "monastery", name: "Monastery land", text: "Monastery land." }],
    blurb: "Vladimir. Speech: East Slavic. Starting faith: orthodox.",
    challenges: "Related peoples: muscovite, novgorod, ryazan.",
    kin: ["muscovite", "novgorod", "ryazan"],
    cities: ["Vladimir", "Suzdal", "Yaroslavl", "Rostov"],
    leader: "Grand Prince of Vladimir", color: "#14532d", personality: "pious", bias: "forest", history: ["slavic", "byzantine"],
  }),
  tribe({
    id: "hijazi", name: "Hijazis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Arabic",
    customs: "Mosque, market, and tribal honor under a revealed law", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 92 }, { id: "shia", share: 4 }, { id: "jewish", share: 2 }, { id: "folk", share: 2 }],
    mechanics: [],
    traits: [{ id: "umma", name: "Community of law", text: "Community of law." }],
    blurb: "Hijazis. Speech: Arabic. Starting faith: sunni.",
    challenges: "Related peoples: yemeni, iraqi, maghrebi.",
    kin: ["yemeni", "iraqi", "maghrebi"],
    cities: ["Mecca", "Medina", "Taif", "Jedda"],
    leader: "A Hijazi amir", color: "#047857", personality: "pious", bias: "plains", history: ["arab", "islam"],
  }),
  tribe({
    id: "yemeni", name: "Yemenis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Yemeni Arabic",
    customs: "Highland terraces, old kingdoms, and Islam", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 70 }, { id: "shia", share: 22 }, { id: "jewish", share: 5 }, { id: "folk", share: 3 }],
    mechanics: [],
    traits: [{ id: "highland", name: "Highland kingdoms", text: "Highland kingdoms." }],
    blurb: "Yemenis. Speech: Yemeni Arabic. Starting faith: sunni.",
    challenges: "Related peoples: hijazi, iraqi, maghrebi.",
    kin: ["hijazi", "iraqi", "maghrebi"],
    cities: ["Sana'a", "Aden", "Zabid", "Najran"],
    leader: "A Yemeni imam's rival", color: "#b45309", personality: "pious", bias: "inland", history: ["arab", "islam"],
  }),
  tribe({
    id: "maghrebi", name: "Maghrebis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Maghrebi Arabic",
    customs: "Arab and Berber towns on the desert edge", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 88 }, { id: "jewish", share: 6 }, { id: "folk", share: 6 }],
    mechanics: [],
    traits: [{ id: "desert-gate", name: "Desert gate", text: "Desert gate." }],
    blurb: "Maghrebis. Speech: Maghrebi Arabic. Starting faith: sunni.",
    challenges: "Related peoples: hijazi, yemeni, iraqi.",
    kin: ["hijazi", "yemeni", "iraqi"],
    cities: ["Fes", "Sijilmasa", "Tlemcen", "Tunis"],
    leader: "A Maghrebi amir", color: "#92400e", personality: "mercantile", bias: "plains", mixed: "sahel", history: ["arab", "islam", "sahara"],
  }),
  tribe({
    id: "iraqi", name: "Iraqis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Iraqi Arabic",
    customs: "River cities, judges, and a Persian border", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 62 }, { id: "shia", share: 28 }, { id: "jewish", share: 5 }, { id: "folk", share: 5 }],
    mechanics: [],
    traits: [{ id: "judges", name: "Judges", text: "Judges." }],
    blurb: "Iraqis. Speech: Iraqi Arabic. Starting faith: sunni.",
    challenges: "Related peoples: hijazi, yemeni, khuzestan.",
    kin: ["hijazi", "yemeni", "khuzestan"],
    cities: ["Baghdad", "Basra", "Kufa", "Mosul"],
    leader: "An Iraqi governor", color: "#155e75", personality: "scholarly", bias: "river", mixed: "persian", history: ["arab", "islam", "iran-border"],
  }),
  tribe({
    id: "pars", name: "Pars", sphere: "persian", package: "francia", lang: "iranian", dialect: "Persian",
    customs: "Kingship, garden cities, and the old religion beside Islam", law: "custom", faith: "zoroastrian",
    communities: [{ id: "zoroastrian", share: 62 }, { id: "sunni", share: 28 }, { id: "shia", share: 10 }],
    mechanics: [],
    traits: [{ id: "kingship", name: "Iranian kingship", text: "Iranian kingship." }],
    blurb: "Pars. Speech: Persian. Starting faith: zoroastrian.",
    challenges: "Related peoples: khorasan, daylam, khuzestan.",
    kin: ["khorasan", "daylam", "khuzestan"],
    cities: ["Istakhr", "Shiraz", "Firuzabad", "Yazd"],
    leader: "A king of Pars", color: "#7f1d1d", personality: "scholarly", bias: "plains", history: ["iranian", "achaemenid-memory"],
  }),
  tribe({
    id: "khorasan", name: "Khorasanis", sphere: "persian", package: "francia", lang: "iranian", dialect: "Khorasani Persian",
    customs: "Oasis cities and a scholarly Islam", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 78 }, { id: "zoroastrian", share: 14 }, { id: "shia", share: 8 }],
    mechanics: [],
    traits: [{ id: "scholars", name: "Oasis scholars", text: "Oasis scholars." }],
    blurb: "Khorasanis. Speech: Khorasani Persian. Starting faith: sunni.",
    challenges: "Related peoples: pars, daylam, khuzestan.",
    kin: ["pars", "daylam", "khuzestan"],
    cities: ["Nishapur", "Merv", "Herat", "Balkh"],
    leader: "A Khorasani amir", color: "#9a3412", personality: "scholarly", bias: "plains", history: ["iranian", "islam"],
  }),
  tribe({
    id: "daylam", name: "Daylamites", sphere: "persian", package: "francia", lang: "iranian", dialect: "Daylami",
    customs: "Mountain infantry and a taste for Shia allegiance", law: "custom", faith: "shia",
    communities: [{ id: "shia", share: 70 }, { id: "sunni", share: 18 }, { id: "zoroastrian", share: 12 }],
    mechanics: [],
    traits: [{ id: "highlands", name: "Mountain levy", text: "Mountain levy." }],
    blurb: "Daylamites. Speech: Daylami. Starting faith: shia.",
    challenges: "Related peoples: pars, khorasan, khuzestan.",
    kin: ["pars", "khorasan", "khuzestan"],
    cities: ["Rayy", "Qazvin", "Lahijan", "Amol"],
    leader: "A Daylamite captain", color: "#3f3f46", personality: "aggressive", bias: "inland", history: ["iranian", "islam"],
  }),
  tribe({
    id: "khuzestan", name: "Khuzestan", sphere: "persian", package: "francia", lang: "iranian", dialect: "Khuzi Persian",
    customs: "Arab-settled river towns under an Iranian crown", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 55 }, { id: "shia", share: 25 }, { id: "zoroastrian", share: 12 }, { id: "folk", share: 8 }],
    mechanics: [],
    traits: [{ id: "mixed", name: "Arab-Iranian plain", text: "Arab-Iranian plain." }],
    blurb: "Khuzestan. Speech: Khuzi Persian. Starting faith: sunni.",
    challenges: "Related peoples: pars, iraqi, khorasan.",
    kin: ["pars", "iraqi", "khorasan"],
    cities: ["Ahwaz", "Susa", "Tustar", "Ramhormuz"],
    leader: "A governor of the canals", color: "#0e7490", personality: "mercantile", bias: "river", mixed: "arab", history: ["iranian", "arab", "islam"],
  }),
  tribe({
    id: "han", name: "Han of the central plains", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Central Plains Chinese",
    customs: "Registers, rites, and the examination of officials", law: "rite", faith: "confucian",
    communities: [{ id: "confucian", share: 62 }, { id: "taoist", share: 18 }, { id: "buddhist", share: 16 }, { id: "folk", share: 4 }],
    mechanics: ["mandate", "exams", "steppe"],
    traits: [
      { id: "mandate", name: "Mandate of Heaven", text: "Mandate of Heaven." },
      { id: "exams", name: "Examination elite", text: "Examination elite." },
      { id: "steppe", name: "Steppe pressure", text: "Steppe pressure." },
    ],
    blurb: "Han of the central plains. Speech: Central Plains Chinese. Starting faith: confucian.",
    challenges: "Related peoples: wu, shu, ordos.",
    kin: ["wu", "shu", "ordos"],
    cities: ["Luoyang", "Chang'an", "Kaifeng", "Ye"],
    leader: "The Court at Luoyang", color: "#9f1239", personality: "scholarly", bias: "plains", history: ["sinitic", "mandate"],
  }),
  tribe({
    id: "wu", name: "Wu", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Wu",
    customs: "Rice, rivers, and a southern court", law: "rite", faith: "confucian",
    communities: [{ id: "confucian", share: 48 }, { id: "taoist", share: 22 }, { id: "buddhist", share: 22 }, { id: "folk", share: 8 }],
    mechanics: [],
    traits: [{ id: "rice", name: "Rice south", text: "Rice south." }],
    blurb: "Wu. Speech: Wu. Starting faith: confucian.",
    challenges: "Related peoples: han, shu, ordos.",
    kin: ["han", "shu", "ordos"],
    cities: ["Jiankang", "Suzhou", "Yangzhou", "Hangzhou"],
    leader: "A southern chancellor", color: "#0369a1", personality: "mercantile", bias: "river", history: ["sinitic"],
  }),
  tribe({
    id: "shu", name: "Shu", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Shu",
    customs: "Basin kingdoms far from the capital", law: "rite", faith: "confucian",
    communities: [{ id: "confucian", share: 50 }, { id: "taoist", share: 28 }, { id: "buddhist", share: 14 }, { id: "folk", share: 8 }],
    mechanics: [],
    traits: [{ id: "basin", name: "The basin", text: "The basin." }],
    blurb: "Shu. Speech: Shu. Starting faith: confucian.",
    challenges: "Related peoples: han, wu, ordos.",
    kin: ["han", "wu", "ordos"],
    cities: ["Chengdu", "Chongqing", "Hanzhong", "Zitong"],
    leader: "A king of Shu", color: "#166534", personality: "scholarly", bias: "inland", history: ["sinitic"],
  }),
  tribe({
    id: "ordos", name: "Ordos", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Border Chinese",
    customs: "Herds and prefectures on the same river", law: "custom", faith: "folk",
    communities: [{ id: "folk", share: 45 }, { id: "confucian", share: 30 }, { id: "buddhist", share: 25 }],
    mechanics: ["steppe"],
    traits: [{ id: "mixed", name: "Steppe prefecture", text: "Steppe prefecture." }],
    blurb: "Ordos. Speech: Border Chinese. Starting faith: folk.",
    challenges: "Related peoples: han, wu, shu.",
    kin: ["han", "wu", "shu"],
    cities: ["Shengle", "Yunzhong", "Mayi", "Wuyuan"],
    leader: "A border commander", color: "#a8a29e", personality: "aggressive", bias: "plains", mixed: "orthodox", history: ["sinitic", "steppe"],
  }),
  tribe({
    id: "magadha", name: "Magadha", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Magadhi",
    customs: "Varna, pilgrimage, and many rites", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 74 }, { id: "sunni", share: 12 }, { id: "buddhist", share: 5 }, { id: "jain", share: 5 }, { id: "sikh", share: 4 }],
    mechanics: ["hierarchy", "izzat", "pluralism", "sanitation"],
    traits: [
      { id: "hierarchy", name: "Varna order", text: "Varna order." },
      { id: "izzat", name: "Family honor", text: "Family honor." },
      { id: "pluralism", name: "Many rites", text: "Many rites." },
      { id: "sanitation", name: "The wards", text: "The wards." },
    ],
    blurb: "Magadha. Speech: Magadhi. Starting faith: hindu.",
    challenges: "Related peoples: gauda, malwa, chola.",
    kin: ["gauda", "malwa", "chola"],
    cities: ["Pataliputra", "Rajagriha", "Varanasi", "Gaya"],
    leader: "Samrat of Magadha", color: "#b45309", personality: "pious", bias: "river", history: ["indic", "dharma"],
  }),
  tribe({
    id: "chola", name: "Cholas", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Tamil",
    customs: "Temple kings and the sea", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 86 }, { id: "buddhist", share: 6 }, { id: "jain", share: 5 }, { id: "folk", share: 3 }],
    mechanics: ["pluralism"],
    traits: [{ id: "temple-kings", name: "Temple kings", text: "Temple kings." }],
    blurb: "Cholas. Speech: Tamil. Starting faith: hindu.",
    challenges: "Related peoples: magadha, gauda, malwa.",
    kin: ["magadha", "gauda", "malwa"],
    cities: ["Thanjavur", "Kanchi", "Madurai", "Nagapattinam"],
    leader: "A Chola king", color: "#9a3412", personality: "mercantile", bias: "coast", history: ["indic", "dharma"],
  }),
  tribe({
    id: "gauda", name: "Gauda", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Bengali",
    customs: "Delta rice, rivers, and Buddhist and Hindu rites", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 62 }, { id: "buddhist", share: 28 }, { id: "sunni", share: 6 }, { id: "folk", share: 4 }],
    mechanics: ["pluralism", "sanitation"],
    traits: [{ id: "delta", name: "The delta", text: "The delta." }],
    blurb: "Gauda. Speech: Bengali. Starting faith: hindu.",
    challenges: "Related peoples: magadha, malwa, chola.",
    kin: ["magadha", "malwa", "chola"],
    cities: ["Gauda", "Tamralipti", "Pundravardhana", "Murshidabad"],
    leader: "King of Gauda", color: "#166534", personality: "pious", bias: "river", history: ["indic", "dharma"],
  }),
  tribe({
    id: "malwa", name: "Malwa", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Western Hindi",
    customs: "Plateau forts and Jain merchants", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 70 }, { id: "jain", share: 16 }, { id: "buddhist", share: 8 }, { id: "sunni", share: 6 }],
    mechanics: ["hierarchy"],
    traits: [{ id: "jain-towns", name: "Jain merchants", text: "Jain merchants." }],
    blurb: "Malwa. Speech: Western Hindi. Starting faith: hindu.",
    challenges: "Related peoples: magadha, gauda, chola.",
    kin: ["magadha", "gauda", "chola"],
    cities: ["Ujjain", "Vidisha", "Dhar", "Mandu"],
    leader: "A Malwa raja", color: "#a16207", personality: "mercantile", bias: "plains", history: ["indic", "dharma"],
  }),
  tribe({
    id: "mali", name: "Mali", sphere: "sahel", package: "francia", lang: "mande", dialect: "Manding",
    customs: "Mansa, griots, and trans-Saharan gold trade", law: "custom", faith: "sunni",
    communities: [{ id: "sunni", share: 68 }, { id: "folk", share: 32 }],
    mechanics: [],
    traits: [{ id: "gold-road", name: "Gold road", text: "Gold road." }],
    blurb: "Mali. Speech: Manding. Starting faith: sunni.",
    challenges: "Related peoples: songhai, hausa, soninke.",
    kin: ["songhai", "hausa", "soninke"],
    cities: ["Niani", "Kangaba", "Timbuktu", "Djenne"],
    leader: "Mansa", color: "#ca8a04", personality: "mercantile", bias: "river", history: ["sahel", "islam", "gold"],
  }),
  tribe({
    id: "songhai", name: "Songhai", sphere: "sahel", package: "francia", lang: "songhay", dialect: "Songhay",
    customs: "River empire and a scholarly Islam", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 74 }, { id: "folk", share: 26 }],
    mechanics: [],
    traits: [{ id: "niger", name: "The river", text: "The river." }],
    blurb: "Songhai. Speech: Songhay. Starting faith: sunni.",
    challenges: "Related peoples: mali, hausa, soninke.",
    kin: ["mali", "hausa", "soninke"],
    cities: ["Gao", "Kukiya", "Timbuktu", "Arawan"],
    leader: "A Songhai sii", color: "#1d4ed8", personality: "scholarly", bias: "river", history: ["sahel", "islam"],
  }),
  tribe({
    id: "hausa", name: "Hausa", sphere: "sahel", package: "francia", lang: "chadic", dialect: "Hausa",
    customs: "Walled city-states and the Saharan market", law: "custom", faith: "sunni",
    communities: [{ id: "sunni", share: 60 }, { id: "folk", share: 40 }],
    mechanics: [],
    traits: [{ id: "cities", name: "Hausa cities", text: "Hausa cities." }],
    blurb: "Hausa. Speech: Hausa. Starting faith: sunni.",
    challenges: "Related peoples: mali, songhai, yoruba.",
    kin: ["mali", "songhai", "yoruba"],
    cities: ["Kano", "Katsina", "Zaria", "Gobir"],
    leader: "Sarkin Kano", color: "#b45309", personality: "mercantile", bias: "plains", history: ["sahel", "islam"],
  }),
  tribe({
    id: "yoruba", name: "Yoruba", sphere: "sahel", package: "francia", lang: "yoruba", dialect: "Yoruba",
    customs: "Sacred kings and city-ile", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 78 }, { id: "sunni", share: 22 }],
    mechanics: [],
    traits: [{ id: "ile", name: "City and orisa", text: "City and orisa." }],
    blurb: "Yoruba. Speech: Yoruba. Starting faith: folk.",
    challenges: "Related peoples: akan, hausa, mali.",
    kin: ["akan", "hausa", "mali"],
    cities: ["Ife", "Oyo", "Ijebu", "Ketu"],
    leader: "An oba", color: "#7c3aed", personality: "pious", bias: "forest", history: ["forest", "sahel-edge"],
  }),
  tribe({
    id: "akan", name: "Akan", sphere: "sahel", package: "francia", lang: "kwa", dialect: "Akan",
    customs: "Matrilineal clans and gold", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 82 }, { id: "sunni", share: 18 }],
    mechanics: [],
    traits: [{ id: "gold", name: "Forest gold", text: "Forest gold." }],
    blurb: "Akan. Speech: Akan. Starting faith: folk.",
    challenges: "Related peoples: yoruba, hausa, mali.",
    kin: ["yoruba", "hausa", "mali"],
    cities: ["Bono", "Begho", "Adanse", "Twifo"],
    leader: "A clan elder with a stool", color: "#a16207", personality: "mercantile", bias: "forest", history: ["forest", "gold"],
  }),
  tribe({
    id: "soninke", name: "Soninke", sphere: "sahel", package: "francia", lang: "mande", dialect: "Soninke",
    customs: "Wagadu's heirs and the desert traders", law: "custom", faith: "sunni",
    communities: [{ id: "sunni", share: 58 }, { id: "folk", share: 42 }],
    mechanics: [],
    traits: [{ id: "wagadu", name: "Memory of Wagadu", text: "Memory of Wagadu." }],
    blurb: "Soninke. Speech: Soninke. Starting faith: sunni.",
    challenges: "Related peoples: mali, songhai, hausa.",
    kin: ["mali", "songhai", "hausa"],
    cities: ["Kumbi", "Awdaghust", "Dia", "Walata"],
    leader: "A Soninke tunka", color: "#854d0e", personality: "mercantile", bias: "plains", mixed: "arab", history: ["sahel", "sahara", "islam"],
  }),
  tribe({
    id: "amhara", name: "Amhara", sphere: "horn", package: "muscovy", lang: "ethiosemitic", dialect: "Amharic",
    customs: "Solomonic kingship and a monastic church", law: "rite", faith: "orthodox",
    communities: [{ id: "orthodox", share: 90 }, { id: "sunni", share: 6 }, { id: "folk", share: 4 }],
    mechanics: [],
    traits: [{ id: "solomon", name: "Solomonic claim", text: "Solomonic claim." }],
    blurb: "Amhara. Speech: Amharic. Starting faith: orthodox.",
    challenges: "Related peoples: tigray, agaw, afar.",
    kin: ["tigray", "agaw", "afar"],
    cities: ["Lalibela", "Gondar", "Axum", "Debre Berhan"],
    leader: "Negus of the highlands", color: "#166534", personality: "pious", bias: "inland", history: ["horn", "geez", "orthodox"],
  }),
  tribe({
    id: "tigray", name: "Tigray", sphere: "horn", package: "muscovy", lang: "ethiosemitic", dialect: "Tigrinya",
    customs: "The old Aksumite north and the same church", law: "rite", faith: "orthodox",
    communities: [{ id: "orthodox", share: 92 }, { id: "sunni", share: 5 }, { id: "folk", share: 3 }],
    mechanics: [],
    traits: [{ id: "aksum", name: "Aksum's heir", text: "Aksum's heir." }],
    blurb: "Tigray. Speech: Tigrinya. Starting faith: orthodox.",
    challenges: "Related peoples: amhara, agaw, afar.",
    kin: ["amhara", "agaw", "afar"],
    cities: ["Axum", "Adwa", "Yeha", "Mekelle"],
    leader: "A Tigrayan ras", color: "#14532d", personality: "pious", bias: "inland", history: ["horn", "geez", "orthodox"],
  }),
  tribe({
    id: "agaw", name: "Agaw", sphere: "horn", package: "muscovy", lang: "cushitic", dialect: "Agaw",
    customs: "Highland Cushitic peoples inside a Semitic Christian kingdom", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 70 }, { id: "folk", share: 30 }],
    mechanics: [],
    traits: [{ id: "inside", name: "Inside the kingdom", text: "Inside the kingdom." }],
    blurb: "Agaw. Speech: Agaw. Starting faith: orthodox.",
    challenges: "Related peoples: amhara, tigray, afar.",
    kin: ["amhara", "tigray", "afar"],
    cities: ["Lalibela", "Sokota", "Wag", "Lasta"],
    leader: "An Agaw elder of Lasta", color: "#4d7c0f", personality: "pious", bias: "inland", history: ["horn", "orthodox"],
  }),
  tribe({
    id: "afar", name: "Afar", sphere: "horn", package: "muscovy", lang: "cushitic", dialect: "Afar",
    customs: "Lowland clans, Islam, and the salt trade", law: "kin", faith: "sunni",
    communities: [{ id: "sunni", share: 80 }, { id: "folk", share: 16 }, { id: "orthodox", share: 4 }],
    mechanics: [],
    traits: [{ id: "salt", name: "The salt road", text: "The salt road." }],
    blurb: "Afar. Speech: Afar. Starting faith: sunni.",
    challenges: "Related peoples: amhara, tigray, agaw.",
    kin: ["amhara", "tigray", "agaw"],
    cities: ["Assaita", "Awsa", "Tadjoura", "Rahayta"],
    leader: "An Afar sultan", color: "#c2410c", personality: "mercantile", bias: "coast", mixed: "arab", history: ["horn", "islam", "sea"],
  }),
  tribe({
    id: "kilwa", name: "Kilwa", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "Stone towns, Islam, and the monsoon trade", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 86 }, { id: "folk", share: 14 }],
    mechanics: [],
    traits: [{ id: "monsoon", name: "Monsoon houses", text: "Monsoon houses." }],
    blurb: "Kilwa. Speech: Swahili. Starting faith: sunni.",
    challenges: "Related peoples: mombasa, pate, sofala.",
    kin: ["mombasa", "pate", "sofala"],
    cities: ["Kilwa", "Mafia", "Manda", "Kisimani"],
    leader: "Sultan of Kilwa", color: "#0f766e", personality: "mercantile", bias: "coast", history: ["swahili", "islam", "ocean"],
  }),
  tribe({
    id: "mombasa", name: "Mombasa", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "A rival stone town", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 84 }, { id: "folk", share: 16 }],
    mechanics: [],
    traits: [{ id: "rival-port", name: "Rival port", text: "Rival port." }],
    blurb: "Mombasa. Speech: Swahili. Starting faith: sunni.",
    challenges: "Related peoples: kilwa, pate, sofala.",
    kin: ["kilwa", "pate", "sofala"],
    cities: ["Mombasa", "Malindi", "Vumba", "Gedi"],
    leader: "A Mombasa sheikh", color: "#0369a1", personality: "mercantile", bias: "coast", history: ["swahili", "islam", "ocean"],
  }),
  tribe({
    id: "pate", name: "Pate", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "Northern Swahili houses and Arab kinship", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 88 }, { id: "folk", share: 12 }],
    mechanics: [],
    traits: [{ id: "houses", name: "Merchant houses", text: "Merchant houses." }],
    blurb: "Pate. Speech: Swahili. Starting faith: sunni.",
    challenges: "Related peoples: kilwa, mombasa, sofala.",
    kin: ["kilwa", "mombasa", "sofala"],
    cities: ["Pate", "Lamu", "Siyu", "Faza"],
    leader: "A Pate lord", color: "#155e75", personality: "mercantile", bias: "coast", mixed: "arab", history: ["swahili", "islam", "ocean", "arab"],
  }),
  tribe({
    id: "sofala", name: "Sofala", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "The gold port facing the Zimbabwe plateau", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 70 }, { id: "folk", share: 30 }],
    mechanics: [],
    traits: [{ id: "gold-port", name: "Gold port", text: "Gold port." }],
    blurb: "Sofala. Speech: Swahili. Starting faith: sunni.",
    challenges: "Related peoples: kilwa, mombasa, shona.",
    kin: ["kilwa", "mombasa", "shona"],
    cities: ["Sofala", "Angoche", "Quelimane", "Mozambique"],
    leader: "A sheikh of Sofala", color: "#b45309", personality: "mercantile", bias: "coast", mixed: "bantu", history: ["swahili", "islam", "gold"],
  }),
  tribe({
    id: "kongo", name: "Kongo", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Kikongo",
    customs: "Manikongo, provinces, and ancestor cult beside a later Christian court", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 92 }, { id: "catholic", share: 8 }],
    mechanics: [],
    traits: [{ id: "provinces", name: "Provincial kings", text: "Provincial kings." }],
    blurb: "Kongo. Speech: Kikongo. Starting faith: folk.",
    challenges: "Related peoples: shona, luba, zulu.",
    kin: ["shona", "luba", "zulu"],
    cities: ["Mbanza Kongo", "Sonyo", "Mpemba", "Nsundi"],
    leader: "Manikongo", color: "#7f1d1d", personality: "pious", bias: "forest", history: ["bantu", "kinship"],
  }),
  tribe({
    id: "shona", name: "Shona", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Shona",
    customs: "Stone courts, cattle, and the gold of the plateau", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 96 }, { id: "sunni", share: 4 }],
    mechanics: [],
    traits: [{ id: "stone", name: "Stone courts", text: "Stone courts." }],
    blurb: "Shona. Speech: Shona. Starting faith: folk.",
    challenges: "Related peoples: kongo, luba, sofala.",
    kin: ["kongo", "luba", "sofala"],
    cities: ["Zimbabwe", "Mapungubwe", "Manyikeni", "Chibuene"],
    leader: "A mambo of the plateau", color: "#a16207", personality: "scholarly", bias: "inland", history: ["bantu", "gold", "cattle"],
  }),
  tribe({
    id: "luba", name: "Luba", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Kiluba",
    customs: "Sacred kingship and bulopwe", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 100 }],
    mechanics: [],
    traits: [{ id: "bulopwe", name: "Sacred kingship", text: "Sacred kingship." }],
    blurb: "Luba. Speech: Kiluba. Starting faith: folk.",
    challenges: "Related peoples: kongo, shona, zulu.",
    kin: ["kongo", "shona", "zulu"],
    cities: ["Musumba", "Kamina", "Kabongo", "Kinkondja"],
    leader: "A mulopwe", color: "#44403c", personality: "pious", bias: "plains", history: ["bantu", "kinship"],
  }),
  tribe({
    id: "zulu", name: "Nguni clans", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Nguni",
    customs: "Clan homesteads and cattle", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 100 }],
    mechanics: [],
    traits: [{ id: "clans", name: "Clan homesteads", text: "Clan homesteads." }],
    blurb: "Nguni clans. Speech: Nguni. Starting faith: folk.",
    challenges: "Related peoples: kongo, shona, luba.",
    kin: ["kongo", "shona", "luba"],
    cities: ["Bulawayo", "Qunu", "Emakheni", "Mgungundlovu"],
    leader: "A clan inkosi", color: "#292524", personality: "aggressive", bias: "plains", history: ["bantu", "cattle", "kinship"],
  }),
];

export interface FolkDef {
  id: string;
  name: string;
  doctrine: string;
}

/** Every start is a native folk faith. Organized religions are adopted later. */
export const NATIVE_FOLK: FolkDef[] = [
  { id: "folk-norse", name: "Norse folk", doctrine: "Norse folk. Native folk faith." },
  { id: "folk-germanic", name: "Germanic folk", doctrine: "Germanic folk. Native folk faith." },
  { id: "folk-iberian", name: "Iberian folk", doctrine: "Iberian folk. Native folk faith." },
  { id: "folk-italic", name: "Italic folk", doctrine: "Italic folk. Native folk faith." },
  { id: "folk-slavic", name: "Slavic folk", doctrine: "Slavic folk. Native folk faith." },
  { id: "folk-arab", name: "Arab folk", doctrine: "Arab folk. Native folk faith." },
  { id: "folk-iranian", name: "Iranian folk", doctrine: "Iranian folk. Native folk faith." },
  { id: "folk-sinitic", name: "Chinese folk rites", doctrine: "Chinese folk rites. Native folk faith." },
  { id: "folk-vedic", name: "Vedic household rites", doctrine: "Vedic household rites. Native folk faith." },
  { id: "folk-sahel", name: "Sahelian traditional", doctrine: "Sahelian traditional. Native folk faith." },
  { id: "folk-orisa", name: "Orisa tradition", doctrine: "Orisa tradition. Native folk faith." },
  { id: "folk-akan", name: "Akan ancestral rites", doctrine: "Akan ancestral rites. Native folk faith." },
  { id: "folk-horn", name: "Highland traditional", doctrine: "Highland traditional. Native folk faith." },
  { id: "folk-swahili", name: "Coastal Bantu folk", doctrine: "Coastal Bantu folk. Native folk faith." },
  { id: "folk-bantu", name: "Bantu ancestral rites", doctrine: "Bantu ancestral rites. Native folk faith." },
];

const FOLK_BY_TRIBE: Record<string, string> = {
  norse: "folk-norse",
  frankish: "folk-germanic", saxon: "folk-germanic", anglo: "folk-germanic", burgundian: "folk-germanic",
  iberian: "folk-iberian", lombard: "folk-italic", tuscan: "folk-italic", occitan: "folk-italic",
  muscovite: "folk-slavic", novgorod: "folk-slavic", ryazan: "folk-slavic", vladimir: "folk-slavic",
  hijazi: "folk-arab", yemeni: "folk-arab", maghrebi: "folk-arab", iraqi: "folk-arab",
  pars: "folk-iranian", khorasan: "folk-iranian", daylam: "folk-iranian", khuzestan: "folk-iranian",
  han: "folk-sinitic", wu: "folk-sinitic", shu: "folk-sinitic", ordos: "folk-sinitic",
  magadha: "folk-vedic", chola: "folk-vedic", gauda: "folk-vedic", malwa: "folk-vedic",
  mali: "folk-sahel", songhai: "folk-sahel", hausa: "folk-sahel", soninke: "folk-sahel",
  yoruba: "folk-orisa", akan: "folk-akan",
  amhara: "folk-horn", tigray: "folk-horn", agaw: "folk-horn", afar: "folk-horn",
  kilwa: "folk-swahili", mombasa: "folk-swahili", pate: "folk-swahili", sofala: "folk-swahili",
  kongo: "folk-bantu", shona: "folk-bantu", luba: "folk-bantu", zulu: "folk-bantu",
};

for (const t of TRIBES) {
  const id = FOLK_BY_TRIBE[t.id] ?? "folk-germanic";
  t.faith = id;
  t.communities = [{ id, share: 100 }];
}

export function folkLabel(t: TribeDef): string {
  return NATIVE_FOLK.find((f) => f.id === t.faith)?.name ?? "Folk practice";
}

export const TRIBE_BY: Record<string, TribeDef> = Object.fromEntries(TRIBES.map((t) => [t.id, t]));
export const SPHERE_BY: Record<string, SphereDef> = Object.fromEntries(SPHERES.map((s) => [s.id, s]));

export function resolveTribe(id: string): string {
  if (TRIBE_BY[id]) return id;
  if (LEGACY[id]) return LEGACY[id];
  return "frankish";
}

export function tribeOf(p: { tribeId?: string; civId?: string }): TribeDef | undefined {
  const id = p.tribeId && TRIBE_BY[p.tribeId] ? p.tribeId : p.civId ? resolveTribe(p.civId) : "";
  return TRIBE_BY[id];
}

export function companyOf(id: string): string[] {
  const self = TRIBE_BY[resolveTribe(id)];
  const ids = [self.id];
  for (const k of self.kin) if (TRIBE_BY[k] && !ids.includes(k)) ids.push(k);
  if (ids.length < 4) {
    for (const o of TRIBES) {
      if (ids.length >= 4) break;
      if (o.sphere === self.sphere && !ids.includes(o.id)) ids.push(o.id);
    }
  }
  return ids.slice(0, 4);
}

const LANG_NEAR: Record<string, Record<string, number>> = {
  germanic: { romance: 18, slavic: 40 },
  romance: { slavic: 34, semitic: 40 },
  slavic: {},
  semitic: { iranian: 20, cushitic: 26, swahili: 28 },
  iranian: { indic: 26 },
  mande: { songhay: 16, chadic: 18, kwa: 22 },
  songhay: { chadic: 16 },
  yoruba: { kwa: 14, bantu: 30 },
  kwa: { bantu: 28 },
  ethiosemitic: { cushitic: 16, semitic: 14 },
  bantu: { swahili: 14 },
  sinitic: {},
  indic: {},
};

function near(table: Record<string, Record<string, number>>, a: string, b: string, far: number): number {
  if (a === b) return 0;
  return table[a]?.[b] ?? table[b]?.[a] ?? far;
}

const FAITH_NEAR: Record<string, Record<string, number>> = {
  catholic: { orthodox: 18, protestant: 12, folk: 14, sunni: 34, shia: 34 },
  orthodox: { protestant: 22, folk: 16, sunni: 32, shia: 32 },
  folk: { sunni: 20, shia: 20, hindu: 24, confucian: 22, zoroastrian: 18 },
  sunni: { shia: 14, hindu: 30, zoroastrian: 16, confucian: 34 },
  shia: { zoroastrian: 16, hindu: 30 },
  hindu: { buddhist: 12, jain: 10, sikh: 12, confucian: 28 },
  confucian: { taoist: 8, buddhist: 12, folk: 14 },
  zoroastrian: { buddhist: 22 },
};

function faithDist(a: string, b: string): number {
  if (a === b) return 0;
  const folkA = a.startsWith("folk");
  const folkB = b.startsWith("folk");
  if (folkA && folkB) return a === b ? 0 : 8;
  if (folkA || folkB) return 14;
  return FAITH_NEAR[a]?.[b] ?? FAITH_NEAR[b]?.[a] ?? 30;
}

const LAW_NEAR: Record<string, Record<string, number>> = {
  folk: { roman: 14, custom: 6, sharia: 18, dharma: 18, rite: 16, kin: 8 },
  roman: { custom: 10, sharia: 16, dharma: 16, rite: 12, kin: 14 },
  custom: { sharia: 12, dharma: 14, rite: 10, kin: 8 },
  sharia: { dharma: 18, rite: 14, kin: 16 },
  dharma: { rite: 12, kin: 14 },
  rite: { kin: 12 },
};

/** Cultural distance only: language, rite, custom, and shared history. Never bodies. */
export function culturalDistance(a: TribeDef, b: TribeDef): number {
  if (a.id === b.id) return 0;
  let n = near(LANG_NEAR, a.lang, b.lang, 46);
  if (a.lang === b.lang && a.dialect !== b.dialect) n += 14;
  n += faithDist(a.faith, b.faith);
  n += a.law === b.law ? 0 : (LAW_NEAR[a.law]?.[b.law] ?? LAW_NEAR[b.law]?.[a.law] ?? 16);
  if (a.customs !== b.customs) n += 8;
  if (a.sphere === b.sphere) n -= 6;
  if (a.mixed === b.sphere || b.mixed === a.sphere) n -= 14;
  const shared = a.history.filter((h) => b.history.includes(h)).length;
  n -= shared * 6;
  return Math.max(0, Math.min(100, n));
}

export function distanceOf(aId: string, bId: string): number {
  const a = TRIBE_BY[resolveTribe(aId)];
  const b = TRIBE_BY[resolveTribe(bId)];
  if (!a || !b) return 50;
  return culturalDistance(a, b);
}
