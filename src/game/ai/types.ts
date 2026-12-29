export type GrandStrategy = "expand" | "grow" | "science" | "conquer" | "defend" | "culture";

export type OpKind = "MUSTER" | "SIEGE" | "DEFEND_CITY" | "HUNT_BARBS" | "ESCORT_SETTLER";

export interface Operation {
  id: string;
  kind: OpKind;
  targetQ: number;
  targetR: number;
  stagingQ?: number;
  stagingR?: number;
  targetCityId?: string;
  enemyId?: string;
  escortUnitId?: string;
  unitIds: string[];
  started: number;
  phase?: "muster" | "siege" | "defend" | "active";
}

export interface WarPlan {
  targetCityId: string;
  stagingQ: number;
  stagingR: number;
  started: number;
  phase: "muster" | "siege" | "consolidate";
}

export interface AiState {
  strategy: GrandStrategy;
  strategyTurn: number;
  lastCityCount: number;
  lastWarCount: number;
  wars: Record<string, WarPlan>;
  ops: Operation[];
  nextOpId: number;
  /** City tiles the AI locked to slow growth. */
  growthLocks?: Record<string, number[]>;
  /** Hysteresis: stop growth below happiness 2 and resume above 4. */
  avoidGrowth?: boolean;
  /** Turn each Settler was first seen by the AI. */
  settlerSince?: Record<string, number>;
}

export interface ThreatMap {
  danger: Map<number, number>;
  attackers: Map<number, number>;
  cityBombard: Set<number>;
  hostileUnits: { id: string; q: number; r: number; str: number; range: number; moves: number; ranged: boolean; ownerId: string }[];
  hostileCities: { id: string; q: number; r: number; str: number; ownerId: string }[];
}
