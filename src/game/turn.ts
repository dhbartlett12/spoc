import { refreshPlayer, resolvePlayer } from "./actions";
import { aiAct, automateWorker, barbAct, earlyRaid } from "./ai";
import { ensureEarlyContact, human, note, recomputeVision, setNoteTurnShift, updateAllContacts } from "./model";
import { newGame } from "./setup";
import { eraBand } from "./eras";
import { peopleInUnits, checkEnd, mindOf } from "./nation";
import { autoExplore, offerCampQuest, offerHerd, spawnNearCamp, wakeHerdWorkers } from "./events";
import type { Game } from "./types";

export { newGame };

export function endHumanTurn(g: Game) {
  if (g.victory) return;
  setNoteTurnShift(1);
  try {
    endHumanTurnInner(g);
  } finally {
    setNoteTurnShift(0);
  }
}

function endHumanTurnInner(g: Game) {
  const you = human(g);
  resolvePlayer(g, you);
  for (const p of g.players) {
    if (p.isHuman || p.eliminated) continue;
    refreshPlayer(g, p);
    aiAct(g, p);
    resolvePlayer(g, p);
  }
  spawnNearCamp(g);
  barbAct(g);
  earlyRaid(g);
  g.turn += 1;
  setNoteTurnShift(0);
  g.offers = g.offers.filter((o) => o.expires > g.turn);
  if (!you.eliminated) {
    refreshPlayer(g, you);
    wakeHerdWorkers(g, you);
    offerHerd(g, you);
    autoExplore(g, you);
    for (const unit of g.units) {
      if (unit.ownerId === you.id && unit.kind === "worker" && unit.auto && unit.moves > 0) automateWorker(g, you, unit);
    }
    if (g.turn === 12) offerCampQuest(g, you);
  }
  for (const p of g.players) {
    if (p.eliminated) continue;
    recomputeVision(g, p);
  }
  updateAllContacts(g);
  ensureEarlyContact(g);
  if (you.eliminated && !g.victory && !mindOf(you).stateless && !(peopleInUnits(g, you) && mindOf(you).identity > 0)) {
    g.victory = { kind: "defeat", winnerId: "", text: "Your starting people are gone, by destruction or by full assimilation. You are defeated." };
  }
  if (g.turn === 8 && !you.eliminated) note(g, "The treasury and inflation are shown in the top bar.", "info", false);
  const band = eraBand(g.turn);
  if (!you.eliminated && band.from === g.turn) note(g, `${band.name} era begins. ${band.twist}`, "info", true);
  checkEnd(g);
}

export function autoplay(g: Game, turns: number) {
  for (let i = 0; i < turns; i++) {
    if (g.victory) break;
    const you = human(g);
    if (!you.eliminated) aiAct(g, you);
    endHumanTurn(g);
  }
}
