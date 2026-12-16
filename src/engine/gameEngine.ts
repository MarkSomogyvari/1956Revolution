import {
  CARDS_DATA,
  CONFIG_DATA,
  MAP_DATA,
  REV_CARDS_BY_ID,
  SOVIET_CARDS_BY_ID,
  TRACK_HUB_SPACE_INDEX,
} from '../data/gameData';
import { HEADLINES } from '../data/headlines';
import {
  BridgeId,
  BridgeNodeState,
  BudapestNodeId,
  BudapestNodeState,
  ControlState,
  EnemyUnitType,
  GameState,
  HungaryTrackId,
  HungaryTrackState,
  OpsActionType,
  RevUnitType,
  TabletopEvent,
} from '../types/game';
import {
  MAX_REV_UNITS_PER_NODE,
  MAX_SUPPLY,
  REV_UNIT_TYPES,
  canAddRevUnitsToNode,
  computeSupplyConnectivity,
  emptyUnits,
  evaluateFinalLegacy,
  getAdjacentBudapestNodes,
  getBudapestRevStrongholdCount,
  getEnemyCombatStrength,
  getRemainingUnitPool,
  getRevCombatStrength,
  getTotalEnemyUnits,
  getTotalRevUnits,
  isTrackAtOutskirts,
  isWestTrackOpen,
  resolveMobilizeUnitType,
} from './boardHelpers';
import { nextRand, rollDie, shuffleArray } from './rng';

export interface PlanResult {
  finalState: GameState;
  events: TabletopEvent[];
}

const PEST_PRIORITY: BudapestNodeId[] = [
  'radio_building',
  'koztarsasag_sq',
  'parliament',
  'corvin_kilian',
  'csepel_island',
];

const ALL_BUDAPEST_IDS: BudapestNodeId[] = [
  'parliament',
  'radio_building',
  'koztarsasag_sq',
  'corvin_kilian',
  'csepel_island',
  'szena_square',
  'buda_castle',
  'moricz_zsigmond',
];

export function createInitialState(seed = 19561023): GameState {
  let currentSeed = seed;

  // Hidden Kremlin Alarm threshold from config ([7, 8, 9]; 10 reserved strictly for premature collapse)
  const hiddenPool = CONFIG_DATA.tracks.kremlin_alarm.hidden_phase2_chits;
  const jitterRoll = nextRand(currentSeed);
  currentSeed = jitterRoll.nextSeed;
  const hiddenThreshold = hiddenPool[Math.floor(jitterRoll.value * hiddenPool.length)];

  const earlyIds = CARDS_DATA.revolutionary_deck
    .filter((c) => c.wave === 'early')
    .map((c) => c.id);
  const shuffledRev = shuffleArray(earlyIds, currentSeed);
  currentSeed = shuffledRev.nextSeed;

  const phase1Ids = CARDS_DATA.soviet_phase1_deck.map((c) => c.id);
  const shuffledSov = shuffleArray(phase1Ids, currentSeed);
  currentSeed = shuffledSov.nextSeed;

  const nodes = {} as Record<BudapestNodeId, BudapestNodeState>;
  for (const n of MAP_DATA.budapest_nodes) {
    const id = n.id as BudapestNodeId;
    const initUnits = (n as {
      initial_units?: { militia: number; army: number; avh: number; soviet_armor: number };
    }).initial_units;
    const initControl = (n as { initial_control?: string }).initial_control as ControlState | undefined;
    const units = emptyUnits();
    if (initUnits) {
      units.militia = initUnits.militia ?? 0;
      units.army = initUnits.army ?? 0;
      units.avh = initUnits.avh ?? 0;
      units.soviet = initUnits.soviet_armor ?? 0;
    }
    nodes[id] = {
      id,
      name: n.name,
      side: n.side as 'Buda' | 'Pest',
      control: initControl ?? 'neutral',
      units,
      fortification: 0,
      pinned: false,
      antiTankBonus: Boolean((n as { anti_tank_bonus?: boolean }).anti_tank_bonus),
      isVital: Boolean((n as { is_vital?: boolean }).is_vital),
      supplySource: Boolean((n as { supply_source?: boolean }).supply_source),
    };
  }

  const bridges = {} as Record<BridgeId, BridgeNodeState>;
  for (const b of MAP_DATA.bridges) {
    const id = b.id as BridgeId;
    bridges[id] = {
      id,
      name: b.name,
      connects: b.connects as [BudapestNodeId, ...BudapestNodeId[]],
      state: 'open',
    };
  }

  const tracks = {} as Record<HungaryTrackId, HungaryTrackState>;
  for (const t of MAP_DATA.hungary_tracks) {
    const id = t.id as HungaryTrackId;
    const tMeta = t as {
      initial_position?: number;
      initial_held?: boolean;
      spillover_path?: string[];
    };
    tracks[id] = {
      id,
      name: t.name,
      spaces: t.spaces,
      sovietPosition: tMeta.initial_position ?? 0,
      hubControlled: tMeta.initial_held ?? (id === 'west_track' || id === 'northeast_track' || id === 'south_track'),
      avhBlockade: false,
      phase1Supply: t.phase1_supply,
      spilloverPath: (tMeta.spillover_path ?? []) as BudapestNodeId[],
    };
  }

  return {
    rngSeed: currentSeed,
    day: 0, // Will advance to Day 1 (Oct 23) at Dawn
    phase: 1,
    step: 'DAWN_SUPPLY',
    impulse: 1,
    maxImpulses: CONFIG_DATA.phases.phase_1.impulses_per_day,
    kremlinAlarm: CONFIG_DATA.tracks.kremlin_alarm.initial,
    legacy: CONFIG_DATA.tracks.legacy.initial,
    supply: 2,
    nodes,
    bridges,
    tracks,
    revDeck: shuffledRev.result,
    revHand: [],
    revDiscard: [],
    revRemoved: [],
    wavesInjected: { mid: false, late: false },
    sovietDeck: shuffledSov.result,
    sovietDiscard: [],
    sovietRemoved: [],
    activeHeadline: null,
    stagedCard: null,
    opsSession: null,
    pendingChoice: null,
    flags: {
      armyUnlocked: false,
      maleterCaptured: false,
      csepelBonusActive: false,
      suezCrisisActive: false,
      kadarActive: false,
      kadarInjected: false,
      radioJammedToday: false,
      budaPestSeveredToday: false,
      extraDrawNextDawn: false,
      phase2Triggered: false,
      reformsToday: false,
      totalReforms: 0,
      r11LegacyClaimed: false,
      r12LegacyClaimed: false,
      hiddenWhirlwindThreshold: hiddenThreshold,
    },
    log: [
      {
        id: '0-0',
        day: 0,
        date: 'Oct 23',
        category: 'system',
        text: 'Budapest awakens. Student demonstrators gather at Bem Square with the Sixteen Points.',
      },
    ],
    gameOver: null,
  };
}

function cloneNodes(nodes: Record<BudapestNodeId, BudapestNodeState>): Record<BudapestNodeId, BudapestNodeState> {
  const out = {} as Record<BudapestNodeId, BudapestNodeState>;
  for (const key of Object.keys(nodes) as BudapestNodeId[]) {
    out[key] = { ...nodes[key], units: { ...nodes[key].units } };
  }
  return out;
}

function cloneBridges(bridges: Record<BridgeId, BridgeNodeState>): Record<BridgeId, BridgeNodeState> {
  const out = {} as Record<BridgeId, BridgeNodeState>;
  for (const key of Object.keys(bridges) as BridgeId[]) {
    out[key] = { ...bridges[key] };
  }
  return out;
}

function cloneTracks(tracks: Record<HungaryTrackId, HungaryTrackState>): Record<HungaryTrackId, HungaryTrackState> {
  const out = {} as Record<HungaryTrackId, HungaryTrackState>;
  for (const key of Object.keys(tracks) as HungaryTrackId[]) {
    out[key] = { ...tracks[key] };
  }
  return out;
}

/**
 * Pure event reducer — Single Source of Truth.
 * Never mutates input state and derives all IDs deterministically.
 */
