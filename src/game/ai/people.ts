import type { Player } from "../types";

/** People meter as stored by tickNation (0-100). Low People means the AI favours stability. */
export function peopleLevel(p: Player): number {
  return typeof p.people === "number" ? p.people : 50;
}

export function peopleLow(p: Player): boolean {
  return peopleLevel(p) < 40;
}
