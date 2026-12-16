import {
  BridgeId,
  BudapestNodeId,
  BudapestNodeState,
  CardFaction,
  EnemyUnitType,
  GameState,
  HungaryTrackId,
  RevUnitType,
  UnitCounts,
} from '../types/game';
import { CONFIG_DATA, MAP_DATA, TRACK_HUB_SPACE_INDEX } from '../data/gameData';

export const REV_UNIT_TYPES: RevUnitType[] = ['militia', 'army'];
export const ENEMY_UNIT_TYPES: EnemyUnitType[] = ['avh', 'soviet'];

export const MAX_REV_UNITS_PER_NODE = CONFIG_DATA.unit_pools.max_revolutionary_per_node;
export const MAX_SUPPLY = CONFIG_DATA.tracks.supply.max;

export const UNIT_POOL_LIMITS: Record<RevUnitType, number> = {
  militia: CONFIG_DATA.unit_pools.revolutionary.militia.count,
  army: CONFIG_DATA.unit_pools.revolutionary.army.count,
};

export function getRemainingUnitPool(state: GameState, unitType: RevUnitType): number {
  const onBoard = countFactionUnitsOnBoard(state, unitType);
  return Math.max(0, UNIT_POOL_LIMITS[unitType] - onBoard);
}

export function canAddRevUnitsToNode(
  state: GameState,
  nodeId: BudapestNodeId,
  unitType: RevUnitType
): boolean {
  const nodeTotal = getTotalRevUnits(state.nodes[nodeId]);
  return nodeTotal < MAX_REV_UNITS_PER_NODE && getRemainingUnitPool(state, unitType) > 0;
}

export function resolveMobilizeUnitType(state: GameState, faction: CardFaction): RevUnitType {
  if (
    faction === 'Army' &&
    state.flags.armyUnlocked &&
    getRemainingUnitPool(state, 'army') > 0
  ) {
    return 'army';
  }
  return 'militia';
}

export function emptyUnits(): UnitCounts {
  return {
    militia: 0,
    army: 0,
    avh: 0,
    soviet: 0,
  };
}

export function getTotalRevUnits(node: BudapestNodeState): number {
  return node.units.militia + node.units.army;
}

export function getTotalEnemyUnits(node: BudapestNodeState): number {
  return node.units.avh + node.units.soviet;
}

export function getRevCombatStrength(node: BudapestNodeState, state: GameState): number {
  const armyPower = state.flags.maleterCaptured
    ? CONFIG_DATA.unit_pools.revolutionary.army.power_if_maleter_arrested
    : CONFIG_DATA.unit_pools.revolutionary.army.power;
  return (
    node.units.militia * CONFIG_DATA.unit_pools.revolutionary.militia.power +
    node.units.army * armyPower +
    node.fortification
  );
}

export function getEnemyCombatStrength(node: BudapestNodeState): number {
  return node.units.avh * 1 + node.units.soviet * 2;
}

export function isWestTrackOpen(state: GameState): boolean {
  const west = state.tracks.west_track;
  const gyorIdx = TRACK_HUB_SPACE_INDEX.west_track; // 1 (Gyor)
  return west.hubControlled && !west.avhBlockade && west.sovietPosition < gyorIdx;
}

/**
 * Returns the bridges connecting two Budapest nodes (if they cross the Danube).
 */
export function getBridgesBetween(a: BudapestNodeId, b: BudapestNodeId): BridgeId[] {
  const bridges: BridgeId[] = [];
  for (const br of MAP_DATA.bridges) {
    const conn = br.connects as BudapestNodeId[];
    if (conn.includes(a) && conn.includes(b)) {
      bridges.push(br.id as BridgeId);
    }
  }
  return bridges;
}

/**
 * Returns reachable neighbor Budapest nodes from `nodeId`.
 * Crossing the Danube requires at least one connecting bridge in `'open'` state
 * (unless `allowBarricadedBridge` is true, e.g. Street Fighters or special moves),
 * and is blocked altogether if `budaPestSeveredToday` is active.
 */
export function getAdjacentBudapestNodes(
  nodeId: BudapestNodeId,
  state: GameState,
  options?: { allowBarricadedBridge?: boolean }
): BudapestNodeId[] {
  const def = MAP_DATA.budapest_nodes.find((n) => n.id === nodeId);
  if (!def) return [];

  const result = new Set<BudapestNodeId>();
  const sourceSide = state.nodes[nodeId].side;

  for (const neighbor of def.neighbors) {
    if (neighbor === 'margaret_bridge' || neighbor === 'chain_bridge' || neighbor === 'southern_bridges') {
      const br = state.bridges[neighbor as BridgeId];
      if (!br) continue;
      const canCross =
        br.state === 'open' ||
        (options?.allowBarricadedBridge && br.state === 'barricaded');
      if (!canCross) continue;
      for (const endId of br.connects) {
        if (endId !== nodeId) {
          const targetSide = state.nodes[endId].side;
          if (state.flags.budaPestSeveredToday && sourceSide !== targetSide) {
            continue;
          }
          result.add(endId);
        }
      }
    } else {
      const targetId = neighbor as BudapestNodeId;
      const targetSide = state.nodes[targetId].side;
      if (state.flags.budaPestSeveredToday && sourceSide !== targetSide) {
        continue;
      }
      result.add(targetId);
    }
  }

  return Array.from(result);
}