export function applyEvent(state: GameState, event: TabletopEvent): GameState {
  switch (event.type) {
    case 'ADVANCE_DAY':
      return { ...state, day: event.day };

    case 'SET_STEP':
      return { ...state, step: event.step };

    case 'SET_IMPULSE':
      return { ...state, impulse: event.impulse, maxImpulses: event.maxImpulses };

    case 'SHOW_HEADLINE':
      return { ...state, activeHeadline: event.headline, step: 'HEADLINE' };

    case 'RESOLVE_HEADLINE':
      return { ...state, activeHeadline: null };

    case 'INJECT_WAVE':
      return {
        ...state,
        revDeck: [...event.newDeckOrder],
        wavesInjected: {
          ...state.wavesInjected,
          [event.wave]: true,
        },
      };

    case 'RESHUFFLE_REV_DECK':
      return {
        ...state,
        revDeck: [...event.newDeckOrder],
        revDiscard: [],
      };

    case 'RESHUFFLE_SOVIET_DECK':
      return {
        ...state,
        sovietDeck: [...event.newDeckOrder],
        sovietDiscard: [],
      };

    case 'DRAW_REV_CARD': {
      const idx = state.revDeck.indexOf(event.cardId);
      const nextDeck = idx >= 0 ? [...state.revDeck.slice(0, idx), ...state.revDeck.slice(idx + 1)] : state.revDeck;
      return {
        ...state,
        revDeck: nextDeck,
        revHand: [...state.revHand, event.cardId],
      };
    }

    case 'DISCARD_REV_CARD': {
      const nextHand = event.fromHand
        ? state.revHand.filter((id) => id !== event.cardId)
        : state.revHand;
      return {
        ...state,
        revHand: nextHand,
        revDiscard: [...state.revDiscard, event.cardId],
      };
    }

    case 'REMOVE_REV_CARD': {
      const nextHand = event.fromHand
        ? state.revHand.filter((id) => id !== event.cardId)
        : state.revHand;
      return {
        ...state,
        revHand: nextHand,
        revRemoved: [...state.revRemoved, event.cardId],
      };
    }

    case 'CARD_STAGE_START':
      return { ...state, stagedCard: event.staged };

    case 'CARD_STAGE_FLIP':
      return state.stagedCard
        ? { ...state, stagedCard: { ...state.stagedCard, faceDown: false } }
        : state;

    case 'CARD_STAGE_CLEAR':
      return { ...state, stagedCard: null };

    case 'DRAW_SOVIET_CARD': {
      const idx = state.sovietDeck.indexOf(event.cardId);
      const nextDeck =
        idx >= 0 ? [...state.sovietDeck.slice(0, idx), ...state.sovietDeck.slice(idx + 1)] : state.sovietDeck;
      return { ...state, sovietDeck: nextDeck };
    }

    case 'INJECT_SOVIET_CARD': {
      if (
        state.sovietDiscard.includes(event.cardId) ||
        state.sovietRemoved.includes(event.cardId)
      ) {
        return state;
      }
      const alreadyInDeck = state.sovietDeck.includes(event.cardId);
      if (alreadyInDeck && !event.moveIfPresent) {
        return state;
      }
      const baseDeck = alreadyInDeck
        ? state.sovietDeck.filter((id) => id !== event.cardId)
        : state.sovietDeck;
      const pos = Math.max(0, Math.min(baseDeck.length, event.positionIndex));
      const nextDeck = [
        ...baseDeck.slice(0, pos),
        event.cardId,
        ...baseDeck.slice(pos),
      ];
      return { ...state, sovietDeck: nextDeck };
    }

    case 'DISCARD_SOVIET_CARD':
      return {
        ...state,
        sovietDiscard: [...state.sovietDiscard, event.cardId],
      };

    case 'REMOVE_SOVIET_CARD':
      return {
        ...state,
        sovietRemoved: [...state.sovietRemoved, event.cardId],
      };

    case 'ADD_UNITS': {
      if (event.count <= 0) return state;
      const nodes = cloneNodes(state.nodes);
      const isRevUnit = (REV_UNIT_TYPES as string[]).includes(event.unitType);
      if (isRevUnit) {
        const revType = event.unitType as RevUnitType;
        const nodeSpace = Math.max(0, MAX_REV_UNITS_PER_NODE - getTotalRevUnits(nodes[event.nodeId]));
        const poolSpace = getRemainingUnitPool(state, revType);
        const actual = Math.min(event.count, nodeSpace, poolSpace);
        if (actual <= 0) return state;
        nodes[event.nodeId].units[revType] += actual;
      } else {
        nodes[event.nodeId].units[event.unitType] += event.count;
      }
      return { ...state, nodes };
    }

    case 'REMOVE_UNITS': {
      if (event.count <= 0) return state;
      const nodes = cloneNodes(state.nodes);
      const cur = nodes[event.nodeId].units[event.unitType];
      nodes[event.nodeId].units[event.unitType] = Math.max(0, cur - event.count);
      return { ...state, nodes };
    }

    case 'MOVE_UNITS': {
      if (event.count <= 0 || event.fromNode === event.toNode) return state;
      const nodes = cloneNodes(state.nodes);
      const avail = nodes[event.fromNode].units[event.unitType];
      const isRevUnit = (REV_UNIT_TYPES as string[]).includes(event.unitType);
      const destCap = isRevUnit
        ? Math.max(0, MAX_REV_UNITS_PER_NODE - getTotalRevUnits(nodes[event.toNode]))
        : event.count;
      const moved = Math.min(avail, event.count, destCap);
      if (moved <= 0) return state;
      nodes[event.fromNode].units[event.unitType] -= moved;
      nodes[event.toNode].units[event.unitType] += moved;
      return { ...state, nodes };
    }

    case 'SET_CONTROL': {
      const nodes = cloneNodes(state.nodes);
      nodes[event.nodeId].control = event.control;
      if (event.control === 'soviet' || event.control === 'avh') {
        nodes[event.nodeId].fortification = 0;
      }
      return { ...state, nodes };
    }

    case 'CHANGE_FORTIFICATION': {
      const nodes = cloneNodes(state.nodes);
      const nextVal = Math.max(0, Math.min(3, nodes[event.nodeId].fortification + event.delta));
      nodes[event.nodeId].fortification = nextVal;
      return { ...state, nodes };
    }

    case 'SET_NODE_PINNED': {
      const nodes = cloneNodes(state.nodes);
      nodes[event.nodeId].pinned = event.pinned;
      return { ...state, nodes };
    }

    case 'SET_BRIDGE_STATE': {
      const bridges = cloneBridges(state.bridges);
      bridges[event.bridgeId].state = event.state;
      return { ...state, bridges };
    }

    case 'ADVANCE_TRACK': {
      const tracks = cloneTracks(state.tracks);
      const t = tracks[event.trackId];
      t.sovietPosition = Math.min(t.spaces.length - 1, t.sovietPosition + event.delta);
      return { ...state, tracks };
    }

    case 'RETREAT_TRACK': {
      const tracks = cloneTracks(state.tracks);
      const t = tracks[event.trackId];
      t.sovietPosition = Math.max(0, t.sovietPosition - event.delta);
      return { ...state, tracks };
    }

    case 'SET_TRACK_HUB_CONTROL': {
      const tracks = cloneTracks(state.tracks);
      tracks[event.trackId].hubControlled = event.controlled;
      return { ...state, tracks };
    }

    case 'SET_TRACK_AVH_BLOCKADE': {
      const tracks = cloneTracks(state.tracks);
      tracks[event.trackId].avhBlockade = event.blocked;
      return { ...state, tracks };
    }

    case 'CHANGE_ALARM': {
      const nextAlarm = Math.max(0, Math.min(10, state.kremlinAlarm + event.delta));
      return { ...state, kremlinAlarm: nextAlarm };
    }

    case 'CHANGE_LEGACY': {
      const nextLegacy = Math.max(0, state.legacy + event.delta);
      return { ...state, legacy: nextLegacy };
    }

    case 'CHANGE_SUPPLY': {
      const nextSupply = Math.max(0, Math.min(MAX_SUPPLY, state.supply + event.delta));
      return { ...state, supply: nextSupply };
    }

    case 'SET_FLAG':
      return {
        ...state,
        flags: {
          ...state.flags,
          [event.key]: event.value,
        },
      };

    case 'SET_RNG_SEED':
      return { ...state, rngSeed: event.seed };

    case 'START_OPS_SESSION':
      return { ...state, opsSession: { ...event.session } };

    case 'UPDATE_OPS_SESSION':
      return state.opsSession
        ? { ...state, opsSession: { ...state.opsSession, ...event.patch } }
        : state;

    case 'END_OPS_SESSION':
      return { ...state, opsSession: null };

    case 'SET_PENDING_CHOICE':
      return { ...state, pendingChoice: event.choice };

    case 'TRIGGER_PHASE_2': {
      const tracks = cloneTracks(state.tracks);
      tracks.northeast_track.sovietPosition = Math.max(1, tracks.northeast_track.sovietPosition);
      tracks.east_track.sovietPosition = Math.max(1, tracks.east_track.sovietPosition);
      return {
        ...state,
        phase: 2,
        maxImpulses: CONFIG_DATA.phases.phase_2.impulses_per_day,
        sovietDeck: [...event.newSovietDeckOrder],
        sovietDiscard: [],
        revDeck: [...event.newRevDeckOrder],
        tracks,
        flags: {
          ...state.flags,
          phase2Triggered: true,
        },
      };
    }

    case 'COMBAT_ROLL':
    case 'BANNER_CALLOUT':
      // Visual choreography markers; state mutations happen through explicit unit/control events
      return state;

    case 'LOG': {
      const dateStr =
        state.day >= 1 && state.day <= CONFIG_DATA.dates.length
          ? CONFIG_DATA.dates[state.day - 1]
          : 'Oct 23';
      const entry = {
        id: `${state.day}-${state.log.length}`,
        day: state.day,
        date: dateStr,
        category: event.category,
        text: event.text,
      };
      return { ...state, log: [entry, ...state.log] };
    }

    case 'GAME_OVER':
      return {
        ...state,
        step: 'GAME_OVER',
        opsSession: null,
        pendingChoice: null,
        activeHeadline: null,
        stagedCard: null,
        gameOver: {
          isVictory: event.isVictory,
          reason: event.reason,
          finalLegacy: event.finalLegacy,
          tierTitle: event.tierTitle,
        },
      };

    default:
      return state;
  }
}

/* -------------------------------------------------------------------------- */
/*                               PLANNER HELPERS                              */
/* -------------------------------------------------------------------------- */

class EventRecorder {
  state: GameState;
  events: TabletopEvent[] = [];

  constructor(initial: GameState) {
    this.state = initial;
  }

  emit(event: TabletopEvent) {
    this.events.push(event);
    this.state = applyEvent(this.state, event);
  }

  log(category: 'dawn' | 'headline' | 'player' | 'soviet' | 'twilight' | 'system', text: string) {
    this.emit({ type: 'LOG', category, text });
  }

  rollD6(): number {
    const r = rollDie(this.state.rngSeed, 6);
    this.emit({ type: 'SET_RNG_SEED', seed: r.nextSeed });
    return r.roll;
  }

  shuffle<T>(items: readonly T[]): T[] {
    const res = shuffleArray(items, this.state.rngSeed);
    this.emit({ type: 'SET_RNG_SEED', seed: res.nextSeed });
    return res.result;
  }
}

function getDateLabel(day: number): string {
  return CONFIG_DATA.dates[Math.max(0, Math.min(CONFIG_DATA.dates.length - 1, day - 1))];
}

function removeOneRevUnit(rec: EventRecorder, nodeId: BudapestNodeId): RevUnitType | null {
  const node = rec.state.nodes[nodeId];
  const order: RevUnitType[] = ['militia', 'army'];
  for (const ut of order) {
    if (node.units[ut] > 0) {
      rec.emit({ type: 'REMOVE_UNITS', nodeId, unitType: ut, count: 1 });
      return ut;
    }
  }
  return null;
}

function removeOneEnemyUnit(
  rec: EventRecorder,
  nodeId: BudapestNodeId,
  prefer: EnemyUnitType = 'avh'
): EnemyUnitType | null {
  const node = rec.state.nodes[nodeId];
  const order: EnemyUnitType[] = prefer === 'avh' ? ['avh', 'soviet'] : ['soviet', 'avh'];
  for (const ut of order) {
    if (node.units[ut] > 0) {
      rec.emit({ type: 'REMOVE_UNITS', nodeId, unitType: ut, count: 1 });
      return ut;
    }
  }
  return null;
}

function syncNodeControlAfterChange(rec: EventRecorder, nodeId: BudapestNodeId) {
  const node = rec.state.nodes[nodeId];
  const rev = getTotalRevUnits(node);
  const enemy = getTotalEnemyUnits(node);
  if (rev > 0 && enemy === 0 && node.control !== 'revolutionary') {
    rec.emit({ type: 'SET_CONTROL', nodeId, control: 'revolutionary' });
  } else if (enemy > 0 && rev === 0) {
    const nextCtrl = node.units.soviet > 0 ? 'soviet' : 'avh';
    if (node.control !== nextCtrl) {
      rec.emit({ type: 'SET_CONTROL', nodeId, control: nextCtrl });
    }
  } else if (rev === 0 && enemy === 0 && node.control !== 'revolutionary' && node.control !== 'neutral') {
    rec.emit({ type: 'SET_CONTROL', nodeId, control: 'neutral' });
  }
}

function findStrongestFriendlyNeighbor(
  state: GameState,
  target: BudapestNodeId,
  allowBarricaded = false
): BudapestNodeId | null {
  const neighbors = getAdjacentBudapestNodes(target, state, { allowBarricadedBridge: allowBarricaded });
  let best: BudapestNodeId | null = null;
  let bestCount = 0;
  for (const nb of neighbors) {
    const n = state.nodes[nb];
    if (n.control === 'revolutionary' && !n.pinned) {
      const cnt = getTotalRevUnits(n);
      if (cnt > bestCount) {
        bestCount = cnt;
        best = nb;
      }
    }
  }
  return best;
}

