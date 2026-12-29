import {
  attackCity,
  buyFavor,
  buyItem,
  cancelRoute,
  civName,
  declareWar,
  dequeue,
  disband,
  doEmbark,
  doFortify,
  doPillage,
  doRaid,
  doSkip,
  doSleep,
  doWake,
  enqueue,
  establishRoute,
  foundCity,
  makePeace,
  needsOrders,
  orderUnit,
  attackUnit,
  previewPath,
  previewStrike,
  proposeDeal,
  queueReason,
  reachMap,
  rejectOffer,
  acceptOffer,
  adoptPolicy,
  borrow,
  repay,
  restoreTheWrit,
  setMuster,
  setResearch,
  setStance,
  setTax,
  setVice,
  startJob,
  tradeSlots,
  availablePromotions,
  combatBreakdown,
  combatPower,
  grantXp,
  promoteUnit,
  tickHappiness,
  upgradeUnit,
} from "./game/actions";
import { BLDG_BY, BUILDINGS, CIV_BY, FEATURES, PANTHEONS, POLICIES, POLICY_BY, PROMO_BY, PROJECTS, RESOURCES, RULES, TECHS, TECH_BY, TERRAIN, TREES, UNITS, WONDERS, policyCost, xpForLevel } from "./game/data";
import { automateWorker } from "./game/ai";
import { nextDecision, type Decision } from "./game/guide";
import { chooseCharter, chooseName } from "./game/incorporation";
import { autoExplore, chooseHerd, chooseRuin } from "./game/events";
import { legalJobs, treeLockReason } from "./game/model";
import { folkLabel, SPHERES, TRIBES, tribeOf } from "./game/peoples";
import { readPeople } from "./game/people";
import { craftOp, defend } from "./game/statecraft";
import { FAITH_BY, easeHierarchy, isFolkFaith, nameHeir, patronizeSecondRite, paySteppe, setSerfdom } from "./game/faiths";
import { FOLK_THRESHOLD, edgesFor, ensureFolk, pathOutline, propFolk, resolveIndicReform, resolveReformation, takeFaithStep } from "./game/faithpath";
import { churchIdFor, membersOf, pushChurch } from "./game/worldchurch";
import { hexDist, hexKey, hexToPixel } from "./game/hex";
import { eraName } from "./game/eras";
import { cohortMen, formatMen, hostOf } from "./game/host";
import {
  availableTechs,
  capitalOf,
  citiesOf,
  cityReport,
  clerk,
  describeTile, happiness, goldenNeed, tileTechNotes, unhappyFactor,
  forecast,
  cityNumbers,
  gatherMods,
  goldCost,
  itemCost,
  human,
  tileYield,
  influence,
  isMil,
  supplyOf,
  usedSupply,
  luxuryCopies,
  playerBy,
  policyKey,
  policyReady,
  power,
  researchTurns,
  scoreOf,
  unitsOf,
  boot,
  recomputeVision,
  note,
} from "./game/model";
import { influenceInstitution } from "./game/institutions";
import { bundleMerit, lawMerit, perceptions, proclaimLaws } from "./game/legitimacy";
import { canLegislate, factionReport, orderCtx } from "./game/order";
import { unitOrders } from "./game/orders";
import { installSuccessor } from "./game/regime";
import {
  autosaveSummary,
  deleteSlot,
  formatWhen,
  hasContinue,
  listSlots,
  readAutosave,
  readSlot,
  slotOccupied,
  writeAutosave,
  writeSlot,
} from "./game/saves";
import { newGame } from "./game/setup";
import { autoplay, endHumanTurn } from "./game/turn";
import type { City, Game, Player, QueueItem, Tile, Unit } from "./game/types";
import { artCulture, unitArtUrl } from "./render/art";
import { ROSTER, ROSTER_BY } from "./game/roster";
import { chooseSide, lever, mindOf, peopleCount, proclaim, proclamationCost, setTax as setNationTax, statelessAct, toggleAuto, trend, type InstId, type Lever } from "./game/nation";
import { offerMarriage, offerVassal, peacefulUnion, unifyDistance } from "./game/unify";
import { appealOf, crushPolicy, mixLine, resistanceOf, setStance as setDiaspora, setStatus, setTenure, spawnExile, statelessExtra, subjectLine } from "./game/realm";
import { animLabel, animPace, beginSettle, burst, cancelVoice, cycleAnim, cycleVolume, flash, ghost, loadVoice, loadVolume, lunge, masterNow, play, ripple, setAnim, setMaster, setVolume, setVoiceOn, setVoiceVolume, settleTarget, showToast, skip, slide, speakPrompt, voiceOn, voiceVolume, volumeLabel, volumeNow } from "./ui/juice";
import { loadMusicPrefs, loadTracks, musicEnabled, musicVolume, onCreditsLoaded, playGameMusic, playMenuMusic, setMusicMaster, setMusicOn, setMusicVolume, trackCredits, unlockMusic } from "./ui/music";
import { icon, noteKind } from "./ui/icons";
import { centerOn, drawMap, drawMinimap, forceLook, gridVisible, groundPerf, miniJump, resetGroundPerf, setGrid, tileAtScreen, type Cam } from "./render/map";
import { atlasEntries, citySprite, fortSprite, portraitFrame, treeSprite, unitSprite, type CityLook } from "./render/paint";

type Screen = "none" | "city" | "tech" | "order" | "creed" | "ledger" | "diplo" | "trade" | "record" | "faith" | "institutions" | "regime" | "saves" | "join" | "treasury" | "people" | "pause" | "options" | "credits" | "log";
type MenuPage = "main" | "setup" | "load" | "options" | "credits" | "loading";

interface UI {
  g: Game | null;
  cam: Cam;
  screen: Screen;
  sel: string | null;
  city: string | null;
  hover: { q: number; r: number } | null;
  tip: { x: number; y: number } | null;
  tipKey: string;
  tipAt: number;
  tipReady: boolean;
  hudTip: string;
  touch: boolean;
  panned: boolean;
  inspect: { q: number; r: number } | null;
  civ: string;
  seed: string;
  diplo: string | null;
  dirty: boolean;
  seen: number;
  drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null;
  miniDrag: boolean;
  confirm: { n: number; kind: "save" | "delete" } | null;
  note: string;
  skip: string[];
  ack: string;
  size: "small" | "normal" | "large";
  war: { ownerId: string; q: number; r: number } | null;
  contact: string;
  contactKey: string;
  moveArm: boolean;
  menu: MenuPage;
  optTab: "audio" | "video" | "gameplay" | "controls";
  advanced: boolean;
  yieldsOn: boolean;
  autoEnd: boolean;
  loadPct: number;
  musicTurn: number;
  techGoal: string | null;
  techZoom: number;
  techPan: { x: number; y: number };
  unmetOpen: boolean;
  quickCombat: boolean;
  tutorial: boolean;
  tutorHide: boolean;
  dismissed: string[];
  policyHold: string;
  seenNotes: string[];
  noteAt: number;
  logFilter: "all" | "mine" | "war";
  unlocks: string[];
  unlockPrimed: boolean;
  banner: string;
  bannerTurn: number;
}

const ui: UI = {
  g: null,
  cam: { x: 0, y: 0, z: 1.2 },
  screen: "none",
  sel: null,
  city: null,
  hover: null,
  tip: null,
  tipKey: "",
  tipAt: 0,
  tipReady: false,
  hudTip: "",
  touch: false,
  panned: false,
  inspect: null,
  civ: "franks",
  seed: "ledger",
  diplo: null,
  dirty: true,
  seen: 0,
  drag: null,
  miniDrag: false,
  confirm: null,
  note: "",
  skip: [],
  ack: "",
  size: "normal",
  war: null,
  contact: "",
  contactKey: "",
  moveArm: false,
  menu: "main",
  optTab: "audio",
  advanced: false,
  yieldsOn: false,
  autoEnd: false,
  loadPct: 0,
  musicTurn: 0,
  techGoal: null,
  techZoom: 1,
  techPan: { x: 0, y: 0 },
  unmetOpen: false,
  quickCombat: false,
  tutorial: true,
  tutorHide: false,
  dismissed: [],
  policyHold: "",
  seenNotes: [],
  noteAt: 0,
  logFilter: "all",
  unlocks: [],
  unlockPrimed: false,
  banner: "",
  bannerTurn: 0,
};

export function reportError(text: string) {
  let box = document.getElementById("crash");
  if (!box) {
    box = document.createElement("div");
    box.id = "crash";
    document.body.appendChild(box);
  }
  box.innerHTML = `<h2>The game stopped</h2><pre style="white-space:pre-wrap">${text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!))}</pre><p>The previous save was not deleted.</p>`;
}

export function mount(root: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const resize = () => {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(root.clientWidth * dpr);
    canvas.height = Math.round(root.clientHeight * dpr);
    canvas.style.width = `${root.clientWidth}px`;
    canvas.style.height = `${root.clientHeight}px`;
  };
  resize();
  addEventListener("resize", () => { resize(); ui.dirty = true; });
  const loop = (t: number) => {
    try {
      if (ui.tipKey && !ui.tipReady && performance.now() - ui.tipAt >= 500) {
        ui.tipReady = true;
        ui.dirty = true;
      }
      if (ui.g) {
        if (ui.musicTurn !== ui.g.turn) {
          ui.musicTurn = ui.g.turn;
          playGameMusic(ui.g.turn);
        }
        const born = settleTarget();
        if (born) {
          const p = hexToPixel(born.q, born.r);
          ui.cam.x += (p.x - ui.cam.x) * 0.08;
          ui.cam.y += (p.y - ui.cam.y) * 0.08;
        }
        const city = ui.screen === "city" ? ui.g.cities.find((c) => c.id === (ui.city ?? human(ui.g!).capitalId)) : null;
        const drawT = performance.now();
        const dpr = Math.max(1, window.devicePixelRatio || 1);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const mover = selectedUnit();
        const path = mover && ui.hover ? previewPath(ui.g, mover, ui.hover.q, ui.hover.r).map((tile) => ({ q: tile.q, r: tile.r })) : [];
        drawMap(ctx, ui.g, ui.cam, { hover: ui.hover, reach: reach(), attack: attacks(), pulse: t / 400, selected: ui.sel, worked: city ? new Set(city.worked) : undefined, yields: ui.yieldsOn, labels: ui.screen === "none", path });
        (window as unknown as { __spocDraw?: number }).__spocDraw = performance.now() - drawT;
        if (!firstFrameMs && frameT0) firstFrameMs = performance.now() - frameT0;
      }
      if (ui.dirty) {
        paint(root);
        fitRightStack(root);
        ui.dirty = false;
        const tip = root.querySelector("#hovertip") as HTMLElement | null;
        if (tip && ui.tip && ui.tipReady) placeTip(tip, ui.tip.x, ui.tip.y);
      }
      const mini = root.querySelector("#minimap") as HTMLCanvasElement | null;
      if (mini && ui.g) drawMinimap(mini.getContext("2d")!, ui.g, ui.cam, canvas.clientWidth, canvas.clientHeight);
    } catch (err) {
      console.error(err);
      ui.dirty = false;
      reportError(err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  root.addEventListener("click", (ev) => onClick(ev, canvas));
  root.addEventListener("contextmenu", (ev) => {
    const side = (ev.target as HTMLElement).closest(".sidenote") as HTMLElement | null;
    if (side && ui.g) {
      ev.preventDefault();
      if (side.classList.contains("sidenotemore")) {
        for (const row of pendingContacts(ui.g, human(ui.g))) ackContactKey(ui.g, row.key);
      } else ackContactKey(ui.g, side.dataset.id || "");
      ui.dirty = true;
      return;
    }
    const note = (ev.target as HTMLElement).closest(".notice") as HTMLElement | null;
    if (!note) return;
    ev.preventDefault();
    ui.dismissed.push(note.dataset.id || "");
    ui.dirty = true;
  });
  root.addEventListener("wheel", (ev) => {
    if (ui.screen !== "tech") return;
    ev.preventDefault();
    ui.techZoom = Math.max(0.6, Math.min(1.6, ui.techZoom * (ev.deltaY > 0 ? 0.92 : 1.08)));
    ui.dirty = true;
  }, { passive: false });
  let techDrag: { x: number; y: number; px: number; py: number } | null = null;
  root.addEventListener("pointerdown", (ev) => {
    const seed = (ev.target as HTMLElement | null)?.closest("#seed") as HTMLInputElement | null;
    if (seed) {
      seed.focus();
      queueMicrotask(() => seed.focus());
    }
    if (ui.screen !== "tech" || !(ev.target as HTMLElement).closest("#techwrap")) return;
    techDrag = { x: ev.clientX, y: ev.clientY, px: ui.techPan.x, py: ui.techPan.y };
  });
  root.addEventListener("pointermove", (ev) => {
    if (!techDrag) return;
    ui.techPan = { x: techDrag.px + ev.clientX - techDrag.x, y: techDrag.py + ev.clientY - techDrag.y };
    ui.dirty = true;
  });
  root.addEventListener("pointerup", () => { techDrag = null; });
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!ui.g || ui.panned) {
      ui.panned = false;
      return;
    }
    const r = canvas.getBoundingClientRect();
    const tile = tileAtScreen(ui.g, ui.cam, canvas.clientWidth, canvas.clientHeight, e.clientX - r.left, e.clientY - r.top);
    if (tile && selectedUnit()) moveSelected(tile);
    ui.dirty = true;
  });
  canvas.addEventListener("pointerdown", (e) => {
    ui.touch = e.pointerType === "touch";
    if (e.button === 0 || e.button === 1 || e.button === 2) ui.drag = { x: e.clientX, y: e.clientY, cx: ui.cam.x, cy: ui.cam.y, moved: false };
  });
  root.addEventListener("pointerdown", () => {
    ui.tipKey = "";
    ui.hudTip = "";
    ui.tipReady = false;
    const tip = root.querySelector("#hovertip") as HTMLElement | null;
    if (tip) tip.innerHTML = "";
  }, true);
  root.addEventListener("pointerdown", (ev) => {
    const mini = (ev.target as HTMLElement | null)?.closest("#minimap") as HTMLCanvasElement | null;
    if (!mini || !ui.g) return;
    ui.miniDrag = true;
    miniJump(ui.cam, mini, ev.clientX, ev.clientY);
  });
  addEventListener("pointermove", (e) => {
    if (ui.miniDrag && ui.g) {
      const mini = document.querySelector("#minimap") as HTMLCanvasElement | null;
      if (mini) miniJump(ui.cam, mini, e.clientX, e.clientY);
      return;
    }
    if (!ui.drag) {
      if (!ui.g) return;
      const over = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const hud = over && over !== canvas ? over.closest("[title], .ychip, button, .notice") as HTMLElement | null : null;
      const r = canvas.getBoundingClientRect();
      const onMap = over === canvas;
      const t = onMap && ui.g ? tileAtScreen(ui.g, ui.cam, canvas.clientWidth, canvas.clientHeight, e.clientX - r.left, e.clientY - r.top) : null;
      const next = t ? { q: t.q, r: t.r } : null;
      const key = hud ? `hud:${hud.getAttribute("title") || hud.textContent || ""}` : next ? `map:${next.q},${next.r}` : "";
      ui.tip = { x: e.clientX, y: e.clientY };
      if (e.buttons === 0 && key !== ui.tipKey) {
        ui.tipKey = key;
        ui.tipAt = performance.now();
        ui.tipReady = false;
        ui.hudTip = hud ? (hud.getAttribute("title") || hud.textContent || "").trim() : "";
        if (hud?.hasAttribute("title")) {
          hud.dataset.tip = hud.getAttribute("title") || "";
          hud.removeAttribute("title");
        }
        const tip = root.querySelector("#hovertip") as HTMLElement | null;
        if (tip) tip.innerHTML = "";
      }
      if (ui.hover?.q !== next?.q || ui.hover?.r !== next?.r) ui.dirty = true;
      ui.hover = next;
      return;
    }
    const dx = e.clientX - ui.drag.x;
    const dy = e.clientY - ui.drag.y;
    if (Math.hypot(dx, dy) > 4) ui.drag.moved = true;
    ui.cam.x = ui.drag.cx - dx / ui.cam.z;
    ui.cam.y = ui.drag.cy - dy / ui.cam.z;
  });
  addEventListener("pointerup", () => {
    ui.panned = !!ui.drag?.moved;
    ui.drag = null;
    ui.miniDrag = false;
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    ui.cam.z = Math.max(0.55, Math.min(2.1, ui.cam.z * (e.deltaY > 0 ? 0.92 : 1.08)));
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if (!ui.g) return;
    if (e.key === "Escape") {
      if (ui.screen === "creed" && ui.g) ui.policyHold = policyKey(human(ui.g));
      if (ui.screen === "pause") ui.screen = "none";
      else if (ui.screen !== "none") {
        if (ui.screen === "city" && ui.city) ui.skip.push(`city:${ui.city}`);
        ui.screen = "none";
      }
      else ui.screen = "pause";
      ui.dirty = true;
    }
    if (e.key === "Enter" && !e.repeat) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      // A pending regime notice opens the regime screen; Enter does nothing while it is pending.
      if (human(ui.g).regime?.notice) return;
      if (ui.screen !== "none") {
        const waiting = nextDecision(ui.g, human(ui.g), guideSkip());
        const want = waiting?.kind === "research" ? "tech" : waiting?.kind === "city" ? "city" : waiting?.kind === "policy" ? "creed" : waiting?.kind === "join" ? "join" : waiting?.kind === "institution" ? "institutions" : waiting?.kind === "faith" ? "faith" : waiting?.kind === "regime" ? "regime" : waiting?.kind === "faction" || waiting?.kind === "crisis" ? "order" : "";
        if (want && ui.screen !== want) {
          end();
          return;
        }
        if (ui.screen === "city") {
          const choice = document.querySelector(".cityhud button[data-act=suggest]") as HTMLButtonElement | null;
          choice?.click();
          return;
        }
        if (ui.screen === "tech") {
          if (human(ui.g!).research) {
            ui.screen = "none";
            ui.dirty = true;
            return;
          }
          const tech = document.querySelector(".tech.pick, .tech:not(.lock):not(.on)") as HTMLButtonElement | null;
          tech?.click();
          return;
        }
        const modal = document.querySelector(".overlay, .cityhud, .warask, .ruinask, .herdask");
        const primary = modal?.querySelector("button[data-act=policy]:not(.locked), button[data-act=research], button[data-act=suggest], button[data-act=ruin], button[data-act=herd], button[data-act=defer], button.end") as HTMLButtonElement | null;
        if (primary) primary.click();
        else {
          ui.screen = "none";
          ui.dirty = true;
        }
        return;
      }
      if (ui.war) {
        (document.querySelector(".warask button[data-act=war-no]") as HTMLButtonElement | null)?.click();
        return;
      }
      if (ui.g?.herdPick) {
        (document.querySelector(".herdask button[data-act=herd]") as HTMLButtonElement | null)?.click();
        return;
      }
      if (ui.g?.ruinPick) {
        (document.querySelector(".ruinask button[data-act=ruin]") as HTMLButtonElement | null)?.click();
        return;
      }
      {
        const g = ui.g;
        const p = g ? human(g) : null;
        if (g && p && ((g.offers ?? []).some((o) => o.toId === p.id) || p.regime?.notice || (g.pending ?? []).some((j) => g.cities.some((c) => c.id === j.cityId && c.ownerId === p.id)))) return;
      }
      end();
    }
    if (e.key === "n") cycle();
    if ((e.key === "f" || e.key === "F") && selectedUnit() && unitOrders(ui.g, selectedUnit()!).some((o) => o.act === "fortify")) {
      doFortify(selectedUnit()!);
      ui.dirty = true;
      return;
    }
    if ((e.key === "s" || e.key === "S") && selectedUnit() && unitOrders(ui.g, selectedUnit()!).some((o) => o.act === "sleep")) {
      doSleep(selectedUnit()!);
      ui.dirty = true;
      return;
    }
    if (e.key === " " && ui.screen === "none") {
      e.preventDefault();
      if (selectedUnit() && unitOrders(ui.g, selectedUnit()!).some((o) => o.act === "skip")) {
        doSkip(selectedUnit()!);
        maybeAdvance();
      }
    }
    if ((e.key === "a" || e.key === "A") && selectedUnit()?.kind === "worker") {
      toggleAutomate(selectedUnit()!);
    }
    if ((e.key === "e" || e.key === "E") && ui.screen === "none") {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") startExplore();
    }
    if ((e.key === "b" || e.key === "B") && selectedUnit()?.kind === "settler") {
      foundNow(ui.g, selectedUnit()!);
      maybeAdvance();
    }
    if (e.key === "g" || e.key === "G") setGrid(!gridVisible());
    if (e.key === "t") ui.screen = "tech";
    if (e.key === "o") ui.screen = "order";
    ui.dirty = true;
  });
  loadVolume();
  loadVoice();
  loadMusicPrefs();
  setMusicMaster(masterNow());
  try { ui.quickCombat = localStorage.getItem("spoc-quick") === "1"; } catch { /* ignore */ }
  try { ui.tutorial = localStorage.getItem("spoc-tutorial") !== "0"; } catch { /* ignore */ }
  onCreditsLoaded(() => { ui.dirty = true; });
  playMenuMusic();
  root.addEventListener("input", (ev) => {
    const el = ev.target as HTMLInputElement;
    if (el.id === "mapsize") ui.size = (el.value as UI["size"]) || "normal";
    if (el.id === "seed") ui.seed = el.value;
    if (el.dataset.opt === "master") { setMaster(Number(el.value) / 100); setMusicMaster(Number(el.value) / 100); }
    if (el.dataset.opt === "effects") setVolume(Number(el.value) / 100);
    if (el.dataset.opt === "voice") setVoiceVolume(Number(el.value) / 100);
    if (el.dataset.opt === "music") setMusicVolume(Number(el.value) / 100);
    if (el.dataset.act === "anim-pick") setAnim((el.value as "normal" | "fast" | "off") || "normal");
  });
  paint(root);
}

function reach() {
  const set = new Set<number>();
  const u = selectedUnit();
  if (!u || !ui.g) return set;
  const map = reachMap(ui.g, u);
  for (const k of map.end) set.add(k);
  return set;
}

function attacks() {
  const set = new Set<number>();
  const u = selectedUnit();
  if (!u || !ui.g || !isMil(u)) return set;
  const def = UNITS[u.kind];
  for (const o of ui.g.units) {
    if (o.ownerId === u.ownerId || !isMil(o)) continue;
    const d = Math.max(Math.abs(o.q - u.q), Math.abs(o.r - u.r), Math.abs(o.q + o.r - u.q - u.r));
    if (def.ranged > 0 && d <= def.range) set.add(hexKey(o.q, o.r));
    if (d === 1) set.add(hexKey(o.q, o.r));
  }
  return set;
}

function selectedUnit(): Unit | null {
  return ui.g?.units.find((u) => u.id === ui.sel) ?? null;
}

function guideSkip() {
  return { defer: ui.skip, crisis: ui.ack, policyHold: ui.policyHold };
}

function refreshChip(g: Game, p: Player) {
  g.chipNet = forecast(g, p).net;
  ui.dirty = true;
}

