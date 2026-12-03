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
  { id: "north", name: "Northern Europe", blurb: "Germanic languages, customary law, rye and beer. Later more open to reform preaching. Not a race." },
  { id: "south", name: "Southern Europe", blurb: "Romance languages, Roman law, a Latin church, wine, olive, and wheat." },
  { id: "orthodox", name: "Orthodox East", blurb: "Slavic speech and custom. Folk rites at the start. An autocephalous church is a later adoption." },
  { id: "arab", name: "Arab", blurb: "Arabic speech, tribal sanctuaries, and caravan trade. Islam as public law is a later adoption." },
  { id: "persian", name: "Persian", blurb: "Iranian languages, a memory of the old kingship, and a plateau of cities and fire." },
  { id: "chinese", name: "Chinese", blurb: "Sinitic speech, the written standard, and a state that rules by rite and register." },
  { id: "indic", name: "Indic", blurb: "Indic languages, many rites in one social order, and dense river settlement." },
  { id: "sahel", name: "West African and Sahel", blurb: "Mali, Songhai, Hausa, Yoruba, Akan. Islam and older rites, and gold across the desert." },
  { id: "horn", name: "Horn of Africa", blurb: "Highland traditional rites, Ge'ez as a later learned script, and old claims of kingship. A monastic church is adopted, not assumed." },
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
    traits: [{ id: "ships", name: "Ship levy", text: "The coast is a road. A long peace still expects men who can row." }],
    blurb: "A Norse people of fjords and assemblies, not yet a kingdom with one church.",
    challenges: "Kin are easy to federate and hard to tax. A Latin church is a foreign law. Unifying past the Germanic line is a real concession.",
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
      { id: "fragmentation", name: "Feudal fragmentation", text: "Cities beyond the capital work worse until the center is real." },
      { id: "churchCrown", name: "Altar and palace", text: "A levy or Command offends the church. A proud church can schism." },
      { id: "primogeniture", name: "Primogeniture", text: "Name an heir or the lords open a succession on their own calendar." },
    ],
    blurb: "One Frankish people among other Franks and Germans. Germanic folk rites are the start. A Latin church is a later adoption.",
    challenges: "Lords and altar both think they are the constitution. Burgundy and Lombardy understand you better than Iberia does. Saxons are closer still.",
    kin: ["burgundian", "saxon", "lombard"],
    cities: ["Paris", "Tournai", "Reims", "Soissons"],
    leader: "King of the Salian Franks", color: "#1e3a5f", personality: "mercantile", bias: "forest", history: ["germanic", "latin-church"],
  }),
  tribe({
    id: "saxon", name: "Saxons", sphere: "north", package: "francia", lang: "germanic", dialect: "Old Saxon",
    customs: "Local custom and a distrust of southern kings", law: "folk", faith: "folk",
    communities: [{ id: "folk", share: 70 }, { id: "catholic", share: 30 }],
    mechanics: [],
    traits: [{ id: "custom", name: "Unwritten law", text: "A posted code from far away spends consent even when the tests pass." }],
    blurb: "Saxons of the north German plain. Custom is the constitution.",
    challenges: "A Frankish king looks like a foreign lord. Conversion without consent buys a revolt. The sea-Germans are your easy kin.",
    kin: ["norse", "anglo", "frankish"],
    cities: ["Hamburg", "Bremen", "Verden", "Minden"],
    leader: "A Saxon duke", color: "#3f6212", personality: "aggressive", bias: "plains", history: ["germanic", "north-sea"],
  }),
  tribe({
    id: "anglo", name: "Anglo-Saxons", sphere: "north", package: "francia", lang: "germanic", dialect: "Old English",
    customs: "Shire, hundred, and bookland", law: "folk", faith: "catholic",
    communities: [{ id: "catholic", share: 84 }, { id: "folk", share: 16 }],
    mechanics: [],
    traits: [{ id: "shire", name: "Shire courts", text: "Local courts keep order cheaply and resist a levy written somewhere else." }],
    blurb: "An Anglo-Saxon people of shires. Speech is Germanic. Folk rites hold. A church is not yet the constitution.",
    challenges: "Norse kin are linguistically close and politically dangerous. A Romance law code feels like a conquest.",
    kin: ["saxon", "norse", "frankish"],
    cities: ["Winchester", "York", "London", "Canterbury"],
    leader: "King of the West Saxons", color: "#7c2d12", personality: "scholarly", bias: "coast", history: ["germanic", "latin-church", "north-sea"],
  }),
  tribe({
    id: "burgundian", name: "Burgundians", sphere: "north", package: "francia", lang: "germanic", dialect: "Burgundian",
    customs: "A Germanic people settled in a Romance countryside", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 93 }, { id: "folk", share: 7 }],
    mechanics: ["fragmentation"],
    traits: [{ id: "mixed", name: "Border people", text: "You sit between Franks and the Latin south. Both hear something familiar, and neither is satisfied." }],
    blurb: "Burgundy, mixed on the line between the Germanic north and the Latin south.",
    challenges: "Unifying north or south is easier for you than for a Norse or an Iberian, and still not free. Both sides will call the compromise a betrayal.",
    kin: ["frankish", "lombard", "occitan"],
    cities: ["Lyon", "Geneva", "Chalon", "Besançon"],
    leader: "A Burgundian count", color: "#6b21a8", personality: "mercantile", bias: "forest", mixed: "south", history: ["germanic", "latin-church", "romance-border"],
  }),
  tribe({
    id: "iberian", name: "Iberians", sphere: "south", package: "francia", lang: "romance", dialect: "Iberian Romance",
    customs: "Old towns, household gods, and Roman memory", law: "roman", faith: "folk-iberian",
    communities: [{ id: "catholic", share: 88 }, { id: "jewish", share: 6 }, { id: "folk", share: 6 }],
    mechanics: ["churchCrown"],
    traits: [{ id: "councils", name: "Church councils", text: "The Latin church is not a decoration. It is how law is announced." }],
    blurb: "An Iberian people of old towns and Iberian folk rites, not a church and not a Germanic tribe in a new coat.",
    challenges: "Occitans and Italians are the easy union. Franks take concessions. Norse and Muscovites are another world. A Jewish community is part of the towns.",
    kin: ["occitan", "tuscan", "lombard"],
    cities: ["Toledo", "Seville", "Zaragoza", "León"],
    leader: "A Gothic-Roman king", color: "#b45309", personality: "pious", bias: "plains", history: ["romance", "latin-church", "rome"],
  }),
  tribe({
    id: "lombard", name: "Lombards", sphere: "south", package: "francia", lang: "romance", dialect: "Lombard",
    customs: "A Germanic settlement that now speaks a Romance dialect", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 94 }, { id: "jewish", share: 3 }, { id: "folk", share: 3 }],
    mechanics: ["fragmentation"],
    traits: [{ id: "mixed", name: "Lombard border", text: "The Po valley hears both the Frank and the Italian. Union either way leaves a faction unconvinced." }],
    blurb: "Lombards of the Po valley, a border people between the Frankish north and the Italian south.",
    challenges: "You can bring Franks in more cheaply than an Iberian can, and Italians more cheaply than a Saxon can. Neither will accept rule with no concession.",
    kin: ["frankish", "tuscan", "burgundian"],
    cities: ["Pavia", "Milan", "Verona", "Benevento"],
    leader: "King at Pavia", color: "#9f1239", personality: "mercantile", bias: "river", mixed: "north", history: ["romance", "germanic", "latin-church", "rome"],
  }),
  tribe({
    id: "tuscan", name: "Tuscans", sphere: "south", package: "francia", lang: "romance", dialect: "Tuscan",
    customs: "City communes and Roman municipal memory", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 95 }, { id: "jewish", share: 3 }, { id: "folk", share: 2 }],
    mechanics: [],
    traits: [{ id: "communes", name: "City communes", text: "Towns expect a voice. A crush buys gold and a long memory." }],
    blurb: "Tuscan cities that still think in Roman municipal terms.",
    challenges: "Other Italians and Occitans join a federation. A Germanic king is a moderate problem, not a cousin. Communes resent a crushed town.",
    kin: ["lombard", "occitan", "iberian"],
    cities: ["Florence", "Lucca", "Pisa", "Siena"],
    leader: "A Tuscan bishop's ally", color: "#c2410c", personality: "scholarly", bias: "plains", history: ["romance", "latin-church", "rome"],
  }),
  tribe({
    id: "occitan", name: "Occitans", sphere: "south", package: "francia", lang: "romance", dialect: "Occitan",
    customs: "Written custom and a dense small nobility", law: "roman", faith: "catholic",
    communities: [{ id: "catholic", share: 92 }, { id: "jewish", share: 4 }, { id: "folk", share: 4 }],
    mechanics: [],
    traits: [{ id: "custom-write", name: "Written custom", text: "Law that is not posted is not law. A secret crush fails the public test." }],
    blurb: "Occitan country between the French north and the Iberian south, Romance in speech and Roman in law.",
    challenges: "Iberians are close. Franks are a step across the line. Forcing one language later will be the nationalist quarrel.",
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
      { id: "serfdom", name: "Serfdom", text: "Bound labor raises the harvest and the cost of settlers, and caps the commons." },
      { id: "boyars", name: "Boyars", text: "The nobility is the other court." },
      { id: "frontier", name: "The long frontier", text: "Distant cities eat well only when garrisoned." },
    ],
    blurb: "A Muscovite people of prince, boyar, and village. Slavic folk rites are the start. An organized church is later.",
    challenges: "Novgorod and Ryazan are the unification. A Catholic king is culturally distant. Serfdom is a harvest and a grudge.",
    kin: ["novgorod", "ryazan", "vladimir"],
    cities: ["Moscow", "Vladimir", "Tver", "Ryazan"],
    leader: "The Grand Prince", color: "#365314", personality: "aggressive", bias: "inland", history: ["slavic", "byzantine"],
  }),
  tribe({
    id: "novgorod", name: "Novgorodians", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "Novgorodian",
    customs: "Veche assembly and river trade", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 86 }, { id: "folk", share: 10 }, { id: "catholic", share: 4 }],
    mechanics: [],
    traits: [{ id: "veche", name: "The veche", text: "The town assembly will not quietly become a serf village." }],
    blurb: "Novgorod, a trading town under Slavic folk rites, suspicious of a Muscovite prince.",
    challenges: "Muscovites share faith and speech and not your constitution. Equality is the price of union. A crush makes a separatist city.",
    kin: ["muscovite", "vladimir", "ryazan"],
    cities: ["Novgorod", "Pskov", "Ladoga", "Torzhok"],
    leader: "Posadnik of Novgorod", color: "#0f766e", personality: "mercantile", bias: "forest", history: ["slavic", "byzantine", "hanse-edge"],
  }),
  tribe({
    id: "ryazan", name: "Ryazan", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "East Slavic",
    customs: "Frontier principality toward the steppe", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 80 }, { id: "folk", share: 12 }, { id: "sunni", share: 8 }],
    mechanics: ["frontier"],
    traits: [{ id: "steppe-edge", name: "Steppe edge", text: "A steppe neighbor is a cultural border, not a cousin." }],
    blurb: "Ryazan, Slavic in speech and folk in rite, with the steppe on the doorstep.",
    challenges: "Other Rus towns are your nation-building set. Steppe customs do not join by a sermon.",
    kin: ["muscovite", "vladimir", "novgorod"],
    cities: ["Ryazan", "Pereyaslavl", "Pronsk", "Kolomna"],
    leader: "Prince of Ryazan", color: "#3f6212", personality: "aggressive", bias: "plains", history: ["slavic", "byzantine"],
  }),
  tribe({
    id: "vladimir", name: "Vladimir", sphere: "orthodox", package: "muscovy", lang: "slavic", dialect: "East Slavic",
    customs: "Grand-princely court and monastery land", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 90 }, { id: "folk", share: 10 }],
    mechanics: ["boyars"],
    traits: [{ id: "monastery", name: "Monastery land", text: "The church holds land. Capturing it for a foreign rite is a scandal." }],
    blurb: "The court of Vladimir-Suzdal, Slavic folk rites, already thinking like a grand prince. A church is later.",
    challenges: "Unifying the other Rus principalities is the game. Western Europe is a long cultural walk.",
    kin: ["muscovite", "novgorod", "ryazan"],
    cities: ["Vladimir", "Suzdal", "Yaroslavl", "Rostov"],
    leader: "Grand Prince of Vladimir", color: "#14532d", personality: "pious", bias: "forest", history: ["slavic", "byzantine"],
  }),
  tribe({
    id: "hijazi", name: "Hijazis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Arabic",
    customs: "Mosque, market, and tribal honor under a revealed law", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 92 }, { id: "shia", share: 4 }, { id: "jewish", share: 2 }, { id: "folk", share: 2 }],
    mechanics: [],
    traits: [{ id: "umma", name: "Community of law", text: "Public law is religious law. A crush of a Muslim town is remembered as impiety." }],
    blurb: "A Hijazi Arab people. Arab folk sanctuaries are the start. A revealed public law is a later adoption.",
    challenges: "Other Arabs are the nation. Persian and Berber borders are mixed, not identical. A Christian king is not a cousin.",
    kin: ["yemeni", "iraqi", "maghrebi"],
    cities: ["Mecca", "Medina", "Taif", "Jedda"],
    leader: "A Hijazi amir", color: "#047857", personality: "pious", bias: "plains", history: ["arab", "islam"],
  }),
  tribe({
    id: "yemeni", name: "Yemenis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Yemeni Arabic",
    customs: "Highland terraces, old kingdoms, and Islam", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 70 }, { id: "shia", share: 22 }, { id: "jewish", share: 5 }, { id: "folk", share: 3 }],
    mechanics: [],
    traits: [{ id: "highland", name: "Highland kingdoms", text: "An old crown under a new law. Sect is a political fact." }],
    blurb: "Yemen, Arab and Islamic, with a Shia minority and a memory of kings before Islam.",
    challenges: "Hijaz and Iraq are close. Forcing one sect is a separatism machine. The African shore is a trade border, not a tribe of yours.",
    kin: ["hijazi", "iraqi", "maghrebi"],
    cities: ["Sana'a", "Aden", "Zabid", "Najran"],
    leader: "A Yemeni imam's rival", color: "#b45309", personality: "pious", bias: "inland", history: ["arab", "islam"],
  }),
  tribe({
    id: "maghrebi", name: "Maghrebis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Maghrebi Arabic",
    customs: "Arab and Berber towns on the desert edge", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 88 }, { id: "jewish", share: 6 }, { id: "folk", share: 6 }],
    mechanics: [],
    traits: [{ id: "desert-gate", name: "Desert gate", text: "The Saharan trade is a relationship with the Sahel, not ownership of it." }],
    blurb: "A Maghrebi people on the Arab-Berber edge, facing the gold road south.",
    challenges: "Other Arabs unify more easily than a Malian city does. The Sahel is a border: trade, Islam, and a different language family.",
    kin: ["hijazi", "yemeni", "iraqi"],
    cities: ["Fes", "Sijilmasa", "Tlemcen", "Tunis"],
    leader: "A Maghrebi amir", color: "#92400e", personality: "mercantile", bias: "plains", mixed: "sahel", history: ["arab", "islam", "sahara"],
  }),
  tribe({
    id: "iraqi", name: "Iraqis", sphere: "arab", package: "francia", lang: "semitic", dialect: "Iraqi Arabic",
    customs: "River cities, judges, and a Persian border", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 62 }, { id: "shia", share: 28 }, { id: "jewish", share: 5 }, { id: "folk", share: 5 }],
    mechanics: [],
    traits: [{ id: "judges", name: "Judges", text: "Scholars can legitimize a ruler or withhold the sermon." }],
    blurb: "Iraqi river cities, Arab in speech, Islamic in law, with a large Shia community and Persia next door.",
    challenges: "Sect is the domestic quarrel. Persia is culturally near and not the same sphere. Equality across sects keeps the peace and annoys the court preachers.",
    kin: ["hijazi", "yemeni", "khuzestan"],
    cities: ["Baghdad", "Basra", "Kufa", "Mosul"],
    leader: "An Iraqi governor", color: "#155e75", personality: "scholarly", bias: "river", mixed: "persian", history: ["arab", "islam", "iran-border"],
  }),
  tribe({
    id: "pars", name: "Pars", sphere: "persian", package: "francia", lang: "iranian", dialect: "Persian",
    customs: "Kingship, garden cities, and the old religion beside Islam", law: "custom", faith: "zoroastrian",
    communities: [{ id: "zoroastrian", share: 62 }, { id: "sunni", share: 28 }, { id: "shia", share: 10 }],
    mechanics: [],
    traits: [{ id: "kingship", name: "Iranian kingship", text: "The crown is a civilization, not a tribe's private name. A grand title fits if the realm is actually large." }],
    blurb: "Pars, Persian-speaking, with Iranian folk and household fire. A state religion is not assumed.",
    challenges: "Other Iranian lands are the nation. Arab Iraq is a border. The old religion and the new one must be incorporated, not pretended away.",
    kin: ["khorasan", "daylam", "khuzestan"],
    cities: ["Istakhr", "Shiraz", "Firuzabad", "Yazd"],
    leader: "A king of Pars", color: "#7f1d1d", personality: "scholarly", bias: "plains", history: ["iranian", "achaemenid-memory"],
  }),
  tribe({
    id: "khorasan", name: "Khorasanis", sphere: "persian", package: "francia", lang: "iranian", dialect: "Khorasani Persian",
    customs: "Oasis cities and a scholarly Islam", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 78 }, { id: "zoroastrian", share: 14 }, { id: "shia", share: 8 }],
    mechanics: [],
    traits: [{ id: "scholars", name: "Oasis scholars", text: "Cities of learning will not accept a crush as government." }],
    blurb: "Khorasan, Persian and already largely Muslim, on the road east.",
    challenges: "Pars shares a civilization and not your balance of religions. Union wants autonomy for the old temples or a fight.",
    kin: ["pars", "daylam", "khuzestan"],
    cities: ["Nishapur", "Merv", "Herat", "Balkh"],
    leader: "A Khorasani amir", color: "#9a3412", personality: "scholarly", bias: "plains", history: ["iranian", "islam"],
  }),
  tribe({
    id: "daylam", name: "Daylamites", sphere: "persian", package: "francia", lang: "iranian", dialect: "Daylami",
    customs: "Mountain infantry and a taste for Shia allegiance", law: "custom", faith: "shia",
    communities: [{ id: "shia", share: 70 }, { id: "sunni", share: 18 }, { id: "zoroastrian", share: 12 }],
    mechanics: [],
    traits: [{ id: "highlands", name: "Mountain levy", text: "The highlands join a king who respects them and ambush a king who does not." }],
    blurb: "Daylam, Iranian highlanders, many of them Shia, not a copy of the Arab court.",
    challenges: "Language ties you to Pars. Sect ties you to parts of Iraq. A Sunni crush is how you manufacture a separatist sermon.",
    kin: ["pars", "khorasan", "khuzestan"],
    cities: ["Rayy", "Qazvin", "Lahijan", "Amol"],
    leader: "A Daylamite captain", color: "#3f3f46", personality: "aggressive", bias: "inland", history: ["iranian", "islam"],
  }),
  tribe({
    id: "khuzestan", name: "Khuzestan", sphere: "persian", package: "francia", lang: "iranian", dialect: "Khuzi Persian",
    customs: "Arab-settled river towns under an Iranian crown", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 55 }, { id: "shia", share: 25 }, { id: "zoroastrian", share: 12 }, { id: "folk", share: 8 }],
    mechanics: [],
    traits: [{ id: "mixed", name: "Arab-Iranian plain", text: "Speech, ditch, and mosque do not all point the same way. This is a border, and it knows it." }],
    blurb: "Khuzestan, a mixed Arab and Iranian river country.",
    challenges: "Both Baghdad and Pars think you are theirs. Equality for the other language is the price of quiet. A single imperial name will insult one side.",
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
      { id: "mandate", name: "Mandate of Heaven", text: "If legitimacy stays low, the dynasty is judged and renews in scandal." },
      { id: "exams", name: "Examination elite", text: "Libraries add science and subtract military production." },
      { id: "steppe", name: "Steppe pressure", text: "The grassland sends a bill. Pay, or look careless." },
    ],
    blurb: "A Han people of the central plains. Chinese folk rites and the written language. The state cult is adopted later.",
    challenges: "Wu and Shu are the unification. The Ordos is mixed with the steppe and will not be a prefecture just because you say so.",
    kin: ["wu", "shu", "ordos"],
    cities: ["Luoyang", "Chang'an", "Kaifeng", "Ye"],
    leader: "The Court at Luoyang", color: "#9f1239", personality: "scholarly", bias: "plains", history: ["sinitic", "mandate"],
  }),
  tribe({
    id: "wu", name: "Wu", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Wu",
    customs: "Rice, rivers, and a southern court", law: "rite", faith: "confucian",
    communities: [{ id: "confucian", share: 48 }, { id: "taoist", share: 22 }, { id: "buddhist", share: 22 }, { id: "folk", share: 8 }],
    mechanics: [],
    traits: [{ id: "rice", name: "Rice south", text: "The dialect is not the capital's. The script still is. Forcing the capital speech is a later nationalist fight." }],
    blurb: "Wu, Sinitic and southern, wetter and less impressed by a northern capital.",
    challenges: "The shared script makes union possible. The dialect and the local cults make equality or autonomy the sane terms.",
    kin: ["han", "shu", "ordos"],
    cities: ["Jiankang", "Suzhou", "Yangzhou", "Hangzhou"],
    leader: "A southern chancellor", color: "#0369a1", personality: "mercantile", bias: "river", history: ["sinitic"],
  }),
  tribe({
    id: "shu", name: "Shu", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Shu",
    customs: "Basin kingdoms and a long road to the capital", law: "rite", faith: "confucian",
    communities: [{ id: "confucian", share: 50 }, { id: "taoist", share: 28 }, { id: "buddhist", share: 14 }, { id: "folk", share: 8 }],
    mechanics: [],
    traits: [{ id: "basin", name: "The basin", text: "Geography is a political argument. Shu joins a dynasty that can feed the road." }],
    blurb: "Shu, in the Sichuan basin, Chinese in letters and remote in practice.",
    challenges: "Han and Wu are your civilization. Distance breeds autonomy. A crush from the north is how separatist kingdoms get their founding myth.",
    kin: ["han", "wu", "ordos"],
    cities: ["Chengdu", "Chongqing", "Hanzhong", "Zitong"],
    leader: "A king of Shu", color: "#166534", personality: "scholarly", bias: "inland", history: ["sinitic"],
  }),
  tribe({
    id: "ordos", name: "Ordos", sphere: "chinese", package: "zhongyuan", lang: "sinitic", dialect: "Border Chinese",
    customs: "Herds and prefectures on the same river", law: "custom", faith: "folk",
    communities: [{ id: "folk", share: 45 }, { id: "confucian", share: 30 }, { id: "buddhist", share: 25 }],
    mechanics: ["steppe"],
    traits: [{ id: "mixed", name: "Steppe prefecture", text: "Some households herd. Some file a register. A single assimilation law insults half of them." }],
    blurb: "The Ordos bend, culturally mixed between the Chinese registry and the steppe.",
    challenges: "You are the border tribe. Han rulers and steppe lords both claim you. Autonomy is not a kindness. It is the description of the place.",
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
      { id: "hierarchy", name: "Varna order", text: "Rank steadies unrest and slows movement, science, and cohesion." },
      { id: "izzat", name: "Family honor", text: "Public scandal cuts family and legitimacy harder here." },
      { id: "pluralism", name: "Many rites", text: "Privileging one rite raises sectarian tension." },
      { id: "sanitation", name: "The wards", text: "A growing city sickens if the drains do not keep up." },
    ],
    blurb: "Magadha, an Indic river people. Vedic household rites, rank, and honor. Temple Hinduism is a later form.",
    challenges: "Other Indic peoples are the nation, and they are not one church. A Muslim town is a minority to incorporate, not a costume. Sanitation is a law, not a flavor.",
    kin: ["gauda", "malwa", "chola"],
    cities: ["Pataliputra", "Rajagriha", "Varanasi", "Gaya"],
    leader: "Samrat of Magadha", color: "#b45309", personality: "pious", bias: "river", history: ["indic", "dharma"],
  }),
  tribe({
    id: "chola", name: "Cholas", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Tamil",
    customs: "Temple kings and the sea", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 86 }, { id: "buddhist", share: 6 }, { id: "jain", share: 5 }, { id: "folk", share: 3 }],
    mechanics: ["pluralism"],
    traits: [{ id: "temple-kings", name: "Temple kings", text: "The great temple is a political body. Capturing it for a northern court will be noticed." }],
    blurb: "A Tamil Chola country. Indic, Hindu, and not a dialect of Magadhi.",
    challenges: "A northern emperor who demands one language is already losing. Federation and temple autonomy are the realistic union.",
    kin: ["magadha", "gauda", "malwa"],
    cities: ["Thanjavur", "Kanchi", "Madurai", "Nagapattinam"],
    leader: "A Chola king", color: "#9a3412", personality: "mercantile", bias: "coast", history: ["indic", "dharma"],
  }),
  tribe({
    id: "gauda", name: "Gauda", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Bengali",
    customs: "Delta rice, rivers, and Buddhist memory beside Hindu rites", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 62 }, { id: "buddhist", share: 28 }, { id: "sunni", share: 6 }, { id: "folk", share: 4 }],
    mechanics: ["pluralism", "sanitation"],
    traits: [{ id: "delta", name: "The delta", text: "People and water are both dense. Disease and sect travel on the same boats." }],
    blurb: "Gauda and the Bengal delta, Indic, wet, and religiously mixed.",
    challenges: "Magadha is the near empire. Your Buddhists and later Muslim towns are not errors in the data. Incorporation is the whole game.",
    kin: ["magadha", "malwa", "chola"],
    cities: ["Gauda", "Tamralipti", "Pundravardhana", "Murshidabad"],
    leader: "King of Gauda", color: "#166534", personality: "pious", bias: "river", history: ["indic", "dharma"],
  }),
  tribe({
    id: "malwa", name: "Malwa", sphere: "indic", package: "hindustan", lang: "indic", dialect: "Western Hindi",
    customs: "Plateau forts and Jain merchants", law: "dharma", faith: "hindu",
    communities: [{ id: "hindu", share: 70 }, { id: "jain", share: 16 }, { id: "buddhist", share: 8 }, { id: "sunni", share: 6 }],
    mechanics: ["hierarchy"],
    traits: [{ id: "jain-towns", name: "Jain merchants", text: "A trading minority funds the towns. A crush of them is a treasury decision you will regret." }],
    blurb: "Malwa, on the Indic plateau, Hindu in rite and commercially Jain in the bazaar.",
    challenges: "Unifying the other Indic countries is culturally plausible and still full of rank, rite, and language quarrels.",
    kin: ["magadha", "gauda", "chola"],
    cities: ["Ujjain", "Vidisha", "Dhar", "Mandu"],
    leader: "A Malwa raja", color: "#a16207", personality: "mercantile", bias: "plains", history: ["indic", "dharma"],
  }),
  tribe({
    id: "mali", name: "Mali", sphere: "sahel", package: "francia", lang: "mande", dialect: "Manding",
    customs: "Mansa, griot memory, and the gold road", law: "custom", faith: "sunni",
    communities: [{ id: "sunni", share: 68 }, { id: "folk", share: 32 }],
    mechanics: [],
    traits: [{ id: "gold-road", name: "Gold road", text: "Trans-Saharan trade is the treasury. It also brings a second law into the court." }],
    blurb: "Mali, a Mande people on the gold road. Sahelian traditional rites hold. Islam is a later court decision.",
    challenges: "Songhai and Hausa are the Sahelian union, and they are not the same language. Village rites will not survive a crush. The Maghreb is a partner, not a province you start owning.",
    kin: ["songhai", "hausa", "soninke"],
    cities: ["Niani", "Kangaba", "Timbuktu", "Djenne"],
    leader: "Mansa", color: "#ca8a04", personality: "mercantile", bias: "river", history: ["sahel", "islam", "gold"],
  }),
  tribe({
    id: "songhai", name: "Songhai", sphere: "sahel", package: "francia", lang: "songhay", dialect: "Songhay",
    customs: "River empire and a scholarly Islam", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 74 }, { id: "folk", share: 26 }],
    mechanics: [],
    traits: [{ id: "niger", name: "The river", text: "The Niger is the road. Towns off it keep their own rites longer." }],
    blurb: "Songhai, along the Niger. Traditional rites in the towns. A scholarly Islam can be adopted later.",
    challenges: "Mali is the rival civilization of the same road, not a dialect of yours. Union is possible and linguistic distance is real.",
    kin: ["mali", "hausa", "soninke"],
    cities: ["Gao", "Kukiya", "Timbuktu", "Arawan"],
    leader: "A Songhai sii", color: "#1d4ed8", personality: "scholarly", bias: "river", history: ["sahel", "islam"],
  }),
  tribe({
    id: "hausa", name: "Hausa", sphere: "sahel", package: "francia", lang: "chadic", dialect: "Hausa",
    customs: "Walled city-states and the Saharan market", law: "custom", faith: "sunni",
    communities: [{ id: "sunni", share: 60 }, { id: "folk", share: 40 }],
    mechanics: [],
    traits: [{ id: "cities", name: "Hausa cities", text: "Each walled town has a prince. A federation is more natural than a crush." }],
    blurb: "The Hausa cities. Traditional practice, including bori, is the start. Islam is a later choice.",
    challenges: "Seven towns do not want one tyrant. Mali and Songhai are neighbors in trade more than in speech. Autonomy is a Hausa habit.",
    kin: ["mali", "songhai", "yoruba"],
    cities: ["Kano", "Katsina", "Zaria", "Gobir"],
    leader: "Sarkin Kano", color: "#b45309", personality: "mercantile", bias: "plains", history: ["sahel", "islam"],
  }),
  tribe({
    id: "yoruba", name: "Yoruba", sphere: "sahel", package: "francia", lang: "yoruba", dialect: "Yoruba",
    customs: "Sacred kings and city-ile", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 78 }, { id: "sunni", share: 22 }],
    mechanics: [],
    traits: [{ id: "ile", name: "City and orisa", text: "Kingship is sacred and local. A foreign Muslim court can be a guest. It is not automatically the rite." }],
    blurb: "A Yoruba people of city-kingdoms. The orisa are the public religion. No organized faith has been adopted yet.",
    challenges: "You are on the forest edge of the Sahel sphere. Hausa and Akan are the hard neighbors. Forcing one rite is how a city becomes a separatist shrine.",
    kin: ["akan", "hausa", "mali"],
    cities: ["Ife", "Oyo", "Ijebu", "Ketu"],
    leader: "An oba", color: "#7c3aed", personality: "pious", bias: "forest", history: ["forest", "sahel-edge"],
  }),
  tribe({
    id: "akan", name: "Akan", sphere: "sahel", package: "francia", lang: "kwa", dialect: "Akan",
    customs: "Matrilineal clans and gold", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 82 }, { id: "sunni", share: 18 }],
    mechanics: [],
    traits: [{ id: "gold", name: "Forest gold", text: "Gold is clan wealth before it is a royal mint. The court that seizes it makes enemies of its own uncles." }],
    blurb: "An Akan people of the forest. Gold, clans, and ancestors. The later Asante kingdom is not this start.",
    challenges: "Kinship is the state. A centralized crush looks rich for one year. Yoruba cities are cultural neighbors, not subjects.",
    kin: ["yoruba", "hausa", "mali"],
    cities: ["Bono", "Begho", "Adanse", "Twifo"],
    leader: "A clan elder with a stool", color: "#a16207", personality: "mercantile", bias: "forest", history: ["forest", "gold"],
  }),
  tribe({
    id: "soninke", name: "Soninke", sphere: "sahel", package: "francia", lang: "mande", dialect: "Soninke",
    customs: "Wagadu's heirs and the desert traders", law: "custom", faith: "sunni",
    communities: [{ id: "sunni", share: 58 }, { id: "folk", share: 42 }],
    mechanics: [],
    traits: [{ id: "wagadu", name: "Memory of Wagadu", text: "An older savannah kingdom sits under this one. Its story is a political claim." }],
    blurb: "Soninke towns, Mande-speaking, between the desert and Mali.",
    challenges: "You are Mali's near kin and the Maghreb's trading face. Both will try to define you. Keep the right to define yourself.",
    kin: ["mali", "songhai", "hausa"],
    cities: ["Kumbi", "Awdaghust", "Dia", "Walata"],
    leader: "A Soninke tunka", color: "#854d0e", personality: "mercantile", bias: "plains", mixed: "arab", history: ["sahel", "sahara", "islam"],
  }),
  tribe({
    id: "amhara", name: "Amhara", sphere: "horn", package: "muscovy", lang: "ethiosemitic", dialect: "Amharic",
    customs: "Solomonic kingship and a monastic church", law: "rite", faith: "orthodox",
    communities: [{ id: "orthodox", share: 90 }, { id: "sunni", share: 6 }, { id: "folk", share: 4 }],
    mechanics: [],
    traits: [{ id: "solomon", name: "Solomonic claim", text: "Legitimacy is dynastic and ecclesiastical. A foreign patriarch does not get to appoint it." }],
    blurb: "An Amhara people of the highlands. Highland traditional rites and a claim of old kingship. A monastic church is later.",
    challenges: "Tigray shares the church and not the dialect. Muslim lowlands are a border, not a heresy to delete. The church is an institution with its own land.",
    kin: ["tigray", "agaw", "afar"],
    cities: ["Lalibela", "Gondar", "Axum", "Debre Berhan"],
    leader: "Negus of the highlands", color: "#166534", personality: "pious", bias: "inland", history: ["horn", "geez", "orthodox"],
  }),
  tribe({
    id: "tigray", name: "Tigray", sphere: "horn", package: "muscovy", lang: "ethiosemitic", dialect: "Tigrinya",
    customs: "The old Aksumite north and the same church", law: "rite", faith: "orthodox",
    communities: [{ id: "orthodox", share: 92 }, { id: "sunni", share: 5 }, { id: "folk", share: 3 }],
    mechanics: [],
    traits: [{ id: "aksum", name: "Aksum's heir", text: "You were a kingdom before the southern court. A union that forgets that buys a separatist north." }],
    blurb: "Tigray, older than the Amhara court that sometimes rules it. Highland folk rites, not yet a monastic church.",
    challenges: "Same church, different speech, a live argument about who is senior. Equality is historically how this does not become a revolt.",
    kin: ["amhara", "agaw", "afar"],
    cities: ["Axum", "Adwa", "Yeha", "Mekelle"],
    leader: "A Tigrayan ras", color: "#14532d", personality: "pious", bias: "inland", history: ["horn", "geez", "orthodox"],
  }),
  tribe({
    id: "agaw", name: "Agaw", sphere: "horn", package: "muscovy", lang: "cushitic", dialect: "Agaw",
    customs: "Highland Cushitic peoples inside a Semitic Christian kingdom", law: "custom", faith: "orthodox",
    communities: [{ id: "orthodox", share: 70 }, { id: "folk", share: 30 }],
    mechanics: [],
    traits: [{ id: "inside", name: "Inside the kingdom", text: "You are of the highland state and not of its court language. Assimilation is a policy someone will try on you." }],
    blurb: "Agaw highlanders, Cushitic in speech, living by highland traditional rites inside a wider highland world.",
    challenges: "Amhara and Tigray share your church and not your language. You are the test of whether this realm can be plural.",
    kin: ["amhara", "tigray", "afar"],
    cities: ["Lalibela", "Sokota", "Wag", "Lasta"],
    leader: "An Agaw elder of Lasta", color: "#4d7c0f", personality: "pious", bias: "inland", history: ["horn", "orthodox"],
  }),
  tribe({
    id: "afar", name: "Afar", sphere: "horn", package: "muscovy", lang: "cushitic", dialect: "Afar",
    customs: "Lowland clans, Islam, and the salt road", law: "kin", faith: "sunni",
    communities: [{ id: "sunni", share: 80 }, { id: "folk", share: 16 }, { id: "orthodox", share: 4 }],
    mechanics: [],
    traits: [{ id: "salt", name: "The salt road", text: "You connect the Christian highland to the sea. You are not a highland parish." }],
    blurb: "The Afar lowlands, Cushitic and traditional, on the border of the highland. Islam is a later road.",
    challenges: "A Solomonic king who incorporates you as Orthodox peasants is writing a revolt. Trade and autonomy are the historical relationship.",
    kin: ["amhara", "tigray", "agaw"],
    cities: ["Assaita", "Awsa", "Tadjoura", "Rahayta"],
    leader: "An Afar sultan", color: "#c2410c", personality: "mercantile", bias: "coast", mixed: "arab", history: ["horn", "islam", "sea"],
  }),
  tribe({
    id: "kilwa", name: "Kilwa", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "Stone towns, Islam, and the monsoon trade", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 86 }, { id: "folk", share: 14 }],
    mechanics: [],
    traits: [{ id: "monsoon", name: "Monsoon houses", text: "The town faces the ocean. The interior is a partner, not yet a province." }],
    blurb: "Kilwa, a coastal Bantu town. Folk rites and the monsoon trade. Islam is a later adoption.",
    challenges: "Other Swahili towns are your confederation. The interior chiefdoms are a different political form. A grand 'empire' title is how you lose the merchants.",
    kin: ["mombasa", "pate", "sofala"],
    cities: ["Kilwa", "Mafia", "Manda", "Kisimani"],
    leader: "Sultan of Kilwa", color: "#0f766e", personality: "mercantile", bias: "coast", history: ["swahili", "islam", "ocean"],
  }),
  tribe({
    id: "mombasa", name: "Mombasa", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "A rival stone town", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 84 }, { id: "folk", share: 16 }],
    mechanics: [],
    traits: [{ id: "rival-port", name: "Rival port", text: "A sister city is not a subject. Federation beats a garrison." }],
    blurb: "Mombasa, a coastal Bantu town, commercially jealous of Kilwa. Folk rites first.",
    challenges: "Cultural distance to Kilwa is small and political jealousy is large. The interior is the hard incorporation.",
    kin: ["kilwa", "pate", "sofala"],
    cities: ["Mombasa", "Malindi", "Vumba", "Gedi"],
    leader: "A Mombasa sheikh", color: "#0369a1", personality: "mercantile", bias: "coast", history: ["swahili", "islam", "ocean"],
  }),
  tribe({
    id: "pate", name: "Pate", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "Northern Swahili houses and Arab kinship", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 88 }, { id: "folk", share: 12 }],
    mechanics: [],
    traits: [{ id: "houses", name: "Merchant houses", text: "The great families are the state. Bribing one is foreign influence, not a footnote." }],
    blurb: "Pate, in the northern Swahili world, with close ties across the sea to Arabia.",
    challenges: "You are a border with the Arab sphere. Union with Kilwa is cultural. Union with a Hijazi amir is a different politics.",
    kin: ["kilwa", "mombasa", "sofala"],
    cities: ["Pate", "Lamu", "Siyu", "Faza"],
    leader: "A Pate lord", color: "#155e75", personality: "mercantile", bias: "coast", mixed: "arab", history: ["swahili", "islam", "ocean", "arab"],
  }),
  tribe({
    id: "sofala", name: "Sofala", sphere: "swahili", package: "francia", lang: "swahili", dialect: "Swahili",
    customs: "The gold port facing the Zimbabwe plateau", law: "sharia", faith: "sunni",
    communities: [{ id: "sunni", share: 70 }, { id: "folk", share: 30 }],
    mechanics: [],
    traits: [{ id: "gold-port", name: "Gold port", text: "The plateau's gold is a relationship. Annexing the miners is how the gold stops." }],
    blurb: "Sofala, where the Swahili coast meets the gold of the interior.",
    challenges: "Kilwa wants your trade. The Shona plateau is not a Swahili town. Cultural distance here is the point of the map.",
    kin: ["kilwa", "mombasa", "shona"],
    cities: ["Sofala", "Angoche", "Quelimane", "Mozambique"],
    leader: "A sheikh of Sofala", color: "#b45309", personality: "mercantile", bias: "coast", mixed: "bantu", history: ["swahili", "islam", "gold"],
  }),
  tribe({
    id: "kongo", name: "Kongo", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Kikongo",
    customs: "Manikongo, provinces, and ancestor cult beside a later Christian court", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 92 }, { id: "catholic", share: 8 }],
    mechanics: [],
    traits: [{ id: "provinces", name: "Provincial kings", text: "The Manikongo is a king of kings. The provinces are not counties." }],
    blurb: "Kongo, a Bantu kingdom of provinces. Ancestors and kinship are the constitution. A foreign church is a later political choice.",
    challenges: "Unifying the provinces is the nation. Treating a provincial house as conquered rebels is how the kingdom splits. A Christian faction is a minority to incorporate.",
    kin: ["shona", "luba", "zulu"],
    cities: ["Mbanza Kongo", "Sonyo", "Mpemba", "Nsundi"],
    leader: "Manikongo", color: "#7f1d1d", personality: "pious", bias: "forest", history: ["bantu", "kinship"],
  }),
  tribe({
    id: "shona", name: "Shona", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Shona",
    customs: "Stone courts, cattle, and the gold of the plateau", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 96 }, { id: "sunni", share: 4 }],
    mechanics: [],
    traits: [{ id: "stone", name: "Stone courts", text: "Great Zimbabwe is a court and a cattle cycle, not a coastal sultanate." }],
    blurb: "A Shona court of the Zimbabwe plateau. Stone, cattle, ancestors, and gold that leaves through Sofala.",
    challenges: "The Swahili port is a trading border. Other Bantu polities share kinship politics and not your plateau. Do not play them as one interchangeable tribe.",
    kin: ["kongo", "luba", "sofala"],
    cities: ["Zimbabwe", "Mapungubwe", "Manyikeni", "Chibuene"],
    leader: "A mambo of the plateau", color: "#a16207", personality: "scholarly", bias: "inland", history: ["bantu", "gold", "cattle"],
  }),
  tribe({
    id: "luba", name: "Luba", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Kiluba",
    customs: "Sacred kingship and bulopwe", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 100 }],
    mechanics: [],
    traits: [{ id: "bulopwe", name: "Sacred kingship", text: "The king is a ritual person. A secular crush does not read as reform. It reads as desecration." }],
    blurb: "A Luba people of the savanna, organized by sacred kingship rather than by a coast or a church.",
    challenges: "Kinship states nearby are your comparison, not your possessions. Sacred kingship does not survive being renamed by a merchant sultan.",
    kin: ["kongo", "shona", "zulu"],
    cities: ["Musumba", "Kamina", "Kabongo", "Kinkondja"],
    leader: "A mulopwe", color: "#44403c", personality: "pious", bias: "plains", history: ["bantu", "kinship"],
  }),
  tribe({
    id: "zulu", name: "Nguni clans", sphere: "bantu", package: "francia", lang: "bantu", dialect: "Nguni",
    customs: "Clan homesteads and cattle. The later Zulu kingdom is not this start.", law: "kin", faith: "folk",
    communities: [{ id: "folk", share: 100 }],
    mechanics: [],
    traits: [{ id: "clans", name: "Clan homesteads", text: "This is a cluster of clans, not the nineteenth-century kingdom. Centralizing them is a choice with a body count." }],
    blurb: "Nguni clans of the southeast. Cattle and homesteads. Played as a kinship society, not as a later empire pasted onto the ancient map.",
    challenges: "There is no nation here until you build one, and building it by crush is the bloody version. Other Bantu courts are distant relatives, not regiments.",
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
  { id: "folk-norse", name: "Norse folk", doctrine: "Oaths, ancestors, and the thing. A church is a later decision." },
  { id: "folk-germanic", name: "Germanic folk", doctrine: "Groves, household rites, and custom. A Latin church is not the law you start with." },
  { id: "folk-iberian", name: "Iberian folk", doctrine: "Old town gods and household rites. The Latin church comes only if a ruler takes it." },
  { id: "folk-italic", name: "Italic folk", doctrine: "Lares, city rites, and older practice. An organized church is a later adoption." },
  { id: "folk-slavic", name: "Slavic folk", doctrine: "Household and grove. An autocephalous church is a ruler's later choice." },
  { id: "folk-arab", name: "Arab folk", doctrine: "Tribal sanctuaries and ancestors, before a revealed public law." },
  { id: "folk-iranian", name: "Iranian folk", doctrine: "Household fire and older rites. A state religion is adopted, not assumed." },
  { id: "folk-sinitic", name: "Chinese folk rites", doctrine: "Local gods and ancestors. The state cult is a later adoption." },
  { id: "folk-vedic", name: "Vedic household rites", doctrine: "Fire, ancestors, and right order in the house. Temple Hinduism is a later form." },
  { id: "folk-sahel", name: "Sahelian traditional", doctrine: "Ancestors, spirits, and the land. Islam at court is a later decision." },
  { id: "folk-orisa", name: "Orisa tradition", doctrine: "Sacred kingship and the orisa. Not a costume for another religion." },
  { id: "folk-akan", name: "Akan ancestral rites", doctrine: "Stools, ancestors, and clan gold." },
  { id: "folk-horn", name: "Highland traditional", doctrine: "Spirits of the highland. A monastic church is a later claim." },
  { id: "folk-swahili", name: "Coastal Bantu folk", doctrine: "Ancestors and the shore. A mosque is a later house." },
  { id: "folk-bantu", name: "Bantu ancestral rites", doctrine: "Kin, cattle, and the dead. A foreign church is a political choice." },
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