function performRevAssault(
  rec: EventRecorder,
  nodeId: BudapestNodeId,
  bonusModifier: number,
  preferEnemy: EnemyUnitType = 'avh'
): boolean {
  const node = rec.state.nodes[nodeId];
  const localStrength = getRevCombatStrength(node, rec.state);
  const supportNode = findStrongestFriendlyNeighbor(rec.state, nodeId, false);
  const supportUnits = supportNode ? 1 : 0;
  const antiTank = node.antiTankBonus && node.units.soviet > 0 ? 1 : 0;

  const totalModifier = localStrength + supportUnits + antiTank + bonusModifier;
  const enemyDefense = 4 + getEnemyCombatStrength(node);
  const roll = rec.rollD6();
  const success = roll + totalModifier >= enemyDefense;

  rec.emit({
    type: 'COMBAT_ROLL',
    nodeId,
    attacker: 'rev',
    roll,
    modifier: totalModifier,
    targetDefense: enemyDefense,
    success,
  });

  if (success) {
    const removed = removeOneEnemyUnit(rec, nodeId, preferEnemy);
    // Strong breakthrough removes 2 if total beats defense by 3+
    if (roll + totalModifier >= enemyDefense + 3 && getTotalEnemyUnits(rec.state.nodes[nodeId]) > 0) {
      removeOneEnemyUnit(rec, nodeId, preferEnemy);
    }
    if (getTotalEnemyUnits(rec.state.nodes[nodeId]) === 0) {
      if (getTotalRevUnits(rec.state.nodes[nodeId]) === 0 && supportNode) {
        // Advance 1 unit from supporting neighbor into captured stronghold
        const n = rec.state.nodes[supportNode];
        const moveType = REV_UNIT_TYPES.find((u) => n.units[u] > 0);
        if (moveType) {
          rec.emit({ type: 'MOVE_UNITS', fromNode: supportNode, toNode: nodeId, unitType: moveType, count: 1 });
        }
      }
      rec.emit({ type: 'SET_CONTROL', nodeId, control: 'revolutionary' });
      rec.log('player', `Assault on ${node.name} succeeded (${roll}+${totalModifier} vs ${enemyDefense}) — stronghold liberated!`);
    } else {
      rec.log('player', `Assault on ${node.name} (${roll}+${totalModifier} vs ${enemyDefense}) eliminated 1 ${removed?.toUpperCase()} unit.`);
    }
    return true;
  } else {
    // Repulsed: if local friendly units exist, take 1 loss on a roll of 1-2
    if (roll <= 2 && getTotalRevUnits(rec.state.nodes[nodeId]) > 0) {
      removeOneRevUnit(rec, nodeId);
      rec.log('player', `Assault on ${node.name} repulsed (${roll}+${totalModifier} vs ${enemyDefense}); 1 revolutionary unit lost.`);
    } else {
      rec.log('player', `Assault on ${node.name} stalled (${roll}+${totalModifier} vs ${enemyDefense}).`);
    }
    return false;
  }
}

function triggerPhase2Transition(rec: EventRecorder, reason: string) {
  if (rec.state.flags.phase2Triggered) return;
  // Inject mid + late waves if not yet injected
  const missingCards: string[] = [];
  if (!rec.state.wavesInjected.mid) {
    missingCards.push(...CARDS_DATA.revolutionary_deck.filter((c) => c.wave === 'mid').map((c) => c.id));
  }
  if (!rec.state.wavesInjected.late) {
    missingCards.push(...CARDS_DATA.revolutionary_deck.filter((c) => c.wave === 'late').map((c) => c.id));
  }
  const combinedRevDeck = rec.shuffle([...rec.state.revDeck, ...missingCards]);

  // Phase 2 deck initially uses W01-W05 shuffled; W06 (Kádár) is injected on Day 12 (Nov 3) Dawn
  const baseP2 = CARDS_DATA.soviet_phase2_deck.filter((c) => c.id !== 'W06').map((c) => c.id);
  const fullP2 = rec.shuffle(baseP2);

  rec.emit({
    type: 'TRIGGER_PHASE_2',
    newSovietDeckOrder: fullP2,
    newRevDeckOrder: combinedRevDeck,
  });
  if (!rec.state.wavesInjected.mid) {
    rec.emit({ type: 'INJECT_WAVE', wave: 'mid', newDeckOrder: combinedRevDeck });
  }
  if (!rec.state.wavesInjected.late) {
    rec.emit({ type: 'INJECT_WAVE', wave: 'late', newDeckOrder: combinedRevDeck });
  }
  rec.emit({
    type: 'BANNER_CALLOUT',
    title: 'OPERATION WHIRLWIND',
    subtitle: reason,
    tone: 'crimson',
  });
  rec.log('system', `PHASE 2 BEGINS — Operation Whirlwind! (${reason})`);
}

function checkImmediateDefeat(rec: EventRecorder): boolean {
  if (rec.state.gameOver) return true;

  if (rec.state.nodes.parliament.control === 'soviet' || rec.state.nodes.parliament.control === 'avh') {
    rec.emit({
      type: 'GAME_OVER',
      isVictory: false,
      reason: 'Parliament has fallen to enemy forces. The revolutionary government collapses.',
      finalLegacy: rec.state.legacy,
      tierTitle: 'Government Overthrown',
    });
    return true;
  }

  if (getBudapestRevStrongholdCount(rec.state) === 0) {
    rec.emit({
      type: 'GAME_OVER',
      isVictory: false,
      reason: 'All Budapest strongholds have fallen. Resistance is extinguished.',
      finalLegacy: rec.state.legacy,
      tierTitle: 'Total Defeat',
    });
    return true;
  }

  if (rec.state.day < 9 && rec.state.kremlinAlarm >= 10) {
    rec.emit({
      type: 'GAME_OVER',
      isVictory: false,
      reason: 'Kremlin Alarm hit 10 before October 31, triggering premature total collapse.',
      finalLegacy: rec.state.legacy,
      tierTitle: 'Premature Suppression',
    });
    return true;
  }

  return false;
}

/* -------------------------------------------------------------------------- */
/*                          1. DAWN & HEADLINE PLANNERS                       */
/* -------------------------------------------------------------------------- */

export function planDawnAndHeadline(state: GameState): PlanResult {
  const rec = new EventRecorder(state);
  const nextDay = state.day + 1;

  if (nextDay > CONFIG_DATA.total_days) {
    const score = evaluateFinalLegacy(rec.state);
    rec.emit({
      type: 'GAME_OVER',
      isVictory: true,
      reason: 'You survived until the close of November 4, securing Hungary’s democratic legacy.',
      finalLegacy: score.total,
      tierTitle: score.tierTitle,
    });
    return { finalState: rec.state, events: rec.events };
  }

  rec.emit({ type: 'SET_STEP', step: 'DAWN_SUPPLY' });
  rec.emit({ type: 'ADVANCE_DAY', day: nextDay });
  rec.emit({
    type: 'SET_IMPULSE',
    impulse: 1,
    maxImpulses: rec.state.phase === 2 ? CONFIG_DATA.phases.phase_2.impulses_per_day : CONFIG_DATA.phases.phase_1.impulses_per_day,
  });

  // Reset daily flags & pinned strongholds
  for (const id of ALL_BUDAPEST_IDS) {
    if (rec.state.nodes[id].pinned) {
      rec.emit({ type: 'SET_NODE_PINNED', nodeId: id, pinned: false });
    }
  }
  if (rec.state.flags.radioJammedToday) {
    rec.emit({ type: 'SET_FLAG', key: 'radioJammedToday', value: false });
  }
  if (rec.state.flags.budaPestSeveredToday) {
    rec.emit({ type: 'SET_FLAG', key: 'budaPestSeveredToday', value: false });
  }
  if (rec.state.flags.reformsToday) {
    rec.emit({ type: 'SET_FLAG', key: 'reformsToday', value: false });
  }

  // Inject Mid wave on Day 4 (Oct 26) and Late wave on Day 8 (Oct 30)
  if (nextDay >= 4 && !rec.state.wavesInjected.mid) {
    const midIds = CARDS_DATA.revolutionary_deck.filter((c) => c.wave === 'mid').map((c) => c.id);
    const merged = rec.shuffle([...rec.state.revDeck, ...midIds]);
    rec.emit({ type: 'INJECT_WAVE', wave: 'mid', newDeckOrder: merged });
    rec.log('dawn', 'Mid-revolution cards (Oct 26–29) shuffled into the Revolutionary deck.');
  }
  if (nextDay >= 8 && !rec.state.wavesInjected.late) {
    const lateIds = CARDS_DATA.revolutionary_deck.filter((c) => c.wave === 'late').map((c) => c.id);
    const merged = rec.shuffle([...rec.state.revDeck, ...lateIds]);
    rec.emit({ type: 'INJECT_WAVE', wave: 'late', newDeckOrder: merged });
    rec.log('dawn', 'Late-revolution cards (Oct 30–Nov 4) shuffled into the Revolutionary deck.');
  }

  // Day 12 (Nov 3) Dawn: insert W06 at the bottom of the Phase 2 Soviet draw pile;
  // Day 13 (Nov 4) Dawn: if W06 has still not fired, move it to the top so it fires on Nov 4.
  if (nextDay === 12 && rec.state.phase === 2 && !rec.state.flags.kadarInjected) {
    rec.emit({ type: 'INJECT_SOVIET_CARD', cardId: 'W06', positionIndex: rec.state.sovietDeck.length });
    rec.emit({ type: 'SET_FLAG', key: 'kadarInjected', value: true });
    rec.log('dawn', "Moscow places Kádár's Counter-Government at the bottom of the Nov 3 AI deck.");
  } else if (
    nextDay >= 13 &&
    rec.state.phase === 2 &&
    !rec.state.sovietRemoved.includes('W06') &&
    !rec.state.sovietDiscard.includes('W06')
  ) {
    rec.emit({ type: 'INJECT_SOVIET_CARD', cardId: 'W06', positionIndex: 0, moveIfPresent: true });
    rec.emit({ type: 'SET_FLAG', key: 'kadarInjected', value: true });
    rec.log('dawn', "Kádár's Counter-Government rises to the top of the Nov 4 Soviet AI deck!");
  }

  // Regional Hub Supply Collection
  let supplyGain = 0;
  if (rec.state.tracks.west_track.hubControlled && !rec.state.tracks.west_track.avhBlockade && rec.state.tracks.west_track.sovietPosition < 1) {
    supplyGain += 1;
  }
  if (rec.state.flags.csepelBonusActive && rec.state.nodes.csepel_island.control === 'revolutionary') {
    supplyGain += 1;
  }
  if (supplyGain > 0) {
    rec.emit({ type: 'CHANGE_SUPPLY', delta: supplyGain });
  }
  if (
    rec.state.phase === 1 &&
    rec.state.tracks.northeast_track.hubControlled &&
    !rec.state.tracks.northeast_track.avhBlockade &&
    rec.state.tracks.northeast_track.sovietPosition < 2
  ) {
    // Miskolc sends +1 Rebel to Csepel Island on even days
    if (nextDay % 2 === 0 && rec.state.nodes.csepel_island.control === 'revolutionary') {
      rec.emit({ type: 'ADD_UNITS', nodeId: 'csepel_island', unitType: 'militia', count: 1 });
      rec.log('dawn', 'Miskolc Workers’ train arrives at Csepel Island (+1 Rebel cube).');
    }
  }

  // Hand Refill: 5 in Phase 1, 4 in Phase 2, 3 on Nov 4 if Kádár active
  let targetHand = rec.state.phase === 1 ? 5 : 4;
  if (nextDay === 13 && rec.state.flags.kadarActive) {
    targetHand = 3;
  }
  const extraDraw = rec.state.flags.extraDrawNextDawn ? 1 : 0;
  if (extraDraw > 0) {
    rec.emit({ type: 'SET_FLAG', key: 'extraDrawNextDawn', value: false });
  }
  const finalTarget = targetHand + extraDraw;

  while (rec.state.revHand.length < finalTarget) {
    if (rec.state.revDeck.length === 0) {
      if (rec.state.revDiscard.length === 0) break;
      const reshuffled = rec.shuffle(rec.state.revDiscard);
      rec.emit({ type: 'RESHUFFLE_REV_DECK', newDeckOrder: reshuffled });
    }
    const top = rec.state.revDeck[0];
    if (!top) break;
    rec.emit({ type: 'DRAW_REV_CARD', cardId: top });
  }

  const headline = HEADLINES.find((h) => h.day === nextDay) ?? HEADLINES[0];
  rec.emit({ type: 'SHOW_HEADLINE', headline });
  rec.log('dawn', `Dawn of ${getDateLabel(nextDay)} (Day ${nextDay}/13). Supply +${supplyGain}.`);

  return { finalState: rec.state, events: rec.events };
}