/** Unacknowledged first contacts with the human, one per met nation. */
function pendingContacts(g: Game, p: Player) {
  const ack = g.contactAck ?? [];
  const rows = g.contacts?.length ? g.contacts : (p.met ?? []).map((id) => ({ key: p.id < id ? p.id + "|" + id : id + "|" + p.id, a: p.id, b: id, turn: g.turn }));
  const out: { key: string; id: string; name: string; color: string }[] = [];
  for (const row of rows) {
    if (row.a !== p.id && row.b !== p.id) continue;
    if (ack.includes(row.key)) continue;
    const otherId = row.a === p.id ? row.b : row.a;
    const other = playerBy(g, otherId);
    const name = other?.stateName || (other ? CIV_BY[other.civId]?.name : "") || "A neighbor";
    const color = (other && (CIV_BY[other.civId]?.color ?? tribeOf(other)?.color)) || "#b08a3e";
    out.push({ key: row.key, id: otherId, name, color });
  }
  return out;
}

function ackContactKey(g: Game, key: string) {
  g.contactAck ??= [];
  if (key && !g.contactAck.includes(key)) g.contactAck.push(key);
}

const MAX_SIDE_NOTES = 3;

function sideNotes(g: Game, p: Player) {
  if (ui.screen !== "none" || g.victory) return "";
  if (ui.war || g.ruinPick || g.herdPick || p.regime?.notice) return "";
  if ((g.offers ?? []).some((o) => o.toId === p.id)) return "";
  if ((g.pending ?? []).some((j) => g.cities.some((c) => c.id === j.cityId && c.ownerId === p.id))) return "";
  const rows = pendingContacts(g, p);
  if (!rows.length) return "";
  const shown = rows.slice(0, MAX_SIDE_NOTES);
  const more = rows.length - shown.length;
  const badges = shown.map((row) => `<div class="sidenote" data-act="contact-open" data-id="` + esc(row.key) + `" data-nation="` + esc(row.id) + `" style="--nation:` + esc(row.color) + `" title="First contact with ` + esc(row.name) + `. Left-click to open Diplomacy. Right-click or × to dismiss."><span class="sidenoteicon">` + icon("foreign") + `</span><span class="sidenotelabel">Met ` + esc(row.name) + `</span><button class="sidenotex" data-act="contact-dismiss" data-id="` + esc(row.key) + `" title="Dismiss">×</button></div>`).join("");
  const morePill = `<div class="sidenote sidenotemore" data-folded="` + more + `" data-act="contact-more" title="` + more + ` more first contacts. Left-click to open Diplomacy. Right-click or × to dismiss all contact badges.">` + (more > 0 ? "" : " hidden") + `<span class="sidenotelabel">+` + more + ` more</span><button class="sidenotex" data-act="contact-more-dismiss" title="Dismiss all contact badges">×</button></div>`;
  return `<div class="sidenotes">` + badges + morePill + `</div>`;
}

/**
 * Fits the right column (turn notifications, then contact badges) above the right dock
 * by measured height. Drops older notifications first, then folds badges into "+N more".
 */
function fitRightStack(root: HTMLElement) {
  const stack = root.querySelector(".rightstack") as HTMLElement | null;
  const dock = root.querySelector(".corner") as HTMLElement | null;
  if (!stack || !dock || dock.classList.contains("hide") || dock.offsetParent === null) return;
  const limit = dock.getBoundingClientRect().top - 8;
  const notices = stack.querySelector(".notices") as HTMLElement | null;
  const notes = notices && !notices.classList.contains("hide") ? ([...notices.querySelectorAll(".notice")] as HTMLElement[]) : [];
  const badges = [...stack.querySelectorAll(".sidenote:not(.sidenotemore)")] as HTMLElement[];
  const more = stack.querySelector(".sidenotemore") as HTMLElement | null;
  const baseFolded = more ? Number(more.dataset.folded || 0) : 0;
  for (const el of [...notes, ...badges]) el.hidden = false;
  let notePill = notices?.querySelector(".notesmore") as HTMLElement | null;
  if (notes.length && notices && !notePill) {
    notices.insertAdjacentHTML("beforeend", `<div class="notesmore" data-act="notes-more" title="More notifications. Opens the Log." hidden></div>`);
    notePill = notices.querySelector(".notesmore") as HTMLElement | null;
  }
  if (notePill) notePill.hidden = true;
  let hiddenNotes = 0;
  let shownBadges = badges.length;
  const setMore = () => {
    if (!more) return;
    const folded = baseFolded + (badges.length - shownBadges);
    more.hidden = folded <= 0;
    const label = more.querySelector(".sidenotelabel");
    if (label) label.textContent = `+` + folded + ` more`;
  };
  setMore();
  const fits = () => {
    const items = [...stack.querySelectorAll(".notice, .sidenote, .notesmore")] as HTMLElement[];
    let bottom = -Infinity;
    for (const el of items) {
      if (el.hidden || el.offsetParent === null) continue;
      bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    }
    return bottom <= limit;
  };
  let guard = 0;
  while (!fits() && guard++ < 20) {
    if (notes.length > 1 && hiddenNotes < notes.length - 1) {
      notes[hiddenNotes].hidden = true;
      hiddenNotes += 1;
      if (notePill) {
        notePill.hidden = false;
        notePill.textContent = `+` + hiddenNotes + ` more notification` + (hiddenNotes === 1 ? "" : "s");
      }
      continue;
    }
    if (shownBadges > 0) {
      shownBadges -= 1;
      badges[shownBadges].hidden = true;
      setMore();
      continue;
    }
    if (hiddenNotes < notes.length) {
      notes[hiddenNotes].hidden = true;
      hiddenNotes += 1;
      if (notePill) {
        notePill.hidden = false;
        notePill.textContent = `+` + hiddenNotes + ` more notification` + (hiddenNotes === 1 ? "" : "s");
      }
      continue;
    }
    break;
  }
}

function paint(root: HTMLElement) {
  let hud = root.querySelector("#hud") as HTMLElement | null;
  let modal = root.querySelector("#modal") as HTMLElement | null;
  let title = root.querySelector("#title") as HTMLElement | null;
  if (!hud || !modal || !title) {
    root.insertAdjacentHTML("beforeend", `<div id="hud"></div><div id="modal"></div><div id="title"></div>`);
    hud = root.querySelector("#hud") as HTMLElement;
    modal = root.querySelector("#modal") as HTMLElement;
    title = root.querySelector("#title") as HTMLElement;
  }
  if (!ui.g) {
    const seed = document.getElementById("seed") as HTMLInputElement | null;
    const seedFocus = !!seed && document.activeElement === seed;
    const caret = seedFocus ? seed.selectionStart : null;
    const caretEnd = seedFocus ? seed.selectionEnd : null;
    if (seed) ui.seed = seed.value;
    hud.innerHTML = "";
    title.style.display = "";
    title.innerHTML = titleScreen();
    modal.innerHTML = ui.menu === "load" ? `<div class="overlay"><div class="sheet">${saveSheet()}</div></div>` : "";
    if (seedFocus) {
      const next = document.getElementById("seed") as HTMLInputElement | null;
      next?.focus();
      if (next && caret != null && caretEnd != null) next.setSelectionRange(caret, caretEnd);
    }
    return;
  }
  title.innerHTML = "";
  title.style.display = "none";
  const g = ui.g;
  const p = human(g);
  if (p.regime?.notice && ui.screen === "none") ui.screen = "regime";
  const led = forecast(g, p);
  g.chipNet = led.net;
  const host = hostOf(g, p);
  const tech = p.research ? TECH_BY[p.research] : null;
  const turns = researchTurns(g, p);
  const decision = ui.war ? { kind: "event" as const, id: ui.war.ownerId, button: "Make a decision", prompt: "Make a decision.", advice: "A war declaration is waiting." } : nextDecision(g, p, guideSkip());
  if (ui.screen === "none") speakPrompt(voiceLine(decision));
  const faithName = FAITH_BY[p.stateFaith]?.name ?? "Faith";
  const noted = g.log.filter((line) => (line.toast || line.kind === "war" || line.kind === "bad" || line.kind === "good") && line.turn === g.turn && !/Currency stance|stance is now/.test(line.text) && !ui.dismissed.includes(line.id ?? `${line.kind}:${line.text}:${line.turn}`) && visibleNote(g, p, line.text));
  const notes: typeof noted = [];
  const seenNote = new Set<string>();
  for (const line of noted) {
    const key = line.id ?? `${line.kind}:${line.text}:${line.turn}`;
    if (seenNote.has(key)) continue;
    seenNote.add(key);
    notes.push(line);
  }
  notes.splice(0, Math.max(0, notes.length - 5));
  const noteKey = notes.map((line) => line.text).join("|");
  if (noteKey !== ui.note) {
    ui.note = noteKey;
    ui.noteAt = performance.now();
  }
  const fresh = performance.now() - ui.noteAt < 4000;
  if (ui.banner && ui.banner !== "closed" && /far-off land|completed/.test(ui.banner) && g.turn > ui.bannerTurn + 1) ui.banner = "";
  if (!ui.banner) {
    const wonder = g.log.find((line) => line.turn >= g.turn - 1 && WONDERS.some((w) => line.text.includes(w.name)) && /complete/.test(line.text));
    if (wonder && ui.banner !== wonder.text) {
      ui.banner = wonder.text;
      ui.bannerTurn = g.turn;
    }
  }
  hud.innerHTML = `
    <div class="topbar ${ui.screen === "none" ? "" : "hide"}">
      <span class="ychip" title="Gold ${Math.round(p.gold)}. Net ${led.net >= 0 ? "+" : ""}${Math.round(led.net)} per turn. Income ${led.afterInflation}. Buildings ${led.bldgUpkeep}. Units ${led.unitUpkeep}. Court ${led.courtUpkeep}. Roads ${led.roadUpkeep}. Interest ${led.interest}.">${icon("gold")}<b>${Math.round(p.gold)}</b><small class="${led.net >= 0 ? "pos" : "neg"}">${led.net >= 0 ? "+" : ""}${Math.round(led.net)}</small></span>
      <span class="ychip ${citiesOf(g, p.id).length ? markUnlock("meter:science") : "locked"}" title="${citiesOf(g, p.id).length ? `Science ${Math.round(led.science)} per turn.${tech ? ` Researching ${tech.name}, ${turns} turns.` : " No research selected."}` : "Requires a city."}">${icon("science")}<b>${Math.round(led.science)}</b></span>
      <span class="ychip ${citiesOf(g, p.id).length ? markUnlock("meter:culture") : "locked"}" title="${citiesOf(g, p.id).length ? `Culture ${Math.round(p.culture)}. ${Math.round(led.culture)} per turn.` : "Requires a city."}">${icon("culture")}<b>${Math.round(led.culture)}</b></span>
      <span class="ychip ${citiesOf(g, p.id).length ? markUnlock("meter:faith") : "locked"}" title="${citiesOf(g, p.id).length ? `Faith ${Math.round(p.faith)}. ${Math.round(led.faith)} per turn. State rite: ${esc(faithName)}.` : "Requires a city."}">${icon("faith")}<b>${Math.round(led.faith)}</b></span>
      <span class="ychip" title="${esc(meterTip(p))}">${icon("mood")}<b>${Math.round(mindOf(p).meters.mood)}</b></span>
      <span class="ychip" title="${esc(happyTip(g, p))}">☺ <b>${happiness(g, p).total}</b>${(p.goldenLeft ?? 0) > 0 ? `<small class="pos">GA ${p.goldenLeft}</small>` : ""}</span>
      <span class="ychip" data-testid="people-chip" title="${esc(peopleTip(g, p))}">People <b>${peopleShown(p)}</b></span>
      <span class="ychip" title="Legitimacy ${Math.round(led.legitimacy)}.">${icon("law")}<b>${Math.round(led.legitimacy)}</b></span>
      <button class="ychip" data-act="record" title="Victory progress. Turn ${g.turn}, ${esc(eraName(g.turn, p))} era.">${esc(eraName(g.turn, p))} · <b>${g.turn}</b></button>
      <button class="ychip" data-act="record" title="Victory progress">Victory</button>
    </div>
    ${ui.banner && ui.banner !== "closed" ? `<div class="moment"><b>${esc(ui.banner)}</b><button data-act="banner-close">Close</button></div>` : ""}
    ${(() => { objectiveLine(g, p); const clerkText = g.victory || decision ? "" : clerk(g, p); const hide = ui.screen === "none" ? "" : "hide"; return clerkText ? `<div class="clerk ${hide}">${esc(clerkText)}</div>` : ""; })()}
    ${ui.war ? `<div class="warask"><b>Declare war on ${esc(civName(playerBy(g, ui.war.ownerId) ?? p))}?</b><p>This breaks your treaties. True legitimacy −8. Consent −6. Opinion falls by 35 for you and 55 for them.${ui.war.q >= 0 ? " The attack happens when you confirm." : ""}</p><button data-act="war-yes">${ui.war.q >= 0 ? "Declare and attack" : "Declare war"}</button> <button class="wardefault" data-act="war-no" title="Enter: Stand down">Stand down</button></div>` : !ui.war && g.ruinPick ? `<div class="ruinask"><b>Ruin found.</b><p>Choose one reward.</p><button data-act="ruin" data-id="a">Take gold</button> <button data-act="ruin" data-id="b">Take science</button> <button data-act="ruin" data-id="c">Take a warrior</button></div>` : !ui.war && g.herdPick ? `<div class="ruinask herdask"><b>A herd is spotted near ${esc(g.herdPick.city)}.</b><p>Send hunters: +20 food. A worker, if you have one, is busy for 2 turns. Or ignore the herd.</p><button data-act="herd" data-id="hunt">Send hunters</button> <button data-act="herd" data-id="ignore">Ignore</button></div>` : (() => { const offer = (g.offers ?? []).find((o) => o.toId === p.id); return offer ? `<div class="warask"><b>${esc(offer.text)}</b><button data-act="accept" data-id="${offer.id}">Accept</button> <button data-act="reject" data-id="${offer.id}">Refuse</button></div>` : ""; })()}
    ${g.victory ? endScreen(g, p) : ""}
    <div class="advisors ${ui.screen === "city" ? "hide" : ""}">
      <button data-act="treasury" class="${citiesOf(g, p.id).length ? markUnlock("tab:treasury") : "locked"}" title="${citiesOf(g, p.id).length ? "Domestic. Tax, budget, and the treasury." : "Requires a city."}">${icon("domestic")}</button>
      <button data-act="trade" class="${p.techs.includes("pottery") && citiesOf(g, p.id).length ? markUnlock("tab:trade") : "locked"}" title="${p.techs.includes("pottery") && citiesOf(g, p.id).length ? "Trade. Routes and gold." : "Requires Pottery."}">${icon("trade")}</button>
      <button data-act="order" title="Military. Host, legitimacy, unrest.">${icon("military")}</button>
      <button data-act="diplo" class="${(p.met ?? []).length ? markUnlock("tab:diplo") : "locked"}" title="${(p.met ?? []).length ? "Foreign. Met nations, union, war." : "Requires meeting another nation."}">${icon("foreign")}</button>
      <button data-act="creed" class="${p.culture >= 1 || p.policies.length ? markUnlock("tab:creed") : "locked"}" title="${p.culture >= 1 || p.policies.length ? "Culture. Creeds and policies." : "Requires culture to spend."}">${icon("creed")}</button>
      <button data-act="tech" class="${citiesOf(g, p.id).length ? markUnlock("tab:tech") : "locked"}" title="${citiesOf(g, p.id).length ? "Science. Research." : "Requires a city."}">${icon("research")}</button>
      <button data-act="faith" title="Faiths and the state rite.">${icon("rite")}</button>
      <button data-act="institutions" class="${p.order.institutions.some((i) => i.founded) ? markUnlock("tab:institutions") : "locked"}" title="${p.order.institutions.some((i) => i.founded) ? "Institutions and their levers." : "Requires a founded institution."}">${icon("institutions")}</button>
      <button data-act="people" class="${citiesOf(g, p.id).length ? markUnlock("tab:people") : "locked"}" title="${citiesOf(g, p.id).length ? "People. Count, identity, diaspora." : "Requires a city."}">${icon("people")}</button>
      <button data-act="log" title="Log. Filter events.">Log</button>
      <button data-act="pause" title="Menu. Save, load, options.">${icon("menu")}</button>
    </div>
    <div class="rightstack${g.herdPick || g.ruinPick ? " hide" : ""}">    <div class="notices ${ui.screen === "city" || g.victory ? "hide" : ""}">${notes.map((line) => `<div class="notice ${fresh ? "" : "fade"}" data-act="note" data-id="${esc(line.id ?? `${line.kind}:${line.text}:${line.turn}`)}" title="${esc(line.text)}"><span class="noteicon">${icon(noteKind(line.text))}</span><span class="notetext">${esc(line.text)}</span><button class="notedismiss" data-act="dismiss-note" data-id="${esc(line.id ?? `${line.kind}:${line.text}:${line.turn}`)}" title="Dismiss">×</button></div>`).join("")}</div>
    ${sideNotes(g, p)}
    </div>
    <div class="unitdock ${ui.screen === "city" || g.victory ? "hide" : ""}"><div class="unitpanel">${dockCard(g, p)}</div></div>
    <div class="corner ${ui.screen === "city" || g.victory ? "hide" : ""}">
      ${orderPrompt(g, p, decision)}
      <button class="enter ${tutorialLine(g, p) ? "tutor" : ""}" data-act="end" title="${esc(decision ? `${decision.advice} Enter moves to the next thing that needs orders.` : "End the turn. Enter ends the turn when nothing needs orders.")}">${decision ? esc(decision.button) : "Next Turn"}</button>
      <div class="miniframe">
        <canvas id="minimap" width="220" height="140" title="Minimap. Explored land only. Click to jump the camera."></canvas>
        <div class="maptoggles">
          <button data-act="grid" class="${gridVisible() ? "on" : ""}" title="Hex grid">Grid</button>
          <button data-act="yields" class="${ui.yieldsOn ? "on" : ""}" title="Tile yields on the map">Yields</button>
          <button data-act="borders" class="on" title="Territory borders">Borders</button>
        </div>
      </div>
    </div>
    <div id="hovertip" class="hovertip">${ui.tipReady ? hoverTip(g, p) : ""}</div>`;
  modal.innerHTML = ui.screen === "none" ? "" : ui.screen === "city"
    ? `<div class="cityhud"><button class="closex" data-act="close" title="Return to map">×</button>${citySheet(g, p)}</div>`
    : ui.screen === "pause" || ui.screen === "options" || ui.screen === "credits"
      ? `<div class="overlay">${ui.screen === "pause" ? pauseMenu() : ui.screen === "options" ? optionsPanel(true) : creditsPanel(true)}</div>`
      : `<div class="overlay"><button class="closex" data-act="close" title="Close">×</button><div class="sheet">${advisorTabs()}${sheet(g, p)}</div></div>`;
  ui.unlockPrimed = true;
}

function placeTip(tip: HTMLElement, x: number, y: number) {
  const pad = 18;
  const w = tip.offsetWidth || 220;
  const h = tip.offsetHeight || 80;
  let left = x + pad;
  let top = y + pad;
  if (left + w > window.innerWidth - 8) left = x - w - pad;
  if (top + h > window.innerHeight - 8) top = y - h - pad;
  left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
  top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}

function voiceLine(d: { kind: string } | null) {
  if (!d) return "";
  if (d.kind === "city") return "What would you like to build?";
  if (d.kind === "unit") return "Move this unit.";
  if (d.kind === "research") return "Choose a technology to research.";
  return "Make a decision.";
}

function hoverTip(g: Game, p: Player) {
  if (ui.hudTip) return `<b>${esc(ui.hudTip)}</b>`;
  if (!ui.hover) return "";
  const tile = g.tiles.find((t) => t.q === ui.hover!.q && t.r === ui.hover!.r);
  if (!tile || (p.vis[tile.i] ?? 0) < 1) return "";
  const y = tileYield(g, p, tile, gatherMods(g, p));
  const city = g.cities.find((c) => c.q === tile.q && c.r === tile.r);
  const units = g.units.filter((u) => u.q === tile.q && u.r === tile.r && (u.ownerId === p.id || (p.vis[tile.i] ?? 0) >= 2));
  const mind = mindOf(p);
  const arrow = (now: number, prev: number) => (now > prev + 0.4 ? "↑" : now < prev - 0.4 ? "↓" : "→");
  return `<b>${describeTile(g, p, tile).map(esc).join(" · ")}</b>
    <div>Food ${y.food} · Hammers ${y.prod} · Gold ${y.gold} · Science ${y.sci}</div>
    ${city ? `<div>${esc(city.name)} · size ${city.pop} · ${city.queue[0] ? esc(nameOf(city.queue[0])) : "idle"}</div>` : ""}
    ${units.map((u) => `<div>${esc(UNITS[u.kind]?.name ?? u.kind)} · Strength ${UNITS[u.kind]?.str ?? 0} · ${u.moves} moves · ${u.hp} health${u.kind === "worker" ? ` · ${esc(workerDoing(g, u))}` : ""}</div>`).join("")}
    ${combatHover(g, p)}
    <div>Mood ${Math.round(mind.meters.mood)}${arrow(mind.meters.mood, mind.prev.mood)} · People ${peopleCount(g, p)}</div>`;
}

function needsCount(g: Game, p: Player) {
  return unitsOf(g, p.id).filter((u) => needsOrders(g, u)).length;
}

function dockCard(g: Game, p: Player) {
  const u = selectedUnit();
  const city = g.cities.find((c) => c.id === ui.city);
  const tile = ui.inspect ? g.tiles.find((t) => t.q === ui.inspect!.q && t.r === ui.inspect!.r) : ui.hover ? g.tiles.find((t) => t.q === ui.hover!.q && t.r === ui.hover!.r) : null;
  if (u && u.ownerId === p.id) {
    const def = UNITS[u.kind];
    const orders = unitOrders(g, u);
    const strike = ui.hover ? previewStrike(g, u, ui.hover.q, ui.hover.r) : null;
    const color = tribeOf(p)?.color ?? "#b08a3e";
    return `<div class="unitcard">
      <div class="portrait" style="border-color:${esc(color)}"><img src="${unitArtUrl(artCulture(p), u.kind)}" alt=""></div>
      <div class="ustats">
        <h3>${esc(def.name)}</h3>
        <div class="hp" title="Health ${u.hp}"><i style="width:${Math.max(0, Math.min(100, u.hp))}%"></i></div>
        <div class="mini ustatline"><span>${u.hp} health</span><span>${u.moves} moves</span><span>Strength ${def.str}${def.ranged > 0 ? ` / ${def.ranged}` : ""}</span>${isMil(u) ? `<span>XP ${u.xp ?? 0}/${xpForLevel(u.level ?? 1)}</span>` : ""}${u.fortify ? `<span>fortified (${u.fortify >= 2 ? "+50%" : "+25%"})</span>` : ""}${u.auto ? "<span>automated</span>" : ""}</div>
        ${workerJobLine(g, u)}
        ${strike ? `<div class="mini">${esc(strike)}</div>` : ""}
      </div>
      <div class="uacts">${orders.map((o) => {
        const armed = o.act === "move" && ui.moveArm;
        const on = o.active || armed;
        return `<button class="ubtn${on ? " on" : ""}" data-act="${o.act}" ${o.id ? `data-id="${esc(o.id)}"` : ""} ${o.disabled ? "disabled" : ""} title="${esc(o.hint)}">${icon(o.act)}<span>${esc(o.label)}</span></button>`;
      }).join("")}</div>
      <div class="promos" title="Promotions">${u.promoReady ? availablePromotions(u).slice(0, 6).map((pr) => `<button data-act="promo" data-id="${pr.id}" title="${esc(pr.note)}">${esc(pr.name)}</button>`).join(" ") : u.promo.length ? u.promo.map((id) => `<span class="promo" title="${esc(PROMO_BY[id]?.note ?? "")}">${icon("promo")}${esc(PROMO_BY[id]?.name ?? id)}</span>`).join("") : `<span class="promo empty">${icon("promo")}No promotion</span>`}</div>
    </div>`;
  }
  if (city && city.ownerId === p.id) {
    const rep = cityReport(g, p, city);
    const focuses = (["balance", "food", "prod", "gold"] as const).filter((id) => city.focus !== id);
    return `<div class="card"><h3>${esc(city.name)}${city.capital ? " · capital" : ""}${city.riot ? " · riot" : ""}</h3>
      <div class="mini">Pop ${city.pop} · food ${rep.yields.food - rep.eat >= 0 ? "+" : ""}${rep.yields.food - rep.eat} · hammers ${rep.yields.prod}</div>
      <div class="mini">${city.queue[0] ? `Building ${nameOf(city.queue[0])}${rep.prodTurns ? ` · ${rep.prodTurns}t` : ""}` : "Queue empty"}</div>
      <div class="row"><button data-act="city">City screen</button>${focuses.map((id) => `<button data-act="focus" data-id="${id}" title="Work the city for ${id}">${id === "prod" ? "Hammers" : id[0].toUpperCase() + id.slice(1)}</button>`).join("")}</div></div>`;
  }
  if (tile) return `<div class="card"><h3>Tile</h3><div class="mini">${describeTile(g, p, tile).map(esc).join(" · ")}</div></div>`;
  return `<div class="card"><h3>${esc(tribeOf(p)?.name ?? CIV_BY[p.civId]?.name ?? "")}</h3><div class="mini">No unit selected.</div></div>`;
}

