import { CIV_BY, TECH_BY } from "./data";
import { startingCommunities, freshNation } from "./faiths";
import { tribeOf } from "./peoples";
import { freshChurches } from "./worldchurch";
import { freshFolk } from "./faithpath";
import { freshOrder } from "./order";
import { crownRegime } from "./regime";
import type { Game, Player } from "./types";
import { markNavigableRivers } from "./mapgen";
import { SAVE_VERSION } from "./types";

/** Envelope version. Independent of older single-key saves. */
export const SAVE_FORMAT = 3;
export const SLOT_COUNT = 10;

const LEGACY_KEY = "spoc-save-v1";
const AUTO_KEY = "spoc-save-autosave";

export interface SaveSummary {
  name: string;
  turn: number;
  era: string;
  savedAt: number;
}

export interface SaveEnvelope {
  format: number;
  savedAt: number;
  summary: SaveSummary;
  game: unknown;
}

export interface SlotView {
  n: number;
  summary: SaveSummary | null;
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function slotKey(n: number): string {
  return `spoc-save-slot-${n}`;
}

export function browserStore(): Store | null {
  const ls = (globalThis as { localStorage?: Store }).localStorage;
  if (!ls) return null;
  return ls;
}

export function eraOf(p: Player): string {
  const ids = p.techs ?? [];
  if (ids.includes("massMedia")) return "Modern";
  if (ids.includes("steam") || ids.includes("industry")) return "Industrial";
  if (ids.includes("printing") || ids.includes("gunpowder")) return "Renaissance";
  if (ids.includes("feudalism") || ids.includes("theology")) return "Medieval";
  if (ids.some((id) => TECH_BY[id]?.era === "classical")) return "Classical";
  if (ids.some((id) => TECH_BY[id]?.era === "ancient" && id !== "agriculture")) return "Ancient";
  return "Tribal";
}

export function stateLabel(p: Player): string {
  if (p.stateName) return p.stateName;
  if (p.regime && p.regime.generation > 1 && p.regime.name) return p.regime.name;
  return CIV_BY[p.civId]?.name ?? p.civId ?? "Unknown realm";
}

export function formatWhen(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fill<T extends object>(target: T, defaults: T): T {
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    if (target[key] === undefined || target[key] === null) target[key] = defaults[key];
  }
  return target;
}

function upgradePlayer(p: Player, turn: number) {
  const civId = p.civId || "hindustan";
  p.civId = civId;
  p.gold ??= 0;
  p.culture ??= 0;
  p.cultureBank ??= 0;
  p.tourism ??= 0;
  p.faith ??= 0;
  p.pantheon = p.pantheon ?? null;
  p.policies ??= [];
  p.techs ??= ["agriculture"];
  p.progress ??= {};
  p.research = p.research ?? null;
  p.storedScience ??= 0;
  p.tax ??= "assessment";
  p.stance ??= "sound";
  p.taxLock ??= 0;
  p.stanceLock ??= 0;
  p.debt ??= 0;
  p.inflation ??= 2;
  p.deficitStreak ??= 0;
  p.austerity ??= 0;
  p.reform ??= 0;
  p.opinion ??= {};
  p.met ??= [];
  p.warWith ??= [];
  p.truceUntil ??= {};
  p.grantsOB ??= {};
  p.luxDeals ??= [];
  p.freePolicy ??= false;
  p.eliminated ??= false;
  p.vis ??= [];
  p.capitalId = p.capitalId ?? null;
  p.originalCapitalId = p.originalCapitalId ?? null;
  p.promptedFaith ??= false;
  p.warTurns ??= {};
  p.trespassTurn ??= {};

  const order = freshOrder();
  if (!p.order) p.order = order;
  else {
    if ((p.order.consent === undefined || p.order.consent === null) && typeof p.order.legitimacy === "number") {
      p.order.consent = p.order.legitimacy;
    }
    fill(p.order, order);
    p.order.lawAge ??= { tax: 12, vice: 12, stance: 12, muster: 12 };
    p.order.lawAge.tax ??= 12;
    p.order.lawAge.vice ??= 12;
    p.order.lawAge.stance ??= 12;
    p.order.lawAge.muster ??= 12;
    if (!Array.isArray(p.order.institutions) || p.order.institutions.length === 0) {
      p.order.institutions = order.institutions;
    } else {
      for (const inst of p.order.institutions) {
        inst.founded ??= inst.id === "church";
        inst.agenda ??= inst.id === "university" ? "scholastic" : "pastoral";
        inst.power ??= 20;
        inst.independence ??= 30;
        inst.health ??= 50;
        inst.corruption ??= 10;
        inst.attitude ??= 0;
        inst.shock ??= 0;
        inst.loyalty ??= 50;
      }
      if (!p.order.institutions.some((i) => i.id === "watch")) p.order.institutions.push({ id: "watch", founded: true, agenda: "austere", power: 12, independence: 18, loyalty: 64, health: 50, corruption: 6, attitude: 8, shock: 0 });
      if (!p.order.institutions.some((i) => i.id === "press")) p.order.institutions.push({ id: "press", founded: false, agenda: "civic", power: 6, independence: 40, loyalty: 50, health: 44, corruption: 8, attitude: 0, shock: 0 });
      if (!p.order.institutions.some((i) => i.id === "church")) p.order.institutions.unshift(order.institutions[0]);
      if (!p.order.institutions.some((i) => i.id === "university")) p.order.institutions.push(order.institutions[1]);
    }
    if (!Array.isArray(p.order.factions) || p.order.factions.length === 0) p.order.factions = order.factions;
    p.order.crisis = p.order.crisis ?? null;
  }

  if (!p.regime) p.regime = crownRegime(turn);
  else {
    const crown = crownRegime(p.regime.since || turn);
    fill(p.regime, crown);
    p.regime.locked ??= [];
    p.regime.notice ??= "";
    if (!p.regime.faces) p.regime.faces = crown.faces;
    else {
      for (const id of ["nobles", "clergy", "merchants", "commons"] as const) {
        if (!p.regime.faces[id]) p.regime.faces[id] = crown.faces[id];
      }
    }
  }

  if (!p.nation) p.nation = freshNation(civId);
  else fill(p.nation, freshNation(civId));

  const tribe = tribeOf(p);
  p.tribeId ??= tribe?.id ?? p.civId ?? "frankish";
  p.stateName ??= tribe?.name ?? p.civId ?? "The realm";
  p.nameHistory ??= [{ turn, name: p.stateName, why: "Loaded from an older save." }];
  if (!p.craft) p.craft = { holds: [], watch: 0, loyalty: 0, pacts: [] };
  p.craft.holds ??= [];
  p.craft.pacts ??= [];
  p.craft.watch ??= 0;
  p.craft.loyalty ??= 0;
  p.faithRoot ??= p.stateFaith || tribe?.faith || "folk";
  p.faithCrisis ??= "";
  if (!p.folk || typeof p.folk.corruption !== "number") p.folk = freshFolk(p.faithRoot);
  p.folk.health ??= 74;
  p.folk.belief ??= 80;
  p.folk.pressure ??= "";
  p.folk.omens ??= 0;
  p.folk.propped ??= 0;
  p.folk.noted ??= false;
  p.folk.office ??= "elders";
  p.folk.name ??= "Household rites";
  p.people ??= 58;
  p.peopleMood ??= 55;
  p.telos ??= "survival";
  p.structure ??= "chiefdom";
  p.anarchy ??= 0;
  p.faithGrade ??= "orthodox";
  p.uniGrade ??= "scholastic";
  p.revBelief ??= "nationalist";
  p.schism ??= "";
  if (!p.stateFaith || !Array.isArray(p.communities) || p.communities.length === 0) {
    const faith = startingCommunities(civId);
    p.stateFaith ??= faith.state;
    p.communities ??= faith.communities;
  }
}

/** Bring any earlier game object up to the current shape. Unknown fields are kept. */
export function migrateGame(raw: unknown): Game | null {
  if (!raw || typeof raw !== "object") return null;
  const g = raw as Game;
  if (!Array.isArray(g.tiles) || !Array.isArray(g.players) || g.players.length === 0) return null;
  g.turn ??= 1;
  g.seed ??= 1;
  g.w ??= 0;
  g.h ??= 0;
  g.units ??= [];
  for (const u of g.units) { u.xp ??= 0; u.level ??= 1; }
  g.cities ??= [];
  g.camps ??= [];
  g.routes ??= [];
  g.offers ??= [];
  g.log ??= [];
  g.wonders ??= {};
  g.rng ??= 1;
  g.nextId ??= 1;
  g.victory = g.victory ?? null;
  g.fx ??= [];
  g.pending ??= [];
  g.quests ??= [];
  g.ruinPick ??= null;
  g.demands ??= [];
  g.contacts ??= [];
  if (g.tiles.some((t) => t.navRiver === undefined)) markNavigableRivers(g.tiles, g.w || Math.round(Math.sqrt(g.tiles.length)));
  g.contactAck ??= [];
  if (!g.contacts.length) {
    const seen = new Set<string>();
    for (const p of g.players) {
      for (const id of p.met ?? []) {
        const key = p.id < id ? `${p.id}|${id}` : `${id}|${p.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        g.contacts.push({ key, a: p.id, b: id, turn: g.turn });
        const other = g.players.find((o) => o.id === id);
        if (p.isHuman || other?.isHuman) g.contactAck.push(key);
      }
    }
  }
  g.earlyRaid ??= false;
  if (!Array.isArray(g.churches) || g.churches.length === 0) g.churches = freshChurches();
  for (const church of g.churches) {
    church.rot ??= 8;
    church.wealth ??= 8;
    church.legitimacy ??= 64;
    church.wave ??= false;
    church.tick ??= 0;
  }
  if (!g.humanId) g.humanId = g.players.find((p) => p.isHuman)?.id ?? g.players[0].id;

  // Format 1 was one localStorage key and could omit consent, institutions, regime, or nation.
  // Re-running the fill on a current or newer file only supplies fields that are absent.
  for (const p of g.players) upgradePlayer(p, g.turn);

  for (const c of g.cities) {
    c.queue ??= [];
    c.buildings ??= [];
    c.locks ??= [];
    c.worked ??= [];
    c.focus ??= "balance";
    c.hp ??= 100;
    c.founded ??= 1;
    c.capital ??= false;
    c.originalCapital ??= false;
    c.occupied ??= 0;
    c.attacked ??= 0;
    c.riot ??= 0;
    c.feudal ??= false;
    c.charter ??= "core";
    c.strain ??= 0;
    c.cultureBox ??= 0;
    c.foodBox ??= 0;
    c.prodBox ??= 0;
    c.claims ??= 0;
    c.pop ??= 1;
  }
  for (const u of g.units) {
    u.hp ??= 100;
    u.moves ??= 0;
    u.acted ??= false;
    u.fortify ??= 0;
    u.sleep ??= false;
    u.promo ??= [];
    u.embarked ??= false;
    u.marched ??= false;
  }
  const n = g.tiles.length;
  for (const p of g.players) {
    if (!Array.isArray(p.vis)) p.vis = [];
    while (p.vis.length < n) p.vis.push(0);
    if (p.vis.length > n) p.vis.length = n;
  }
  g.version = SAVE_VERSION;
  return g;
}

export function summarize(g: Game, savedAt = Date.now()): SaveSummary {
  const you = g.players.find((p) => p.id === g.humanId) ?? g.players.find((p) => p.isHuman) ?? g.players[0];
  return {
    name: you ? stateLabel(you) : "Unknown realm",
    turn: g.turn ?? 1,
    era: you ? eraOf(you) : "Ancient",
    savedAt,
  };
}

function rle(values: Array<string | number | boolean | null>): Array<string | number | boolean | null> {
  const out: Array<string | number | boolean | null> = [];
  for (let i = 0; i < values.length; ) {
    const v = values[i];
    let n = 1;
    while (i + n < values.length && values[i + n] === v && n < 65535) n++;
    out.push(n, v);
    i += n;
  }
  return out;
}

function unrle(packed: Array<string | number | boolean | null>, n: number): Array<string | number | boolean | null> {
  const out: Array<string | number | boolean | null> = [];
  for (let i = 0; i < packed.length && out.length < n; i += 2) {
    const count = Number(packed[i]) || 0;
    const v = packed[i + 1] ?? null;
    for (let k = 0; k < count && out.length < n; k++) out.push(v);
  }
  return out;
}

function q(n: number): number {
  return Math.round(n * 1000);
}

/** Column store. Terrain stays with the save so a later generator change cannot rewrite an old map. */
function packGame(g: Game): unknown {
  const tiles = g.tiles;
  const jobs: Array<[number, string, number, string]> = [];
  for (const t of tiles) if (t.job) jobs.push([t.i, t.job.kind, t.job.left, t.job.unitId]);
  const { index, tiles: _tiles, players, ...rest } = g;
  void index;
  void _tiles;
  return {
    pack: 1,
    ...rest,
    tiles: {
      n: tiles.length,
      terrain: rle(tiles.map((t) => t.terrain)),
      elev: rle(tiles.map((t) => t.elev)),
      feature: rle(tiles.map((t) => t.feature)),
      resource: rle(tiles.map((t) => t.resource)),
      improvement: rle(tiles.map((t) => t.improvement)),
      pillaged: rle(tiles.map((t) => (t.pillaged ? 1 : 0))),
      road: rle(tiles.map((t) => (t.road ? 1 : 0))),
      river: rle(tiles.map((t) => t.riverEdges)),
      nav: rle(tiles.map((t) => (t.navRiver ? 1 : 0))),
      height: tiles.map((t) => q(t.height)),
      moist: tiles.map((t) => q(t.moist)),
      temp: tiles.map((t) => q(t.temp)),
      owner: rle(tiles.map((t) => t.ownerId)),
      city: rle(tiles.map((t) => t.cityId)),
      natural: rle(tiles.map((t) => t.natural)),
      jobs,
    },
    players: players.map((p) => ({ ...p, vis: rle(p.vis) })),
  };
}

function unpackGame(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const bag = raw as { pack?: number; tiles?: Record<string, unknown>; players?: Array<Record<string, unknown>>; w?: number; h?: number };
  if (bag.pack !== 1 || !bag.tiles || !Array.isArray(bag.players)) return raw;
  const tilesBag = bag.tiles;
  const n = Number(tilesBag.n) || 0;
  const w = Number(bag.w) || 0;
  const terrain = unrle(tilesBag.terrain as Array<string | number | boolean | null>, n);
  const elev = unrle(tilesBag.elev as Array<string | number | boolean | null>, n);
  const feature = unrle(tilesBag.feature as Array<string | number | boolean | null>, n);
  const resource = unrle(tilesBag.resource as Array<string | number | boolean | null>, n);
  const improvement = unrle(tilesBag.improvement as Array<string | number | boolean | null>, n);
  const pillaged = unrle(tilesBag.pillaged as Array<string | number | boolean | null>, n);
  const road = unrle(tilesBag.road as Array<string | number | boolean | null>, n);
  const river = unrle(tilesBag.river as Array<string | number | boolean | null>, n);
  const nav = tilesBag.nav ? unrle(tilesBag.nav as Array<string | number | boolean | null>, n) : null;
  const owner = unrle(tilesBag.owner as Array<string | number | boolean | null>, n);
  const city = unrle(tilesBag.city as Array<string | number | boolean | null>, n);
  const natural = unrle(tilesBag.natural as Array<string | number | boolean | null>, n);
  const height = tilesBag.height as number[];
  const moist = tilesBag.moist as number[];
  const temp = tilesBag.temp as number[];
  const jobs = new Map<number, { kind: string; left: number; unitId: string }>();
  for (const row of (tilesBag.jobs as Array<[number, string, number, string]>) ?? []) {
    jobs.set(row[0], { kind: row[1], left: row[2], unitId: row[3] });
  }
  const tiles = [];
  for (let i = 0; i < n; i++) {
    const col = w ? i % w : i;
    const row = w ? Math.floor(i / w) : 0;
    const q0 = col - (row - (row & 1)) / 2;
    tiles.push({
      i,
      q: q0,
      r: row,
      terrain: String(terrain[i] ?? "ocean"),
      elev: (elev[i] as "flat" | "hill" | "mountain") ?? "flat",
      feature: String(feature[i] ?? "none"),
      resource: (resource[i] as string | null) ?? null,
      improvement: (improvement[i] as string | null) ?? null,
      pillaged: !!pillaged[i],
      road: !!road[i],
      riverEdges: Number(river[i]) || 0,
      navRiver: nav ? !!Number(nav[i]) : undefined,
      height: (Number(height?.[i]) || 0) / 1000,
      moist: (Number(moist?.[i]) || 0) / 1000,
      temp: (Number(temp?.[i]) || 0) / 1000,
      ownerId: (owner[i] as string | null) ?? null,
      cityId: (city[i] as string | null) ?? null,
      natural: (natural[i] as string | null) ?? null,
      job: jobs.get(i) ?? null,
    });
  }
  const players = bag.players.map((p) => ({
    ...p,
    vis: Array.isArray(p.vis) && p.vis.length === n ? p.vis : unrle((p.vis as Array<string | number | boolean | null>) ?? [], n).map((v) => Number(v) || 0),
  }));
  const { pack: _pack, tiles: _tiles, players: _players, ...rest } = bag;
  void _pack;
  void _tiles;
  void _players;
  return { ...rest, tiles, players };
}

function pack(g: Game, savedAt = Date.now()): string {
  const { index, ...rest } = g;
  void index;
  const game = migrateGame(structuredClone(rest)) ?? rest;
  const envelope: SaveEnvelope = {
    format: SAVE_FORMAT,
    savedAt,
    summary: summarize(game as Game, savedAt),
    game: packGame(game as Game),
  };
  return JSON.stringify(envelope);
}

function readEnvelope(store: Store, key: string): SaveEnvelope | null {
  const raw = store.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SaveEnvelope | Game;
    if (parsed && typeof parsed === "object" && "game" in parsed && "summary" in parsed) {
      const env = parsed as SaveEnvelope;
      const game = migrateGame(unpackGame(env.game));
      if (!game) return { ...env, game: env.game };
      const stale = env.format !== SAVE_FORMAT;
      env.game = game;
      env.format = SAVE_FORMAT;
      env.summary = { ...env.summary, ...summarize(game, env.summary?.savedAt ?? env.savedAt) };
      if (stale) {
        try {
          store.setItem(key, JSON.stringify({ ...env, game: packGame(game) }));
        } catch {
          /* The new bytes did not fit. The previous save stays on disk. */
        }
      }
      return env;
    }
    const game = migrateGame(unpackGame(parsed));
    if (!game) return null;
    const savedAt = Date.now();
    return { format: SAVE_FORMAT, savedAt, summary: summarize(game, savedAt), game };
  } catch {
    return null;
  }
}

export function listSlots(store: Store = browserStore() ?? memoryFallback()): SlotView[] {
  importLegacy(store);
  const out: SlotView[] = [];
  for (let n = 1; n <= SLOT_COUNT; n++) {
    const env = readEnvelope(store, slotKey(n));
    out.push({ n, summary: env?.summary ?? null });
  }
  return out;
}

export function autosaveSummary(store: Store = browserStore() ?? memoryFallback()): SaveSummary | null {
  importLegacy(store);
  return readEnvelope(store, AUTO_KEY)?.summary ?? null;
}

export function hasContinue(store: Store = browserStore() ?? memoryFallback()): boolean {
  importLegacy(store);
  return !!store.getItem(AUTO_KEY) || !!store.getItem(LEGACY_KEY);
}

/** Copy the old single save into the autosave once. The old key is left where it is. */
export function importLegacy(store: Store): boolean {
  if (store.getItem(AUTO_KEY)) return false;
  const raw = store.getItem(LEGACY_KEY);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as unknown;
    const game = migrateGame(parsed);
    if (!game) return false;
    store.setItem(AUTO_KEY, pack(game));
    return true;
  } catch {
    return false;
  }
}

export function slotOccupied(n: number, store: Store = browserStore() ?? memoryFallback()): boolean {
  if (n < 1 || n > SLOT_COUNT) return false;
  return !!store.getItem(slotKey(n));
}

export function writeSlot(g: Game, n: number, store: Store = browserStore() ?? memoryFallback()): string | null {
  if (n < 1 || n > SLOT_COUNT) return "That slot does not exist.";
  try {
    store.setItem(slotKey(n), pack(g));
    return null;
  } catch {
    return "This browser refused the write. The previous save in that slot is unchanged.";
  }
}

export function writeAutosave(g: Game, store: Store = browserStore() ?? memoryFallback()): string | null {
  try {
    store.setItem(AUTO_KEY, pack(g));
    return null;
  } catch {
    return "This browser refused the autosave. The previous autosave is unchanged.";
  }
}

export function readSlot(n: number, store: Store = browserStore() ?? memoryFallback()): Game | null {
  if (n < 1 || n > SLOT_COUNT) return null;
  const env = readEnvelope(store, slotKey(n));
  const g = env?.game as Game | undefined;
  if (!g || !Array.isArray(g.tiles) || !Array.isArray(g.players)) return null;
  return g;
}

export function readAutosave(store: Store = browserStore() ?? memoryFallback()): Game | null {
  importLegacy(store);
  const env = readEnvelope(store, AUTO_KEY);
  const loaded = env?.game ? migrateGame(unpackGame(env.game)) : null;
  if (loaded) return loaded;
  const legacy = store.getItem(LEGACY_KEY);
  if (!legacy) return null;
  try {
    return migrateGame(JSON.parse(legacy) as unknown);
  } catch {
    return null;
  }
}

export function deleteSlot(n: number, store: Store = browserStore() ?? memoryFallback()): void {
  if (n < 1 || n > SLOT_COUNT) return;
  store.removeItem(slotKey(n));
}

const mem = new Map<string, string>();
function memoryFallback(): Store {
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
}

export function memoryStore(): Store {
  const box = new Map<string, string>();
  return {
    getItem: (k) => box.get(k) ?? null,
    setItem: (k, v) => {
      box.set(k, v);
    },
    removeItem: (k) => {
      box.delete(k);
    },
  };
}