export function planResolveHeadline(state: GameState): PlanResult {
  const rec = new EventRecorder(state);
  const hl = rec.state.activeHeadline;
  if (!hl) {
    rec.emit({ type: 'SET_STEP', step: 'ACTION_IMPULSES' });
    return { finalState: rec.state, events: rec.events };
  }

  rec.emit({ type: 'RESOLVE_HEADLINE' });
  rec.log('headline', `${hl.date}: ${hl.title} — ${hl.effectSummary}`);

  switch (hl.effectId) {
    case 'DAY1_MARCH':
      rec.emit({ type: 'ADD_UNITS', nodeId: 'parliament', unitType: 'militia', count: 1 });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'radio_building', unitType: 'avh', count: 1 });
      break;
    case 'DAY2_KILIAN':
      rec.emit({ type: 'ADD_UNITS', nodeId: 'corvin_kilian', unitType: 'militia', count: 1 });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'koztarsasag_sq', unitType: 'soviet', count: 1 });
      syncNodeControlAfterChange(rec, 'corvin_kilian');
      break;
    case 'DAY3_BLOODY_THURSDAY':
      rec.emit({ type: 'CHANGE_ALARM', delta: 1 });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'koztarsasag_sq', unitType: 'avh', count: 1 });
      break;
    case 'DAY4_WORKERS':
      rec.emit({ type: 'ADD_UNITS', nodeId: 'csepel_island', unitType: 'militia', count: 1 });
      rec.emit({ type: 'CHANGE_SUPPLY', delta: 1 });
      break;
    case 'DAY5_ARMISTICE':
      if (rec.state.nodes.parliament.control === 'revolutionary') {
        rec.emit({ type: 'CHANGE_LEGACY', delta: 1 });
      }
      if (rec.state.nodes.szena_square.control === 'revolutionary') {
        rec.emit({ type: 'ADD_UNITS', nodeId: 'szena_square', unitType: 'militia', count: 1 });
      }
      break;
    case 'DAY6_NAGY_BROADCAST': {
      rec.emit({ type: 'CHANGE_ALARM', delta: 1 });
      const avhNode = ALL_BUDAPEST_IDS.find((id) => rec.state.nodes[id].units.avh > 0);
      if (avhNode) {
        rec.emit({ type: 'REMOVE_UNITS', nodeId: avhNode, unitType: 'avh', count: 1 });
        syncNodeControlAfterChange(rec, avhNode);
      }
      break;
    }
    case 'DAY7_PULLBACK': {
      const sovNode = ALL_BUDAPEST_IDS.find((id) => rec.state.nodes[id].units.soviet > 0);
      if (sovNode) {
        rec.emit({ type: 'REMOVE_UNITS', nodeId: sovNode, unitType: 'soviet', count: 1 });
        syncNodeControlAfterChange(rec, sovNode);
      }
      break;
    }
    case 'DAY8_PARTY_HQ':
      if (rec.state.nodes.radio_building.control === 'revolutionary') {
        rec.emit({ type: 'CHANGE_LEGACY', delta: 1 });
      }
      break;
    case 'DAY9_MULTIPARTY':
      rec.emit({ type: 'CHANGE_ALARM', delta: 1 });
      break;
    case 'DAY10_ENCIRCLEMENT':
      if (rec.state.nodes.parliament.control === 'revolutionary') {
        rec.emit({ type: 'CHANGE_LEGACY', delta: 1 });
      }
      rec.emit({ type: 'ADVANCE_TRACK', trackId: 'northeast_track', delta: 1 });
      break;
    case 'DAY11_SUEZ_PRESSURE':
      rec.emit({ type: 'ADVANCE_TRACK', trackId: 'east_track', delta: 1 });
      if (isWestTrackOpen(rec.state)) {
        rec.emit({ type: 'CHANGE_SUPPLY', delta: 1 });
      }
      break;
    case 'DAY12_TOKOL':
      if (rec.state.tracks.east_track.sovietPosition >= 2 && !rec.state.flags.maleterCaptured) {
        rec.emit({ type: 'SET_FLAG', key: 'maleterCaptured', value: true });
        rec.log('headline', 'Pál Maléter arrested at Tököl Airfield! Army units suffer -1 combat.');
      }
      rec.emit({ type: 'ADVANCE_TRACK', trackId: 'south_track', delta: 1 });
      break;
    case 'DAY13_WHIRLWIND':
      if (rec.state.bridges.margaret_bridge.state === 'open') {
        rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: 'margaret_bridge', state: 'soviet' });
      } else if (rec.state.bridges.margaret_bridge.state === 'barricaded') {
        rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: 'margaret_bridge', state: 'open' });
      } else {
        rec.emit({ type: 'ADD_UNITS', nodeId: 'parliament', unitType: 'soviet', count: 1 });
      }
      rec.emit({ type: 'ADD_UNITS', nodeId: 'corvin_kilian', unitType: 'soviet', count: 1 });
      break;
  }

  if (!checkImmediateDefeat(rec)) {
    rec.emit({ type: 'SET_STEP', step: 'ACTION_IMPULSES' });
  }

  return { finalState: rec.state, events: rec.events };
}

/* -------------------------------------------------------------------------- */
/*                       2. CARD PLAY & FRICTION ENGINE                       */
/* -------------------------------------------------------------------------- */

function resolveFrictionEffect(rec: EventRecorder, cardId: string) {
  switch (cardId) {
    case 'R07': {
      // Bloody Thursday: Remove 1 unit from Parliament; place 1 AVH in Pest
      removeOneRevUnit(rec, 'parliament');
      syncNodeControlAfterChange(rec, 'parliament');
      const pestTarget =
        rec.state.nodes.koztarsasag_sq.control !== 'revolutionary'
          ? 'koztarsasag_sq'
          : 'radio_building';
      rec.emit({ type: 'ADD_UNITS', nodeId: pestTarget, unitType: 'avh', count: 1 });
      rec.log('player', 'Friction — Bloody Thursday: -1 unit at Parliament; +1 ÁVH in Pest.');
      break;
    }
    case 'R08': {
      // AVH Rooftop Snipers: Pin 1 unpinned Pest stronghold
      const pestTarget = PEST_PRIORITY.find(
        (id) => rec.state.nodes[id].control === 'revolutionary' && !rec.state.nodes[id].pinned
      );
      if (pestTarget) {
        rec.emit({ type: 'SET_NODE_PINNED', nodeId: pestTarget, pinned: true });
        rec.log('player', `Friction — ÁVH Snipers pin ${rec.state.nodes[pestTarget].name} (spend 1 Supply or Reserve to clear).`);
      } else {
        rec.log('player', 'Friction — ÁVH Snipers find no unpinned Pest stronghold.');
      }
      break;
    }
    case 'R13': {
      // Koztarsasag Sq Lynchings: Clear all AVH from Koztarsasag Sq, Alarm +2, -1 Legacy
      const avhCount = rec.state.nodes.koztarsasag_sq.units.avh;
      if (avhCount > 0) {
        rec.emit({ type: 'REMOVE_UNITS', nodeId: 'koztarsasag_sq', unitType: 'avh', count: avhCount });
        syncNodeControlAfterChange(rec, 'koztarsasag_sq');
      }
      rec.emit({ type: 'CHANGE_ALARM', delta: 2 });
      rec.emit({ type: 'CHANGE_LEGACY', delta: -1 });
      rec.log('player', 'Friction — Köztársaság Sq. Lynchings: ÁVH cleared, but Alarm +2 & Legacy -1.');
      break;
    }
    case 'R14': {
      // Suez Crisis: Alarm +2, Radio Building no longer discards Soviet AI cards in Phase 2
      rec.emit({ type: 'CHANGE_ALARM', delta: 2 });
      rec.emit({ type: 'SET_FLAG', key: 'suezCrisisActive', value: true });
      rec.log('player', 'Friction — The Suez Crisis: Alarm +2; Western attention distracted from Radio.');
      break;
    }
    case 'R19': {
      // The Tokol Trap: If Tokol Airfield is Soviet-controlled (pos >= 2), capture Maleter
      rec.emit({ type: 'ADVANCE_TRACK', trackId: 'east_track', delta: 1 });
      if (rec.state.tracks.east_track.sovietPosition >= 2) {
        rec.emit({ type: 'SET_FLAG', key: 'maleterCaptured', value: true });
        rec.log('player', 'Friction — The Tököl Trap: Pál Maléter captured! Army combat -1.');
      } else {
        rec.log('player', 'Friction — The Tököl Trap: Soviet column advances toward Tököl Airfield.');
      }
      break;
    }
    case 'R20': {
      // Severed Communications: Discard 1 random card & Buda/Pest cannot coordinate today
      rec.emit({ type: 'SET_FLAG', key: 'budaPestSeveredToday', value: true });
      if (rec.state.revHand.length > 0) {
        const r = nextRand(rec.state.rngSeed);
        rec.emit({ type: 'SET_RNG_SEED', seed: r.nextSeed });
        const idx = Math.floor(r.value * rec.state.revHand.length);
        const dropId = rec.state.revHand[idx];
        rec.emit({ type: 'DISCARD_REV_CARD', cardId: dropId, fromHand: true });
        rec.log('player', `Friction — Severed Communications: ${REV_CARDS_BY_ID[dropId]?.name} discarded; Buda & Pest severed today.`);
      } else {
        rec.log('player', 'Friction — Severed Communications: Buda & Pest links severed today.');
      }
      break;
    }
  }
}

export function canPlayCardAsEvent(state: GameState, cardId: string): { ok: boolean; reason?: string } {
  const card = REV_CARDS_BY_ID[cardId];
  if (!card) return { ok: false, reason: 'Unknown card.' };
  if (card.id === 'R10' && state.nodes.parliament.control !== 'revolutionary') {
    return { ok: false, reason: 'Requires Revolutionary control of Parliament.' };
  }
  if (card.id === 'R15' && state.nodes.parliament.control !== 'revolutionary') {
    return { ok: false, reason: 'Requires Revolutionary control of Parliament.' };
  }
  if (card.id === 'R18') {
    if (state.day !== 13) return { ok: false, reason: 'May only be played on Nov 4 (Day 13).' };
    if (
      state.nodes.parliament.control !== 'revolutionary' &&
      state.nodes.radio_building.control !== 'revolutionary'
    ) {
      return { ok: false, reason: 'Requires Parliament or Radio Building.' };
    }
  }
  return { ok: true };
}