function markUnlock(key: string) {
  if (!ui.unlockPrimed) {
    if (!ui.unlocks.includes(key)) ui.unlocks.push(key);
    return "";
  }
  if (ui.unlocks.includes(key)) return "";
  ui.unlocks.push(key);
  return "newpulse";
}

/** The People value written by tickNation (last in the end-of-turn order). */
function peopleShown(p: Player) {
  return p.people ?? readPeople(p);
}

function peopleTip(g: Game, p: Player) {
  const m = mindOf(p).meters;
  const avg = Math.round((m.mood + m.loyalty + m.trust + m.virtue + m.vitality) / 5);
  const h = happiness(g, p).total;
  const adj = h < 0 ? -Math.min(10, -h) : h >= RULES.goldenAt ? 2 : 0;
  const val = peopleShown(p);
  const adjText = adj > 0 ? "+" + adj : String(adj);
  const clampNote = Math.max(0, Math.min(100, avg + adj)) !== avg + adj ? ", clamped to 0-100" : "";
  return "People " + val + "/100. Mood " + Math.round(m.mood) + ", loyalty " + Math.round(m.loyalty) + ", trust " + Math.round(m.trust) + ", virtue " + Math.round(m.virtue) + ", vitality " + Math.round(m.vitality) + "; average " + avg + ". Happiness " + h + ": adjustment " + adjText + " (-1 per unhappy point, max -10; +2 at happiness " + RULES.goldenAt + " or more). " + avg + " " + (adj < 0 ? "- " + (-adj) : "+ " + adj) + " = " + val + clampNote + ".";
}

function policyLock(g: Game, p: Player, pol: { id: string; opener?: boolean; tree: string; finisher?: boolean }) {
  if (pol.finisher) return "Requires the creed to be finished.";
  const lock = treeLockReason(g, p, pol.tree);
  if (lock) return lock;
  if (!pol.opener && !p.policies.includes(pol.tree)) return "Requires the opening policy of this creed.";
  const n = p.policies.filter((id) => !POLICY_BY[id]?.finisher).length;
  if (p.culture < (p.freePolicy ? 0 : policyCost(n))) return "Requires more culture.";
  return "This policy is not available yet.";
}

function canTakePolicy(g: Game, p: Player, pol: { id: string; opener?: boolean; tree: string; finisher?: boolean }) {
  if (p.policies.includes(pol.id) || pol.finisher) return false;
  if (treeLockReason(g, p, pol.tree)) return false;
  if (!pol.opener && !p.policies.includes(pol.tree)) return false;
  const n = p.policies.filter((id) => !POLICY_BY[id]?.finisher).length;
  if (p.culture < (p.freePolicy ? 0 : policyCost(n))) return false;
  if (pol.opener && !canLegislate(p)) return false;
  return true;
}

function unmetActs(p: Player, o: Player) {
  const d = unifyDistance(p, o);
  const unionWhy = d >= 40 ? `Cultural distance is ${d}. Union needs under 40, and you have not met.` : "You have not met this people yet.";
  return `<button disabled title="${unionWhy}">Peaceful union</button><button disabled title="Vassalage needs contact first.">Ask vassalage</button>`;
}

function diploActs(g: Game, p: Player, o: Player) {
  const war = p.warWith.includes(o.id);
  const pact = !!p.craft?.pacts?.includes(o.id) || !!o.craft?.pacts?.includes(p.id);
  const bits: string[] = [];
  if (!war) bits.push(`<button data-act="borders" data-id="${o.id}" title="Open borders for 25 turns. Units may pass. Opinion +5. They may refuse.">Open borders</button><span class="mini">Lets units pass. They may refuse.</span>`);
  if (!war) bits.push(`<button data-act="deal" data-id="${o.id}" title="Offer 20 gold, and a spare luxury if you have one. Opinion rises if they accept.">Trade</button><span class="mini">You give 20 gold. They may refuse.</span>`);
  if (!war) bits.push(`<button data-act="war" data-id="${o.id}" title="Declare war. Legitimacy -8. Consent -6. Opinion falls.">War</button><span class="mini">Breaks treaties. Legitimacy falls.</span>`);
  if (!war) bits.push(`<button data-act="union" data-id="${o.id}" title="Peaceful union. Distance must be under 40. Trust and legitimacy at least 50. Costs 40 gold.">Peaceful union</button>`);
  if (!war) bits.push(`<button data-act="vassal" data-id="${o.id}">Ask vassalage</button>`);
  if (!war) bits.push(`<button data-act="marriage" data-id="${o.id}">Marriage</button>`);
  if (war) bits.push(`<button data-act="peace" data-id="${o.id}" title="End the war. A 10-turn truce follows.">Peace</button><span class="mini">Ends the war. Truce for 10 turns.</span>`);
  if (!war && !pact && p.gold >= 20) bits.push(`<button data-act="defend" data-id="pact" data-kind="${o.id}">Pact</button>`);
  const crafts: [string, string, number][] = [
    ["fund-church", "Fund rites", 40],
    ["fund-university", "Fund schools", 40],
    ["fund-press", "Pamphlets", 28],
    ["bribe-nobles", "Bribe nobles", 45],
    ["plant-agents", "Agents", 32],
    ["back-separatists", "Pretender", 50],
    ["export-ideology", "Ideology", 38],
  ];
  for (const [op, label, cost] of crafts) {
    if (p.gold < cost || pact) continue;
    if (war && op !== "back-separatists" && op !== "plant-agents") continue;
    if (op === "fund-university" && !o.order.institutions.find((i) => i.id === "university")?.founded) continue;
    if (op === "back-separatists" && o.order.unrest < 20 && o.order.consent > 55 && !o.order.feudal) continue;
    bits.push(`<button data-act="craft" data-id="${o.id}" data-kind="${op}" title="${cost} gold">${label}</button>`);
  }
  return bits.join("");
}

function emblem(id: string, color: string) {
  let h = 0;
  for (const c of id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const field = color || "#6a5434";
  const charge = ["#f4ead7", "#e6c56a", "#d7c4a2", "#f0d48a"][h % 4];
  const marks = [
    `<path d="M24 8l4 10h-8z" fill="${charge}"/><path d="M16 34V20h16v14" fill="none" stroke="${charge}" stroke-width="2"/>`,
    `<circle cx="24" cy="22" r="8" fill="none" stroke="${charge}" stroke-width="2.4"/><circle cx="24" cy="22" r="3" fill="${charge}"/>`,
    `<path d="M14 30l10-18 10 18z" fill="none" stroke="${charge}" stroke-width="2.2"/><path d="M24 16v14" stroke="${charge}" stroke-width="1.6"/>`,
    `<path d="M15 16h18v4H15zm3 4h12v12H18z" fill="none" stroke="${charge}" stroke-width="2"/>`,
    `<path d="M24 10v26M14 22h20" stroke="${charge}" stroke-width="2.4"/>`,
    `<path d="M16 32c2-10 6-16 8-16s6 6 8 16" fill="none" stroke="${charge}" stroke-width="2.2"/>`,
  ];
  const mark = marks[h % marks.length];
  const band = h % 2 ? `<path d="M8 8h32v8H8z" fill="${charge}" opacity="0.35"/>` : `<path d="M8 32h32v8H8z" fill="${charge}" opacity="0.28"/>`;
  return `<svg class="emblem" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 6h32v22c0 10-8 16-16 18C16 44 8 38 8 28z" fill="${field}" stroke="#f0e2b0" stroke-width="1.6"/>${band}${mark}</svg>`;
}

function techMark(id: string) {
  let h = 0;
  for (const c of id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const marks = [
    `<circle cx="12" cy="12" r="6" fill="none" stroke="#6b4e16" stroke-width="1.6"/>`,
    `<path d="M6 16l6-10 6 10z" fill="none" stroke="#6b4e16" stroke-width="1.6"/>`,
    `<path d="M7 7h10v10H7z" fill="none" stroke="#6b4e16" stroke-width="1.6"/>`,
    `<path d="M12 5v14M5 12h14" stroke="#6b4e16" stroke-width="1.6"/>`,
    `<path d="M6 17c2-8 4-10 6-10s4 2 6 10" fill="none" stroke="#6b4e16" stroke-width="1.6"/>`,
    `<path d="M8 8h8v3H8zm2 3v6h4v-6" fill="none" stroke="#6b4e16" stroke-width="1.5"/>`,
  ];
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${marks[h % marks.length]}<circle cx="${6 + (h % 12)}" cy="${6 + ((h >> 3) % 12)}" r="1.4" fill="#6b4e16"/></svg>`;
}

function unlockIcons(extras: string[]) {
  return extras.slice(0, 3).map((extra) => {
    const t = extra.toLowerCase();
    const name = /horse/.test(t) ? "horses" : /iron/.test(t) ? "iron" : /farm|wheat|granary/.test(t) ? "wheat" : /fish|harbor|naval/.test(t) ? "fish" : /archer|warrior|spear|unit|sword/.test(t) ? "military" : /trade|route/.test(t) ? "trade" : /faith|temple|shrine/.test(t) ? "faith" : "built";
    return `<span class="unlock" title="${esc(extra)}">${icon(name)}</span>`;
  }).join("");
}

function sheet(g: Game, p: Player) {
  if (ui.screen === "order") return orderSheet(g, p);
  if (ui.screen === "creed") return creedSheet(g, p);
  if (ui.screen === "tech") return techSheet(g, p);
  if (ui.screen === "ledger") return ledgerSheet(g, p);
  if (ui.screen === "city") return citySheet(g, p);
  if (ui.screen === "diplo") return diploSheet(g, p);
  if (ui.screen === "trade") return tradeSheet(g, p);
  if (ui.screen === "record") return recordSheet(g, p);
  if (ui.screen === "faith") return faithSheet(g, p);
  if (ui.screen === "institutions") return institutionSheet(g, p);
  if (ui.screen === "join") return joinSheet(g, p);
  if (ui.screen === "regime") return regimeSheet(g, p);
  if (ui.screen === "treasury") return treasurySheet(g, p);
  if (ui.screen === "people") return peopleSheet(g, p);
  if (ui.screen === "saves") return saveSheet();
  if (ui.screen === "log") return logSheet(g, p);
  return "";
}

function logSheet(g: Game, p: Player) {
  const rows = g.log.filter((line) => {
    if (ui.logFilter === "war") return line.kind === "war" || /war|camp|declares/.test(line.text);
    if (ui.logFilter === "mine") return visibleNote(g, p, line.text) && (line.text.includes(civName(p)) || line.toast || line.kind === "war");
    return true;
  }).slice(-40);
  return `<button class="ghost" data-act="close">Close</button><h2>Log</h2>
    <div class="row">
      <button data-act="log-filter" data-id="all">World</button>
      <button data-act="log-filter" data-id="mine">Mine</button>
      <button data-act="log-filter" data-id="war">Wars</button>
    </div>
    ${rows.map((line) => `<p>Turn ${line.turn}. ${esc(line.text)}</p>`).join("") || "<p>No events yet.</p>"}`;
}

function faithSheet(g: Game, p: Player) {
  const faith = FAITH_BY[p.stateFaith];
  const church = p.order.institutions.find((i) => i.id === "church");
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Faiths of the realm</h2>
    <p title="${esc(faith?.structure ?? "")} ${esc(faith?.doctrine ?? "")}">State tradition: <b>${esc(faith?.name ?? p.stateFaith)}</b>. ${esc(faith?.kingship ?? "")}</p>
    <div class="grid3">
      ${p.communities.map((c) => {
        const def = FAITH_BY[c.id];
        return `<div class="panel" title="${esc(def?.doctrine ?? "")}"><h3>${esc(def?.name ?? c.id)}</h3><div class="bar"><i style="width:${c.share}%"></i></div><p>${c.share}% · ${c.id === p.stateFaith ? "in force" : "households"}</p></div>`;
      }).join("")}
    </div>
    <h3>The institution that carries it</h3>
    <p class="mini">${church ? `Power ${Math.round(church.power)} · independence ${Math.round(church.independence)} · health ${Math.round(church.health)} · corruption ${Math.round(church.corruption)} · attitude toward the ruler ${Math.round(church.attitude)}` : "No institution."} Sectarian tension ${Math.round(p.nation.sectarian)}. ${mech(p, "sanitation") ? `Sickness in the wards ${Math.round(p.nation.sickness)}.` : ""} ${mech(p, "hierarchy") ? `Varna rigidity ${Math.round(p.nation.hierarchy)}.` : ""}</p>
    <div class="row">
      ${mech(p, "pluralism") && p.gold >= 35 ? `<button data-act="rite">Patronize a second rite</button>` : ""}
      ${mech(p, "hierarchy") ? `<button data-act="hierarchy" data-id="ease">Ease rank</button><button data-act="hierarchy" data-id="tighten">Enforce rank</button>` : ""}
      ${mech(p, "primogeniture") && p.gold >= 40 ? `<button data-act="heir">Name an heir</button>` : ""}
      ${mech(p, "steppe") && p.gold >= 35 ? `<button data-act="tribute">Steppe tribute</button>` : ""}
      ${mech(p, "serfdom") ? `<button data-act="serf" data-id="${p.nation.serfdom ? "off" : "on"}">${p.nation.serfdom ? "Lift serfdom" : "Restore serfdom"}</button>` : ""}
    </div>
    ${folkMeter(p)}
    <h3>The path</h3>
    <p class="mini" title="Households can stay on the old rite. High rot in a shared institution opens a reform.">Each stage is a choice. Some households keep their earlier faith.</p>
    <ol class="path">
      ${pathOutline(p.faithRoot || p.stateFaith).map((row, i) => `<li><b>${i + 1}. ${esc(row.title)}</b><br><span class="mini">${esc(row.note)}</span></li>`).join("")}
    </ol>
    ${p.faithCrisis === "reformation" ? `<h3>The Reformation</h3><p>The Catholic institution has high rot. Choose a response.</p><div class="row"><button data-act="reform" data-id="reform">Back the reform</button><button data-act="reform" data-id="rome">Back Rome</button><button data-act="reform" data-id="compromise">Compromise</button></div>` : ""}
    ${p.faithCrisis === "indic-reform" ? `<h3>A reform of the Brahmin order</h3><div class="row"><button data-act="indic-reform" data-id="buddhist">Buddhism</button><button data-act="indic-reform" data-id="jain">Jainism</button></div>` : ""}
    <h3>Open now</h3>
    ${edgesFor(g, p).filter((row) => row.open).map((row) => `<div class="panel" title="${esc(row.why)}"><h3>${esc(row.edge.title)}</h3><p>Faith ${row.edge.faithCost}${row.edge.goldCost ? ` · gold ${row.edge.goldCost}` : ""}</p><button data-act="faith-step" data-id="${row.edge.id}">Take this stage</button></div>`).join("") || `<p class="mini">Nothing further is open from ${esc(faith?.name ?? p.stateFaith)}.</p>`}
    ${churchBlock(g, p)}`;
}

function folkMeter(p: Player) {
  if (!isFolkFaith(p.stateFaith)) return "";
  const folk = ensureFolk(p);
  const canProp = p.faith >= 12 || p.gold >= 30;
  return `<h3>${esc(folk.name)}</h3>
    <p class="mini">${esc(folk.office)} · health ${Math.round(folk.health)} · belief ${Math.round(folk.belief)}${folk.pressure ? ` · pressing: ${esc(folk.pressure)}` : ""}${folk.omens ? ` · failed omens ${folk.omens}` : ""}${folk.propped ? ` · propped ${folk.propped}t` : ""}</p>
    <div class="bar folkbar" title="Decay ${Math.round(folk.corruption)}. The next faith opens at ${FOLK_THRESHOLD}."><i style="width:${Math.max(0, Math.min(100, folk.corruption))}%"></i><em class="mark" style="left:${FOLK_THRESHOLD}%"></em></div>
    <p class="mini">Decay ${Math.round(folk.corruption)} / ${FOLK_THRESHOLD}. The rite is replaced when decay reaches the threshold. Decay rises with urban life, foreign faiths, wealth, war, failed omens, spoiled elders, and low legitimacy.</p>
    ${canProp ? `<button data-act="prop-folk" title="12 faith or 30 gold. Decay falls. Growth and science are thinner for 6 turns.">Prop up the rite</button>` : `<p class="mini">Propping the rite up costs 12 faith or 30 gold.</p>`}`;
}

function churchPushes(p: Player) {
  const buttons = [
    p.gold >= 30 ? `<button data-act="church-push" data-id="donate" title="30 gold. Shared rot -2, wealth +6, clergy mood +4.">Donate</button>` : "",
    p.gold >= 25 ? `<button data-act="church-push" data-id="lobby" title="25 gold. Church legitimacy +4, rot +2.">Lobby</button>` : "",
    p.gold >= 40 ? `<button data-act="church-push" data-id="council" title="40 gold. If legitimacy is 60 or more: rot -8, legitimacy +3. Otherwise: rot +8, legitimacy -4.">Council</button>` : "",
    p.gold >= 20 ? `<button data-act="church-push" data-id="bishops" title="20 gold. Church attitude +10, independence -8, corruption +4. International church rot +5.">Bishops</button>` : "",
    `<button data-act="church-push" data-id="tax" title="+18 gold, clergy mood -10, unrest +4. Shared rot +6.">Tax clergy</button>`,
  ];
  return buttons.filter(Boolean).join("");
}

function churchBlock(g: Game, p: Player) {
  const id = churchIdFor(p.stateFaith);
  if (!id) return `<p class="mini">No international church.</p>`;
  const body = (g.churches ?? []).find((c) => c.id === id);
  if (!body) return "";
  const members = membersOf(g, id);
  return `<h3>${esc(body.name)}</h3><p>Shared rot ${Math.round(body.rot)} · wealth ${Math.round(body.wealth)} · legitimacy ${Math.round(body.legitimacy)}. Members: ${members.map((m) => esc(m.stateName)).join(", ") || "you"}.</p><p class="mini">Donating, lobbying, or taxing this body affects every member. You can influence it but do not control it.</p>
    <p>
      ${churchPushes(p)}
    </p>`;
}

function mech(p: Player, id: string) {
  const tribe = tribeOf(p);
  if (tribe) return tribe.mechanics.includes(id);
  return !!CIV_BY[p.civId]?.traits.some((t) => t.id === id);
}

function orderSheet(g: Game, p: Player) {
  const cap = capitalOf(g, p);
  const fed = cap ? cityReport(g, p, cap).surplus >= 0 : false;
  const ctx = orderCtx(g, p, citiesOf(g, p.id), fed);
  const host = hostOf(g, p);
  ctx.strain = host.cap ? host.fielded / host.cap : 0;
  const faces = factionReport(p, ctx);
  const o = p.order;
  const bar = (n: number) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, n))}%"></i></div>`;
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Order</h2>
    <p>True legitimacy: whether the laws pass four tests (reasonable, common good, authority, public). Consent: what each faction thinks of the laws. Unrest depends on consent, not on the tests.</p>
    <div class="grid4">
      ${stat("True legitimacy", Math.round(o.legitimacy), bar(o.legitimacy))}
      ${stat("Consent", Math.round(o.consent), bar(o.consent))}
      ${stat("Law's merit", bundleMerit(p), bar(bundleMerit(p)))}
      ${stat("Cohesion", Math.round(o.cohesion), bar(o.cohesion))}
      ${stat("Fertility", Math.round(o.fertility), bar(o.fertility))}
      ${stat("Family", Math.round(o.family), bar(o.family))}
      ${stat("Trust", Math.round(o.trust), bar(o.trust))}
      ${stat("Crime", Math.round(o.crime), bar(o.crime))}
      ${stat("Elite decadence", Math.round(o.decadence), bar(o.decadence))}
      ${stat("Unrest", o.unrest, bar(o.unrest))}
    </div>
    <h3>Vice</h3>
    <p class="mini">Gaming houses, bawdy shows, blood sports, and drink. Suppressing vice costs legitimacy, more under Liberty. Indulging vice raises gold and lowers family.</p>
    <div class="row">
      ${g.turn >= o.viceLock ? (["suppress", "tolerate", "indulge"] as const).filter((v) => v !== o.vice).map((v) => `<button data-act="vice" data-id="${v}">${v}</button>`).join("") : `<span class="mini">Vice law can be changed in ${o.viceLock - g.turn} turns.</span>`}
    </div>
    <h3>The host · ${esc(host.label)} · ${formatMen(host.fielded)} / ${formatMen(host.cap)}</h3>
    <p class="mini">${esc(host.detail)} Iron sources ${host.iron}. Horse sources ${host.horses}. Strain ${Math.round(ctx.strain * 100)}%.</p>
    <div class="row">
      ${g.turn >= o.musterLock && o.muster !== "mass" ? `<button data-act="muster" data-id="mass">Arm the commons</button>` : ""}
      ${g.turn >= o.musterLock && o.muster !== "elite" ? `<button data-act="muster" data-id="elite">Household warriors</button>` : ""}
      ${o.feudal && p.gold >= 90 && o.legitimacy >= 40 ? `<button data-act="writ">Restore the writ (90g)</button>` : ""}
    </div>
    <h3>Laws and faction consent</h3>
    <p class="mini">Proclaiming laws (25 gold) changes consent for a few turns. Merit does not change.</p>
    ${p.gold >= 25 ? `<button data-act="proclaim">Proclaim the laws (25g)</button>` : `<button class="locked" title="Requires 25 gold.">Proclaim the laws (25g)</button>`}
    <div class="grid4" style="margin-top:12px">
      ${(["tax", "vice", "coin", "muster"] as const).map((slot) => {
        const law = lawMerit(p, slot);
        return `<div class="panel"><h3>${esc(law.label)} · ${law.score}</h3><p class="mini">${esc(law.summary)}</p>${law.tests.map((t) => `<p class="mini"><b>${esc(t.name)} ${t.score}</b> ${esc(t.line)}</p>`).join("")}</div>`;
      }).join("")}
    </div>
    <div class="grid4">
      ${perceptions(p).map((row) => `<div class="panel"><h3>${esc(row.name)}</h3><b>${row.score}</b><p class="mini">${row.kind === "institution" ? "Institution" : "Faction"} · ${esc(row.line)}</p></div>`).join("")}
    </div>
    ${o.crisis ? `<p><b>${esc(o.crisis.kind)}</b> · ${o.crisis.turns} turns · ${esc(o.crisis.text)}</p><button data-act="ack-crisis">I have heard them</button>` : ""}
    <button data-act="defer" data-id="faction">Refuse the demand this turn</button>
    <div class="grid4" style="margin-top:12px">
      ${faces.map((f) => {
        const cost = 28 + Math.round(f.power * 0.55);
        return `<div class="panel"><h3>${esc(f.name)}</h3><div class="${f.mood < -15 ? "mood-bad" : "mood-good"}">Mood ${Math.round(f.mood)}</div><p class="mini" title="${esc(f.why)}">${esc(f.why)}</p>${p.gold >= cost ? `<button data-act="favor" data-id="${f.id}" title="${cost} gold">Buy favor</button>` : ""}</div>`;
      }).join("")}
    </div>`;
}

function joinSheet(g: Game, p: Player) {
  const item = (g.pending ?? []).find((j) => g.cities.some((c) => c.id === j.cityId && c.ownerId === p.id));
  if (!item) return `<button class="ghost" data-act="close">Close</button><p>No city is waiting on terms.</p>`;
  const city = g.cities.find((c) => c.id === item.cityId);
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Incorporation · ${esc(city?.name ?? "City")}</h2>
    <p>${esc(item.fromName)} lived here. Cultural distance <b>${item.distance}</b>. Peoples with low cultural distance accept equal rights more readily. Distant peoples keep a separate identity.</p>
    <p class="mini">Chosen terms: ${item.charter ?? "not yet"}. Chosen name: ${item.name ?? "not yet"}.</p>
    <h3>Terms</h3>
    <div class="row">
      <button data-act="charter" data-id="${item.id}" data-kind="equal">Full political rights</button>
      <button data-act="charter" data-id="${item.id}" data-kind="autonomy">Autonomy</button>
      <button data-act="charter" data-id="${item.id}" data-kind="subject">Crush and extract</button>
    </div>
    <p class="mini">Equal rights raise loyalty and lower your grandees' mood. Autonomy is stable but leaves separatist support, more at high distance. Crush and extract gives gold and labor now and lowers legitimacy.</p>
    <h3>The state's name</h3>
    <p>History so far: ${(p.nameHistory ?? []).map((h) => `${esc(h.name)} (turn ${h.turn})`).join(" · ") || esc(p.stateName)}</p>
    <div class="row">
      <button data-act="rename" data-id="${item.id}" data-kind="keep">Keep ${esc(p.stateName)}</button>
      <button data-act="rename" data-id="${item.id}" data-kind="merged">A merged name</button>
      <button data-act="rename" data-id="${item.id}" data-kind="grand">Proclaim a realm</button>
    </div>
    <p class="mini">Keeping the name raises core mood. A merged name eases union and lowers consent slightly. A grand title raises legitimacy only if the realm is strong.</p>`;
}

