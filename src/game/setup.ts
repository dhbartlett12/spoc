import { RULES, UNITS } from "./data";
import { hexDist } from "./hex";
import { generate } from "./mapgen";
import { companyOf, resolveTribe, TRIBE_BY } from "./peoples";
import { freshCraft } from "./statecraft";
import { freshChurches } from "./worldchurch";
import { boot, neighborsOf, note, recomputeVision, uid, updateContacts } from "./model";
import { freshNation, shapeChurch } from "./faiths";
import { freshOrder } from "./order";
import { crownRegime } from "./regime";
import { hashSeed, makeRng } from "./rng";
import type { Game, Player, Unit } from "./types";
import { SAVE_VERSION } from "./types";

export function newGame(seedText: string, civId: string): Game {
  const seed = hashSeed(seedText || "spoc");
  const gen = generate(seed);
  const rng = makeRng(gen.rng || seed);
  void rng;
  const order = companyOf(civId);
  const players: Player[] = order.map((id, i) => makePlayer(id, i === 0, gen.tiles.length));
  const g: Game = {
    version: SAVE_VERSION,
    seed,
    turn: 1,
    w: RULES.mapW,
    h: RULES.mapH,
    tiles: gen.tiles,
    units: [],
    cities: [],
    players,
    camps: gen.camps.map((c) => ({ id: "", q: c.q, r: c.r, spawn: 3 })),
    routes: [],
    offers: [],
    log: [],
    wonders: {},
    rng: rng.state(),
    nextId: 1,
    victory: null,
    humanId: players[0].id,
    fx: [],
    pending: [],
    churches: freshChurches(),
  };
  boot(g);
  players.forEach((p, i) => {
    p.id = `p${i}`;
  });
  g.humanId = players[0].id;
  g.camps.forEach((c) => {
    c.id = uid(g);
  });
  const taken = new Set<number>();
  for (const p of players) {
    const bias = TRIBE_BY[p.tribeId]?.bias ?? "plains";
    let pick = -1;
    let best = -999;
    gen.starts.forEach((s, i) => {
      if (taken.has(i)) return;
      const score = startScore(g, s, bias);
      if (score > best) {
        best = score;
        pick = i;
      }
    });
    if (pick < 0) continue;
    taken.add(pick);
    const s = gen.starts[pick];
    g.units.push(makeUnit(g, p.id, "settler", s.q, s.r));
    const land = neighborsOf(g, s.q, s.r).find((t) => t.elev !== "mountain" && !["ocean", "coast", "lake"].includes(t.terrain));
    const spot = land ?? neighborsOf(g, s.q, s.r)[0];
    if (spot) g.units.push(makeUnit(g, p.id, "warrior", spot.q, spot.r));
  }
  for (const p of players) {
    recomputeVision(g, p);
    updateContacts(g, p);
  }
  const you = TRIBE_BY[players[0].tribeId];
  note(g, `${you?.leader ?? "You"} opens the record among ${you?.name ?? "their"} kin. Found a capital before the neighbors do.`, "info", true);
  return g;
}

function startScore(g: Game, s: { q: number; r: number }, bias: string): number {
  const near = g.tiles.filter((t) => hexDist(t.q, t.r, s.q, s.r) <= 2);
  const home = g.tiles.find((t) => t.q === s.q && t.r === s.r);
  if (bias === "river") return (home?.riverEdges ? 8 : 0) + near.filter((t) => t.riverEdges).length;
  if (bias === "forest") return near.filter((t) => t.feature === "forest").length + (home?.feature === "forest" ? 3 : 0);
  if (bias === "inland") return 12 - near.filter((t) => t.terrain === "coast" || t.terrain === "ocean").length;
  if (bias === "coast") return near.filter((t) => t.terrain === "coast").length * 3 + (home?.riverEdges ? 2 : 0);
  return near.filter((t) => t.terrain === "plains" || t.terrain === "grassland").length;
}

function makePlayer(tribeId: string, isHuman: boolean, nTiles: number): Player {
  const tribe = TRIBE_BY[resolveTribe(tribeId)];
  const civId = tribe.package;
  const faith = { state: tribe.faith, communities: tribe.communities.map((c) => ({ ...c })) };
  const player: Player = {
    id: civId,
    civId,
    isHuman,
    gold: RULES.startGold,
    culture: 0,
    cultureBank: 0,
    tourism: 0,
    faith: 0,
    pantheon: null,
    policies: [],
    techs: ["agriculture"],
    progress: {},
    research: null,
    storedScience: 0,
    tax: "assessment",
    stance: "sound",
    taxLock: 0,
    stanceLock: 0,
    debt: 0,
    inflation: 2,
    deficitStreak: 0,
    austerity: 0,
    reform: 0,
    opinion: {},
    met: [],
    warWith: [],
    truceUntil: {},
    grantsOB: {},
    luxDeals: [],
    freePolicy: false,
    eliminated: false,
    vis: Array.from({ length: nTiles }, () => 0),
    capitalId: null,
    originalCapitalId: null,
    promptedFaith: false,
    warTurns: {},
    trespassTurn: {},
    order: freshOrder(),
    regime: crownRegime(1),
    nation: freshNation(tribe.mechanics.includes("hierarchy") ? "hindustan" : tribe.mechanics.includes("serfdom") ? "muscovy" : tribe.mechanics.includes("steppe") || tribe.mechanics.includes("mandate") ? "zhongyuan" : tribe.mechanics.includes("primogeniture") ? "francia" : "other"),
    stateFaith: faith.state,
    faithRoot: faith.state,
    faithCrisis: "",
    communities: faith.communities,
    tribeId: tribe.id,
    stateName: tribe.name,
    nameHistory: [{ turn: 1, name: tribe.name, why: "The name carried onto the map." }],
    craft: freshCraft(),
  };
  shapeChurch(player);
  return player;
}

function makeUnit(g: Game, ownerId: string, kind: string, q: number, r: number): Unit {
  const def = UNITS[kind];
  return {
    id: uid(g),
    kind,
    ownerId,
    q,
    r,
    hp: 100,
    moves: def?.moves ?? 2,
    acted: false,
    fortify: 0,
    sleep: false,
    promo: [],
    embarked: false,
    marched: false,
  };
}