export function planPlayCardForOps(state: GameState, cardId: string): PlanResult {
  const rec = new EventRecorder(state);
  const card = REV_CARDS_BY_ID[cardId];
  if (!card || !rec.state.revHand.includes(cardId) || rec.state.opsSession) {
    return { finalState: rec.state, events: rec.events };
  }

  rec.emit({
    type: 'CARD_STAGE_START',
    staged: {
      side: 'rev',
      cardId: card.id,
      name: card.name,
      subtitle: `${card.ops} Ops (${card.faction})`,
      mode: 'ops',
    },
  });

  // Remove from hand (discard unless friction + one_time)
  if (card.is_friction && card.one_time) {
    rec.emit({ type: 'REMOVE_REV_CARD', cardId: card.id, fromHand: true });
  } else {
    rec.emit({ type: 'DISCARD_REV_CARD', cardId: card.id, fromHand: true });
  }

  if (card.is_friction) {
    resolveFrictionEffect(rec, card.id);
    if (checkImmediateDefeat(rec)) {
      rec.emit({ type: 'CARD_STAGE_CLEAR' });
      return { finalState: rec.state, events: rec.events };
    }
  }

  rec.emit({ type: 'CARD_STAGE_CLEAR' });
  rec.emit({
    type: 'START_OPS_SESSION',
    session: {
      cardId: card.id,
      cardName: card.name,
      faction: card.faction,
      opsTotal: card.ops,
      opsRemaining: card.ops,
      isReserve: false,
      selectedAction: null,
      moveFromNode: null,
    },
  });
  rec.log('player', `Played "${card.name}" for ${card.ops} Ops (${card.faction}).`);

  return { finalState: rec.state, events: rec.events };
}

export function planPlayCardForReserve(state: GameState, cardId: string): PlanResult {
  const rec = new EventRecorder(state);
  const card = REV_CARDS_BY_ID[cardId];
  if (!card || !rec.state.revHand.includes(cardId) || rec.state.opsSession) {
    return { finalState: rec.state, events: rec.events };
  }

  rec.emit({
    type: 'CARD_STAGE_START',
    staged: {
      side: 'rev',
      cardId: card.id,
      name: card.name,
      subtitle: 'Emergency Reserve (1 Op)',
      mode: 'reserve',
    },
  });
  rec.emit({ type: 'DISCARD_REV_CARD', cardId: card.id, fromHand: true });

  let frictionSuppressed = true;
  if (card.is_friction) {
    if (rec.state.supply >= 1) {
      rec.emit({ type: 'CHANGE_SUPPLY', delta: -1 });
      rec.log('player', `Reserve "${card.name}": Spent 1 Supply to suppress Friction (+1 Op).`);
    } else {
      frictionSuppressed = false;
      resolveFrictionEffect(rec, card.id);
      if (checkImmediateDefeat(rec)) {
        rec.emit({ type: 'CARD_STAGE_CLEAR' });
        return { finalState: rec.state, events: rec.events };
      }
    }
  }

  // Clear 1 active friction condition if any; otherwise +1 Supply (only for non-Friction cards)
  if (frictionSuppressed) {
    const pinnedNode = ALL_BUDAPEST_IDS.find((id) => rec.state.nodes[id].pinned);
    if (pinnedNode) {
      rec.emit({ type: 'SET_NODE_PINNED', nodeId: pinnedNode, pinned: false });
      rec.log('player', `Reserve "${card.name}" cleared snipers at ${rec.state.nodes[pinnedNode].name} (+1 Op).`);
    } else if (rec.state.flags.budaPestSeveredToday) {
      rec.emit({ type: 'SET_FLAG', key: 'budaPestSeveredToday', value: false });
      rec.log('player', `Reserve "${card.name}" restored Buda–Pest radio links (+1 Op).`);
    } else if (rec.state.flags.radioJammedToday) {
      rec.emit({ type: 'SET_FLAG', key: 'radioJammedToday', value: false });
      rec.log('player', `Reserve "${card.name}" cleared Radio Jamming (+1 Op).`);
    } else if (!card.is_friction) {
      rec.emit({ type: 'CHANGE_SUPPLY', delta: 1 });
      rec.log('player', `Discarded "${card.name}" to Emergency Reserve (+1 Supply, +1 Op).`);
    }
  }

  rec.emit({ type: 'CARD_STAGE_CLEAR' });
  rec.emit({
    type: 'START_OPS_SESSION',
    session: {
      cardId: card.id,
      cardName: card.name,
      faction: card.faction,
      opsTotal: 1,
      opsRemaining: 1,
      isReserve: true,
      selectedAction: null,
      moveFromNode: null,
    },
  });

  return { finalState: rec.state, events: rec.events };
}

export function planPlayCardForEvent(state: GameState, cardId: string): PlanResult {
  const rec = new EventRecorder(state);
  const card = REV_CARDS_BY_ID[cardId];
  const valid = canPlayCardAsEvent(rec.state, cardId);
  if (!card || !valid.ok || !rec.state.revHand.includes(cardId) || rec.state.opsSession) {
    return { finalState: rec.state, events: rec.events };
  }

  rec.emit({
    type: 'CARD_STAGE_START',
    staged: {
      side: 'rev',
      cardId: card.id,
      name: card.name,
      subtitle: card.is_friction ? 'Friction Event' : `Event (${card.faction})`,
      mode: 'event',
    },
  });

  if (card.one_time) {
    rec.emit({ type: 'REMOVE_REV_CARD', cardId: card.id, fromHand: true });
  } else {
    rec.emit({ type: 'DISCARD_REV_CARD', cardId: card.id, fromHand: true });
  }

  if (card.alarm !== 0 && !card.is_friction) {
    rec.emit({ type: 'CHANGE_ALARM', delta: card.alarm });
  }

  let awaitingChoice = false;

  switch (card.id) {
    case 'R01':
      rec.emit({ type: 'ADD_UNITS', nodeId: 'buda_castle', unitType: 'militia', count: 1 });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'parliament', unitType: 'militia', count: 1 });
      syncNodeControlAfterChange(rec, 'parliament');
      rec.emit({ type: 'CHANGE_LEGACY', delta: 2 });
      rec.log('player', 'Event — The 16 Points: +1 Rebel at Buda Castle & Parliament, +2 Legacy.');
      break;

    case 'R02': {
      const avhTarget = PEST_PRIORITY.find((id) => rec.state.nodes[id].units.avh > 0);
      if (avhTarget) {
        rec.emit({ type: 'REMOVE_UNITS', nodeId: avhTarget, unitType: 'avh', count: 1 });
        syncNodeControlAfterChange(rec, avhTarget);
      }
      rec.emit({ type: 'CHANGE_LEGACY', delta: 1 });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'corvin_kilian', unitType: 'militia', count: 1 });
      syncNodeControlAfterChange(rec, 'corvin_kilian');
      rec.log('player', 'Event — Toppling the Stalin Statue: +1 Legacy, +1 Rebel at Corvin/Kilian.');
      break;
    }

    case 'R03': {
      const won = performRevAssault(rec, 'radio_building', 2, 'avh');
      if (won && rec.state.nodes.radio_building.control === 'revolutionary') {
        rec.emit({ type: 'CHANGE_LEGACY', delta: 2 });
        rec.log('player', 'Radio Building captured! +2 Legacy.');
      }
      break;
    }

    case 'R04':
      rec.emit({ type: 'SET_CONTROL', nodeId: 'corvin_kilian', control: 'revolutionary' });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'corvin_kilian', unitType: 'army', count: 1 });
      rec.emit({ type: 'SET_FLAG', key: 'armyUnlocked', value: true });
      rec.emit({
        type: 'BANNER_CALLOUT',
        title: 'PÁL MALÉTER JOINS THE UPRISING',
        subtitle: 'Reformist Army units unlocked!',
        tone: 'emerald',
      });
      rec.log('player', 'Event — Pál Maléter Switches Sides: Corvin/Kilian secured, Army faction unlocked!');
      break;

    case 'R05':
      rec.emit({ type: 'ADD_UNITS', nodeId: 'csepel_island', unitType: 'militia', count: 2 });
      syncNodeControlAfterChange(rec, 'csepel_island');
      rec.emit({ type: 'SET_FLAG', key: 'csepelBonusActive', value: true });
      rec.log('player', 'Event — Csepel Workers’ Council: +2 Rebels at Csepel, +1 Dawn Supply while held.');
      break;

    case 'R06': {
      const sovietNodes = ALL_BUDAPEST_IDS.filter((id) => rec.state.nodes[id].units.soviet > 0);
      if (sovietNodes.length === 1) {
        const target = sovietNodes[0];
        rec.emit({ type: 'REMOVE_UNITS', nodeId: target, unitType: 'soviet', count: 1 });
        syncNodeControlAfterChange(rec, target);
        rec.log('player', `Event — Molotov Cocktails destroyed 1 Soviet Armor at ${rec.state.nodes[target].name}!`);
      } else if (sovietNodes.length > 1) {
        awaitingChoice = true;
        rec.emit({
          type: 'SET_PENDING_CHOICE',
          choice: {
            kind: 'R06_MOLOTOV',
            cardId: 'R06',
            prompt: 'Select a Budapest stronghold to destroy 1 Soviet Armor unit with Molotov Cocktails.',
            validNodes: sovietNodes,
          },
        });
      } else {
        rec.emit({ type: 'CHANGE_SUPPLY', delta: 1 });
        rec.log('player', 'Event — Molotov Cocktails: No Soviet Armor in Budapest; +1 Supply stockpiled.');
      }
      break;
    }

    case 'R09': {
      let removed = 0;
      for (const id of ALL_BUDAPEST_IDS) {
        while (removed < 2 && rec.state.nodes[id].units.soviet > 0) {
          rec.emit({ type: 'REMOVE_UNITS', nodeId: id, unitType: 'soviet', count: 1 });
          syncNodeControlAfterChange(rec, id);
          removed++;
        }
      }
      awaitingChoice = true;
      rec.emit({
        type: 'SET_PENDING_CHOICE',
        choice: {
          kind: 'R09_FREE_BARRICADE',
          cardId: 'R09',
          prompt: 'Soviet Tactical Pullback: Choose any Open Bridge to barricade or any Revolutionary stronghold to fortify (+1).',
        },
      });
      rec.log('player', `Event — Soviet Tactical Pullback: Removed ${removed} Soviet unit(s), Alarm -1.`);
      break;
    }

    case 'R10':
      rec.emit({ type: 'CHANGE_LEGACY', delta: 3 });
      rec.log('player', 'Event — Multi-Party System Restored: +3 Legacy, Alarm +2.');
      break;

    case 'R11':
      rec.emit({ type: 'SET_TRACK_HUB_CONTROL', trackId: 'west_track', controlled: true });
      rec.emit({ type: 'SET_TRACK_AVH_BLOCKADE', trackId: 'west_track', blocked: false });
      rec.emit({ type: 'ADD_UNITS', nodeId: 'szena_square', unitType: 'militia', count: 1 });
      syncNodeControlAfterChange(rec, 'szena_square');
      if (!rec.state.flags.r11LegacyClaimed) {
        rec.emit({ type: 'CHANGE_LEGACY', delta: 1 });
        rec.emit({ type: 'SET_FLAG', key: 'r11LegacyClaimed', value: true });
        rec.log('player', 'Event — Transdanubian National Council: Győr secured, +1 Rebel at Széna Sq., +1 Legacy.');
      } else {
        rec.log('player', 'Event — Transdanubian National Council: Győr secured, +1 Rebel at Széna Sq.');
      }
      break;

    case 'R12':
      if (isWestTrackOpen(rec.state)) {
        if (!rec.state.flags.r12LegacyClaimed) {
          rec.emit({ type: 'CHANGE_LEGACY', delta: 2 });
          rec.emit({ type: 'SET_FLAG', key: 'r12LegacyClaimed', value: true });
          rec.log('player', 'Event — Red Cross & Western Press: +2 Legacy & +1 card draw next Dawn.');
        } else {
          rec.log('player', 'Event — Red Cross & Western Press: +1 card draw next Dawn.');
        }
        rec.emit({ type: 'SET_FLAG', key: 'extraDrawNextDawn', value: true });
      } else {
        rec.log('player', 'Event — Red Cross & Western Press: West Track blocked; no bonus gained.');
      }
      break;

    case 'R15':
      rec.emit({ type: 'CHANGE_LEGACY', delta: 4 });
      rec.log('player', 'Event — Withdrawal from Warsaw Pact: +4 Legacy, Alarm +2!');
      if (!rec.state.flags.phase2Triggered) {
        triggerPhase2Transition(rec, 'Warsaw Pact withdrawal forces immediate Soviet invasion!');
      }
      break;

    case 'R16':
      awaitingChoice = true;
      rec.emit({
        type: 'SET_PENDING_CHOICE',
        choice: {
          kind: 'R16_BARRICADE_DANUBE',
          cardId: 'R16',
          prompt: 'Barricade the Danube: Click up to 2 Open Bridges to barricade, then fortify Széna Sq. or Corvin/Kilian (+1).',
          bridgesRemaining: 2,
          fortRemaining: 1,
        },
      });
      break;

    case 'R17':
      rec.emit({ type: 'RETREAT_TRACK', trackId: 'northeast_track', delta: 1 });
      rec.log('player', 'Event — Miskolc Miners’ Sabotage: Northeast Soviet column pushed back 1 space.');
      break;

    case 'R18':
      rec.emit({ type: 'CHANGE_LEGACY', delta: 3 });
      rec.log('player', 'Event — Nagy’s Final Broadcast: +3 Legacy!');
      break;

    default:
      if (card.is_friction) {
        resolveFrictionEffect(rec, card.id);
      }
      break;
  }

  rec.emit({ type: 'CARD_STAGE_CLEAR' });

  if (checkImmediateDefeat(rec)) {
    return { finalState: rec.state, events: rec.events };
  }

  if (!awaitingChoice) {
    runSovietImpulseInternal(rec);
  }

  return { finalState: rec.state, events: rec.events };
}

