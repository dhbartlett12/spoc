import { RULES, UNITS } from "./data";
import { hexDist } from "./hex";
import { generate } from "./mapgen";
import { resolveTribe, TRIBE_BY } from "./peoples";
import { mapSpec, pickRoster, ROSTER_BY, rosterId } from "./roster";
import { freshCraft } from "./statecraft";
import { freshChurches } from "./worldchurch";
import { boot, neighborsOf, note, recomputeVision, uid, updateContacts } from "./model";
import { freshNation, shapeChurch } from "./faiths";
import { freshFolk } from "./faithpath";
import { freshOrder } from "./order";
import { crownRegime } from "./regime";
import { hashSeed, makeRng } from "./rng";
import type { Game, Player, Unit } from "./types";
import { SAVE_VERSION } from "./types";

export function newGame(seedText: string, civId: string, size: "small" | "normal" | "large" = "normal"): Game {
  const seed = hashSeed(seedText || "spoc");
  const spec = mapSpec(size);
  const ids = pickRoster(civId, spec.tribes);
  const gen = generate(seed, spec.w, spec.h, ids.length);
  const rng = makeRng(gen.rng || seed);
  void rng;
  const order = [rosterId(civId), ...ids.filter((id) => id !== rosterId(civId))];
  const players: Player[] = order.map((id, i) => makePlayer(id, i === 0, gen.tiles.length));
  const g: Game = {
    version: SAVE_VERSION,
    seed,
    turn: 1,
    w: spec.w,
    h: spec.h,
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
    quests: [],
    ruinPick: null,
    demands: [],
    contacts: [],
    contactAck: [],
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
    const row = ROSTER_BY[p.tribeId];
    const bias = TRIBE_BY[p.tribeId]?.bias ?? "plains";
    let pick = -1;
    let best = -999;
    gen.starts.forEach((s, i) => {
      if (taken.has(i)) return;
      const col = s.q + Math.floor(s.r / 2);
      const dx = row ? col / spec.w - row.region.x : 0;
      const dy = row ? s.r / spec.h - row.region.y : 0;
      const score = startScore(g, s, bias) - (dx * dx + dy * dy) * 80;
      if (score > best) {
        best = score;
        pick = i;
      }
    });
    if (pick < 0) continue;
    taken.add(pick);
    const s = gen.starts[pick];
    g.units.push(makeUnit(g, p.id, "settler", s.q, s.r));
    const lands = neighborsOf(g, s.q, s.r).filter((t) => t.elev !== "mountain" && !["ocean", "coast", "lake"].includes(t.terrain));
    const spots = lands.length ? lands : neighborsOf(g, s.q, s.r);
    if (spots[0]) g.units.push(makeUnit(g, p.id, "warrior", spots[0].q, spots[0].r));
    const scoutSpot = spots[1] ?? spots[0];
    if (scoutSpot) g.units.push(makeUnit(g, p.id, "scout", scoutSpot.q, scoutSpot.r));
  }
  for (const p of players) {
    recomputeVision(g, p);
    updateContacts(g, p);
  }
  const you = TRIBE_BY[players[0].tribeId];
  note(g, `The ${you?.name ?? "tribe"} begin. Found your capital.`, "info", true);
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
  if (tribe.id === "hebrews") {
    faith.state = "judaism";
    faith.communities = [{ id: "judaism", share: 100 }];
  }
  if (tribe.id === "samaritans") {
    faith.state = "samaritan";
    faith.communities = [{ id: "samaritan", share: 100 }];
  }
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
    folk: freshFolk(faith.state),
    faithCrisis: "",
    communities: faith.communities,
    tribeId: tribe.id,
    stateName: tribe.name,
    nameHistory: [{ turn: 1, name: tribe.name, why: "" }],
    craft: freshCraft(),
    people: 58,
    peopleMood: 55,
    telos: "survival",
    structure: "chiefdom",
    anarchy: 0,
    faithGrade: "devout",
    uniGrade: "scholastic",
    revBelief: "nationalist",
    schism: "",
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
    auto: false,
  };
}
