import { embarkTile } from "./actions";
import { UNITS } from "./data";
import { at, canFoundTerrain, cityAt, cityDistanceOk, isHostile, isMil, legalJobs, neighborsOf, playerBy } from "./model";
import type { Game, Tile, Unit } from "./types";

export interface UnitOrder {
  act: string;
  id: string;
  label: string;
  hint: string;
}

function canPillage(g: Game, unit: Unit, tile: Tile): boolean {
  if (!isMil(unit) || unit.moves < 1) return false;
  if (!tile.ownerId || !isHostile(g, unit.ownerId, tile.ownerId)) return false;
  if (tile.improvement && !tile.pillaged) return true;
  return !!tile.road;
}

function canRaid(g: Game, unit: Unit): boolean {
  if (!isMil(unit) || unit.moves < 1) return false;
  const near = [at(g, unit.q, unit.r), ...neighborsOf(g, unit.q, unit.r)].filter((t): t is Tile => !!t);
  for (const t of near) {
    const city = cityAt(g, t.q, t.r);
    if (!city || !isHostile(g, unit.ownerId, city.ownerId)) continue;
    if (g.routes.some((r) => r.left > 0 && (r.fromId === city.id || r.toId === city.id))) return true;
  }
  return false;
}

/** Only actions this unit can legally take on this tile, this turn. */
export function unitOrders(g: Game, unit: Unit): UnitOrder[] {
  const tile = at(g, unit.q, unit.r);
  const p = playerBy(g, unit.ownerId);
  const def = UNITS[unit.kind];
  if (!tile || !p || !def) return [];
  const out: UnitOrder[] = [];
  const moves = unit.moves >= 1;
  if (unit.kind === "settler" && moves && canFoundTerrain(tile) && cityDistanceOk(g, tile.q, tile.r)) {
    out.push({ act: "found", id: "", label: "Found", hint: "Found a city on this tile. The settler is consumed." });
  }
  if (unit.kind === "worker" && moves && tile.job?.unitId !== unit.id) {
    for (const job of legalJobs(g, p, tile)) {
      out.push({ act: "job", id: job.id, label: job.name, hint: `${job.name} on this tile. ${job.turns} turns.` });
    }
  }
  if (canPillage(g, unit, tile)) out.push({ act: "pillage", id: "", label: "Pillage", hint: "Ruin the hostile improvement or road under this unit." });
  if (canRaid(g, unit)) out.push({ act: "raid", id: "", label: "Raid", hint: "Plunder a hostile caravan on this tile or next to it." });
  if (embarkTile(g, unit)) out.push({ act: "embark", id: "", label: "Embark", hint: "Step onto an adjacent coast. This spends the turn." });
  if (isMil(unit) && moves && unit.fortify === 0) out.push({ act: "fortify", id: "", label: "Fortify", hint: "Hold this tile. Defense rises while the unit stays." });
  if (unit.kind === "scout") out.push({ act: "auto-explore", id: "", label: unit.auto ? "Stop exploring" : "Explore", hint: "Scout goes to the nearest known ruin or village, then explores fog. E toggles this." });
  if (unit.kind === "worker") out.push({ act: "automate", id: "", label: unit.auto ? "Stop automate" : "Automate", hint: "Worker improves nearby tiles on its own. A toggles this." });
  if (moves) out.push({ act: "move", id: "", label: "Move", hint: "Then tap a destination. On a mouse, left click moves the selected unit, or selects your own unit when nothing is selected. Right click selects." });
  if (moves && !unit.sleep) out.push({ act: "sleep", id: "", label: "Sleep", hint: "Skip orders until the unit is woken." });
  if (moves) out.push({ act: "skip", id: "", label: "Skip", hint: "Do nothing else this turn." });
  if (unit.sleep || unit.fortify > 0) out.push({ act: "wake", id: "", label: "Wake", hint: "Cancel sleep or fortify." });
  out.push({ act: "disband", id: "", label: "Disband", hint: "Remove this unit from the field." });
  return out;
}