export function planResolvePendingChoice(
  state: GameState,
  target: { nodeId?: BudapestNodeId; bridgeId?: BridgeId; skip?: boolean }
): PlanResult {
  const rec = new EventRecorder(state);
  const pc = rec.state.pendingChoice;
  if (!pc) return { finalState: rec.state, events: rec.events };

  if (pc.kind === 'R06_MOLOTOV' && target.nodeId && pc.validNodes.includes(target.nodeId)) {
    rec.emit({ type: 'REMOVE_UNITS', nodeId: target.nodeId, unitType: 'soviet', count: 1 });
    syncNodeControlAfterChange(rec, target.nodeId);
    rec.emit({ type: 'SET_PENDING_CHOICE', choice: null });
    rec.log('player', `Molotov Cocktails destroyed 1 Soviet Armor at ${rec.state.nodes[target.nodeId].name}!`);
    runSovietImpulseInternal(rec);
    return { finalState: rec.state, events: rec.events };
  }

  if (pc.kind === 'R09_FREE_BARRICADE') {
    if (target.bridgeId && rec.state.bridges[target.bridgeId].state === 'open') {
      rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: target.bridgeId, state: 'barricaded' });
      rec.log('player', `Free Barricade placed on ${rec.state.bridges[target.bridgeId].name}.`);
    } else if (
      target.nodeId &&
      rec.state.nodes[target.nodeId].control === 'revolutionary' &&
      rec.state.nodes[target.nodeId].fortification < 3
    ) {
      rec.emit({ type: 'CHANGE_FORTIFICATION', nodeId: target.nodeId, delta: 1 });
      rec.log('player', `Fortified ${rec.state.nodes[target.nodeId].name} (+1).`);
    } else if (!target.skip) {
      return { finalState: rec.state, events: rec.events };
    }
    rec.emit({ type: 'SET_PENDING_CHOICE', choice: null });
    runSovietImpulseInternal(rec);
    return { finalState: rec.state, events: rec.events };
  }

  if (pc.kind === 'R16_BARRICADE_DANUBE') {
    if (target.skip) {
      rec.emit({ type: 'SET_PENDING_CHOICE', choice: null });
      runSovietImpulseInternal(rec);
      return { finalState: rec.state, events: rec.events };
    }
    let bRem = pc.bridgesRemaining;
    let fRem = pc.fortRemaining;

    if (target.bridgeId && bRem > 0 && rec.state.bridges[target.bridgeId].state === 'open') {
      rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: target.bridgeId, state: 'barricaded' });
      rec.log('player', `Barricaded ${rec.state.bridges[target.bridgeId].name}.`);
      bRem--;
    } else if (
      target.nodeId &&
      fRem > 0 &&
      (target.nodeId === 'szena_square' || target.nodeId === 'corvin_kilian')
    ) {
      rec.emit({ type: 'CHANGE_FORTIFICATION', nodeId: target.nodeId, delta: 1 });
      rec.log('player', `Fortified ${rec.state.nodes[target.nodeId].name} (+1).`);
      fRem--;
    } else {
      return { finalState: rec.state, events: rec.events };
    }

    const openBridgeExists = Object.values(rec.state.bridges).some((b) => b.state === 'open');
    if ((bRem === 0 || !openBridgeExists) && fRem === 0) {
      rec.emit({ type: 'SET_PENDING_CHOICE', choice: null });
      runSovietImpulseInternal(rec);
    } else {
      rec.emit({
        type: 'SET_PENDING_CHOICE',
        choice: {
          ...pc,
          bridgesRemaining: openBridgeExists ? bRem : 0,
          fortRemaining: fRem,
        },
      });
    }
    return { finalState: rec.state, events: rec.events };
  }

  return { finalState: rec.state, events: rec.events };
}

/* -------------------------------------------------------------------------- */
/*                            3. OPS ACTION ENGINE                            */
/* -------------------------------------------------------------------------- */

export function getOpsActionCost(
  state: GameState,
  action: OpsActionType,
  targetNode?: BudapestNodeId
): number {
  const faction = state.opsSession?.faction ?? 'Friction';
  switch (action) {
    case 'mobilize':
      return 1;
    case 'move':
      return 1;
    case 'barricade':
      return 1;
    case 'sabotage':
      return 1;
    case 'reform':
      return faction === 'Students' ? 1 : 2;
    case 'assault':
      if (
        faction === 'Street Fighters' &&
        (targetNode === 'corvin_kilian' || targetNode === 'szena_square')
      ) {
        return 1;
      }
      return 2;
  }
}

export function planSelectOpsAction(
  state: GameState,
  action: OpsActionType | null
): PlanResult {
  const rec = new EventRecorder(state);
  if (!rec.state.opsSession) return { finalState: rec.state, events: rec.events };

  if (action === 'reform') {
    // Immediate action (requires Parliament)
    return planExecuteOpsAction(state, { type: 'reform' });
  }

  rec.emit({
    type: 'UPDATE_OPS_SESSION',
    patch: { selectedAction: action, moveFromNode: null },
  });
  return { finalState: rec.state, events: rec.events };
}

export function planExecuteOpsAction(
  state: GameState,
  cmd:
    | { type: 'mobilize'; nodeId?: BudapestNodeId; trackId?: HungaryTrackId }
    | { type: 'move'; fromNode: BudapestNodeId; toNode: BudapestNodeId }
    | { type: 'barricade'; bridgeId?: BridgeId; nodeId?: BudapestNodeId }
    | { type: 'assault'; nodeId: BudapestNodeId }
    | { type: 'reform' }
    | { type: 'sabotage'; trackId: HungaryTrackId }
): PlanResult {
  const rec = new EventRecorder(state);
  const session = rec.state.opsSession;
  if (!session) return { finalState: rec.state, events: rec.events };

  const targetNode = 'nodeId' in cmd ? cmd.nodeId : undefined;
  const cost = getOpsActionCost(rec.state, cmd.type, targetNode);
  if (session.opsRemaining < cost) {
    return { finalState: rec.state, events: rec.events };
  }

  let executed = false;
  const faction = session.faction;

  switch (cmd.type) {
    case 'mobilize': {
      if (cmd.nodeId) {
        const node = rec.state.nodes[cmd.nodeId];
        if (node.control === 'revolutionary') {
          const unitType = resolveMobilizeUnitType(rec.state, faction);
          if (!canAddRevUnitsToNode(rec.state, cmd.nodeId, unitType)) {
            break;
          }
          const desired = faction === 'Workers' && cmd.nodeId === 'csepel_island' ? 2 : 1;
          const actual = Math.min(
            desired,
            MAX_REV_UNITS_PER_NODE - getTotalRevUnits(node),
            getRemainingUnitPool(rec.state, unitType)
          );
          if (actual > 0) {
            rec.emit({ type: 'ADD_UNITS', nodeId: cmd.nodeId, unitType, count: actual });
            const unitLabel = unitType === 'militia' ? (actual === 1 ? 'Rebel' : 'Rebels') : 'Army';
            rec.log('player', `Mobilized +${actual} ${unitLabel} at ${node.name}.`);
            executed = true;
          }
        }
      } else if (cmd.trackId) {
        const tr = rec.state.tracks[cmd.trackId];
        if (tr.avhBlockade || !tr.hubControlled) {
          rec.emit({ type: 'SET_TRACK_AVH_BLOCKADE', trackId: cmd.trackId, blocked: false });
          rec.emit({ type: 'SET_TRACK_HUB_CONTROL', trackId: cmd.trackId, controlled: true });
          if (faction === 'Workers') {
            rec.emit({ type: 'CHANGE_SUPPLY', delta: 1 });
          }
          rec.log('player', `Workers secured Regional Hub on ${tr.name}.`);
          executed = true;
        }
      }
      break;
    }

    case 'move': {
      const from = rec.state.nodes[cmd.fromNode];
      const to = rec.state.nodes[cmd.toNode];
      const destCap = Math.max(0, MAX_REV_UNITS_PER_NODE - getTotalRevUnits(to));
      if (!from.pinned && destCap > 0) {
        const allowBarricaded = faction === 'Street Fighters';
        const neighbors = getAdjacentBudapestNodes(cmd.fromNode, rec.state, {
          allowBarricadedBridge: allowBarricaded,
        });
        if (neighbors.includes(cmd.toNode) && getTotalRevUnits(from) > 0) {
          const maxMove = Math.min(2, destCap);
          let leftToMove = maxMove;
          const prefOrder: RevUnitType[] = faction === 'Army' ? ['army', 'militia'] : ['militia', 'army'];
          for (const ut of prefOrder) {
            if (leftToMove <= 0) break;
            const avail = rec.state.nodes[cmd.fromNode].units[ut];
            if (avail > 0) {
              const take = Math.min(avail, leftToMove);
              rec.emit({
                type: 'MOVE_UNITS',
                fromNode: cmd.fromNode,
                toNode: cmd.toNode,
                unitType: ut,
                count: take,
              });
              leftToMove -= take;
            }
          }
          syncNodeControlAfterChange(rec, cmd.toNode);
          rec.log('player', `Moved ${maxMove - leftToMove} unit(s) from ${from.name} to ${to.name}.`);
          executed = true;
        }
      }
      break;
    }

    case 'barricade': {
      if (cmd.bridgeId) {
        const br = rec.state.bridges[cmd.bridgeId];
        if (br.state === 'open') {
          rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: cmd.bridgeId, state: 'barricaded' });
          rec.log('player', `Barricaded ${br.name}.`);
          executed = true;
        }
      } else if (cmd.nodeId) {
        const n = rec.state.nodes[cmd.nodeId];
        if (n.control === 'revolutionary' && n.fortification < 3) {
          rec.emit({ type: 'CHANGE_FORTIFICATION', nodeId: cmd.nodeId, delta: 1 });
          rec.log('player', `Built barricade fortification (+1) at ${n.name}.`);
          executed = true;
        }
      }
      break;
    }

    case 'assault': {
      const n = rec.state.nodes[cmd.nodeId];
      const hasEnemy = getTotalEnemyUnits(n) > 0;
      const canReach =
        (getTotalRevUnits(n) > 0 && !n.pinned) ||
        findStrongestFriendlyNeighbor(rec.state, cmd.nodeId, false) !== null;
      if (hasEnemy && canReach) {
        const bonus =
          faction === 'Street Fighters' && (cmd.nodeId === 'corvin_kilian' || cmd.nodeId === 'szena_square')
            ? 2
            : faction === 'Army' && rec.state.flags.armyUnlocked
              ? 1
              : 0;
        performRevAssault(rec, cmd.nodeId, bonus, 'avh');
        executed = true;
      }
      break;
    }

    case 'reform': {
      if (
        rec.state.nodes.parliament.control === 'revolutionary' &&
        !rec.state.nodes.parliament.pinned &&
        !rec.state.flags.reformsToday &&
        rec.state.flags.totalReforms < 3
      ) {
        rec.emit({ type: 'CHANGE_LEGACY', delta: 2 });
        rec.emit({ type: 'CHANGE_ALARM', delta: 1 });
        rec.emit({ type: 'SET_FLAG', key: 'reformsToday', value: true });
        rec.emit({ type: 'SET_FLAG', key: 'totalReforms', value: rec.state.flags.totalReforms + 1 });
        rec.log('player', 'Political Reform enacted at Parliament (+2 Legacy, +1 Kremlin Alarm).');
        executed = true;
      }
      break;
    }

    case 'sabotage': {
      const tr = rec.state.tracks[cmd.trackId];
      if (tr.sovietPosition > 0) {
        rec.emit({ type: 'RETREAT_TRACK', trackId: cmd.trackId, delta: 1 });
        if (faction === 'Workers' && tr.avhBlockade) {
          rec.emit({ type: 'SET_TRACK_AVH_BLOCKADE', trackId: cmd.trackId, blocked: false });
        }
        rec.log('player', `Sabotaged railways on ${tr.name} — Soviet column pushed back!`);
        executed = true;
      }
      break;
    }
  }

  if (!executed) {
    return { finalState: rec.state, events: rec.events };
  }

  const remaining = session.opsRemaining - cost;
  if (checkImmediateDefeat(rec)) {
    return { finalState: rec.state, events: rec.events };
  }

  if (remaining <= 0) {
    rec.emit({ type: 'END_OPS_SESSION' });
    runSovietImpulseInternal(rec);
  } else {
    rec.emit({
      type: 'UPDATE_OPS_SESSION',
      patch: { opsRemaining: remaining, selectedAction: null, moveFromNode: null },
    });
  }

  return { finalState: rec.state, events: rec.events };
}