/**
 * Computes which Revolutionary-controlled Budapest nodes are connected to at least one
 * supply origin: Csepel Island (if rev-controlled) OR Széna Square (if West Track / Győr is open).
 * Traverses friendly Revolutionary nodes and `'open'` Danube bridges.
 */
export function computeSupplyConnectivity(state: GameState): {
  supplied: Set<BudapestNodeId>;
  isolated: BudapestNodeId[];
} {
  const supplied = new Set<BudapestNodeId>();
  const queue: BudapestNodeId[] = [];

  if (state.nodes.csepel_island.control === 'revolutionary') {
    supplied.add('csepel_island');
    queue.push('csepel_island');
  }
  if (state.nodes.szena_square.control === 'revolutionary' && isWestTrackOpen(state)) {
    if (!supplied.has('szena_square')) {
      supplied.add('szena_square');
      queue.push('szena_square');
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = getAdjacentBudapestNodes(curr, state, { allowBarricadedBridge: false });
    for (const next of neighbors) {
      if (supplied.has(next)) continue;
      if (state.nodes[next].control === 'revolutionary') {
        supplied.add(next);
        queue.push(next);
      }
    }
  }

  const isolated: BudapestNodeId[] = [];
  for (const node of Object.values(state.nodes)) {
    if (node.control === 'revolutionary' && !supplied.has(node.id)) {
      isolated.push(node.id);
    }
  }

  return { supplied, isolated };
}

export function getBudapestRevStrongholdCount(state: GameState): number {
  return Object.values(state.nodes).filter((n) => n.control === 'revolutionary').length;
}

export function countFactionUnitsOnBoard(state: GameState, unitType: RevUnitType): number {
  return Object.values(state.nodes).reduce((sum, n) => sum + n.units[unitType], 0);
}

export function countEnemyUnitsOnBoard(state: GameState): { avh: number; soviet: number } {
  return Object.values(state.nodes).reduce(
    (acc, n) => {
      acc.avh += n.units.avh;
      acc.soviet += n.units.soviet;
      return acc;
    },
    { avh: 0, soviet: 0 }
  );
}

export function isTrackAtOutskirts(trackId: HungaryTrackId, state: GameState): boolean {
  const track = state.tracks[trackId];
  return track.sovietPosition >= track.spaces.length - 1;
}

export function evaluateFinalLegacy(state: GameState): {
  baseLegacy: number;
  defianceBonus: number;
  total: number;
  tierTitle: string;
  breakdown: Array<{ label: string; points: number }>;
} {
  const breakdown: Array<{ label: string; points: number }> = [
    { label: 'Political & Broadcast Legacy', points: state.legacy },
  ];
  let defianceBonus = 0;

  const bonuses = CONFIG_DATA.endgame_scoring.defiance_bonuses;
  if (state.nodes.corvin_kilian.control === 'revolutionary') {
    defianceBonus += bonuses.corvin_kilian;
    breakdown.push({ label: 'Corvin / Kilian Stronghold Held', points: bonuses.corvin_kilian });
  }
  if (state.nodes.szena_square.control === 'revolutionary') {
    defianceBonus += bonuses.szena_square;
    breakdown.push({ label: 'Széna Square Stronghold Held', points: bonuses.szena_square });
  }
  if (state.nodes.csepel_island.control === 'revolutionary') {
    defianceBonus += bonuses.csepel_island;
    breakdown.push({ label: 'Csepel Island Stronghold Held', points: bonuses.csepel_island });
  }
  if (state.nodes.radio_building.control === 'revolutionary') {
    defianceBonus += bonuses.radio_building;
    breakdown.push({ label: 'Radio Building Broadcasting', points: bonuses.radio_building });
  }
  if (isWestTrackOpen(state)) {
    defianceBonus += bonuses.gyor_open;
    breakdown.push({ label: 'Western Lifeline Open (Győr)', points: bonuses.gyor_open });
  }

  const total = state.legacy + defianceBonus;
  const matchedRating = CONFIG_DATA.endgame_scoring.ratings.find(
    (r) => total >= r.min && total <= r.max
  );
  const tierTitle = matchedRating?.label ?? 'Immortal Beacon of 1956';

  return {
    baseLegacy: state.legacy,
    defianceBonus,
    total,
    tierTitle,
    breakdown,
  };
}
