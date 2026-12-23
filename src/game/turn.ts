import { refreshPlayer, resolvePlayer } from "./actions";
import { aiAct, barbAct } from "./ai";
import { human, note, recomputeVision, updateAllContacts } from "./model";
import { newGame } from "./setup";
import { eraBand } from "./eras";
import { checkEnd } from "./nation";
import type { Game } from "./types";

export { newGame };

export function endHumanTurn(g: Game) {
  if (g.victory) return;
  const you = human(g);
  resolvePlayer(g, you);
  for (const p of g.players) {
    if (p.isHuman || p.eliminated) continue;
    refreshPlayer(g, p);
    aiAct(g, p);
    resolvePlayer(g, p);
  }
  barbAct(g);
  g.turn += 1;
  g.offers = g.offers.filter((o) => o.expires > g.turn);
  if (!you.eliminated) refreshPlayer(g, you);
  for (const p of g.players) {
    if (p.eliminated) continue;
    recomputeVision(g, p);
  }
  updateAllContacts(g);
  if (you.eliminated && !g.victory) {
    g.victory = { kind: "defeat", winnerId: "", text: "Your starting people are gone, by destruction or by full assimilation. The record closes." };
  }
  if (g.turn === 8 && !you.eliminated) note(g, "The ledger is in the top bar. Inflation is a choice you are already making.", "info", false);
  const band = eraBand(g.turn);
  if (!you.eliminated && band.from === g.turn) note(g, `${band.name}. ${band.twist} What a people will not restrain in themselves, the watch must do for them.`, "info", true);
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