function institutionSheet(g: Game, p: Player) {
  const card = (id: "church" | "university") => {
    const body = p.order.institutions.find((i) => i.id === id)!;
    const title = id === "church" ? (churchIdFor(p.stateFaith) ? "Your bishops" : "Local rites") : "Universities";
    if (!body.founded) return `<div class="panel locked" title="${id === "university" ? "Requires Writing." : "Unlocks later."}"><h3>${title}</h3><p class="mini">${id === "university" ? "Requires Writing." : "Unlocks later."}</p></div>`;
    return `<div class="panel ${markUnlock(`inst:${id}`)}"><h3>${title}</h3>
      <p class="mini">${body.founded ? `Standing · agenda ${body.agenda}` : "Not yet founded."}</p>
      <p>Power ${Math.round(body.power)} · independence ${Math.round(body.independence)} · health ${Math.round(body.health)} · corruption ${Math.round(body.corruption)} · attitude ${Math.round(body.attitude)}</p>
      <p class="mini">${body.attitude > 20 ? "Attitude above 20: supports your laws." : body.attitude < -20 ? "Attitude below -20: can block laws or reduce schools." : "Neutral attitude."}</p>
      <div class="row">${instActs(p, id, body)}</div>
    </div>`;
  };
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Institutions</h2>
    <p class="mini">Church, Universities, Army, Nobility, Merchants, and Press. Each has loyalty and independence. Manage them with Fund, Control, Honor, and Leave free on the Treasury screen.</p>
    <p>Institutions are not buildings. Each has its own agenda, competence, and attitude. Funding raises health and independence. Appointment raises attitude and corruption. Pressure lowers independence. A privilege raises attitude and independence.</p>
    <div class="grid3">${card("church")}${card("university")}</div>
    <h3>International churches</h3>
    <p class="mini">One church shared by all member realms. Your bishops are the local branch.</p>
    ${["latin", "orthodox", "ulama", "sangha", "brahmin"].map((id) => {
      const body = (g.churches ?? []).find((c) => c.id === id);
      if (!body) return "";
      const members = membersOf(g, id as "latin");
      if (!members.length && churchIdFor(p.stateFaith) !== id) return "";
      const mine = churchIdFor(p.stateFaith) === id;
      return `<div class="panel"><h3>${esc(body.name)}</h3>
        <p>Shared rot ${Math.round(body.rot)} · wealth ${Math.round(body.wealth)} · legitimacy ${Math.round(body.legitimacy)}${body.wave ? " · schism underway" : ""}</p>
        <p class="mini">Members: ${members.length ? members.map((m) => esc(m.stateName)).join(", ") : "none yet"}</p>
        ${mine ? `<div class="row">${churchPushes(p)}</div>` : ""}
      </div>`;
    }).join("") || `<p class="mini">No realm has entered one yet. </p>`}
    <h3>Foreign hands</h3>
    <p class="mini">A foreign state can control your church or university. A controlled institution shifts its agenda toward that state.</p>
    ${(p.craft?.holds ?? []).length ? (p.craft.holds).map((h) => {
      const who = g.players.find((o) => o.id === h.fromId);
      return `<p>${esc(h.target)} · ${esc(who ? civName(who) : "a state")} · strength ${Math.round(h.strength)}</p>`;
    }).join("") : "<p class=\"mini\">No foreign hold you know of.</p>"}
    <div class="row">
      ${p.gold >= 30 ? `<button data-act="defend" data-id="counter">Counter-intelligence</button>` : ""}
      ${p.gold >= 35 ? `<button data-act="defend" data-id="patronage">Patronage</button>` : ""}
      ${p.gold >= 15 ? `<button data-act="defend" data-id="purge">Purge</button>` : ""}
      ${p.gold >= 22 || p.culture >= 15 ? `<button data-act="defend" data-id="loyalty">National loyalty</button>` : ""}
      <button data-act="defer" data-id="institution">Not this turn</button>
    </div>
    <p class="mini">Guilds, banks, and courts are not available yet. Use patronage or purge against foreign control.</p>`;
}

function meterHud(g: Game, p: Player) {
  const m = mindOf(p).meters;
  const prev = mindOf(p).prev;
  const bit = (label: string, key: keyof typeof m) => `<span title="${label} ${Math.round(m[key])}. Was ${Math.round(prev[key])}.">${label} <b>${Math.round(m[key])}</b>${trend(m[key], prev[key])}</span>`;
  return `${bit("Mood", "mood")}${bit("Loyalty", "loyalty")}${bit("Trust", "trust")}${bit("Virtue", "virtue")}${bit("Vitality", "vitality")}<span title="People of your starting nation across the world, and average identity.">People <b>${peopleCount(g, p)}</b> · identity <b>${Math.round(mindOf(p).identity)}</b></span><span>Crisis ${mindOf(p).crisis}</span>`;
}

function meterTip(p: Player) {
  const m = mindOf(p).meters;
  return `Mood ${m.mood.toFixed(1)}, loyalty ${m.loyalty.toFixed(1)}, trust ${m.trust.toFixed(1)}, virtue ${m.virtue.toFixed(1)}, vitality ${m.vitality.toFixed(1)}. Tax ${mindOf(p).tax}%.`;
}

function happyTip(g: Game, p: Player): string {
  const h = happiness(g, p);
  const parts = h.parts.map((x) => `${x.label} ${x.value > 0 ? "+" : ""}${x.value}`).join(", ");
  let state = "";
  if (h.total <= RULES.revoltAt) state = " Very unhappy: no growth, no Settlers, -33% combat, rebels.";
  else if (h.total < 0) state = ` Unhappy: -${Math.round((1 - unhappyFactor(g, p)) * 100)}% production and gold. People meter -${Math.min(10, -h.total)} at the end of each turn while unhappy.`;
  const ga = (p.goldenLeft ?? 0) > 0 ? ` Golden Age: ${p.goldenLeft} turns left, +1 gold on worked tiles that give gold, +${Math.round(RULES.goldenMod * 100)}% production and culture.` : ` Golden Age progress ${Math.floor(p.goldenPoints ?? 0)}/${goldenNeed(p)}.`;
  return `Happiness ${h.total}: ${parts}.${state}${ga}`;
}

function treasurySheet(g: Game, p: Player) {
  const mind = mindOf(p);
  return `<button class="ghost" data-act="close">Close</button><h2>Treasury</h2>
    <p>Gold ${Math.round(p.gold)}. Tax ${mind.tax}%. Each 10% above 30 costs mood. Gold is the only currency.</p>
    <p class="mini">${esc(meterTip(p))} Loyalty ${Math.round(mind.meters.loyalty)}, trust ${Math.round(mind.meters.trust)}, virtue ${Math.round(mind.meters.virtue)}, vitality ${Math.round(mind.meters.vitality)}. People ${peopleCount(g, p)}. Crisis ${mind.crisis}.</p>
    <div class="row">${[0, 10, 20, 30, 40, 50, 60].map((n) => `<button data-act="taxrate" data-id="${n}">${n}%</button>`).join("")}</div>
    <p class="mini">Budget shares: army ${mind.budget.army}, church ${mind.budget.church}, universities ${mind.budget.universities}, intelligence ${mind.budget.intelligence}, works ${mind.budget.works}, court ${mind.budget.court}.</p>
    ${mind.bodies.map((b) => `<div class="panel"><h3>${b.id}</h3><p>Loyalty ${Math.round(b.loyalty)} · independence ${Math.round(b.independence)} · health ${Math.round(b.health)} · corruption ${Math.round(b.corruption)} · ${b.control}${b.auto ? " · auto" : ""}</p>
      <p class="mini" title="Fund: 20 gold, loyalty +3, independence -1, corruption +2. Control lowers loyalty. Honor costs legitimacy. Leave free lets it recover and act on its own agenda."></p>
      <div class="row"><button data-act="lever" data-kind="${b.id}" data-id="fund">Fund</button><button data-act="lever" data-kind="${b.id}" data-id="control">Control</button><button data-act="lever" data-kind="${b.id}" data-id="honor">Honor</button><button data-act="lever" data-kind="${b.id}" data-id="free">Leave free</button><button data-act="auto" data-id="${b.id}">${b.auto ? "Auto on" : "Auto-manage"}</button></div></div>`).join("")}`;
}

function peopleSheet(g: Game, p: Player) {
  const mind = mindOf(p);
  return `<button class="ghost" data-act="close">Close</button><h2>The People</h2><p>${esc(meterTip(p))}</p><p>Count ${peopleCount(g, p)}. Identity ${Math.round(mind.identity)}. ${mind.stateless ? "Stateless. The people continue." : "A state still holds."}</p>
    ${mind.stateless ? `<div class="row"><button data-act="stateless" data-id="preserve">Preserve</button><button data-act="stateless" data-id="petition">Petition</button><button data-act="stateless" data-id="migrate">Migrate</button><button data-act="stateless" data-id="rise">Rise</button><button data-act="stateless" data-id="return">Return</button></div>` : ""}
    ${mind.collapseNote ? `<p>${esc(mind.collapseNote)}</p>` : ""}
    <h3>Subject peoples</h3><p>${esc(subjectLine(p))}</p>
    <div class="row"><button data-act="status-up" data-id="${esc(Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || "")}">Raise status</button>
    <button data-act="status-down" data-id="${esc(Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || "")}">Lower status</button>
    <button data-act="stance" data-id="loyal">Loyal</button><button data-act="stance" data-id="quiet">Quiet</button><button data-act="stance" data-id="disloyal">Disloyal</button></div>
    <h3>Persuasion</h3>
    ${Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {}).map((id) => `<p>${esc(id)}: appeal ${appealOf(g, p, id)} vs resistance ${resistanceOf(p, id)}.</p>`).join("") || "<p class=\"mini\">No minority to persuade yet.</p>"}
    <h3>Policy cards</h3>
    <p class="mini">Each card shows its cost before you confirm.</p>
    <button data-act="policy-card" data-id="enslave">Read the enslavement card</button>
    <button data-act="policy-confirm" data-id="enslave">Confirm enslavement</button>
    <button data-act="policy-card" data-id="erase">Read the removal card</button>
    <button data-act="policy-confirm" data-id="erase">Confirm the campaign</button>
    ${mind.stateless ? `<div class="row"><button data-act="stateless" data-id="influence">Influence</button><button data-act="stateless" data-id="agitate">Agitate</button><button data-act="stateless" data-id="sabotage">Sabotage</button><button data-act="exile">Exile court</button></div>
    <div class="row"><button data-act="stance" data-id="loyal">Loyal</button><button data-act="stance" data-id="quiet">Quiet</button><button data-act="stance" data-id="disloyal">Disloyal</button></div>` : ""}`;
}

function regimeSheet(g: Game, p: Player) {
  const r = p.regime;
  if (!r) return `<button class="ghost" data-act="close">Close</button><p>The founding regime is still in power.</p>`;
  return `<button class="ghost" data-act="close">Close</button>
    <h2>${esc(r.name)}</h2>
    <p>Generation ${r.generation}, since turn ${r.since}. The regime is the current government.</p>
    <p><b>${esc(r.basis)}</b></p>
    <p>${esc(r.notice || "The same regime still holds.")}</p>
    <p class="mini">Locked creeds: ${r.locked.length ? r.locked.join(", ") : "none"}. Counter-revolution ${r.resistance} turns, led by ${esc(r.faces[r.resist]?.name ?? r.resist)}.</p>
    <h3>Telos compass</h3>
    <p class="mini">Telos points come from the nation's actions. A proclamation costs ${proclamationCost(p, g.turn)} legitimacy.</p>
    ${Object.entries(mindOf(p).telosPoints).map(([id, n]) => `<p>${esc(id)} <b>${n.toFixed(1)}</b> ${p.telos === id ? "· leading" : ""} <button data-act="proclaim" data-id="${id}">Proclaim</button></p>`).join("")}
    <p>Structure ${esc(p.structure || "chiefdom")}. Telos ${esc(p.telos || "survival")}.</p>
    ${(p as Player & { revolt?: boolean }).revolt ? `<div class="row"><button data-act="side" data-id="old">Back the old regime</button><button data-act="side" data-id="rebels">Back the revolutionaries</button></div>` : ""}
    <div class="grid4">
      ${(["nobles", "clergy", "merchants", "commons"] as const).map((id) => `<div class="panel"><h3>${esc(r.faces[id].name)}</h3><p class="mini">${esc(r.faces[id].blurb)}</p></div>`).join("")}
    </div>`;
}

function stat(label: string, n: number, bar: string) {
  return `<div class="panel"><h3>${label}</h3><b>${n}</b>${bar}</div>`;
}

function creedSheet(g: Game, p: Player) {
  const n = p.policies.filter((id) => !POLICIES.find((x) => x.id === id)?.finisher).length;
  const cost = p.freePolicy ? 0 : policyCost(n);
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Creeds</h2>
    <p>Culture ${p.culture} / ${cost}${p.freePolicy ? " · a policy is free" : ""}. </p>
    <button data-act="defer" data-id="policy">Not this turn</button>
    <div class="grid3">
      ${TREES.map((tree) => {
        const items = POLICIES.filter((pol) => pol.tree === tree.id);
        const lock = treeLockReason(g, p, tree.id);
        return `<div class="panel${lock ? " locked" : ""}"><h3>${esc(tree.name)}</h3>${lock ? `<p class="mini"><b>${esc(lock)}</b></p>` : ""}<p class="mini" title="${esc(tree.blurb)}">${esc(tree.blurb)}</p>${items.map((pol) => `<p title="${esc(pol.blurb)}"><b>${esc(pol.name)}</b>${p.policies.includes(pol.id) ? " · kept" : canTakePolicy(g, p, pol) ? `<br><button data-act="policy" data-id="${pol.id}">Adopt</button>` : `<br><button class="locked" title="${esc(policyLock(g, p, pol))}">Adopt</button>`}</p>`).join("")}</div>`;
      }).join("")}
    </div>`;
}

function techPath(p: Player, id: string) {
  const out: string[] = [];
  const walk = (tid: string) => {
    if (p.techs.includes(tid) || out.includes(tid)) return;
    for (const pre of TECH_BY[tid]?.prereqs ?? []) walk(pre);
    out.push(tid);
  };
  walk(id);
  return out;
}