export function planClearPinnedWithSupply(state: GameState, nodeId: BudapestNodeId): PlanResult {
  const rec = new EventRecorder(state);
  if (rec.state.supply < 1 || !rec.state.nodes[nodeId].pinned) {
    return { finalState: rec.state, events: rec.events };
  }
  rec.emit({ type: 'CHANGE_SUPPLY', delta: -1 });
  rec.emit({ type: 'SET_NODE_PINNED', nodeId, pinned: false });
  rec.log('player', `Spent 1 Supply to clear ÁVH snipers at ${rec.state.nodes[nodeId].name}.`);
  return { finalState: rec.state, events: rec.events };
}

export function planEndOpsSessionEarly(state: GameState): PlanResult {
  const rec = new EventRecorder(state);
  if (!rec.state.opsSession) return { finalState: rec.state, events: rec.events };
  rec.emit({ type: 'END_OPS_SESSION' });
  runSovietImpulseInternal(rec);
  return { finalState: rec.state, events: rec.events };
}

export function planPassImpulse(state: GameState): PlanResult {
  const rec = new EventRecorder(state);
  if (rec.state.step !== 'ACTION_IMPULSES' || rec.state.opsSession || rec.state.pendingChoice) {
    return { finalState: rec.state, events: rec.events };
  }
  rec.emit({ type: 'CHANGE_SUPPLY', delta: 1 });
  rec.log('player', 'Revolutionary forces regroup (+1 Supply).');
  runSovietImpulseInternal(rec);
  return { finalState: rec.state, events: rec.events };
}

/* -------------------------------------------------------------------------- */
/*                           4. SOVIET AI RESOLVER                            */
/* -------------------------------------------------------------------------- */

const OUTSKIRTS_SPILLOVER_PATH: Record<HungaryTrackId, BudapestNodeId[]> = {
  northeast_track: ['koztarsasag_sq', 'parliament'],
  east_track: ['corvin_kilian', 'radio_building', 'parliament'],
  west_track: ['szena_square', 'parliament'],
  south_track: ['moricz_zsigmond', 'buda_castle', 'parliament'],
};

function resolveEnemyAttackOnNode(
  rec: EventRecorder,
  nodeId: BudapestNodeId,
  attackStrength: number,
  attackerType: EnemyUnitType,
  spawnIfMissing: boolean
) {
  const node = rec.state.nodes[nodeId];
  if (spawnIfMissing && getTotalEnemyUnits(node) === 0) {
    rec.emit({ type: 'ADD_UNITS', nodeId, unitType: attackerType, count: 1 });
  }

  // Visible Soviet Armor cubes in the space add +1 each (max +2) to enemy assault strength
  const armorBonus = Math.min(2, rec.state.nodes[nodeId].units.soviet);
  const totalAttack = attackStrength + armorBonus;
  const revDef = 3 + getRevCombatStrength(rec.state.nodes[nodeId], rec.state);
  const roll = rec.rollD6();
  const success = roll + totalAttack >= revDef;

  rec.emit({
    type: 'COMBAT_ROLL',
    nodeId,
    attacker: 'enemy',
    roll,
    modifier: totalAttack,
    targetDefense: revDef,
    success,
  });

  if (success) {
    const heavyBreakthrough = roll + totalAttack >= revDef + 4;
    if (rec.state.nodes[nodeId].fortification > 0) {
      rec.emit({ type: 'CHANGE_FORTIFICATION', nodeId, delta: -1 });
      if (heavyBreakthrough && getTotalRevUnits(rec.state.nodes[nodeId]) > 0) {
        removeOneRevUnit(rec, nodeId);
        rec.log(
          'soviet',
          `Breakthrough at ${node.name}! (-1 Fortification, -1 unit; ${roll}+${totalAttack} vs ${revDef}).`
        );
      } else {
        rec.log(
          'soviet',
          `${node.name} barricades absorbed enemy assault (${roll}+${totalAttack} vs ${revDef}).`
        );
      }
    } else {
      const lost = removeOneRevUnit(rec, nodeId);
      if (getTotalRevUnits(rec.state.nodes[nodeId]) === 0) {
        if (getTotalEnemyUnits(rec.state.nodes[nodeId]) === 0) {
          rec.emit({ type: 'ADD_UNITS', nodeId, unitType: attackerType, count: 1 });
        }
        rec.emit({ type: 'SET_CONTROL', nodeId, control: attackerType === 'soviet' ? 'soviet' : 'avh' });
        rec.log('soviet', `${node.name} fell to ${attackerType.toUpperCase()} forces (${roll}+${totalAttack} vs ${revDef})!`);
      } else {
        rec.log('soviet', `Defenders at ${node.name} lost 1 ${lost ?? 'unit'} (${roll}+${totalAttack} vs ${revDef}).`);
      }
    }
    if (getTotalRevUnits(rec.state.nodes[nodeId]) === 0 && rec.state.nodes[nodeId].control === 'revolutionary') {
      if (getTotalEnemyUnits(rec.state.nodes[nodeId]) === 0) {
        rec.emit({ type: 'ADD_UNITS', nodeId, unitType: attackerType, count: 1 });
      }
      rec.emit({ type: 'SET_CONTROL', nodeId, control: attackerType === 'soviet' ? 'soviet' : 'avh' });
    }
  } else {
    rec.log('soviet', `Enemy attack on ${node.name} repulsed by defenders (${roll}+${totalAttack} vs ${revDef}).`);
  }
}

function resolveOutskirtsBreach(rec: EventRecorder, trackId: HungaryTrackId) {
  const path =
    rec.state.tracks[trackId].spilloverPath.length > 0
      ? rec.state.tracks[trackId].spilloverPath
      : OUTSKIRTS_SPILLOVER_PATH[trackId];
  const target =
    path.find((id) => rec.state.nodes[id].control !== 'soviet') ?? 'parliament';
  rec.emit({ type: 'ADD_UNITS', nodeId: target, unitType: 'soviet', count: 1 });
  rec.log(
    'soviet',
    `${rec.state.tracks[trackId].name} Outskirts breach spills into ${rec.state.nodes[target].name}!`
  );
  resolveEnemyAttackOnNode(rec, target, 3, 'soviet', false);
}

