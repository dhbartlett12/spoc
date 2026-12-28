import { embarkTile } from "./actions";
import { UNITS } from "./data";
import { at, canFoundTerrain, cityAt, cityDistanceOk, isHostile, isMil, legalJobs, neighborsOf, playerBy, upgradeCost, upgradeReason } from "./model";
import type { Game, Tile, Unit } from "./types";

export interface UnitOrder {
  act: string;
  id: string;
  label: string;
  hint: string;
  disabled?: boolean;
  active?: boolean;
}

function canPillageTile(g: Game, unit: Unit, tile: Tile): boolean {
  if (!isMil(unit)) return false;
  if (!tile.ownerId || !isHostile(g, unit.ownerId, tile.ownerId)) return false;
  if (tile.improvement && !tile.pillaged) return true;
  return !!tile.road;
}

function canRaidTile(g: Game, unit: Unit): boolean {
  if (!isMil(unit)) return false;
  const near = [at(g, unit.q, unit.r), ...neighborsOf(g, unit.q, unit.r)].filter((t): t is Tile => !!t);
  for (const t of near) {
    const city = cityAt(g, t.q, t.r);
    if (!city || !isHostile(g, unit.ownerId, city.ownerId)) continue;
    if (g.routes.some((r) => r.left > 0 && (r.fromId === city.id || r.toId === city.id))) return true;
  }
  return false;
}

/** Actions for this unit, keeping unavailable actions visible and disabled with a reason. */
export function unitOrders(g: Game, unit: Unit): UnitOrder[] {
  const tile = at(g, unit.q, unit.r);
  const p = playerBy(g, unit.ownerId);
  const def = UNITS[unit.kind];
  if (!tile || !p || !def) return [];
  const out: UnitOrder[] = [];
  const moves = unit.moves >= 1;
  const noMoves = "No moves left this turn.";

  if (unit.kind === "settler") {
    const terrainOk = canFoundTerrain(tile);
    const distOk = cityDistanceOk(g, tile.q, tile.r);
    const ok = moves && terrainOk && distOk;
    const why = !moves
      ? noMoves
      : !terrainOk
        ? "Cannot found a city on this terrain."
        : !distOk
          ? "Too close to another city."
          : "Found a city on this tile. The settler is consumed. B is the shortcut.";
    out.push({ act: "found", id: "", label: "Found City", hint: why, disabled: !ok });
  }

  if (unit.kind === "worker") {
    const working = tile.job?.unitId === unit.id;
    for (const job of legalJobs(g, p, tile)) {
      const ok = moves && !working && !job.locked;
      const why = job.locked ? `Requires ${job.locked}.` : working ? "Already working on this tile." : !moves ? noMoves : `${job.name} on this tile. ${job.turns} turns.`;
      out.push({ act: "job", id: job.id, label: job.name, hint: why, disabled: !ok });
    }
    out.push({ act: "automate", id: "", label: unit.auto ? "Stop Auto" : "Automate", hint: "Worker improves nearby tiles on its own. A toggles this.", active: !!unit.auto });
  }

  if (canPillageTile(g, unit, tile)) {
    out.push({ act: "pillage", id: "", label: "Pillage", hint: moves ? "Ruin the hostile improvement or road under this unit." : noMoves, disabled: !moves });
  }
  if (canRaidTile(g, unit)) {
    out.push({ act: "raid", id: "", label: "Raid", hint: moves ? "Plunder a hostile caravan on this tile or next to it." : noMoves, disabled: !moves });
  }
  if (embarkTile(g, unit)) {
    out.push({ act: "embark", id: "", label: "Embark", hint: "Step onto an adjacent coast. This spends the turn." });
  }

  if (isMil(unit) && unit.fortify === 0) {
    out.push({ act: "fortify", id: "", label: "Fortify", hint: moves ? "Hold this tile. Defense rises while the unit stays (+25% turn 1, +50% turn 2+). F is the shortcut." : noMoves, disabled: !moves });
  }
  if (def.upgradeTo && UNITS[def.upgradeTo]) {
    const next = UNITS[def.upgradeTo];
    const cost = upgradeCost(def.id, next.id);
    const why = upgradeReason(g, p, unit);
    out.push({
      act: "upgrade",
      id: next.id,
      label: `Upgrade (${cost}g)`,
      hint: why ?? `Upgrade to ${next.name} for ${cost} gold. Keeps XP and promotions.`,
      disabled: !!why,
    });
  }

  if (unit.kind === "scout") {
    out.push({ act: "auto-explore", id: "", label: unit.auto ? "Stop Explore" : "Auto-Explore", hint: "Scout goes to the nearest known ruin or village, then explores fog. E toggles this.", active: !!unit.auto });
  }

  out.push({
    act: "move",
    id: "",
    label: "Move",
    hint: moves ? "Click a destination tile, or right-click any tile on the map to move or attack." : noMoves,
    disabled: !moves,
  });

  if (!unit.sleep) {
    out.push({ act: "sleep", id: "", label: "Sleep", hint: moves ? "Skip orders until the unit is woken. S is the shortcut." : noMoves, disabled: !moves });
  }

  out.push({ act: "skip", id: "", label: "Skip Turn", hint: moves ? "Do nothing else this turn. Space is the shortcut." : noMoves, disabled: !moves });

  if (unit.sleep || unit.fortify > 0) {
    out.push({ act: "wake", id: "", label: "Wake", hint: "Cancel sleep or fortify.", active: true });
  }

  out.push({ act: "disband", id: "", label: "Disband", hint: "Remove this unit from the field." });
  return out;
}