function techSheet(g: Game, p: Player) {
  const avail = new Set(availableTechs(p).map((t) => t.id));
  const eras = ["ancient", "classical", "medieval", "renaissance", "industrial", "modern", "thesis"];
  const colW = 210;
  const cardW = 168;
  const cardH = 86;
  const placed = new Map<string, { x: number; y: number }>();
  eras.forEach((era, ei) => {
    const list = TECHS.filter((t) => t.era === era);
    list.forEach((t, i) => placed.set(t.id, { x: 18 + ei * colW, y: 42 + i * (cardH + 16) }));
  });
  const width = eras.length * colW + 24;
  const height = Math.max(...eras.map((era) => TECHS.filter((t) => t.era === era).length)) * (cardH + 16) + 56;
  const lines = TECHS.flatMap((t) => t.prereqs.map((pre) => {
    const a = placed.get(pre);
    const b = placed.get(t.id);
    if (!a || !b) return "";
    const y1 = a.y + cardH / 2;
    const y2 = b.y + cardH / 2;
    const lit = p.techs.includes(t.id) || p.research === t.id || ui.techGoal === t.id;
    const stroke = lit ? "#b08a3e" : "#c4b48a";
    if (Math.abs(a.x - b.x) < 8) {
      const gutter = a.x + cardW + 14;
      return `<path d="M${a.x + cardW} ${y1} H${gutter} V${y2} H${b.x + cardW}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
    }
    if (b.x > a.x) {
      const gutter = Math.round((a.x + cardW + b.x) / 2);
      return `<path d="M${a.x + cardW} ${y1} H${gutter} V${y2} H${b.x}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
    }
    const gutter = Math.round((b.x + cardW + a.x) / 2);
    return `<path d="M${a.x} ${y1} H${gutter} V${y2} H${b.x + cardW}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
  })).join("");
  const turns = researchTurns(g, p);
  return `<div class="sheethead"><h2>${icon("research")} Technology</h2><button data-act="close">Close</button></div>
    <p class="mini">Click a tech to research it. A later tech queues the missing prerequisites. Wheel zooms. Drag pans.</p>
    <div class="techwrap" id="techwrap"><div class="techs" style="width:${width}px;height:${height}px;transform:translate(${ui.techPan.x}px,${ui.techPan.y}px) scale(${ui.techZoom})">
    <svg width="${width}" height="${height}" style="position:absolute;inset:0">${lines}</svg>
    ${eras.map((era, ei) => `<div class="eraband" style="left:${12 + ei * colW}px">${era === "renaissance" ? "Early Modern" : era === "thesis" ? "Thesis" : era[0].toUpperCase() + era.slice(1)}</div>`).join("")}
    ${TECHS.map((t) => {
      const pos = placed.get(t.id)!;
      const on = p.techs.includes(t.id);
      const now = p.research === t.id;
      const lock = !on && !avail.has(t.id) && t.cost > 0;
      const missing = t.prereqs.filter((id) => !p.techs.includes(id)).map((id) => TECH_BY[id]?.name ?? id);
      const pick = !p.research && availableTechs(p)[0]?.id === t.id;
      const state = on ? "known" : now ? `${turns ?? "?"} turns` : lock ? "locked" : `${t.cost} beakers`;
      const hint = lock ? `Requires ${missing.join(", ") || "an earlier technology"}.` : `${t.blurb} ${t.extras.join(", ")}`;
      const fresh = !lock && !on ? markUnlock(`tech:${t.id}`) : "";
      return `<button class="tech ${on ? "on" : ""} ${now ? "now" : ""} ${lock ? "lock locked" : ""} ${pick ? "pick" : ""} ${fresh}" style="left:${pos.x}px;top:${pos.y}px;width:${cardW}px;height:${cardH}px" data-act="research" data-id="${t.id}" title="${esc(hint)}"><span class="techicon">${techMark(t.id)}</span><b>${esc(t.name)}</b><br>${state}<span class="unlocks">${unlockIcons(t.extras)}</span></button>`;
    }).join("")}</div></div>`;
}

function ledgerSheet(g: Game, p: Player) {
  const led = forecast(g, p);
  return `<button class="ghost" data-act="close">Close</button><h2>Ledger</h2>
    <p>${esc(led.growthNote)}</p>
    <div class="grid3">
      <div class="panel"><h3>Gold this turn</h3>
        <div>City gold ${led.cityGold} → taxed ${led.cityGoldTaxed}</div>
        <div>Trade ${led.tradeGold} · roads ${led.connGold} · vice ${led.viceGold}</div>
        <div>After prices ${led.afterInflation}</div>
        <div>Income ${led.afterInflation}</div>
        <div>Buildings ${led.bldgUpkeep} · units ${led.unitUpkeep} · court ${led.courtUpkeep} · roads ${led.roadUpkeep} · interest ${led.interest} (${(led.rate * 100).toFixed(1)}%)</div>
        <b>Net ${led.net}</b></div>
      <div class="panel"><h3>Tax</h3>
        <p>Now: ${p.tax}.</p>
        ${(["tithe", "assessment", "levy"] as const).filter((t) => t !== p.tax).map((t) => `<p><button data-act="tax" data-id="${t}">${t}</button></p>`).join("")}
        <p class="mini">Tithe: lower tax. Levy: higher tax.</p></div>
      <div class="panel"><h3>Coin</h3>
        <p>Now: ${p.stance === "hard" ? "Hard coin" : p.stance === "sound" ? "Sound standard" : "Open mint"}.</p>
        ${(["hard", "sound", "open"] as const).filter((t) => t !== p.stance).map((t) => `<p><button data-act="stance" data-id="${t}">${t === "hard" ? "Hard coin" : t === "sound" ? "Sound standard" : "Open mint"}</button></p>`).join("")}
        <p class="mini" title="Open mint: production +15%, growth +10% while inflation is under 35, rising inflation. Hard coin: inflation falls, unit upkeep -15%, production -10%, trade gold +20%.">Debt ${p.debt}.</p>
        ${p.techs.includes("currency") && p.debt + RULES.bond <= RULES.debtCap ? `<button data-act="borrow">Issue ${RULES.bond} bond</button>` : ""}
        ${p.debt > 0 && p.gold > 0 ? `<button data-act="repay">Repay</button>` : ""}
        ${p.austerity ? `<p>Austerity ${p.austerity} turns.</p>` : ""}
      </div>
    </div>
    <ul>${led.effects.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`;
}

function citySheet(g: Game, p: Player) {
  const city = g.cities.find((c) => c.id === (ui.city ?? p.capitalId));
  if (!city || city.ownerId !== p.id) return `<button data-act="close">Close</button><p>No city selected.</p>`;
  const rep = cityReport(g, p, city);
  const units = Object.values(UNITS).filter((u) => u.build);
  const bldgs = [...BUILDINGS, ...WONDERS, ...PROJECTS];
  const growth = rep.growTurns == null ? "not growing" : `${rep.growTurns} turns to grow`;
  const happy = happiness(g, p);
  const happyNote = happy.total <= RULES.revoltAt ? "very unhappy: no growth, no Settlers, -33% combat" : happy.total < 0 ? `unhappy: -${Math.round((1 - unhappyFactor(g, p)) * 100)}% production and gold` : (p.goldenLeft ?? 0) > 0 ? `Golden Age, ${p.goldenLeft} turns left` : "";
  const happyLine = `Happiness <b>${happy.total}</b>${happyNote ? ` (${happyNote})` : ""}. Golden Age ${Math.floor(p.goldenPoints ?? 0)}/${goldenNeed(p)}.`;
  return `<div class="cityscreen">
    <div class="cityleft">
      <div class="cityyields">
        <h2>${esc(city.name)}${city.capital ? " · capital" : ""}</h2>
        <p>Size <b>${city.pop}</b> · ${growth} · food ${Math.floor(city.foodBox)}/${rep.need}</p>
        <p title="${esc(happy.parts.map((x) => `${x.label} ${x.value > 0 ? "+" : ""}${x.value}`).join(", "))}">${happyLine}</p>
        <p>Food <b>${rep.yields.food}</b> (eats ${rep.eat}, ${rep.surplus >= 0 ? "+" : ""}${rep.surplus}) · Hammers <b>${rep.yields.prod}</b> · Gold <b>${rep.yields.gold}</b></p>
        <p>Science <b>${rep.yields.sci}</b> · Culture <b>${rep.yields.cul}</b> · Faith <b>${rep.yields.faith}</b> · Strength <b>${rep.strength}</b></p>
        <p class="mini">Culture mix: ${esc(mixLine(g, city.id) || "not yet counted")}.</p>
        <h3>Worked tiles</h3>
        <ul class="workedlist">${city.worked.map((i) => { const tile = g.tiles[i]; if (!tile) return ""; const y = tileYield(g, p, tile, gatherMods(g, p)); const ter = tile.elev === "mountain" ? "Mountain" : `${TERRAIN[tile.terrain]?.name ?? tile.terrain}${tile.elev === "hill" ? " hill" : ""}`; const feat = tile.feature && tile.feature !== "none" ? ` · ${FEATURES[tile.feature]?.name ?? tile.feature}` : ""; return `<li>${esc(ter)}${esc(feat)} · ${icon("food")}${y.food} ${icon("prod")}${y.prod} ${icon("gold")}${y.gold}</li>`; }).join("") || "<li>No tiles assigned.</li>"}</ul>
        <button data-act="close">Return to Map</button>
        ${city.queue.length ? "" : `<p>Choose production.</p><div class="advisorpick">${advisorChoices(g, p, city).map((choice) => `<button data-act="suggest" data-id="${city.id}" data-kind="${choice.item.kind}" data-item="${choice.item.id}">${esc(choice.reason)}</button>`).join("")}</div>`}
        <div class="row">
          <button data-act="tenure" data-id="free">Free holdings</button>
          <button data-act="tenure" data-id="noble">Noble estates</button>
          <button data-act="tenure" data-id="church">Church lands</button>
          <button data-act="tenure" data-id="crown">Crown lands</button>
        </div>
      </div>
      <div class="panel"><h3>Buildings</h3>
        ${city.buildings.map((id) => `<p>${esc(BLDG_BY[id]?.name ?? id)}</p>`).join("") || "<p class=\"mini\">None yet.</p>"}
      </div>
    </div>
    <div class="cityright">
      <div class="panel"><h3>Production</h3>
        ${city.queue.length ? "" : `<button data-act="idle-city" data-id="${city.id}">Leave the workshops idle</button>`}
        ${city.queue.map((q, i) => `<p>${esc(nameOf(q))}${i === 0 && rep.prodTurns ? ` · ${rep.prodTurns} turns` : ""} <button data-act="dequeue" data-id="${i}">Remove</button></p>`).join("") || "<p class=\"mini\">Queue empty.</p>"}
        <p class="mini">${city.prodBox} hammers stored.</p>
        <h3>Build</h3>
        ${bldgs.filter((b) => !b.wonder && !b.project && !queueReason(g, p, city, { kind: "bldg", id: b.id })).map((b) => rowBuild(g, p, city.id, { kind: "bldg", id: b.id }, b.name)).join("")}
        ${units.map((u) => rowBuild(g, p, city.id, { kind: "unit", id: u.id }, u.name)).join("")}
        ${bldgs.filter((b) => !b.wonder && !b.project && queueReason(g, p, city, { kind: "bldg", id: b.id })).map((b) => rowBuild(g, p, city.id, { kind: "bldg", id: b.id }, b.name)).join("")}
        ${bldgs.filter((b) => b.wonder || b.project).map((b) => rowBuild(g, p, city.id, { kind: b.project ? "project" : "bldg", id: b.id }, b.name)).join("")}
      </div>
    </div>
  </div>`;
}

function rowBuild(g: Game, p: Player, _cityId: string, item: QueueItem, label: string) {
  const city = g.cities.find((c) => c.id === _cityId)!;
  const buy = canPurchase(g, p, city, item);
  const why = queueReason(g, p, city, item);
  const spec = item.kind === "unit" ? `${UNITS[item.id]?.notes ?? ""} Cost ${UNITS[item.id]?.cost ?? "?"} hammers. Upkeep ${UNITS[item.id]?.maint ?? 0} gold.` : `${BLDG_BY[item.id]?.note ?? ""} Cost ${BLDG_BY[item.id]?.cost ?? "?"} . Upkeep ${BLDG_BY[item.id]?.maint ?? 0} gold.`;
  if (why) return `<div class="buildcard locked" title="${esc(why)}"><span>${esc(label)}<br><span class="mini">${esc(why)}</span></span></div>`;
  const cost = itemCost(g, p, item);
  const pick = !city.queue.length && suggestBuild(g, p, city) === `Build ${label}`;
  const fresh = markUnlock(`build:${item.kind}:${item.id}`);
  return `<div class="buildcard hasspec ${pick ? "pick" : ""} ${fresh}" title="${esc(spec)}"><span>${esc(label)}<br><span class="mini">${cost ?? "?"} hammers</span></span><span><button data-act="enqueue" data-kind="${item.kind}" data-id="${item.id}">Queue</button>${buy ? ` <button data-act="buy" data-kind="${item.kind}" data-id="${item.id}" title="${goldCost(g, p, item)} gold. ${esc(spec)}">Buy</button>` : ""}</span></div>`;
}

function canPurchase(g: Game, p: Player, city: City, item: QueueItem) {
  if (item.kind === "bldg" && BLDG_BY[item.id]?.wonder) return false;
  if (item.kind === "project") return false;
  if (item.kind === "unit" && item.id === "settler" && city.pop < 2) return false;
  if (item.kind === "unit") {
    const need = UNITS[item.id]?.need;
    if (need && usedSupply(g, p, need) + 1 > supplyOf(g, p, need)) return false;
  }
  return p.gold >= goldCost(g, p, item);
}

function instActs(p: Player, id: "church" | "university", body: Player["order"]["institutions"][number]) {
  const out: string[] = [];
  if (id === "university" && !body.founded && p.gold >= 45) out.push(`<button data-act="influence" data-kind="${id}" data-id="found">Endow a hall</button>`);
  if (!body.founded) return out.join("");
  if (p.gold >= 40) out.push(`<button data-act="influence" data-kind="${id}" data-id="endow" title="40 gold. Health +8, power +4, independence +4, attitude +8, corruption +6.">Endow</button>`);
  if (p.gold >= 30) out.push(`<button data-act="influence" data-kind="${id}" data-id="appoint" title="30 gold. Attitude +16, independence -10, loyalty -6, corruption +12, health -3, legitimacy -2.">Appoint</button>`);
  if (p.gold >= 15) out.push(`<button data-act="influence" data-kind="${id}" data-id="pressure" title="15 gold. Attitude -14, independence -8, loyalty -8, health -6, legitimacy -5, cohesion -3.">${id === "church" ? "Pressure" : "Censor"}</button>`);
  if (p.gold >= 20) out.push(`<button data-act="influence" data-kind="${id}" data-id="privilege" title="20 gold. Independence +12, attitude +10, power +4, legitimacy +1.">Privilege</button>`);
  return out.join("");
}

function attitudeOf(p: Player, o: Player) {
  const mood = Math.round(p.opinion[o.id] ?? 0);
  if (p.warWith.includes(o.id)) return { label: "Hostile", why: "You are at war." };
  if (mood >= 25) return { label: "Friendly", why: `Opinion is ${mood}. Recent deals and open borders help.` };
  if (mood <= -20) return { label: "Angry", why: `Opinion is ${mood}. War, demands, or border friction lowered it.` };
  return { label: "Neutral", why: `Opinion is ${mood}. No war, and no strong friendship yet.` };
}

function diploSheet(g: Game, p: Player) {
  const others = g.players.filter((o) => o.id !== p.id);
  const offers = g.offers.filter((o) => o.toId === p.id);
  const met = others.filter((o) => p.met.includes(o.id));
  const unmet = others.filter((o) => !p.met.includes(o.id));
  const focus = others.find((o) => o.id === ui.diplo) ?? met[0] ?? null;
  const card = (o: Player) => {
    const known = p.met.includes(o.id);
    const att = attitudeOf(p, o);
    return `<div class="panel"><h3>${emblem(o.tribeId || o.civId, CIV_BY[o.civId]?.color ?? tribeOf(o)?.color ?? "#6a5434")} <span style="color:${CIV_BY[o.civId]?.color}">${esc(civName(o))}</span></h3>
      <div class="mini">${known ? `${esc(CIV_BY[o.civId]?.leader ?? "Leader")} · ${att.label}. ${esc(att.why)}` : "Not yet met."}</div>
      <div class="row">${known ? diploActs(g, p, o) : unmetActs(p, o)}</div>
    </div>`;
  };
  const att = focus && p.met.includes(focus.id) ? attitudeOf(p, focus) : null;
  return `<div class="sheethead"><h2>${icon("foreign")} Diplomacy</h2><button data-act="close">Close</button></div>
    ${focus && att ? `<div class="diplolead">${emblem(focus.tribeId || focus.civId, CIV_BY[focus.civId]?.color ?? "#6a5434")}<div><b>${esc(CIV_BY[focus.civId]?.leader ?? civName(focus))}</b><div>${esc(civName(focus))}</div><div class="mini">${att.label}. ${esc(att.why)} Power ${power(g, focus)}.</div><div class="row">${diploActs(g, p, focus)}</div></div></div>` : `<p class="mini">No nation has been met yet.</p>`}
    ${offers.map((o) => `<p>${esc(o.text)} <button data-act="accept" data-id="${o.id}">Accept</button> <button data-act="reject" data-id="${o.id}">Refuse</button></p>`).join("")}
    <div class="grid3">${met.filter((o) => o.id !== focus?.id).map(card).join("")}</div>
    <button data-act="unmet">${ui.unmetOpen ? "Hide unmet" : `Unmet (${unmet.length})`}</button>
    ${ui.unmetOpen ? `<div class="grid3">${unmet.map(card).join("")}</div>` : ""}`;
}

function tradeSheet(g: Game, p: Player) {
  const mine = citiesOf(g, p.id);
  const routes = g.routes.filter((r) => r.ownerId === p.id);
  return `<button class="ghost" data-act="close">Close</button><h2>Trade · ${routes.length}/${tradeSlots(g, p)}</h2>
    ${routes.map((r) => {
      const a = g.cities.find((c) => c.id === r.fromId);
      const b = g.cities.find((c) => c.id === r.toId);
      return `<p>${esc(a?.name ?? "?")} → ${esc(b?.name ?? "?")} · ${r.left}t · gold ${r.baseGold} food ${r.food} prod ${r.prod} <button data-act="cancel-route" data-id="${r.id}">Recall</button></p>`;
    }).join("")}
    ${routes.length < tradeSlots(g, p) ? `<div class="row">${mine.map((c) => g.cities.filter((o) => o.id !== c.id && !g.routes.some((r) => r.ownerId === p.id && ((r.fromId === c.id && r.toId === o.id) || (r.fromId === o.id && r.toId === c.id)))).map((o) => `<button data-act="route" data-from="${c.id}" data-to="${o.id}">${esc(c.name)} to ${esc(o.name)}</button>`).join("")).join("")}</div>` : ""}`;
}

function namesOf(p: Player) {
  return [civName(p), p.stateName, tribeOf(p)?.name, CIV_BY[p.civId]?.name].filter((n): n is string => !!n);
}

function visibleNote(g: Game, p: Player, text: string) {
  if (namesOf(p).some((name) => text.includes(name))) return true;
  if (g.cities.some((c) => c.ownerId === p.id && text.includes(c.name))) return true;
  if (/far-off land|demand|camp|Ruin|Village|Quest|treasury|needs orders|Golden Age|Rebels appear/i.test(text)) return true;
  if (/declare war|make peace/.test(text)) {
    return g.players.some((o) => o.id !== p.id && p.met.includes(o.id) && namesOf(o).some((name) => text.includes(name)));
  }
  return false;
}

function objectiveLine(g: Game, p: Player) {
  const cities = citiesOf(g, p.id);
  const steps = [
    { done: cities.length > 0, text: "Found your capital." },
    { done: !!p.riverGoalPaid || g.turn > 10, text: "Cities next to a river get +1 gold per river tile." },
    { done: (p.ruinsFound ?? 0) >= 3 || g.turn > 10, text: `Explore 3 ruins: +15 gold. ${p.ruinsFound ?? 0} of 3.` },
    { done: (p.met ?? []).length > 0, text: "Explore and meet a neighbor." },
    { done: unitsOf(g, p.id).some((u) => u.kind === "worker") || cities.some((c) => c.queue.some((q) => q.id === "worker")), text: "Build a worker." },
    { done: g.tiles.some((t) => t.ownerId === p.id && !!t.improvement), text: "Improve a tile." },
    { done: cities.length >= 2, text: "Found a second city." },
    { done: cities.length >= 4, text: "Found 4 cities." },
    { done: p.techs.includes("writing"), text: "Research Writing." },
    { done: cities.some((c) => c.buildings.includes("walls")) || Object.values(g.wonders).some((id) => cities.some((c) => c.id === id)), text: "Build walls or a wonder." },
  ];
  let reached = 0;
  for (let i = 0; i < steps.length; i++) {
    if (!steps[i].done) break;
    reached = i + 1;
  }
  const held = Math.max(p.goalStep ?? 0, reached);
  p.goalStep = held;
  if (held < steps.length) return steps[held].text;
  if (!p.research) return "Choose research.";
  const tech = TECH_BY[p.research];
  return tech ? `Research ${tech.name}.` : "Choose research.";
}

function endScreen(g: Game, p: Player) {
  const v = g.victory!;
  const title = v.kind === "defeat" ? "Defeat" : v.kind === "domination" ? "Domination victory" : v.kind === "science" ? "Science victory" : "Score result";
  const ended = g.turn > 300 ? 300 : g.turn;
  return `<div class="endscreen"><h2>${title}</h2><p>${esc(v.text)}</p>
    <p>Turn ${ended}. Cities ${citiesOf(g, p.id).length}. Score ${scoreOf(g, p)}. People ${peopleCount(g, p)}.</p>
    <div class="row"><button data-act="record">Victory progress</button><button data-act="exit-menu">Main menu</button></div></div>`;
}

function recordSheet(g: Game, p: Player) {
  const caps = g.players.filter((o) => o.originalCapitalId);
  const held = caps.filter((o) => g.cities.find((c) => c.id === o.originalCapitalId)?.ownerId === p.id).length;
  const leader = [...g.players].filter((o) => !o.eliminated).sort((a, b) => scoreOf(g, b) - scoreOf(g, a))[0];
  const thesis = p.techs.includes("continuityThesis");
  const engine = g.cities.some((c) => c.ownerId === p.id && c.buildings.includes("continuityEngine"));
  const bar = (n: number, d: number) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, Math.round((n / Math.max(1, d)) * 100)))}%"></i></div>`;
  const known = g.players.filter((o) => o.id === p.id || p.met.includes(o.id));
  const mind = mindOf(p);
  const wonders = Object.keys(g.wonders).filter((id) => g.cities.some((c) => c.id === g.wonders[id] && c.ownerId === p.id)).length;
  return `<button class="ghost" data-act="close">Close</button><h2>Victory progress</h2>
    <p>Domination: hold every original capital. ${held} of ${caps.length} held.</p>${bar(held, caps.length)}
    <p>Science: Continuity Thesis ${thesis ? "1" : "0"} of 1. Continuity Engine ${engine ? "1" : "0"} of 1. Engine needs the modern age.</p>${bar((thesis ? 1 : 0) + (engine ? 1 : 0), 2)}
    <p>Score: turn ${g.turn} of 300. Your score ${scoreOf(g, p)}. Leader ${esc(leader ? civName(leader) : "none")} at ${leader ? scoreOf(g, leader) : 0}.</p>${bar(scoreOf(g, p), Math.max(1, leader ? scoreOf(g, leader) : 1))}
    <p>Harmony: mood ${Math.round(mind.meters.mood)}/90, loyalty ${Math.round(mind.meters.loyalty)}/90, trust ${Math.round(mind.meters.trust)}/90, virtue ${Math.round(mind.meters.virtue)}/90, vitality ${Math.round(mind.meters.vitality)}/90. Wonders held ${wonders}. At peace: ${p.warWith.length ? "no" : "yes"}.</p>${bar(mind.meters.mood + mind.meters.loyalty + mind.meters.trust + mind.meters.virtue + mind.meters.vitality, 450)}
    ${known.map((o) => `<p><b>${esc(civName(o))}</b> · score ${scoreOf(g, o)} · cities ${citiesOf(g, o.id).length} · technologies ${o.techs.length} · army limit ${formatMen(hostOf(g, o).cap)}${o.eliminated ? " · fallen" : ""}</p>`).join("")}
    <h3>Tourism</h3>
    ${g.players.filter((o) => o.id !== p.id).map((o) => {
      const inf = influence(p, o);
      return `<p>${esc(civName(o))}: ${inf.level} (${Math.round(inf.ratio * 100)}% of their culture)</p>`;
    }).join("")}
    <div class="row"><button data-act="saves">Save / load</button></div>`;
}

function saveSheet() {
  const slots = listSlots();
  const auto = autosaveSummary();
  const ask = ui.confirm;
  const row = (n: number, summary: { name: string; turn: number; era: string; savedAt: number } | null) => {
    const asking = ask?.n === n;
    return `<div class="slot">
      <div><b>Slot ${n}</b> · ${summary ? `${esc(summary.name)} · turn ${summary.turn} · ${esc(summary.era)} · ${esc(formatWhen(summary.savedAt))}` : "Empty"}</div>
      <div class="row">
        ${asking && ask.kind === "save" ? `<span class="mini">Overwrite slot ${n}? The save stored there will be replaced.</span><button data-act="save-slot" data-id="${n}">Overwrite</button><button data-act="cancel-confirm">Cancel</button>` : ""}
        ${asking && ask.kind === "delete" ? `<span class="mini">Delete slot ${n}? This removes it from this browser.</span><button data-act="delete-slot" data-id="${n}">Delete</button><button data-act="cancel-confirm">Cancel</button>` : ""}
        ${asking ? "" : `<button data-act="save-slot" data-id="${n}">Save here</button>${summary ? `<button data-act="load-slot" data-id="${n}">Load</button><button data-act="delete-slot" data-id="${n}">Delete</button>` : ""}`}
      </div>
    </div>`;
  };
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Save / load</h2>
    <p>Ten slots, plus an autosave written at the end of every turn. They stay in this browser. Saves from older versions are updated when loaded.</p>
    ${ui.note ? `<p><b>${esc(ui.note)}</b></p>` : ""}
    <div class="slot">
      <div><b>Autosave</b> · ${auto ? `${esc(auto.name)} · turn ${auto.turn} · ${esc(auto.era)} · ${esc(formatWhen(auto.savedAt))}` : "None yet"}</div>
      <div class="row">${auto ? `<button data-act="load-auto">Load autosave</button>` : ""}</div>
    </div>
    ${slots.map((s) => row(s.n, s.summary)).join("")}`;
}

function menuArt() {
  return `<div class="menubg" aria-hidden="true"><div class="sky"></div><div class="sun"></div><div class="ridge far"></div><div class="ridge mid"></div><div class="ridge near"></div><div class="camp"></div></div>`;
}

function titleScreen() {
  if (ui.menu === "loading") {
    const row = ROSTER.find((r) => r.id === ui.civ);
    return `${menuArt()}<div class="loadpanel"><div class="kicker">Loading</div><h2>${esc(row?.name ?? ui.civ)}</h2><p>${esc(row?.home ?? "")}. ${esc(row?.terrain ?? "")}.</p><div class="loadbar"><i style="width:${ui.loadPct}%"></i></div></div>`;
  }
  if (ui.menu === "setup") return setupScreen();
  if (ui.menu === "options") return `${menuArt()}${optionsPanel(false)}`;
  if (ui.menu === "credits") return `${menuArt()}${creditsPanel(false)}`;
  const saved = hasContinue();
  return `${menuArt()}<div class="menuwrap"><div class="menucol">
    <p class="logo">SPOC</p>
    <p class="subtitle">Security, Prosperity, Order, Continuity</p>
    <div class="menubtns">
      ${saved ? `<button data-act="continue">Continue</button>` : ""}
      <button class="primary" data-act="setup">Start Game</button>
      <button data-act="saves">Load</button>
      <button data-act="options">Options</button>
      <button data-act="credits">Credits</button>
    </div>
  </div></div>`;
}

function setupScreen() {
  const tribes = ui.size === "small" ? 20 : ui.size === "large" ? 36 : 30;
  return `${menuArt()}<div class="setup">
    <div class="setuphead">
      <div><b>New game</b><div class="mini">Map ${ui.size}. ${tribes} nations.</div></div>
      <label>Map size<select id="mapsize" data-act="sizepick"><option value="small" ${ui.size === "small" ? "selected" : ""}>Small 112</option><option value="normal" ${ui.size === "normal" ? "selected" : ""}>Normal 144</option><option value="large" ${ui.size === "large" ? "selected" : ""}>Large 176</option></select></label>
      <label>Seed <input id="seed" value="${esc(ui.seed)}" /></label>
      <button data-act="advanced">${ui.advanced ? "Hide advanced" : "Advanced"}</button>
    </div>
    ${ui.advanced ? `<p class="mini">Difficulty follows the selected people. Map type is the standard continents map.</p>` : ""}
    <div class="peoplescroll"><div class="peoplegrid">${ROSTER.map((r) => `<button class="civ ${ui.civ === r.id ? "on" : ""}" data-act="pick" data-id="${r.id}" title="${esc(r.trait)}">${emblem(r.id, tribeOf({ tribeId: r.id, civId: r.id })?.color ?? "#6a5434")}<b>${esc(r.name)}</b><span class="tags"><i>${esc(r.sphere)}</i><i>${esc(r.folk)}</i><i>${esc(r.difficulty)}</i></span><span class="clamp">${esc(r.home)}. ${esc(r.terrain)}. ${esc(r.trait)}</span></button>`).join("")}</div></div>
    <div class="setupfoot"><button data-act="menu">Back</button><button class="end" data-act="begin">Start Game</button></div>
  </div>`;
}

function optionsPanel(inGame: boolean) {
  const tab = ui.optTab;
  const body = tab === "audio"
    ? `<div class="optrow"><span>Master</span><input data-opt="master" type="range" min="0" max="100" value="${Math.round(masterNow() * 100)}"></div>
       <div class="optrow"><span>Music</span><input data-opt="music" type="range" min="0" max="100" value="${Math.round(musicVolume() * 100)}"></div>
       <div class="optrow"><span>Effects</span><input data-opt="effects" type="range" min="0" max="100" value="${Math.round(volumeNow() * 100)}"></div>
       <div class="optrow"><span>Music</span><label class="check"><input data-act="music-toggle" type="checkbox" ${musicEnabled() ? "checked" : ""}> On</label></div>
       <div class="optrow"><span>Voice prompts</span><label class="check"><input data-act="voice-toggle" type="checkbox" ${voiceOn() ? "checked" : ""}> On</label></div>
       <div class="optrow"><span>Voice volume</span><input data-opt="voice" type="range" min="0" max="100" value="${Math.round(voiceVolume() * 100)}"></div>`
    : tab === "video"
      ? `<div class="optrow"><span>Animations</span><select data-act="anim-pick"><option value="normal" ${animPace() === "normal" ? "selected" : ""}>Normal</option><option value="fast" ${animPace() === "fast" ? "selected" : ""}>Fast</option><option value="off" ${animPace() === "off" ? "selected" : ""}>Off</option></select></div>
         <div class="optrow"><span>Grid overlay</span><label class="check"><input data-act="grid" type="checkbox" ${gridVisible() ? "checked" : ""}> On</label></div>
         <div class="optrow"><span>Quick animations</span><label class="check"><input data-act="quick-anim" type="checkbox" ${animPace() !== "normal" ? "checked" : ""}> On</label></div>
         <div class="optrow"><span>Quick combat</span><label class="check"><input data-act="quick-combat" type="checkbox" ${ui.quickCombat ? "checked" : ""}> On</label></div>
         <p class="mini">Quick animations shortens walks and attacks. Off skips them. Quick combat skips the attack animation.</p>`
      : tab === "gameplay"
        ? `<div class="optrow"><span>Auto end turn</span><button data-act="auto-end">${ui.autoEnd ? "On" : "Off"}</button></div>
           <div class="optrow"><span>Opening advisor</span><button data-act="tutorial-toggle">${ui.tutorial ? "On" : "Off"}</button></div>
           <p class="mini">When on, the advisor names the next step for the first 30 turns. Dismiss hides it for this game.</p>`
        : `<p>Left-click selects a unit, city, tile, camp, or ruin. Left-click again cycles stacked units. Right-click a tile moves the selected unit or attacks an enemy on that tile.</p><p>Enter moves to the next unit or city that needs orders. When nothing needs orders, Enter ends the turn. In a panel, Enter confirms the default button.</p><p>On a touch screen, tap to select, then use Move and tap a destination.</p><p>N or Enter selects the next unit. F fortifies. S sleeps. A automates a worker. E sends a scout to explore. B founds a city. G toggles the hex grid. Space skips the selected unit. T opens the tech tree. Esc opens this menu. Drag pans the map. The wheel zooms.</p><p>Hold the pointer still for half a second to open the info pane.</p>`;
  return `<div class="optpanel"><h2>Options</h2>
    <div class="tabs">
      <button data-act="opt-tab" data-id="audio" class="${tab === "audio" ? "on" : ""}">Audio</button>
      <button data-act="opt-tab" data-id="video" class="${tab === "video" ? "on" : ""}">Video</button>
      <button data-act="opt-tab" data-id="gameplay" class="${tab === "gameplay" ? "on" : ""}">Gameplay</button>
      <button data-act="opt-tab" data-id="controls" class="${tab === "controls" ? "on" : ""}">Controls</button>
    </div>
    ${body}
    <div class="setupfoot"><button data-act="${inGame ? "pause" : "menu"}">Back</button></div>
  </div>`;
}

function creditsPanel(inGame: boolean) {
  const tracks = trackCredits();
  if (!tracks.length) void loadTracks();
  const music = tracks.length
    ? tracks.map((t) => `<li><b>${esc(t.title)}</b> (${esc(t.role)}). ${esc(t.composer)}. Performed by ${esc(t.performer)}. Composition: ${esc(t.composition_license)}. Recording: ${esc(t.recording_license)}. <a href="${esc(t.source_url)}">${esc(t.source_url)}</a></li>`).join("")
    : `<li>Loading music credits.</li>`;
  return `<div class="creditpanel"><div class="creditscroll"><h2>Credits</h2>
    <h3>Music</h3><ul>${music}</ul>
    <h3>Fonts</h3>
    <ul>
      <li>Fraunces, Undercase Type. SIL Open Font License. https://fonts.google.com/specimen/Fraunces</li>
      <li>Source Sans 3, Adobe. SIL Open Font License. https://fonts.google.com/specimen/Source+Sans+3</li>
    </ul>
    <h3>Art and sound</h3>
    <ul>
      <li>Map, city, unit, crest, icon, and menu backdrop art: original work for SPOC.</li>
      <li>Interface sounds: original Web Audio tones.</li>
      <li>FluidR3_GM soundfont, Frank Wen. MIT license. Used for the synthesized ancient and medieval renders.</li>
      <li><a href="./music/CREDITS.md">Full music credits</a></li>
    </ul>
  </div><div class="setupfoot creditfoot"><button data-act="${inGame ? "pause" : "menu"}">Back</button></div>`;
}

function pauseMenu() {
  return `<div class="pausebox"><h2>Menu</h2><div class="menubtns">
    <button data-act="close">Resume</button>
    <button data-act="saves">Save</button>
    <button data-act="saves">Load</button>
    <button data-act="options">Options</button>
    <button data-act="credits">Credits</button>
    <button data-act="exit-menu">Exit to Main Menu</button>
  </div></div>`;
}

function advisorTabs() {
  const tabs: [Screen, string][] = [["treasury", "Domestic"], ["trade", "Trade"], ["order", "Military"], ["diplo", "Foreign"], ["creed", "Culture"], ["tech", "Science"], ["faith", "Faith"], ["institutions", "Institutions"], ["people", "People"]];
  return `<div class="tabs">${tabs.map(([id, label]) => `<button data-act="${id}" class="${ui.screen === id ? "on" : ""}">${label}</button>`).join("")}</div>`;
}

function freeLand(g: Game, city: City) {
  return g.tiles.some((t) => !t.ownerId && t.elev !== "mountain" && t.terrain !== "ocean" && t.terrain !== "coast" && t.terrain !== "lake" && Math.abs(t.q - city.q) + Math.abs(t.r - city.r) > 2 && Math.abs(t.q - city.q) + Math.abs(t.r - city.r) < 10);
}

function suggestItem(g: Game, p: Player, city: City): QueueItem | null {
  const can = (item: QueueItem) => !queueReason(g, p, city, item);
  const workers = unitsOf(g, p.id).filter((u) => u.kind === "worker").length;
  const queuedWorker = g.cities.some((c) => c.ownerId === p.id && c.queue.some((q) => q.id === "worker"));
  if (workers === 0 && !queuedWorker && can({ kind: "unit", id: "worker" })) return { kind: "unit", id: "worker" };
  if (city.pop >= 3 && freeLand(g, city) && can({ kind: "unit", id: "settler" })) return { kind: "unit", id: "settler" };
  const early: QueueItem[] = [
    { kind: "bldg", id: "granary" },
    { kind: "bldg", id: "monument" },
    { kind: "bldg", id: "shrine" },
  ];
  const open = early.filter((item) => !city.buildings.includes(item.id) && can(item));
  if (open.length) return open[(city.pop + g.turn + city.name.length) % open.length];
  const warriors = unitsOf(g, p.id).filter((u) => u.kind === "warrior" || u.kind === "spearman").length;
  if (warriors < citiesOf(g, p.id).length + 1 && can({ kind: "unit", id: "warrior" })) return { kind: "unit", id: "warrior" };
  const later: QueueItem[] = [
    { kind: "bldg", id: "library" },
    { kind: "bldg", id: "walls" },
    { kind: "unit", id: "worker" },
    { kind: "unit", id: "warrior" },
  ];
  return later.find(can) ?? null;
}

function campHint(g: Game, p: Player, city: City) {
  const camp = g.camps
    .map((c) => ({ c, d: hexDist(city.q, city.r, c.q, c.r) }))
    .filter((row) => row.d <= 8 && (p.vis[g.tiles.find((t) => t.q === row.c.q && t.r === row.c.r)?.i ?? -1] ?? 0) > 0)
    .sort((a, b) => a.d - b.d)[0];
  if (!camp) return "Warrior: defend the city.";
  const dq = camp.c.q - city.q;
  const dr = camp.c.r - city.r;
  const dir = Math.abs(dq) >= Math.abs(dr) ? (dq > 0 ? "east" : "west") : (dr > 0 ? "south" : "north");
  return `Warrior: defend against the camp ${camp.d} tiles ${dir}.`;
}

function buildTurns(g: Game, p: Player, city: City, item: QueueItem) {
  const cost = itemCost(g, p, item);
  const prod = Math.max(1, cityReport(g, p, city).yields.prod);
  return Math.max(1, Math.ceil((cost - city.prodBox) / prod));
}

function choiceLine(g: Game, p: Player, city: City, item: QueueItem, effect: string) {
  const def = item.kind === "bldg" ? BLDG_BY[item.id] : null;
  const upkeep = def?.maint ? `, costs ${def.maint} gold/turn` : item.kind === "unit" ? `, costs ${UNITS[item.id]?.maint ?? 0} gold/turn` : "";
  return `${nameOf(item)}: ${effect}${upkeep}, ${buildTurns(g, p, city, item)} turns.`;
}

function advisorChoices(g: Game, p: Player, city: City): { item: QueueItem; reason: string }[] {
  const can = (item: QueueItem) => !queueReason(g, p, city, item);
  const pick = (items: QueueItem[]) => items.find(can) ?? null;
  const growth = pick([
    ...(!city.buildings.includes("granary") ? [{ kind: "bldg" as const, id: "granary" }] : []),
    { kind: "unit" as const, id: "worker" },
    { kind: "unit" as const, id: "settler" },
    { kind: "bldg" as const, id: "watermill" },
  ]);
  const military = pick([
    { kind: "unit" as const, id: "warrior" },
    { kind: "unit" as const, id: "spearman" },
    { kind: "unit" as const, id: "archer" },
    ...(!city.buildings.includes("walls") ? [{ kind: "bldg" as const, id: "walls" }] : []),
  ]);
  const gold = pick([
    ...(!city.buildings.includes("market") ? [{ kind: "bldg" as const, id: "market" }] : []),
    ...(!city.buildings.includes("mint") ? [{ kind: "bldg" as const, id: "mint" }] : []),
    { kind: "unit" as const, id: "worker" },
    ...(!city.buildings.includes("monument") ? [{ kind: "bldg" as const, id: "monument" }] : []),
  ]);
  const effect = (item: QueueItem) => {
    if (item.id === "granary") return "+2 food";
    if (item.id === "worker") return "improves tiles, including gold tiles";
    if (item.id === "settler") return "founds another city, costs a citizen";
    if (item.id === "watermill") return "+1 food and +1 production";
    if (item.id === "warrior" || item.id === "spearman" || item.id === "archer") return `strength ${UNITS[item.id]?.str ?? 0}`;
    if (item.id === "walls") return "city defense +100%";
    if (item.id === "market") return "+25% gold and a trade slot";
    if (item.id === "mint") return "+2 gold";
    if (item.id === "monument") return "+2 culture";
    return BLDG_BY[item.id]?.note ?? "available now";
  };
  const rows: { item: QueueItem; reason: string }[] = [];
  for (const item of [growth, military, gold]) {
    if (!item || rows.some((row) => row.item.id === item.id)) continue;
    rows.push({ item, reason: choiceLine(g, p, city, item, effect(item)) });
  }
  const fillers: QueueItem[] = [
    { kind: "bldg", id: "granary" },
    { kind: "unit", id: "warrior" },
    { kind: "unit", id: "worker" },
    { kind: "bldg", id: "monument" },
    { kind: "bldg", id: "shrine" },
    { kind: "unit", id: "settler" },
  ];
  for (const item of fillers) {
    if (rows.length >= 3) break;
    if (!can(item) || rows.some((row) => row.item.id === item.id)) continue;
    rows.push({ item, reason: choiceLine(g, p, city, item, effect(item)) });
  }
  return rows.slice(0, 3);
}

function suggestBuild(g: Game, p: Player, city: City) {
  const pick = advisorChoices(g, p, city)[0]?.item ?? suggestItem(g, p, city);
  return pick ? `Build ${nameOf(pick)}` : "Open the build list";
}

function tutorialLine(g: Game, p: Player) {
  if (!ui.tutorial || ui.tutorHide || g.turn > 30) return "";
  if (!citiesOf(g, p.id).length) return "Found your first city: select the Settler and press B.";
  if (!p.research) return "Choose research: press the next-action button and pick a technology.";
  const idle = citiesOf(g, p.id).find((c) => !c.queue.length);
  if (idle) return `Choose production for ${idle.name}: press the next-action button and pick one of the three builds.`;
  if (!unitsOf(g, p.id).some((u) => u.kind === "worker") && !g.cities.some((c) => c.ownerId === p.id && c.queue.some((q) => q.id === "worker"))) {
    return "Build a Worker: open the city and queue a Worker.";
  }
  const worker = unitsOf(g, p.id).find((u) => u.kind === "worker" && !u.auto);
  if (worker && !g.tiles.some((t) => t.ownerId === p.id && t.improvement)) {
    return "Improve a tile: select the Worker and press A to automate.";
  }
  const site = g.tiles
    .filter((t) => (t.feature === "ruin" || t.feature === "village") && (p.vis[t.i] ?? 0) > 0)
    .sort((a, b) => hexDist(a.q, a.r, citiesOf(g, p.id)[0]?.q ?? 0, citiesOf(g, p.id)[0]?.r ?? 0) - hexDist(b.q, b.r, citiesOf(g, p.id)[0]?.q ?? 0, citiesOf(g, p.id)[0]?.r ?? 0))[0];
  if (site && unitsOf(g, p.id).some((u) => u.kind === "scout")) {
    return site.feature === "ruin"
      ? `Move the Scout to the ruin at ${site.q}, ${site.r}. Press Explore or E.`
      : `Move the Scout to the village at ${site.q}, ${site.r}. Press Explore or E.`;
  }
  if (unitsOf(g, p.id).some((u) => u.kind === "scout")) return "Move the Scout into the fog and look for a ruin or a village. Press Explore or E.";
  if (citiesOf(g, p.id).length < 2) return "Found a second city: build a Settler, then press B on open land.";
  const camp = g.camps.find((c) => (p.vis[g.tiles.find((t) => t.q === c.q && t.r === c.r)?.i ?? -1] ?? 0) > 0);
  if (camp) return `A barbarian camp is at ${camp.q}, ${camp.r}. Move a soldier onto it to clear it.`;
  return "Press the next-action button to move to the next unit or city that needs orders.";
}

function workerDoing(g: Game, u: Unit) {
  if (u.kind !== "worker") return "";
  const tile = g.tiles.find((t) => t.job?.unitId === u.id);
  if (tile?.job) return `${u.auto ? "Automate: " : ""}${tile.job.kind} at ${tile.q}, ${tile.r}. ${tile.job.left} turns left.`;
  if (u.auto) return "Automate: choosing the next improvement or road near a city.";
  return "Idle.";
}

function workerJobLine(g: Game, u: Unit) {
  if (u.kind !== "worker") return "";
  return `<div class="mini">${esc(workerDoing(g, u))}</div>`;
}

function combatHover(g: Game, p: Player) {
  const u = selectedUnit();
  if (!u || u.ownerId !== p.id || !ui.hover) return "";
  const text = previewStrike(g, u, ui.hover.q, ui.hover.r);
  if (!text) return "";
  const foe = g.units.find((o) => o.q === ui.hover!.q && o.r === ui.hover!.r && o.ownerId !== p.id);
  const odds = foe ? Math.round(100 * ((UNITS[u.kind]?.str ?? 1) / Math.max(1, (UNITS[u.kind]?.str ?? 1) + (UNITS[foe.kind]?.str ?? 1)))) : null;
  return `<div>${esc(text)}${odds != null ? ` Win chance about ${odds}%.` : ""}</div>`;
}

function snapshotTurn(g: Game, p: Player) {
  return {
    cities: citiesOf(g, p.id).map((c) => ({ id: c.id, name: c.name, pop: c.pop, buildings: c.buildings.length, queue: c.queue[0]?.id ?? "" })),
    units: unitsOf(g, p.id).length,
  };
}

function noteTurnSummary(g: Game, p: Player, before: ReturnType<typeof snapshotTurn>) {
  const bits: string[] = [];
  for (const city of citiesOf(g, p.id)) {
    const prev = before.cities.find((c) => c.id === city.id);
    if (!prev) bits.push(`${city.name} is founded`);
    else if (city.pop > prev.pop) bits.push(`${city.name} grew to ${city.pop}`);
    if (prev && city.buildings.length > prev.buildings) bits.push(`${city.name} finished a building`);
  }
  const threat = g.units.find((u) => u.ownerId !== p.id && citiesOf(g, p.id).some((c) => Math.max(Math.abs(u.q - c.q), Math.abs(u.r - c.r), Math.abs(u.q + u.r - c.q - c.r)) <= 3));
  if (threat) bits.push("An enemy is near a city");
  if (!bits.length) bits.push("No city grew and nothing finished");
  g.log.push({ turn: g.turn, text: bits.join(". ") + ".", kind: "info", toast: true });
}

function celebrate(g: Game, p: Player, before: ReturnType<typeof snapshotTurn>) {
  const eraNow = eraName(g.turn, p);
  const eraWas = eraName(Math.max(1, g.turn - 1), p);
  if (eraNow !== eraWas) {
    ui.banner = `${eraNow} era begins.`;
    play("bell");
    return;
  }
  for (const city of citiesOf(g, p.id)) {
    const prev = before.cities.find((c) => c.id === city.id);
    if (prev && prev.pop < 5 && city.pop >= 5) {
      ui.banner = `${city.name} reached size 5.`;
      play("bell");
      return;
    }
    if (prev && prev.pop < 10 && city.pop >= 10) {
      ui.banner = `${city.name} reached size 10.`;
      play("bell");
      return;
    }
  }
  const wonder = g.log.find((line) => line.turn >= g.turn - 1 && /completes|completed/.test(line.text) && WONDERS.some((w) => line.text.includes(w.name)));
  if (wonder) {
    ui.banner = wonder.text;
    ui.bannerTurn = g.turn;
    play("bell");
  }
}

function startExplore() {
  const g = ui.g;
  if (!g) return;
  const p = human(g);
  const selected = selectedUnit();
  const scout = selected?.kind === "scout" ? selected : unitsOf(g, p.id).find((u) => u.kind === "scout");
  if (!scout) return;
  ui.sel = scout.id;
  scout.auto = true;
  scout.sleep = false;
  autoExplore(g, p);
  ui.dirty = true;
  maybeAdvance();
}

function toggleAutomate(u: Unit) {
  const g = ui.g;
  if (!g || u.kind !== "worker") return;
  u.auto = !u.auto;
  u.sleep = false;
  if (u.auto) automateWorker(g, human(g), u);
  ui.dirty = true;
}

function orderPrompt(g: Game, p: Player, decision: Decision | null) {
  const lesson = tutorialLine(g, p);
  const selected = ui.sel ? g.units.find((x) => x.id === ui.sel) : null;
  const u = selected && needsOrders(g, selected)
    ? selected
    : decision?.kind === "unit"
      ? g.units.find((x) => x.id === decision.id)
      : null;
  const explore = lesson.includes("Explore or E") ? `<button data-act="explore">Explore</button>` : "";
  if (!u) return lesson ? `<div class="orderprompt solo tutor"><div><b>Advisor</b><p>${esc(lesson)}</p>${explore}<button data-act="tutor-hide">Dismiss</button></div></div>` : "";
  const name = UNITS[u.kind]?.name ?? u.kind;
  const hint = lesson || (u.kind === "worker"
    ? "Left-click selects. Right-click a tile moves the selected unit. Press A to automate."
    : u.kind === "settler"
      ? "Left-click selects. Right-click a tile moves the selected unit. Found a city on open land."
      : u.kind === "scout"
        ? "Left-click selects. Right-click a tile moves the selected unit. Press E to explore."
        : "Left-click selects. Right-click a tile moves or attacks with the selected unit. Press F to fortify.");
  return `<div class="orderprompt ${lesson ? "tutor" : ""}"><img src="${unitArtUrl(artCulture(p), u.kind)}" alt=""><div><b>${lesson ? "Advisor" : esc(name)}</b><p>${esc(hint)}</p><p class="mini">S sleeps. Space skips this unit. Enter selects the next unit.</p>${explore}${lesson ? `<button data-act="tutor-hide">Dismiss</button>` : ""}</div></div>`;
}

function nameOf(q: QueueItem) {
  if (q.kind === "unit") return UNITS[q.id]?.name ?? q.id;
  return BLDG_BY[q.id]?.name ?? q.id;
}

function onClick(ev: Event, canvas: HTMLCanvasElement) {
  if ((ev.target as HTMLElement).closest(".locked")) return;
  const t = (ev.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
  if (t && ui.g && !t.closest("#title")) {
    play("click");
    t.classList.remove("pop");
    void t.offsetWidth;
    t.classList.add("pop");
    cancelVoice();
    act(t.dataset.act || "", t);
    ui.dirty = true;
    return;
  }
  if (t && (!ui.g || ui.screen === "pause" || ui.screen === "options" || ui.screen === "credits" || t.closest("#title"))) {
    titleAct(t);
    ui.dirty = true;
    return;
  }
  const mini = (ev.target as HTMLElement).closest("#minimap") as HTMLCanvasElement | null;
  if (mini && ui.g) {
    const me = ev as MouseEvent;
    miniJump(ui.cam, mini, me.clientX, me.clientY);
    ui.dirty = true;
    return;
  }
  if (!ui.g || ev.target !== canvas) return;
  const r = canvas.getBoundingClientRect();
  const me = ev as MouseEvent;
  if (ui.panned) {
    ui.panned = false;
    return;
  }
  const tile = tileAtScreen(ui.g, ui.cam, canvas.clientWidth, canvas.clientHeight, me.clientX - r.left, me.clientY - r.top);
  if (!tile) return;
  if (ui.moveArm && selectedUnit()) moveSelected(tile);
  else selectTile(tile);
  ui.dirty = true;
}

function titleAct(t: HTMLElement) {
  const id = t.dataset.id || "";
  const actName = t.dataset.act || "";
  unlockMusic();
  if (actName === "pick") {
    const seedEl = document.getElementById("seed") as HTMLInputElement | null;
    if (seedEl) ui.seed = seedEl.value;
    ui.civ = id;
  }
  if (actName === "size") ui.size = (id as "small" | "normal" | "large") || "normal";
  if (actName === "setup") { ui.menu = "setup"; playMenuMusic(); }
  if (actName === "menu") { ui.menu = "main"; ui.screen = "none"; playMenuMusic(); }
  if (actName === "options") { if (ui.g) ui.screen = "options"; else ui.menu = "options"; }
  if (actName === "credits") { if (ui.g) ui.screen = "credits"; else ui.menu = "credits"; }
  if (actName === "pause") ui.screen = "pause";
  if (actName === "opt-tab") ui.optTab = (id as UI["optTab"]) || "audio";
  if (actName === "advanced") ui.advanced = !ui.advanced;
  if (actName === "music-toggle") setMusicOn(!musicEnabled());
  if (actName === "voice-toggle") setVoiceOn(!voiceOn());
  if (actName === "anim-set") setAnim((id as "normal" | "fast" | "off") || "normal");
  if (actName === "auto-end") ui.autoEnd = !ui.autoEnd;
  if (actName === "grid") setGrid(!gridVisible());
  if (actName === "close") {
    if (ui.screen === "creed" && ui.g) ui.policyHold = policyKey(human(ui.g));
    ui.screen = "none";
    ui.menu = ui.g ? ui.menu : "main";
  }
  if (actName === "exit-menu") {
    ui.g = null;
    ui.screen = "none";
    ui.menu = "main";
    playMenuMusic();
  }
  if (actName === "begin") {
    const seed = (document.getElementById("seed") as HTMLInputElement | null)?.value || ui.seed;
    ui.seed = seed;
    ui.menu = "loading";
    ui.loadPct = 18;
    ui.dirty = true;
      window.setTimeout(() => {
      ui.loadPct = 64;
      ui.dirty = true;
      window.setTimeout(() => {
        try {
          start(newGame(seed, ui.civ, ui.size));
        } catch (err) {
          ui.menu = "setup";
          reportError(err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err));
        }
      }, 280);
    }, 220);
  }
  if (actName === "continue") loadGame(readAutosave(), "No autosave is stored in this browser.");
  if (actName === "saves" || actName === "save-slot" || actName === "load-slot" || actName === "load-auto" || actName === "delete-slot" || actName === "cancel-confirm") {
    if (!ui.g) ui.menu = "load";
    else ui.screen = "saves";
    archiveAct(actName, t);
  }
}

let frameT0 = 0;
let firstFrameMs = 0;

function start(g: Game) {
  frameT0 = performance.now();
  firstFrameMs = 0;
  resetGroundPerf();
  ui.g = g;
  ui.screen = "none";
  ui.skip = [];
  ui.ack = "";
  ui.contact = "";
  ui.contactKey = "";
  const u = g.units.find((x) => x.ownerId === g.humanId && x.kind === "settler");
  if (u) centerOn(ui.cam, u.q, u.r);
  ui.menu = "main";
  ui.unlocks = [];
  ui.unlockPrimed = false;
  ui.hudTip = "";
  ui.tipReady = false;
  ui.tipKey = "";
  ui.tip = null;
  ui.hover = null;
  const title = document.querySelector("#title") as HTMLElement | null;
  if (title) {
    title.innerHTML = "";
    title.style.display = "none";
  }
  ui.dirty = true;
  playGameMusic(g.turn);
  maybeAdvance();
}

function selectTile(tile: Tile) {
  const g = ui.g!;
  const p = human(g);
  ui.moveArm = false;
  const stack = g.units.filter((x) => x.q === tile.q && x.r === tile.r && (x.ownerId === p.id || (p.vis[tile.i] ?? 0) >= 2));
  if (stack.length) {
    const at = stack.findIndex((x) => x.id === ui.sel);
    ui.sel = stack[(at + 1) % stack.length].id;
    ui.city = null;
    ui.inspect = null;
    return;
  }
  const city = g.cities.find((c) => c.q === tile.q && c.r === tile.r);
  if (city && (p.vis[tile.i] ?? 0) >= 1) {
    if (ui.city === city.id && city.ownerId === p.id) ui.screen = "city";
    ui.city = city.id;
    ui.sel = null;
    ui.inspect = null;
    return;
  }
  ui.sel = null;
  ui.city = null;
  ui.inspect = { q: tile.q, r: tile.r };
}

function moveSelected(tile: Tile) {
  const g = ui.g!;
  const p = human(g);
  const u = selectedUnit();
  const stack = g.units.filter((x) => x.q === tile.q && x.r === tile.r && x.ownerId === p.id);
  ui.moveArm = false;
  if (!u || u.ownerId !== p.id) return;
  if (u && u.ownerId === p.id && u.moves > 0 && !(stack[0] && stack[0].id === u.id && stack.length === 1)) {
    const foreign = g.units.find((o) => o.q === tile.q && o.r === tile.r && o.ownerId !== p.id) || g.cities.find((c) => c.q === tile.q && c.r === tile.r && c.ownerId !== p.id);
    if (foreign && isMil(u) && !p.warWith.includes(foreign.ownerId) && foreign.ownerId !== "barb") {
      ui.war = { ownerId: foreign.ownerId, q: tile.q, r: tile.r };
      return;
    }
    ripple(tile.q, tile.r);
    play("click");
    const before = { q: u.q, r: u.r };
    const path = previewPath(g, u, tile.q, tile.r).map((step) => ({ q: step.q, r: step.r }));
    const standing = g.units.map((unit) => ({ id: unit.id, kind: unit.kind, ownerId: unit.ownerId, q: unit.q, r: unit.r }));
    const msg = orderUnit(g, u.id, tile.q, tile.r);
    for (const unit of standing) {
      if (g.units.some((live) => live.id === unit.id)) continue;
      const owner = g.players.find((pl) => pl.id === unit.ownerId);
      ghost({ kind: unit.kind, culture: artCulture(owner), color: owner ? (tribeOf(owner)?.color ?? "#ccc") : "#6b5344", q: unit.q, r: unit.r, t0: performance.now() });
    }
    if (u.q !== before.q || u.r !== before.r) {
      const walked = path.length ? [before, ...path] : [before, { q: u.q, r: u.r }];
      slide(u.id, walked);
      burst(u.q, u.r);
      play("move");
    }
    if (msg && (msg.startsWith("Attack") || msg.includes("damage") || msg === "Struck." || msg === "Shot fired.")) {
      if (!ui.quickCombat) {
        lunge(u.id, tile.q, tile.r);
        flash(tile.q, tile.r);
      }
      play("clash");
    }
    if (msg && msg !== "Moved." && msg !== "On the way." && msg !== "Struck." && msg !== "Shot fired.") toast(g, msg);
    maybeAdvance();
    const city = g.cities.find((c) => c.q === tile.q && c.r === tile.r && c.ownerId === p.id);
    if (city) ui.city = city.id;
  }
}

function act(name: string, t: HTMLElement) {
  const g = ui.g!;
  const p = human(g);
  const id = t.dataset.id || "";
  if (name === "close") {
    if (ui.screen === "regime" && p.regime) p.regime.notice = "";
    if (ui.screen === "creed") ui.policyHold = policyKey(p);
    ui.screen = "none";
    ui.confirm = null;
  } else if (name === "end") end();
  else if (name === "banner-close") { ui.banner = "closed"; ui.dirty = true; }
  else if (name === "saves" || name === "save-slot" || name === "load-slot" || name === "load-auto" || name === "delete-slot" || name === "cancel-confirm") archiveAct(name, t);
  else if (name === "defer") {
    if (id === "policy") ui.policyHold = policyKey(p);
    ui.skip.push(id === "faction" ? `faction:${[...p.order.factions].sort((a, b) => a.mood - b.mood)[0]?.id ?? "nobles"}` : id);
    ui.screen = "none";
    maybeAdvance();
  }
  else if (name === "ack-crisis") { ui.ack = p.order.crisis?.text ?? "heard"; ui.screen = "none"; maybeAdvance(); }
  else if (name === "idle-city") { ui.skip.push(`city:${id}`); ui.screen = "none"; maybeAdvance(); }
  else if (name === "charter") { toast(g, chooseCharter(g, p, id, (t.dataset.kind as "equal") || "autonomy")); maybeAdvance(); }
  else if (name === "rename") { toast(g, chooseName(g, p, id, (t.dataset.kind as "keep") || "keep")); maybeAdvance(); }
  else if (name === "craft") { const o = playerBy(g, id); if (o) toast(g, craftOp(g, p, o, t.dataset.kind || "")); }
  else if (name === "defend") toast(g, defend(g, p, id, t.dataset.kind || ""));
  else if (name === "tech" || name === "order" || name === "creed" || name === "ledger" || name === "record" || name === "diplo" || name === "trade" || name === "faith" || name === "institutions" || name === "regime" || name === "saves" || name === "join" || name === "treasury" || name === "people" || name === "log") {
    ui.screen = name as Screen;
  }
  else if (name === "log-filter") ui.logFilter = id === "mine" || id === "war" ? id : "all";
  else if (name === "volume") { cycleVolume(); }
  else if (name === "anim") { cycleAnim(); }
  else if (name === "grid") { setGrid(!gridVisible()); }
  else if (name === "yields") { ui.yieldsOn = !ui.yieldsOn; }
  else if (name === "borders") { /* borders stay painted on the map */ }
  else if (name === "pause") ui.screen = "pause";
  else if (name === "options") ui.screen = "options";
  else if (name === "credits") ui.screen = "credits";
  else if (name === "dismiss-note") {
    if (id && !ui.dismissed.includes(id)) ui.dismissed.push(id);
  }
  else if (name === "opt-tab" || name === "music-toggle" || name === "anim-set" || name === "auto-end" || name === "exit-menu") titleAct(t);
  else if (name === "taxrate") { toast(g, setNationTax(p, Number(id))); refreshChip(g, p); }
  else if (name === "lever") toast(g, lever(p, (t.dataset.kind as InstId) || "church", (id as Lever) || "fund"));
  else if (name === "auto") toast(g, toggleAuto(p, (id as InstId) || "church"));
  else if (name === "proclaim") toast(g, proclaim(g, p, id));
  else if (name === "side") toast(g, chooseSide(g, p, id === "rebels" ? "rebels" : "old"));
  else if (name === "stateless" && (id === "agitate" || id === "sabotage")) toast(g, statelessExtra(g, p, id));
  else if (name === "stateless") toast(g, statelessAct(g, p, id, ui.city || ""));
  else if (name === "tenure") toast(g, setTenure(g, p, ui.city || p.capitalId || "", (id as "free") || "free"));
  else if (name === "status-up") toast(g, setStatus(p, id, 1));
  else if (name === "status-down") toast(g, setStatus(p, id, -1));
  else if (name === "stance") {
    const first = Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0];
    toast(g, first ? setDiaspora(p, first, id as "loyal") : "No subject community.");
  }
  else if (name === "policy-card") {
    const first = Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || p.tribeId;
    const text = crushPolicy(g, p, first, id === "erase" ? "erase" : "enslave", false);
    ui.note = text;
    toast(g, text);
  }
  else if (name === "policy-confirm") {
    const first = Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || "";
    if (first) toast(g, crushPolicy(g, p, first, id === "erase" ? "erase" : "enslave", true));
  }
  else if (name === "exile") toast(g, spawnExile(g, p));
  else if (name === "watch") {
    const body = mindOf(p).bodies.find((b) => b.id === "watch");
    if (!body) return;
    if (p.gold < 20) toast(g, "The watch costs 20 gold.");
    else {
      p.gold -= 20;
      body.loyalty = Math.min(100, body.loyalty + 3);
      toast(g, body.loyalty > 70 && body.independence < 25 ? "Watch funded: -20 gold, watch loyalty +3." : "Watch funded: -20 gold, watch loyalty +3.");
    }
  }
  else if (name === "union") { const o = playerBy(g, id); if (o) toast(g, peacefulUnion(g, p, o)); }
  else if (name === "vassal") { const o = playerBy(g, id); if (o) toast(g, offerVassal(g, p, o)); }
  else if (name === "marriage") { const o = playerBy(g, id); if (o) toast(g, offerMarriage(g, p, o)); }
  else if (name === "war-no") ui.war = null;
  else if (name === "war-yes" && ui.war) {
    const foe = playerBy(g, ui.war.ownerId);
    const tile = g.tiles.find((t) => t.q === ui.war!.q && t.r === ui.war!.r);
    const u = selectedUnit();
    if (foe) toast(g, declareWar(g, p, foe));
    ui.war = null;
    if (u && tile && ui.war === null && tile) {
      const msg = orderUnit(g, u.id, tile.q, tile.r);
      if (msg) toast(g, msg);
      flash(tile.q, tile.r);
    }
  }
  else if (name === "city") ui.screen = "city";
  else if (name === "found" && selectedUnit()) { foundNow(g, selectedUnit()!); maybeAdvance(); }
  else if (name === "voice-toggle") setVoiceOn(!voiceOn());
  else if (name === "promo" && selectedUnit()) {
    toast(g, promoteUnit(g, selectedUnit()!, id));
  }
  else if (name === "upgrade" && selectedUnit()) {
    toast(g, upgradeUnit(g, selectedUnit()!));
    maybeAdvance();
  }
  else if (name === "move" && selectedUnit()) ui.moveArm = true;
  else if (name === "fortify" && selectedUnit()) { doFortify(selectedUnit()!); maybeAdvance(); }
  else if (name === "sleep" && selectedUnit()) { doSleep(selectedUnit()!); maybeAdvance(); }
  else if (name === "skip" && selectedUnit()) { doSkip(selectedUnit()!); maybeAdvance(); }
  else if (name === "wake" && selectedUnit()) doWake(selectedUnit()!);
  else if (name === "disband" && selectedUnit()) disband(g, selectedUnit()!);
  else if (name === "raid" && selectedUnit()) toast(g, doRaid(g, selectedUnit()!));
  else if (name === "pillage" && selectedUnit()) toast(g, doPillage(g, selectedUnit()!));
  else if (name === "embark" && selectedUnit()) toast(g, doEmbark(g, selectedUnit()!));
  else if (name === "job" && selectedUnit()) { toast(g, startJob(g, selectedUnit()!, id)); refreshChip(g, p); }
  else if (name === "vice") toast(g, setVice(g, p, id as Player["order"]["vice"]));
  else if (name === "muster") toast(g, setMuster(g, p, id as Player["order"]["muster"]));
  else if (name === "favor") toast(g, buyFavor(g, p, id as "nobles"));
  else if (name === "writ") toast(g, restoreTheWrit(g, p));
  else if (name === "proclaim") toast(g, proclaimLaws(p));
  else if (name === "influence") toast(g, influenceInstitution(p, (t.dataset.kind as "church") || "church", id));
  else if (name === "faith-step") toast(g, takeFaithStep(g, p, id));
  else if (name === "prop-folk") toast(g, propFolk(g, p));
  else if (name === "church-push") toast(g, pushChurch(g, p, (id as "donate") || "donate"));
  else if (name === "reform") toast(g, resolveReformation(g, p, (id as "reform") || "compromise"));
  else if (name === "indic-reform") toast(g, resolveIndicReform(g, p, id === "jain" ? "jain" : "buddhist"));
  else if (name === "rite") toast(g, patronizeSecondRite(p));
  else if (name === "hierarchy") toast(g, easeHierarchy(p, id === "ease" ? "ease" : "tighten"));
  else if (name === "heir") toast(g, nameHeir(p));
  else if (name === "tribute") toast(g, paySteppe(p));
  else if (name === "serf") toast(g, setSerfdom(p, id === "on"));
  else if (name === "policy") {
    toast(g, adoptPolicy(g, p, id));
    refreshChip(g, p);
    ui.policyHold = "";
  }
  else if (name === "research") {
    const path = techPath(p, id).filter((tid) => !p.techs.includes(tid));
    const next = path.find((tid) => availableTechs(p).some((t) => t.id === tid)) ?? path[0];
    ui.techGoal = id;
    if (next) { toast(g, setResearch(g, p, next)); play("research"); }
    if (p.research) ui.screen = "none";
  }
  else if (name === "unmet") ui.unmetOpen = !ui.unmetOpen;
  else if (name === "quick-combat") { ui.quickCombat = !ui.quickCombat; try { localStorage.setItem("spoc-quick", ui.quickCombat ? "1" : "0"); } catch { /* ignore */ } }
  else if (name === "exit-menu") { ui.g = null; ui.screen = "none"; ui.menu = "main"; playMenuMusic(); }
  else if (name === "ruin") { chooseRuin(g, p, id === "c" ? "c" : id === "b" ? "b" : "a"); ui.dirty = true; }
  else if (name === "herd") { chooseHerd(g, p, id === "hunt"); ui.dirty = true; }
  else if (name === "automate" && selectedUnit()?.kind === "worker") toggleAutomate(selectedUnit()!);
  else if (name === "tutor-hide") { ui.tutorHide = true; ui.dirty = true; }
  else if (name === "quick-anim") { setAnim(animPace() === "normal" ? "fast" : "normal"); }
  else if (name === "tutorial-toggle") {
    ui.tutorHide = false;
    ui.tutorial = !ui.tutorial;
    try { localStorage.setItem("spoc-tutorial", ui.tutorial ? "1" : "0"); } catch { /* ignore */ }
  }
  else if (name === "contact-open") {
    ackContactKey(g, id);
    const row = (g.contacts ?? []).find((c) => c.key === id);
    const other = row ? (row.a === p.id ? row.b : row.a) : (t.dataset.nation || "");
    if (other) ui.diplo = other;
    ui.screen = "diplo";
  }
  else if (name === "contact-dismiss") {
    ackContactKey(g, id);
  }
  else if (name === "contact-more") {
    ui.screen = "diplo";
  }
  else if (name === "notes-more") {
    ui.screen = "log";
  }
  else if (name === "contact-more-dismiss") {
    for (const row of pendingContacts(g, p)) ackContactKey(g, row.key);
  }
  else if (name === "explore") startExplore();
  else if (name === "auto-explore" && selectedUnit()) {
    const u = selectedUnit()!;
    if (u.kind !== "scout") return;
    if (u.auto) {
      u.auto = false;
      u.sleep = false;
    } else startExplore();
  }
  else if (name === "suggest") {
    const city = g.cities.find((c) => c.id === id);
    if (city) {
      const kind = (t.dataset.kind as QueueItem["kind"]) || "unit";
      const itemId = t.dataset.item;
      const pick = itemId ? { kind, id: itemId } : advisorChoices(g, p, city)[0]?.item ?? suggestItem(g, p, city);
      if (pick) {
        toast(g, enqueue(g, p, city, pick));
        if (city.queue.length) {
          ui.screen = "none";
          maybeAdvance();
        }
      }
    }
  }
  else if (name === "note") {
    const text = id.slice(id.indexOf(":") + 1);
    const city = g.cities.find((c) => text.includes(c.name));
    const camp = g.camps.find((c) => text.toLowerCase().includes("camp") && (p.vis[g.tiles.find((t) => t.q === c.q && t.r === c.r)?.i ?? -1] ?? 0) > 0);
    const unit = g.units.find((u) => u.ownerId === p.id && text.includes(UNITS[u.kind]?.name ?? u.kind));
    if (city) { ui.city = city.id; ui.sel = null; centerOn(ui.cam, city.q, city.r); }
    else if (unit) { ui.sel = unit.id; ui.city = null; centerOn(ui.cam, unit.q, unit.r); }
    else if (camp) centerOn(ui.cam, camp.q, camp.r);
    ui.screen = "none";
  }
  else if (name === "tax") { toast(g, setTax(g, p, id as Player["tax"])); refreshChip(g, p); }
  else if (name === "stance") { toast(g, setStance(g, p, id as Player["stance"])); refreshChip(g, p); }
  else if (name === "borrow") toast(g, borrow(g, p));
  else if (name === "repay") toast(g, repay(g, p));
  else if (name === "war") {
    const o = playerBy(g, id);
    if (o) ui.war = { ownerId: o.id, q: -1, r: -1 };
  } else if (name === "peace") {
    const o = playerBy(g, id);
    if (o) makePeace(g, p, o);
  } else if (name === "borders") {
    const o = playerBy(g, id);
    if (o) toast(g, proposeDeal(g, p, o, { goldGive: 0, goldAsk: 0, luxGive: null, luxGet: null, peace: false, borders: true }));
  } else if (name === "deal") {
    const o = playerBy(g, id);
    if (!o) return;
    const lux = Object.entries(luxuryCopies(g, p)).find(([, n]) => n > 1)?.[0] ?? null;
    toast(g, proposeDeal(g, p, o, { goldGive: 20, goldAsk: 0, luxGive: lux, luxGet: null, peace: p.warWith.includes(o.id), borders: false }));
  } else if (name === "accept") toast(g, acceptOffer(g, id));
  else if (name === "reject") rejectOffer(g, id);
  else if (name === "enqueue" || name === "buy") {
    const city = g.cities.find((c) => c.id === ui.city);
    if (!city) return;
    const item: QueueItem = { kind: (t.dataset.kind as QueueItem["kind"]) || "unit", id };
    toast(g, name === "buy" ? buyItem(g, p, city, item) : enqueue(g, p, city, item));
    refreshChip(g, p);
    play("build");
    if (city.queue.length) { ui.screen = "none"; maybeAdvance(); }
  } else if (name === "dequeue") {
    const city = g.cities.find((c) => c.id === ui.city);
    if (city) dequeue(city, Number(id));
  } else if (name === "route") {
    toast(g, establishRoute(g, p, t.dataset.from || "", t.dataset.to || "", "food"));
  } else if (name === "cancel-route") cancelRoute(g, p, id);
  else if (name === "focus") {
    const city = g.cities.find((c) => c.id === ui.city);
    if (city) {
      city.focus = id as typeof city.focus;
      refreshChip(g, p);
    }
  }
}

function loadGame(g: Game | null, missing: string) {
  if (!g) {
    ui.note = missing;
    ui.screen = "saves";
    return;
  }
  boot(g);
  g.fx = [];
  for (const p of g.players) recomputeVision(g, p);
  start(g);
  ui.screen = "none";
  ui.confirm = null;
  ui.note = "";
}

function archiveAct(name: string, t: HTMLElement) {
  const n = Number(t.dataset.id || 0);
  if (name === "close") {
    ui.screen = "none";
    ui.confirm = null;
    return;
  }
  if (name === "cancel-confirm") {
    ui.confirm = null;
    return;
  }
  if (name === "saves") {
    ui.screen = "saves";
    ui.confirm = null;
    return;
  }
  if (name === "load-auto") {
    loadGame(readAutosave(), "No autosave is stored in this browser.");
    return;
  }
  if (name === "load-slot") {
    loadGame(readSlot(n), `Slot ${n} is empty or could not be read. It was left in place.`);
    return;
  }
  if (name === "save-slot") {
    if (!ui.g) {
      ui.note = "Start or load a game before saving into a slot.";
      ui.screen = "saves";
      return;
    }
    if (slotOccupied(n) && !(ui.confirm?.kind === "save" && ui.confirm.n === n)) {
      ui.confirm = { n, kind: "save" };
      ui.screen = "saves";
      return;
    }
    const err = writeSlot(ui.g, n);
    ui.note = err ?? `Slot ${n} now holds this game.`;
    ui.confirm = null;
    ui.screen = "saves";
    return;
  }
  if (name === "delete-slot") {
    if (!slotOccupied(n)) return;
    if (!(ui.confirm?.kind === "delete" && ui.confirm.n === n)) {
      ui.confirm = { n, kind: "delete" };
      ui.screen = "saves";
      return;
    }
    deleteSlot(n);
    ui.note = `Slot ${n} is empty.`;
    ui.confirm = null;
  }
}

function foundNow(g: Game, unit: Unit) {
  const q = unit.q;
  const r = unit.r;
  const text = foundCity(g, unit);
  const city = g.cities.find((c) => c.q === q && c.r === r);
  if (city) {
    const owner = g.players.find((p) => p.id === city.ownerId);
    beginSettle(city.q, city.r, city.name, (owner && tribeOf(owner)?.color) || "#b08a3e", city.pop);
    speakPrompt("A new city has been founded.");
    ui.city = city.id;
  }
  toast(g, text);
  refreshChip(g, human(g));
}

function toast(g: Game, text: string) {
  if (!text || text === "Done." || text === "Moved." || text === "Queued.") return;
  note(g, text, "info", true);
  const bad = /cannot|costs|No |not |failed|short/i.test(text);
  if (bad) play("error");
  ui.dirty = true;
}

function end() {
  const g = ui.g;
  if (!g || g.victory) return;
  if (g.herdPick) {
    ui.dirty = true;
    return;
  }
  const p = human(g);
  const waiting = nextDecision(g, p, guideSkip());
  if (waiting?.kind === "research") {
    ui.screen = "tech";
    ui.dirty = true;
    return;
  }
  if (waiting) {
    if (waiting.kind === "unit") {
      const list = unitsOf(g, p.id).filter((u) => needsOrders(g, u)).sort((a, b) => a.id.localeCompare(b.id));
      const current = list.findIndex((u) => u.id === ui.sel);
      if (current >= 0 && list.length === 1) {
        doSkip(list[0]);
        const next = nextDecision(g, p, guideSkip());
        if (next) focusDecision(next);
        return;
      }
      const pick = current >= 0 ? list[(current + 1) % list.length] : list[0];
      if (pick) focusDecision({ ...waiting, id: pick.id });
      return;
    }
    focusDecision(waiting);
    return;
  }
  ui.banner = "";
  g.fx = [];
  play("turn");
  speakPrompt("Your turn is over.");
  const before = snapshotTurn(g, p);
  endHumanTurn(g);
  noteTurnSummary(g, p, before);
  celebrate(g, p, before);
  if (ui.techGoal && p.techs.includes(ui.techGoal)) ui.techGoal = null;
  else if (ui.techGoal && !p.research) {
    const next = techPath(p, ui.techGoal).find((tid) => availableTechs(p).some((t) => t.id === tid));
    if (next) setResearch(g, p, next);
  }
  playGameMusic(g.turn);
  ui.seen = 0;
  ui.skip = [];
  ui.ack = "";
  const err = writeAutosave(g);
  if (err) g.log.push({ turn: g.turn, text: err, kind: "bad", toast: false });
  refreshChip(g, human(g));
  const next = nextDecision(g, human(g), guideSkip());
  if (next) focusDecision(next);
}

function focusDecision(d: Decision) {
  const g = ui.g;
  if (!g) return;
  if (d.kind === "unit") {
    const u = g.units.find((x) => x.id === d.id);
    ui.sel = d.id;
    ui.city = null;
    ui.screen = "none";
    if (u) centerOn(ui.cam, u.q, u.r);
  } else if (d.kind === "research") ui.screen = "none";
  else if (d.kind === "city") {
    const c = g.cities.find((x) => x.id === d.id);
    ui.city = d.id;
    ui.sel = null;
    ui.screen = "city";
    if (c) centerOn(ui.cam, c.q, c.r);
  } else if (d.kind === "join") ui.screen = "join";
  else if (d.kind === "faction" || d.kind === "crisis") ui.screen = "order";
  else if (d.kind === "institution") ui.screen = "institutions";
  else if (d.kind === "policy") ui.screen = "creed";
  else if (d.kind === "faith") ui.screen = "faith";
  else if (d.kind === "regime") ui.screen = "regime";
  else if (d.kind === "event") {
    ui.screen = "none";
    const ruin = document.querySelector(".ruinask, .warask") as HTMLElement | null;
    ruin?.scrollIntoView({ block: "nearest" });
  } else if (d.kind === "promo") {
    const u = g.units.find((x) => x.id === d.id);
    ui.sel = d.id;
    ui.city = null;
    ui.screen = "none";
    if (u) centerOn(ui.cam, u.q, u.r);
  }
}

function maybeAdvance() {
  const g = ui.g;
  if (!g) return;
  const d = nextDecision(g, human(g), guideSkip());
  if (!d) {
    if (ui.autoEnd && ui.screen === "none") end();
    return;
  }
  const sel = selectedUnit();
  if (d.kind === "unit" && sel && needsOrders(g, sel)) return;
  focusDecision(d);
}

function cycle() {
  const g = ui.g;
  if (!g) return;
  const list = unitsOf(g, human(g).id).filter((u) => needsOrders(g, u));
  if (!list.length) return;
  const i = Math.max(0, list.findIndex((u) => u.id === ui.sel));
  const n = list[(i + 1) % list.length];
  ui.sel = n.id;
  centerOn(ui.cam, n.q, n.r);
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

void previewPath;
void playerBy;
void RESOURCES;

(window as unknown as { __spoc: unknown }).__spoc = {
  begin(civ: string, seed: string, size?: "small" | "normal" | "large") {
    ui.tutorHide = false;
    start(newGame(seed || "shot", civ || "franks", size || "small"));
  },
  renderPerf() {
    return { firstFrameMs, ...groundPerf() };
  },
  game() {
    return ui.g;
  },
  warmArt() {
    const looks = ["med", "north", "steppe", "east", "africa", "americas"] as const;
    const eras = ["tribal", "ancient", "medieval", "renaissance", "industrial"];
    for (const look of looks) {
      for (const era of eras) {
        for (const pop of [2, 5, 10, 16]) {
          citySprite(look, era, pop, "#c4a36a", pop > 8, ["walls", "temple"], false);
        }
      }
    }
    for (const kind of ["forest", "conifer", "palm", "hill", "mountain"] as const) {
      for (let v = 0; v < 6; v++) treeSprite(kind, v);
    }
    for (const kind of ["fort", "castle", "starfort"]) fortSprite(kind, "#c4a36a");
    for (const kind of ["settler", "worker", "scout", "warrior", "spearman", "archer", "horseman", "swordsman", "catapult", "galley", "knight"]) {
      unitSprite(kind, "#1d4e89", 0, "idle", "ancient");
      unitSprite(kind, "#1d4e89", 0, "idle", "medieval");
    }
    return atlasEntries().map((e) => ({ key: e.key, png: e.canvas.toDataURL("image/png") }));
  },
  open(screen: Screen) {
    ui.screen = screen;
    ui.dirty = true;
  },
  actHuman() {
    const g = ui.g;
    if (!g) return { error: "no game" };
    if (g.victory) return { turn: g.turn, victory: g.victory };
    const p = human(g);
    if (p.regime?.notice) p.regime.notice = "";
    for (const join of [...(g.pending ?? [])]) {
      if (g.cities.find((c) => c.id === join.cityId)?.ownerId === p.id) {
        chooseCharter(g, p, join.id, "autonomy");
        chooseName(g, p, join.id, "keep");
      }
    }
    if (g.ruinPick) chooseRuin(g, p, "a");
    if (g.herdPick) chooseHerd(g, p, false);
    for (const offer of [...g.offers]) if (offer.toId === p.id && /demand/.test(offer.text)) acceptOffer(g, offer.id);
    if (!p.research) {
      const tech = availableTechs(p)[0];
      if (tech) setResearch(g, p, tech.id);
    }
    for (const city of citiesOf(g, p.id)) {
      if (city.queue.length) continue;
      const warriors = unitsOf(g, p.id).filter((u) => u.kind === "warrior" || u.kind === "spearman").length;
      const workers = unitsOf(g, p.id).filter((u) => u.kind === "worker").length;
      const want: QueueItem[] = citiesOf(g, p.id).length < 3 && city.pop >= 2
        ? [{ kind: "unit", id: "settler" }, { kind: "bldg", id: "granary" }, { kind: "unit", id: "worker" }]
        : workers < citiesOf(g, p.id).length
          ? [{ kind: "unit", id: "worker" }, { kind: "bldg", id: "granary" }, { kind: "bldg", id: "monument" }]
          : warriors < citiesOf(g, p.id).length + 1
            ? [{ kind: "unit", id: "warrior" }, { kind: "bldg", id: "granary" }, { kind: "bldg", id: "monument" }]
            : p.gold < 120
              ? [{ kind: "bldg", id: "monument" }]
              : [{ kind: "bldg", id: "monument" }, { kind: "bldg", id: "walls" }];
      const pick = want.find((item) => !queueReason(g, p, city, item));
      if (pick) enqueue(g, p, city, pick);
    }
    for (const unit of [...unitsOf(g, p.id)]) {
      if (unit.kind === "worker" && unit.moves > 0) {
        const tile = g.tiles.find((t) => t.q === unit.q && t.r === unit.r);
        const job = tile ? legalJobs(g, p, tile).find((j) => !j.locked) ?? null : null;
        if (job) startJob(g, unit, job.id);
        else {
          const spot = g.tiles.find((t) => t.ownerId === p.id && !t.improvement && t.elev !== "mountain" && !g.cities.some((c) => c.q === t.q && c.r === t.r));
          if (spot) orderUnit(g, unit.id, spot.q, spot.r);
        }
      }
      if (unit.kind === "settler" && unit.moves > 0 && citiesOf(g, p.id).length < 4) {
        const spot = g.tiles.find((t) => !t.ownerId && t.elev !== "mountain" && t.terrain !== "ocean" && t.terrain !== "coast" && t.terrain !== "lake" && Math.abs(t.q - unit.q) + Math.abs(t.r - unit.r) > 2 && Math.abs(t.q - unit.q) + Math.abs(t.r - unit.r) < 8);
        if (spot) orderUnit(g, unit.id, spot.q, spot.r);
        const live = g.units.find((x) => x.id === unit.id);
        if (live && live.moves > 0) foundCity(g, live);
      } else if (unit.moves > 0) {
        const foe = g.units.find((o) => o.ownerId !== p.id && (o.ownerId === "barb" || p.warWith.includes(o.ownerId)) && Math.abs(o.q - unit.q) + Math.abs(o.r - unit.r) <= 2);
        const camp = g.camps.slice().sort((a, b) => (Math.abs(a.q - unit.q) + Math.abs(a.r - unit.r)) - (Math.abs(b.q - unit.q) + Math.abs(b.r - unit.r)))[0];
        const ruin = g.tiles.filter((t) => (t.feature === "ruin" || t.feature === "village") && (p.vis[t.i] ?? 0) > 0).sort((a, b) => (Math.abs(a.q - unit.q) + Math.abs(a.r - unit.r)) - (Math.abs(b.q - unit.q) + Math.abs(b.r - unit.r)))[0];
        const unseen = g.tiles.find((t) => (p.vis[t.i] ?? 0) < 1 && t.elev !== "mountain" && t.terrain !== "ocean");
        if (foe && unit.kind !== "scout" && unit.kind !== "worker") {
          orderUnit(g, unit.id, foe.q, foe.r);
          const live = g.units.find((x) => x.id === unit.id);
          const still = g.units.find((x) => x.id === foe.id);
          if (live && still && live.moves > 0) attackUnit(g, live, still);
        } else {
          const goal = camp ?? ruin ?? unseen;
          if (goal) orderUnit(g, unit.id, goal.q, goal.r);
        }
      }
      const live = g.units.find((x) => x.id === unit.id);
      if (live && live.moves > 0) doFortify(live);
    }
    ui.skip = [];
    ui.screen = "none";
    refreshChip(g, p);
    return { turn: g.turn, chip: g.chipNet, gold: p.gold };
  },
  finishTurn() {
    const g = ui.g;
    if (!g) return { error: "no game" };
    if (g.victory) return { turn: g.turn, victory: g.victory };
    const p = human(g);
    try {
      endHumanTurn(g);
    } catch (err) {
      return { error: err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err), turn: g.turn };
    }
    refreshChip(g, p);
    return { turn: g.turn, victory: g.victory, cities: citiesOf(g, p.id).length, gold: p.gold };
  },
  forecastNet() {
    const g = ui.g;
    return g ? Math.round(forecast(g, human(g)).net) : null;
  },
  /** Debug readout for verification: happiness, city yields, unit strength, Order and People. */
  debug() {
    const g = ui.g;
    if (!g) return null;
    const p = human(g);
    const mods = gatherMods(g, p);
    const led = forecast(g, p);
    const commons = p.order.factions.find((f) => f.id === "commons");
    return {
      turn: g.turn,
      happiness: happiness(g, p).total,
      override: p.debugHappiness ?? null,
      unrest: p.order.unrest,
      commonsMood: commons?.mood ?? null,
      people: p.people ?? null,
      ledger: { gross: led.gross, afterInflation: led.afterInflation, net: led.net },
      golden: { points: p.goldenPoints ?? 0, left: p.goldenLeft ?? 0, count: p.goldenCount ?? 0 },
      cities: citiesOf(g, p.id).map((c) => {
        const rep = cityReport(g, p, c);
        const raw = cityNumbers(g, p, c, mods);
        return { id: c.id, name: c.name, pop: c.pop, foodBox: c.foodBox, food: rep.yields.food, surplus: rep.surplus, need: rep.need, growTurns: rep.growTurns, prodRaw: raw.prod, prodApplied: rep.prod, queue: c.queue[0] ?? null, goldRaw: raw.gold, goldApplied: unhappyFactor(g, p) < 1 ? Math.floor(raw.gold * unhappyFactor(g, p) + 1e-9) : Math.round(raw.gold), unhappyFactor: unhappyFactor(g, p), goldExact: raw.gold * unhappyFactor(g, p) };
      }),
      units: unitsOf(g, p.id).map((u) => ({ id: u.id, kind: u.kind, q: u.q, r: u.r, str: combatPower(g, u, "melee", false), defStr: combatPower(g, u, "melee", true) })),
      sideNotes: [...document.querySelectorAll(".rightstack .notice")].filter((e) => !(e as HTMLElement).hidden).map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim()),
    };
  },
  /** Debug: run only the happiness to Order/People step and return before/after. */
  happinessStep() {
    const g = ui.g;
    if (!g) return null;
    const p = human(g);
    const commons = () => p.order.factions.find((f) => f.id === "commons")?.mood ?? null;
    p.people = readPeople(p);
    const before = { happiness: happiness(g, p).total, unrest: p.order.unrest, commonsMood: commons(), people: p.people ?? null };
    tickHappiness(g, p);
    p.people = readPeople(p);
    const after = { happiness: happiness(g, p).total, unrest: p.order.unrest, commonsMood: commons(), people: p.people ?? null };
    ui.dirty = true;
    return { before, after };
  },
  /** Debug: M3 proof helpers. */
  m3() {
    const g = ui.g;
    if (!g) return null;
    return {
      techCount: TECHS.length,
      buildingCount: BUILDINGS.length,
      unitCount: Object.keys(UNITS).length,
      treeCount: TREES.length,
      policyCount: POLICIES.length,
    };
  },
  combatBreakdown(attId: string, defId: string, mode: "melee" | "ranged" = "melee") {
    const g = ui.g;
    if (!g) return null;
    const att = g.units.find((x) => x.id === attId);
    const def = g.units.find((x) => x.id === defId);
    if (!att || !def) return null;
    const tTile = g.tiles.find((t) => t.q === def.q && t.r === def.r);
    return {
      att: combatBreakdown(g, att, { mode, defending: false, target: def, targetTile: tTile, otherOwnerId: def.ownerId }),
      def: combatBreakdown(g, def, { mode: "melee", defending: true, target: att, vsRanged: mode === "ranged", otherOwnerId: att.ownerId }),
      preview: previewStrike(g, att, def.q, def.r),
    };
  },
  grantXp(unitId: string, amount: number) {
    const g = ui.g;
    const u = g?.units.find((x) => x.id === unitId);
    if (!g || !u) return null;
    grantXp(g, u, amount);
    ui.dirty = true;
    return { xp: u.xp, level: u.level, promoReady: u.promoReady, avail: availablePromotions(u).map((p) => p.id) };
  },
  promote(unitId: string, promoId: string) {
    const g = ui.g;
    const u = g?.units.find((x) => x.id === unitId);
    if (!g || !u) return null;
    const res = promoteUnit(g, u, promoId);
    ui.dirty = true;
    return { res, xp: u.xp, level: u.level, promo: [...u.promo], promoReady: u.promoReady };
  },
  upgrade(unitId: string) {
    const g = ui.g;
    const u = g?.units.find((x) => x.id === unitId);
    if (!g || !u) return null;
    const res = upgradeUnit(g, u);
    ui.dirty = true;
    return { res, kind: u.kind, xp: u.xp, level: u.level, promo: [...u.promo], gold: human(g).gold };
  },
  adoptPolicy(id: string) {
    const g = ui.g;
    if (!g) return null;
    const res = adoptPolicy(g, human(g), id);
    ui.dirty = true;
    return { res, policies: [...human(g).policies] };
  },
  treeLock(treeId: string) {
    const g = ui.g;
    if (!g) return null;
    return treeLockReason(g, human(g), treeId);
  },
  triggerRuin() {
    const g = ui.g;
    if (!g) return null;
    const u = g.units.find((x) => x.ownerId === g.humanId);
    const tile = u ? g.tiles.find((t) => t.q === u.q && t.r === u.r) : g.tiles[0];
    if (!tile) return null;
    g.ruinPick = { q: tile.q, r: tile.r, a: "gold", b: "science" };
    ui.dirty = true;
    return g.ruinPick;
  },
  /** Debug: fix happiness at n, or pass null to clear. */
  setHappiness(n: number | null) {
    const g = ui.g;
    if (!g) return null;
    human(g).debugHappiness = n;
    ui.dirty = true;
    return happiness(g, human(g)).total;
  },
  playHuman() {
    const acted = (window as unknown as { __spoc: { actHuman: () => { error?: string; turn?: number; victory?: unknown } } }).__spoc.actHuman();
    if (acted?.error || acted?.victory) return acted;
    return (window as unknown as { __spoc: { finishTurn: () => unknown } }).__spoc.finishTurn();
  },
  found() {
    const g = ui.g;
    if (!g) return "no game";
    const u = g.units.find((x) => x.ownerId === g.humanId && x.kind === "settler");
    if (!u) return "no settler";
    const q = u.q;
    const r = u.r;
    const text = foundCity(g, u);
    const city = g.cities.find((c) => c.q === q && c.r === r) ?? g.cities.find((c) => c.ownerId === g.humanId);
    if (city) {
      ui.city = city.id;
      const owner = g.players.find((p) => p.id === city.ownerId);
      beginSettle(city.q, city.r, city.name, (owner && tribeOf(owner)?.color) || "#b08a3e", city.pop);
      centerOn(ui.cam, city.q, city.r);
    }
    ui.dirty = true;
    refreshChip(g, human(g));
    return text;
  },
  succeed(by: string) {
    const g = ui.g;
    if (!g) return "no game";
    const text = installSuccessor(g, human(g), by || "commons");
    ui.screen = "regime";
    ui.dirty = true;
    return text;
  },
  demoJoin() {
    const g = ui.g;
    if (!g) return "no game";
    const p = human(g);
    const city = g.cities.find((c) => c.ownerId === p.id);
    const other = g.players.find((o) => o.id !== p.id);
    if (!city || !other) return "need a city";
    g.pending.push({
      id: "demo-join",
      cityId: city.id,
      fromId: other.id,
      fromName: other.stateName,
      distance: 36,
    });
    ui.screen = "join";
    ui.dirty = true;
    return "join";
  },
  async poses() {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("unit art"));
      im.src = "./art/units/norse/warrior.png";
    });
    const poses = ["idle", "walk", "attack", "hit", "death", "fortify", "found"];
    const c = document.createElement("canvas");
    c.width = 700;
    c.height = 160;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#243024";
    ctx.fillRect(0, 0, 700, 160);
    poses.forEach((pose, i) => {
      const frame = portraitFrame(img, "#3d6ea8", pose, pose === "walk" ? 1 : 0, 92);
      ctx.drawImage(frame, 18 + i * 96, 18);
      ctx.fillStyle = "#f4ead7";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pose, 50 + i * 96, 148);
    });
    return c.toDataURL("image/png");
  },
  select(id: string) {
    ui.sel = id;
    ui.city = null;
    ui.dirty = true;
  },
  hover(q: number, r: number) {
    ui.hover = { q, r };
    ui.tipReady = true;
    ui.dirty = true;
  },
  look(q: number, r: number, z = 1.7) {
    if (!ui.g) return "no game";
    centerOn(ui.cam, q, r);
    ui.cam.z = z;
    ui.dirty = true;
    return "ok";
  },
  pose(kind: "city" | "era" | "grow" | "tribe" | "look", value: string | number) {
    const g = ui.g;
    if (!g) return "no game";
    const p = human(g);
    const city = g.cities.find((c) => c.ownerId === p.id);
    if (kind === "tribe") {
      p.tribeId = String(value);
      const settler = g.units.find((u) => u.ownerId === p.id);
      if (city) centerOn(ui.cam, city.q, city.r);
      else if (settler) centerOn(ui.cam, settler.q, settler.r);
    }
    if (city && kind === "grow") city.pop = Number(value) || 1;
    if (city && kind === "city") {
      city.buildings = String(value).split(",").filter(Boolean);
      city.capital = true;
    }
    if (kind === "era") g.turn = Number(value) || g.turn;
    if (kind === "look") forceLook(String(value) as CityLook);
    ui.cam.z = 1.55;
    ui.dirty = true;
    return "ok";
  },
  strip() {
    const g = ui.g;
    if (!g) return "no game";
    const p = human(g);
    if (g.victory && g.victory.kind !== "defeat") g.victory = null;
    const foe = g.players.find((o) => o.id !== p.id && !o.eliminated);
    if (!foe) return "no foe";
    for (const city of g.cities.filter((c) => c.ownerId === p.id)) {
      const bag = city as typeof city & { peopleId?: string; realm?: { mix: Record<string, number> } };
      bag.peopleId = p.tribeId;
      bag.realm = { mix: { [p.tribeId]: city.pop } };
      city.ownerId = foe.id;
      city.capital = false;
      for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = foe.id;
    }
    p.capitalId = null;
    for (const u of [...g.units]) if (u.ownerId === p.id && u.kind !== "settler") g.units = g.units.filter((x) => x.id !== u.id);
    g.units = g.units.filter((u) => !(u.ownerId === p.id && u.kind === "settler"));
    const mind = mindOf(p);
    mind.stateless = true;
    ui.dirty = true;
    return mind.stateless ? "stateless" : "failed";
  },
  pan(dx: number, dy: number) {
    ui.cam.x += dx;
    ui.cam.y += dy;
    ui.dirty = true;
  },
  turns(n: number) {
    const g = ui.g;
    if (!g) return;
    autoplay(g, n);
    ui.screen = "none";
    ui.dirty = true;
  },
  statelessTurns(n: number) {
    const g = ui.g;
    if (!g) return;
    for (let i = 0; i < n; i++) {
      const ending = g.victory as { kind: string } | null;
      if (ending?.kind === "defeat") break;
      g.victory = null;
      autoplay(g, 1);
      const after = g.victory as { kind: string } | null;
      if (after && after.kind !== "defeat") g.victory = null;
    }
    ui.screen = "none";
    ui.dirty = true;
  },
};