function resolveSovietCard(rec: EventRecorder, cardId: string) {
  const card = SOVIET_CARDS_BY_ID[cardId];
  if (!card) return;

  // Phase 1 Alarm check
  if (rec.state.phase === 1 && card.min_alarm !== undefined && rec.state.kremlinAlarm < card.min_alarm) {
    rec.log('soviet', `${card.name} stood down (Kremlin Alarm ${rec.state.kremlinAlarm} < ${card.min_alarm}).`);
    return;
  }

  switch (card.id) {
    case 'S01': {
      // AVH Counter-Raid: radio_building -> parliament
      const target: BudapestNodeId =
        rec.state.nodes.radio_building.control === 'revolutionary'
          ? 'radio_building'
          : 'parliament';
      resolveEnemyAttackOnNode(rec, target, card.strength, 'avh', true);
      break;
    }
    case 'S02': {
      // Garrison Patrol: corvin_kilian -> szena_square
      const target: BudapestNodeId =
        rec.state.nodes.corvin_kilian.control === 'revolutionary'
          ? 'corvin_kilian'
          : 'szena_square';
      rec.emit({ type: 'ADD_UNITS', nodeId: target, unitType: 'soviet', count: 1 });
      if (rec.state.kremlinAlarm >= 3) {
        resolveEnemyAttackOnNode(rec, target, card.strength, 'soviet', false);
      } else {
        rec.log('soviet', `Garrison Patrol entered ${rec.state.nodes[target].name} without firing (Alarm < 3).`);
      }
      break;
    }
    case 'S03': {
      // Secret Police Crackdown: miskolc (northeast_track) -> gyor (west_track)
      if (!rec.state.tracks.northeast_track.avhBlockade) {
        rec.emit({ type: 'SET_TRACK_AVH_BLOCKADE', trackId: 'northeast_track', blocked: true });
        rec.log('soviet', 'ÁVH Secret Police blockaded Miskolc on the Northeast Track.');
      } else if (!rec.state.tracks.west_track.avhBlockade) {
        rec.emit({ type: 'SET_TRACK_AVH_BLOCKADE', trackId: 'west_track', blocked: true });
        rec.log('soviet', 'ÁVH Secret Police blockaded Győr on the West Track, cutting supply!');
      } else {
        rec.log('soviet', 'ÁVH Crackdown maintained existing regional blockades.');
      }
      break;
    }
    case 'S04': {
      // Kremlin Hesitation
      const sovNode = ALL_BUDAPEST_IDS.find((id) => rec.state.nodes[id].units.soviet > 0);
      if (sovNode) {
        rec.emit({ type: 'REMOVE_UNITS', nodeId: sovNode, unitType: 'soviet', count: 1 });
        syncNodeControlAfterChange(rec, sovNode);
      }
      if (rec.state.kremlinAlarm <= 5) {
        rec.emit({ type: 'CHANGE_ALARM', delta: -1 });
      }
      rec.log('soviet', 'Kremlin Hesitation: Moscow debates withdrawal; 1 Soviet unit pulls back.');
      break;
    }
    case 'S05': {
      // Armored Column on the Boulevard: unbarricaded_pest -> corvin_kilian
      const unbarricadedPest = PEST_PRIORITY.find(
        (id) => rec.state.nodes[id].control === 'revolutionary' && rec.state.nodes[id].fortification === 0
      );
      const target = unbarricadedPest ?? 'corvin_kilian';
      resolveEnemyAttackOnNode(rec, target, card.strength, 'soviet', true);
      break;
    }
    case 'S06':
      rec.emit({ type: 'SET_FLAG', key: 'radioJammedToday', value: true });
      rec.log('soviet', 'Propaganda Jamming: Radio Building silenced for Twilight Legacy check today.');
      break;

    case 'W01': {
      // Zahony Border Breach: northeast_track, east_track
      for (const tId of ['northeast_track', 'east_track'] as HungaryTrackId[]) {
        if (rec.state.nodes.parliament.control === 'soviet') break;
        if (isTrackAtOutskirts(tId, rec.state)) {
          resolveOutskirtsBreach(rec, tId);
        } else {
          rec.emit({ type: 'ADVANCE_TRACK', trackId: tId, delta: 1 });
          rec.log('soviet', `${rec.state.tracks[tId].name} Soviet column advances 1 space.`);
        }
      }
      break;
    }
    case 'W02': {
      // Seal the Austrian Border: west_track, south_track
      if (isTrackAtOutskirts('west_track', rec.state)) {
        resolveOutskirtsBreach(rec, 'west_track');
      } else {
        const wasOpen = isWestTrackOpen(rec.state);
        rec.emit({ type: 'ADVANCE_TRACK', trackId: 'west_track', delta: 1 });
        if (wasOpen && rec.state.tracks.west_track.sovietPosition >= TRACK_HUB_SPACE_INDEX.west_track) {
          rec.emit({ type: 'SET_TRACK_HUB_CONTROL', trackId: 'west_track', controlled: false });
          rec.emit({ type: 'CHANGE_LEGACY', delta: -1 });
          rec.log('soviet', 'Győr falls to Soviet armor! West Supply cut and -1 Legacy.');
        } else {
          rec.log('soviet', 'West Track Soviet column advances 1 space.');
        }
      }

      if (rec.state.nodes.parliament.control === 'soviet') break;
      if (isTrackAtOutskirts('south_track', rec.state)) {
        resolveOutskirtsBreach(rec, 'south_track');
      } else {
        rec.emit({ type: 'ADVANCE_TRACK', trackId: 'south_track', delta: 1 });
        rec.log('soviet', 'South Track Soviet column advances 1 space.');
      }
      break;
    }
    case 'W03': {
      // Artillery Barrage: highest_fortification -> corvin_kilian
      let target: BudapestNodeId = 'corvin_kilian';
      let maxFort = -1;
      for (const id of ALL_BUDAPEST_IDS) {
        const n = rec.state.nodes[id];
        if (n.control === 'revolutionary' && n.fortification > maxFort) {
          maxFort = n.fortification;
          target = id;
        }
      }
      if (rec.state.nodes[target].fortification > 0) {
        rec.emit({ type: 'CHANGE_FORTIFICATION', nodeId: target, delta: -1 });
      }
      removeOneRevUnit(rec, target);
      syncNodeControlAfterChange(rec, target);
      rec.log('soviet', `Artillery Barrage battered ${rec.state.nodes[target].name} (-1 Fortification, -1 unit).`);
      break;
    }
    case 'W04': {
      // Bridgehead Push: open_bridge -> barricaded_bridge
      const bridgeOrder: BridgeId[] = ['margaret_bridge', 'chain_bridge', 'southern_bridges'];
      const openBr = bridgeOrder.find((id) => rec.state.bridges[id].state === 'open');
      const barBr = bridgeOrder.find((id) => rec.state.bridges[id].state === 'barricaded');
      if (barBr && !openBr) {
        rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: barBr, state: 'open' });
        rec.log('soviet', `Bridgehead Push demolished barricades on ${rec.state.bridges[barBr].name}.`);
      } else if (openBr) {
        rec.emit({ type: 'SET_BRIDGE_STATE', bridgeId: openBr, state: 'soviet' });
        const targetEnd = rec.state.bridges[openBr].connects[0];
        rec.emit({ type: 'ADD_UNITS', nodeId: targetEnd, unitType: 'soviet', count: 1 });
        rec.log('soviet', `Bridgehead Push seized ${rec.state.bridges[openBr].name} and crossed to ${rec.state.nodes[targetEnd].name}!`);
      } else {
        rec.log('soviet', 'Bridgehead Push stalled along the Danube.');
      }
      break;
    }
    case 'W05': {
      // Encircle Parliament
      rec.emit({ type: 'ADD_UNITS', nodeId: 'parliament', unitType: 'soviet', count: 1 });
      resolveEnemyAttackOnNode(rec, 'parliament', card.strength, 'soviet', false);
      break;
    }
    case 'W06': {
      // Kadar's Counter-Government
      rec.emit({ type: 'CHANGE_LEGACY', delta: -2 });
      rec.emit({ type: 'SET_FLAG', key: 'kadarActive', value: true });
      rec.emit({
        type: 'BANNER_CALLOUT',
        title: "KÁDÁR'S COUNTER-GOVERNMENT",
        subtitle: 'Legacy -2; Nov 4 hand limit drops to 3.',
        tone: 'crimson',
      });
      rec.log('soviet', "Kádár's Counter-Government proclaimed in Szolnok (-2 Legacy).");
      break;
    }
  }
}

function runSovietImpulseInternal(rec: EventRecorder) {
  if (checkImmediateDefeat(rec)) return;

  // Draw top Soviet card (reshuffle discard if needed)
  if (rec.state.sovietDeck.length === 0 && rec.state.sovietDiscard.length > 0) {
    const reshuffled = rec.shuffle(rec.state.sovietDiscard);
    rec.emit({ type: 'RESHUFFLE_SOVIET_DECK', newDeckOrder: reshuffled });
  }

  const cardId = rec.state.sovietDeck[0];
  if (cardId) {
    const card = SOVIET_CARDS_BY_ID[cardId];
    rec.emit({ type: 'DRAW_SOVIET_CARD', cardId });
    rec.emit({
      type: 'CARD_STAGE_START',
      staged: {
        side: 'soviet',
        cardId: card.id,
        name: card.name,
        subtitle: `${card.type} (Str ${card.strength})`,
        mode: 'ai',
        faceDown: true,
      },
    });
    rec.emit({ type: 'CARD_STAGE_FLIP' });
    resolveSovietCard(rec, cardId);

    if (card.one_time) {
      rec.emit({ type: 'REMOVE_SOVIET_CARD', cardId });
    } else {
      rec.emit({ type: 'DISCARD_SOVIET_CARD', cardId });
    }
    rec.emit({ type: 'CARD_STAGE_CLEAR' });
  }

  if (checkImmediateDefeat(rec)) return;

  // Advance Impulse or move to Twilight & Night Check
  if (rec.state.impulse < rec.state.maxImpulses) {
    rec.emit({
      type: 'SET_IMPULSE',
      impulse: rec.state.impulse + 1,
      maxImpulses: rec.state.maxImpulses,
    });
  } else {
    runTwilightAndNightInternal(rec);
  }
}

/* -------------------------------------------------------------------------- */
/*                       5. TWILIGHT & NIGHT RESOLUTION                       */
/* -------------------------------------------------------------------------- */

function runTwilightAndNightInternal(rec: EventRecorder) {
  rec.emit({ type: 'SET_STEP', step: 'TWILIGHT_ATTRITION' });

  // 1. Bridge Isolation Check (1 Supply per 2 isolated strongholds)
  const { isolated } = computeSupplyConnectivity(rec.state);
  if (isolated.length > 0) {
    const supplyNeeded = Math.ceil(isolated.length / 2);
    if (rec.state.supply >= supplyNeeded) {
      rec.emit({ type: 'CHANGE_SUPPLY', delta: -supplyNeeded });
      rec.log(
        'twilight',
        `Bridge Isolation: ${isolated.map((id) => rec.state.nodes[id].name).join(', ')} cut off (-${supplyNeeded} Supply).`
      );
    } else {
      if (rec.state.supply > 0) {
        rec.emit({ type: 'CHANGE_SUPPLY', delta: -rec.state.supply });
      }
      const target = isolated[0];
      removeOneRevUnit(rec, target);
      syncNodeControlAfterChange(rec, target);
      rec.log('twilight', `Bridge Isolation attrition: ${rec.state.nodes[target].name} lost 1 unit due to insufficient Supply.`);
    }
  }

  // 2. Radio Building Check
  if (rec.state.nodes.radio_building.control === 'revolutionary' && !rec.state.flags.radioJammedToday) {
    rec.emit({ type: 'CHANGE_LEGACY', delta: 1 });
    let msg = 'Free Radio Kossuth broadcasts to the world (+1 Legacy).';
    if (rec.state.phase === 2 && !rec.state.flags.suezCrisisActive && rec.state.sovietDeck.length > 1) {
      const burnedId = rec.state.sovietDeck[rec.state.sovietDeck.length - 1];
      // Don't burn W06 if it sits at bottom; burn top-next or non-W06
      const candidate = rec.state.sovietDeck.find((id) => id !== 'W06');
      if (candidate) {
        rec.emit({ type: 'DRAW_SOVIET_CARD', cardId: candidate });
        rec.emit({ type: 'DISCARD_SOVIET_CARD', cardId: candidate });
        msg = `Radio broadcast slows Soviet coordination (+1 Legacy; discarded ${SOVIET_CARDS_BY_ID[candidate]?.name ?? burnedId}).`;
      }
    }
    rec.log('twilight', msg);
  }

  rec.emit({ type: 'SET_STEP', step: 'NIGHT_CHECK' });
  if (checkImmediateDefeat(rec)) return;

  // Phase 2 Transition Check: End of Oct 31 (Day 9) OR Kremlin Alarm >= hidden threshold
  if (
    !rec.state.flags.phase2Triggered &&
    (rec.state.day >= 9 || rec.state.kremlinAlarm >= rec.state.flags.hiddenWhirlwindThreshold)
  ) {
    const reason =
      rec.state.day >= 9
        ? 'End of October 31 — Marshal Zhukov launches the encirclement.'
        : `Kremlin Alarm reached ${rec.state.kremlinAlarm}, triggering Moscow's invasion order!`;
    triggerPhase2Transition(rec, reason);
  }

  // End of Nov 4 (Day 13) -> Victory!
  if (rec.state.day >= CONFIG_DATA.total_days) {
    const score = evaluateFinalLegacy(rec.state);
    rec.emit({
      type: 'GAME_OVER',
      isVictory: true,
      reason: 'The Hungarian Revolution endured through November 4, writing its democratic ideals into history.',
      finalLegacy: score.total,
      tierTitle: score.tierTitle,
    });
    return;
  }

  // Automatically roll straight into next Dawn & Headline
  const nextDawn = planDawnAndHeadline(rec.state);
  for (const ev of nextDawn.events) {
    rec.emit(ev);
  }
}
