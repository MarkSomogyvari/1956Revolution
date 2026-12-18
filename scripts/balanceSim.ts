import {
  CARDS_DATA,
  REV_CARDS_BY_ID,
  SOVIET_CARDS_BY_ID,
} from '../src/data/gameData';
import {
  MAX_REV_UNITS_PER_NODE,
  canAddRevUnitsToNode,
  getAdjacentBudapestNodes,
  getTotalEnemyUnits,
  getTotalRevUnits,
  isTrackAtOutskirts,
  resolveMobilizeUnitType,
} from '../src/engine/boardHelpers';
import {
  PlanResult,
  applyEvent,
  canPlayCardAsEvent,
  createInitialState,
  getOpsActionCost,
  planClearPinnedWithSupply,
  planDawnAndHeadline,
  planEndOpsSessionEarly,
  planExecuteOpsAction,
  planPassImpulse,
  planPlayCardForEvent,
  planPlayCardForOps,
  planPlayCardForReserve,
  planResolveHeadline,
  planResolvePendingChoice,
} from '../src/engine/gameEngine';
import { nextRand } from '../src/engine/rng';
import {
  BudapestNodeId,
  GameState,
  HungaryTrackId,
  TabletopEvent,
} from '../src/types/game';

export type StrategyName =
  | 'random'
  | 'turtler'
  | 'reform_rusher'
  | 'balanced_tactician'
  | 'parliament_bunker';

interface SimRng {
  seed: number;
}

function simRand(rng: SimRng): number {
  const r = nextRand(rng.seed);
  rng.seed = r.nextSeed;
  return r.value;
}

function pickRandom<T>(arr: readonly T[], rng: SimRng): T {
  return arr[Math.floor(simRand(rng) * arr.length)];
}

const ALL_NODES: BudapestNodeId[] = [
  'parliament',
  'radio_building',
  'koztarsasag_sq',
  'corvin_kilian',
  'csepel_island',
  'szena_square',
  'buda_castle',
  'moricz_zsigmond',
];

const ALL_TRACKS: HungaryTrackId[] = [
  'northeast_track',
  'east_track',
  'west_track',
  'south_track',
];

function getLegalOpsCommands(state: GameState) {
  const session = state.opsSession;
  if (!session) return [];
  const cmds: Array<Parameters<typeof planExecuteOpsAction>[1]> = [];
  const ops = session.opsRemaining;

  // Mobilize
  if (ops >= getOpsActionCost(state, 'mobilize')) {
    const unitType = resolveMobilizeUnitType(state, session.faction);
    for (const nodeId of ALL_NODES) {
      if (state.nodes[nodeId].control === 'revolutionary' && canAddRevUnitsToNode(state, nodeId, unitType)) {
        cmds.push({ type: 'mobilize', nodeId });
      }
    }
    for (const trackId of ALL_TRACKS) {
      if (state.tracks[trackId].avhBlockade || !state.tracks[trackId].hubControlled) {
        cmds.push({ type: 'mobilize', trackId });
      }
    }
  }

  // Move
  if (ops >= getOpsActionCost(state, 'move')) {
    for (const fromNode of ALL_NODES) {
      if (state.nodes[fromNode].pinned || getTotalRevUnits(state.nodes[fromNode]) === 0) continue;
      const adj = getAdjacentBudapestNodes(fromNode, state, { respectDanubeSever: true });
      for (const toNode of adj) {
        if (getTotalRevUnits(state.nodes[toNode]) < MAX_REV_UNITS_PER_NODE) {
          cmds.push({ type: 'move', fromNode, toNode });
        }
      }
    }
  }

  // Fortify
  if (ops >= getOpsActionCost(state, 'fortify')) {
    for (const nodeId of ALL_NODES) {
      if (
        state.nodes[nodeId].control === 'revolutionary' &&
        state.nodes[nodeId].fortification < 3
      ) {
        cmds.push({ type: 'fortify', nodeId });
      }
    }
  }

  // Assault
  for (const nodeId of ALL_NODES) {
    if (getTotalEnemyUnits(state.nodes[nodeId]) === 0) continue;
    const cost = getOpsActionCost(state, 'assault', nodeId);
    if (ops < cost) continue;
    const hasLocal = getTotalRevUnits(state.nodes[nodeId]) > 0 && !state.nodes[nodeId].pinned;
    const adjRev = getAdjacentBudapestNodes(nodeId, state).some(
      (nb) =>
        state.nodes[nb].control === 'revolutionary' &&
        !state.nodes[nb].pinned &&
        getTotalRevUnits(state.nodes[nb]) > 0
    );
    if (hasLocal || adjRev) {
      cmds.push({ type: 'assault', nodeId });
    }
  }

  // Reform
  if (
    ops >= getOpsActionCost(state, 'reform') &&
    state.nodes.parliament.control === 'revolutionary' &&
    !state.nodes.parliament.pinned &&
    !state.flags.reformsToday &&
    state.flags.totalReforms < 3
  ) {
    cmds.push({ type: 'reform' });
  }

  // Sabotage
  if (ops >= getOpsActionCost(state, 'sabotage')) {
    for (const trackId of ALL_TRACKS) {
      if (state.tracks[trackId].sovietPosition > 0) {
        cmds.push({ type: 'sabotage', trackId });
      }
    }
  }

  return cmds;
}

function chooseCardPlay(
  state: GameState,
  strategy: StrategyName,
  rng: SimRng
): { cardId: string; mode: 'ops' | 'event' | 'reserve' } {
  const hand = state.revHand;

  if (strategy === 'random') {
    const cardId = pickRandom(hand, rng);
    const modes: Array<'ops' | 'event' | 'reserve'> = ['ops', 'reserve'];
    if (canPlayCardAsEvent(state, cardId).ok) modes.push('event');
    return { cardId, mode: pickRandom(modes, rng) };
  }

  if (strategy === 'parliament_bunker') {
    // Suppress friction via reserve; otherwise always maximize Ops
    const friction = hand.find((id) => REV_CARDS_BY_ID[id].is_friction);
    if (friction) return { cardId: friction, mode: 'reserve' };
    const sorted = [...hand].sort((a, b) => REV_CARDS_BY_ID[b].ops - REV_CARDS_BY_ID[a].ops);
    return { cardId: sorted[0], mode: 'ops' };
  }

  if (strategy === 'turtler') {
    // Suppress friction; play pure defensive events (R04, R05, R06, R09, R16, R17) when helpful; otherwise highest Ops
    const friction = hand.find((id) => REV_CARDS_BY_ID[id].is_friction);
    if (friction) return { cardId: friction, mode: 'reserve' };

    for (const cid of ['R04', 'R05', 'R09', 'R16', 'R17']) {
      if (hand.includes(cid) && canPlayCardAsEvent(state, cid).ok) {
        if (cid === 'R09' && Object.values(state.nodes).every((n) => n.units.soviet === 0)) continue;
        if (cid === 'R17' && state.tracks.northeast_track.sovietPosition === 0) continue;
        return { cardId: cid, mode: 'event' };
      }
    }
    if (
      hand.includes('R06') &&
      Object.values(state.nodes).some((n) => n.units.soviet > 0)
    ) {
      return { cardId: 'R06', mode: 'event' };
    }
    const sorted = [...hand].sort((a, b) => REV_CARDS_BY_ID[b].ops - REV_CARDS_BY_ID[a].ops);
    return { cardId: sorted[0], mode: 'ops' };
  }

  if (strategy === 'reform_rusher') {
    // Suppress friction except R13 if useful, chase all Legacy events aggressively
    for (const cid of ['R18', 'R15', 'R10', 'R01', 'R12', 'R03', 'R02', 'R11', 'R04']) {
      if (hand.includes(cid) && canPlayCardAsEvent(state, cid).ok) {
        return { cardId: cid, mode: 'event' };
      }
    }
    const friction = hand.find((id) => REV_CARDS_BY_ID[id].is_friction);
    if (friction) return { cardId: friction, mode: 'reserve' };
    // Prefer Students card for 1-Op Reform
    const stu = hand.find((id) => REV_CARDS_BY_ID[id].faction === 'Students');
    if (stu) return { cardId: stu, mode: 'ops' };
    const sorted = [...hand].sort((a, b) => REV_CARDS_BY_ID[b].ops - REV_CARDS_BY_ID[a].ops);
    return { cardId: sorted[0], mode: 'ops' };
  }

  // balanced_tactician (skilled human proxy)
  // 1. Suppress harmful friction cards via Reserve if Supply >= 1 (if Supply == 0, try to play a low-Op non-friction card for Reserve +1 Supply first!)
  const friction = hand.find((id) => REV_CARDS_BY_ID[id].is_friction);
  if (friction) {
    if (state.supply >= 1) {
      return { cardId: friction, mode: 'reserve' };
    }
    const nonFricLow = [...hand]
      .filter((id) => !REV_CARDS_BY_ID[id].is_friction && !REV_CARDS_BY_ID[id].one_time)
      .sort((a, b) => REV_CARDS_BY_ID[a].ops - REV_CARDS_BY_ID[b].ops)[0];
    if (nonFricLow && REV_CARDS_BY_ID[nonFricLow].ops === 1) {
      return { cardId: nonFricLow, mode: 'reserve' };
    }
  }

  // 2. If Nagy's Final Broadcast (R18) is playable on Day 13 -> immediate +3 Legacy
  if (hand.includes('R18') && canPlayCardAsEvent(state, 'R18').ok) {
    return { cardId: 'R18', mode: 'event' };
  }

  // 3. Key Phase 1 & 2 high-value setup events
  if (hand.includes('R04') && canPlayCardAsEvent(state, 'R04').ok) {
    return { cardId: 'R04', mode: 'event' }; // Unlock Army & Corvin/Kilian
  }
  if (hand.includes('R05') && !state.flags.csepelBonusActive) {
    return { cardId: 'R05', mode: 'event' }; // Csepel +2 Workers + Supply engine
  }
  if (
    hand.includes('R03') &&
    state.nodes.radio_building.control !== 'revolutionary' &&
    getTotalRevUnits(state.nodes.parliament) + getTotalRevUnits(state.nodes.buda_castle) >= 2
  ) {
    return { cardId: 'R03', mode: 'event' }; // Siege of Radio Building
  }
  if (
    hand.includes('R06') &&
    Object.values(state.nodes).some((n) => n.units.soviet > 0)
  ) {
    return { cardId: 'R06', mode: 'event' }; // Auto-kill Soviet armor
  }
  if (
    hand.includes('R09') &&
    Object.values(state.nodes).some((n) => n.units.soviet > 0)
  ) {
    return { cardId: 'R09', mode: 'event' };
  }
  if (hand.includes('R11') && (!state.tracks.west_track.hubControlled || state.tracks.west_track.avhBlockade)) {
    return { cardId: 'R11', mode: 'event' };
  }
  if (hand.includes('R12') && state.tracks.west_track.hubControlled && !state.tracks.west_track.avhBlockade && state.tracks.west_track.sovietPosition < 1) {
    return { cardId: 'R12', mode: 'event' };
  }
  if (hand.includes('R02') && (state.nodes.radio_building.units.avh > 0 || state.nodes.koztarsasag_sq.units.avh > 0)) {
    if (state.kremlinAlarm <= 6 || state.phase === 2) {
      return { cardId: 'R02', mode: 'event' };
    }
  }
  if (hand.includes('R01') && (state.kremlinAlarm <= 6 || state.phase === 2)) {
    return { cardId: 'R01', mode: 'event' };
  }
  if (hand.includes('R10') && canPlayCardAsEvent(state, 'R10').ok && (state.kremlinAlarm <= 5 || state.phase === 2)) {
    return { cardId: 'R10', mode: 'event' };
  }
  if (hand.includes('R15') && canPlayCardAsEvent(state, 'R15').ok && (state.day >= 9 || state.phase === 2)) {
    return { cardId: 'R15', mode: 'event' };
  }
  if (hand.includes('R17') && state.tracks.northeast_track.sovietPosition > 0) {
    return { cardId: 'R17', mode: 'event' };
  }
  if (hand.includes('R16') && state.phase === 2) {
    return { cardId: 'R16', mode: 'event' };
  }

  // Otherwise play highest-Op card for Ops
  const sorted = [...hand].sort((a, b) => REV_CARDS_BY_ID[b].ops - REV_CARDS_BY_ID[a].ops);
  return { cardId: sorted[0], mode: 'ops' };
}

function chooseOpsCommand(
  state: GameState,
  strategy: StrategyName,
  rng: SimRng
): Parameters<typeof planExecuteOpsAction>[1] | null {
  const cmds = getLegalOpsCommands(state);
  if (cmds.length === 0) return null;

  if (strategy === 'random') {
    return pickRandom(cmds, rng);
  }

  const findCmd = (pred: (c: Parameters<typeof planExecuteOpsAction>[1]) => boolean) =>
    cmds.find(pred);

  if (strategy === 'parliament_bunker') {
    const fortParl = findCmd((c) => c.type === 'fortify' && c.nodeId === 'parliament');
    if (fortParl) return fortParl;
    const mobParl = findCmd((c) => c.type === 'mobilize' && c.nodeId === 'parliament');
    if (mobParl) return mobParl;
    return cmds[0];
  }

  if (strategy === 'turtler') {
    // Keep Parliament heavily fortified & garrisoned, clear blockades, sabotage Phase 2 tracks, hold key strongholds
    const parl = state.nodes.parliament;
    if (parl.fortification < 2) {
      const c = findCmd((x) => x.type === 'fortify' && x.nodeId === 'parliament');
      if (c) return c;
    }
    if (getTotalRevUnits(parl) < 4) {
      const c = findCmd((x) => x.type === 'mobilize' && x.nodeId === 'parliament');
      if (c) return c;
    }
    // Sabotage tracks near Outskirts
    for (const tId of ALL_TRACKS) {
      if (state.tracks[tId].sovietPosition >= state.tracks[tId].spaces.length - 1) {
        const c = findCmd((x) => x.type === 'sabotage' && x.trackId === tId);
        if (c) return c;
      }
    }
    for (const nId of ['corvin_kilian', 'szena_square', 'csepel_island', 'radio_building'] as BudapestNodeId[]) {
      if (state.nodes[nId].control === 'revolutionary' && state.nodes[nId].fortification < 2) {
        const c = findCmd((x) => x.type === 'fortify' && x.nodeId === nId);
        if (c) return c;
      }
      if (state.nodes[nId].control === 'revolutionary' && getTotalRevUnits(state.nodes[nId]) < 3) {
        const c = findCmd((x) => x.type === 'mobilize' && x.nodeId === nId);
        if (c) return c;
      }
    }
    const anySab = findCmd((x) => x.type === 'sabotage');
    if (anySab) return anySab;
    const anyMob = findCmd((x) => x.type === 'mobilize');
    if (anyMob) return anyMob;
    return null;
  }

  if (strategy === 'reform_rusher') {
    // Take Radio Building early, spam Political Reform whenever safe
    if (state.nodes.radio_building.control !== 'revolutionary') {
      const assRadio = findCmd((x) => x.type === 'assault' && x.nodeId === 'radio_building');
      if (assRadio) return assRadio;
    }
    if (state.kremlinAlarm < 8 || state.phase === 2) {
      const ref = findCmd((x) => x.type === 'reform');
      if (ref) return ref;
    }
    const mobParl = findCmd((x) => x.type === 'mobilize' && x.nodeId === 'parliament');
    if (mobParl && getTotalRevUnits(state.nodes.parliament) < 3) return mobParl;
    const fortParl = findCmd((x) => x.type === 'fortify' && x.nodeId === 'parliament');
    if (fortParl) return fortParl;
    return cmds[0];
  }

  // balanced_tactician
  const parl = state.nodes.parliament;
  // 1. Emergency defense of Parliament if enemy present or low defenders
  if (getTotalEnemyUnits(parl) > 0) {
    const assParl = findCmd((x) => x.type === 'assault' && x.nodeId === 'parliament');
    if (assParl) return assParl;
  }
  if (parl.fortification < 2) {
    const fortParl = findCmd((x) => x.type === 'fortify' && x.nodeId === 'parliament');
    if (fortParl) return fortParl;
  }
  if (getTotalRevUnits(parl) < 3) {
    const mobParl = findCmd((x) => x.type === 'mobilize' && x.nodeId === 'parliament');
    if (mobParl) return mobParl;
  }

  // 2. Push back any Hungary track at Outskirts (especially East/Northeast/West)
  for (const tId of ALL_TRACKS) {
    if (isTrackAtOutskirts(tId, state)) {
      const sab = findCmd((x) => x.type === 'sabotage' && x.trackId === tId);
      if (sab) return sab;
    }
  }

  // 3. Clear West Track (Győr) or Miskolc AVH blockade
  const clearWest = findCmd((x) => x.type === 'mobilize' && x.trackId === 'west_track');
  if (clearWest) return clearWest;

  // 4. Take Radio Building in Phase 1 if well-supported
  if (state.nodes.radio_building.control !== 'revolutionary' && state.day <= 8) {
    const assRadio = findCmd((x) => x.type === 'assault' && x.nodeId === 'radio_building');
    if (assRadio && getTotalRevUnits(state.nodes.parliament) >= 2) {
      return assRadio;
    }
  }

  // 5. Clear Soviet armor / AVH inside held or vital Budapest strongholds
  for (const nId of ['parliament', 'radio_building', 'corvin_kilian', 'szena_square', 'csepel_island'] as BudapestNodeId[]) {
    if (state.nodes[nId].units.soviet > 0) {
      const ass = findCmd((x) => x.type === 'assault' && x.nodeId === nId);
      if (ass) return ass;
    }
  }

  // 6. Workers double-mobilize at Csepel Island
  if (state.opsSession?.faction === 'Workers') {
    const csep = findCmd((x) => x.type === 'mobilize' && x.nodeId === 'csepel_island');
    if (csep && getTotalRevUnits(state.nodes.csepel_island) < 5) return csep;
  }

  // 7. Political Reform when Parliament is secure and Alarm won't prematurely trigger Phase 2
  const reformCost = getOpsActionCost(state, 'reform');
  if (
    state.opsSession &&
    state.opsSession.opsRemaining >= reformCost &&
    getTotalRevUnits(parl) >= 3 &&
    parl.fortification >= 1 &&
    (state.phase === 2 || state.kremlinAlarm <= 4)
  ) {
    const ref = findCmd((x) => x.type === 'reform');
    if (ref) return ref;
  }

  // 8. Fortify & garrison Radio, Corvin, Széna, Csepel
  for (const nId of ['radio_building', 'corvin_kilian', 'szena_square', 'csepel_island', 'parliament'] as BudapestNodeId[]) {
    if (state.nodes[nId].control === 'revolutionary' && state.nodes[nId].fortification < 2) {
      const fort = findCmd((x) => x.type === 'fortify' && x.nodeId === nId);
      if (fort) return fort;
    }
    if (state.nodes[nId].control === 'revolutionary' && getTotalRevUnits(state.nodes[nId]) < 3) {
      const mob = findCmd((x) => x.type === 'mobilize' && x.nodeId === nId);
      if (mob) return mob;
    }
  }

  // 9. Sabotage advancing tracks in Phase 2
  if (state.phase === 2) {
    for (const tId of ALL_TRACKS) {
      if (state.tracks[tId].sovietPosition > 0) {
        const sab = findCmd((x) => x.type === 'sabotage' && x.trackId === tId);
        if (sab) return sab;
      }
    }
  }

  // 10. Mobilize or Assault anywhere useful
  const mobAny = findCmd((x) => x.type === 'mobilize');
  if (mobAny) return mobAny;
  const fortAny = findCmd((x) => x.type === 'fortify' && Boolean(x.nodeId));
  if (fortAny) return fortAny;

  return null;
}

function resolvePendingChoiceForStrategy(
  state: GameState,
  strategy: StrategyName,
  rng: SimRng
): Parameters<typeof planResolvePendingChoice>[1] {
  const pc = state.pendingChoice!;
  if (pc.kind === 'R06_MOLOTOV') {
    if (strategy === 'random') return { nodeId: pickRandom(pc.validNodes, rng) };
    // Prioritize Parliament -> Corvin -> Széna -> any
    for (const pref of ['parliament', 'corvin_kilian', 'szena_square', 'radio_building'] as BudapestNodeId[]) {
      if (pc.validNodes.includes(pref)) return { nodeId: pref };
    }
    return { nodeId: pc.validNodes[0] };
  }

  if (pc.kind === 'R09_FREE_FORTIFY') {
    for (const nId of ['parliament', 'radio_building', 'corvin_kilian', 'szena_square', 'csepel_island', ...ALL_NODES] as BudapestNodeId[]) {
      if (state.nodes[nId].control === 'revolutionary' && state.nodes[nId].fortification < 3) {
        return { nodeId: nId };
      }
    }
    if (pc.kind === 'TWILIGHT_SUPPLY_SHORTAGE') {
    if (strategy === 'random') {
      const valid = ALL_NODES.filter((id) => getTotalRevUnits(state.nodes[id]) > 0);
      return valid.length > 0 ? { nodeId: pickRandom(valid, rng) } : {};
    }
    const order: BudapestNodeId[] = [
      'moricz_zsigmond',
      'koztarsasag_sq',
      'buda_castle',
      'corvin_kilian',
      'szena_square',
      'csepel_island',
      'radio_building',
      'parliament',
    ];
    for (const nId of order) {
      if (getTotalRevUnits(state.nodes[nId]) > 0) {
        return { nodeId: nId };
      }
    }
    return {};
  }

  return { skip: true };
  }

  if (pc.kind === 'R16_FORTIFY_STRONGHOLDS') {
    if (pc.fortRemaining > 0) {
      for (const nId of ['parliament', 'corvin_kilian', 'szena_square', 'radio_building', 'csepel_island', ...ALL_NODES] as BudapestNodeId[]) {
        if (
          !pc.chosenNodes.includes(nId) &&
          state.nodes[nId].control === 'revolutionary' &&
          state.nodes[nId].fortification < 3
        ) {
          return { nodeId: nId };
        }
      }
    }
    if (pc.kind === 'TWILIGHT_SUPPLY_SHORTAGE') {
    if (strategy === 'random') {
      const valid = ALL_NODES.filter((id) => getTotalRevUnits(state.nodes[id]) > 0);
      return valid.length > 0 ? { nodeId: pickRandom(valid, rng) } : {};
    }
    const order: BudapestNodeId[] = [
      'moricz_zsigmond',
      'koztarsasag_sq',
      'buda_castle',
      'corvin_kilian',
      'szena_square',
      'csepel_island',
      'radio_building',
      'parliament',
    ];
    for (const nId of order) {
      if (getTotalRevUnits(state.nodes[nId]) > 0) {
        return { nodeId: nId };
      }
    }
    return {};
  }

  return { skip: true };
  }

  if (pc.kind === 'TWILIGHT_SUPPLY_SHORTAGE') {
    if (strategy === 'random') {
      const valid = ALL_NODES.filter((id) => getTotalRevUnits(state.nodes[id]) > 0);
      return valid.length > 0 ? { nodeId: pickRandom(valid, rng) } : {};
    }
    const order: BudapestNodeId[] = [
      'moricz_zsigmond',
      'koztarsasag_sq',
      'buda_castle',
      'corvin_kilian',
      'szena_square',
      'csepel_island',
      'radio_building',
      'parliament',
    ];
    for (const nId of order) {
      if (getTotalRevUnits(state.nodes[nId]) > 0) {
        return { nodeId: nId };
      }
    }
    return {};
  }

  return { skip: true };
}

export interface StrategySummary {
  strategy: StrategyName;
  runs: number;
  wins: number;
  winRatePct: number;
  softlocks: number;
  replayCheckFailures: number;
  defeatReasons: Record<string, number>;
  avgSurvivalDayAll: number;
  avgSurvivalDayDefeats: number;
  winLegacy: {
    mean: number;
    median: number;
    min: number;
    p10: number;
    p90: number;
    max: number;
  };
  tierCounts: Record<string, number>;
  phase2Trigger: {
    earlyAlarm: number;
    oct31: number;
    neverReached: number;
    avgDay9Alarm: number;
    avgFinalAlarm: number;
  };
  combat: {
    revAssaults: number;
    revAssaultWinPct: number;
    enemyAttacks: number;
    enemyAttackWinPct: number;
  };
  economyAndMap: {
    avgRadioLegacyEvents: number;
    avgIsolationEvents: number;
    avgFinalHeldStrongholds: number;
    day13HoldRatesPct: Record<string, number>;
    avgOutskirtsAtEnd: number;
  };
  revCards: Record<
    string,
    {
      name: string;
      opsPlays: number;
      eventPlays: number;
      reservePlays: number;
      winRateWhenEventPct: number | null;
    }
  >;
  sovietCards: Record<
    string,
    {
      name: string;
      drawn: number;
      stoodDown: number;
      fatalTrigger: number;
    }
  >;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

export function runBalanceSimulations(runsPerStrategy = 200): {
  totalGames: number;
  strategies: StrategySummary[];
} {
  const strategyNames: StrategyName[] = [
    'random',
    'turtler',
    'reform_rusher',
    'balanced_tactician',
    'parliament_bunker',
  ];

  const summaries: StrategySummary[] = [];

  for (const strategy of strategyNames) {
    let wins = 0;
    let softlocks = 0;
    let replayCheckFailures = 0;
    const defeatReasons: Record<string, number> = {};
    const survivalDaysAll: number[] = [];
    const survivalDaysDefeat: number[] = [];
    const winLegacies: number[] = [];
    const tierCounts: Record<string, number> = {};
    let earlyAlarm = 0;
    let oct31 = 0;
    let neverReached = 0;
    const day9Alarms: number[] = [];
    const finalAlarms: number[] = [];

    let revAssaults = 0;
    let revAssaultWins = 0;
    let enemyAttacks = 0;
    let enemyAttackWins = 0;

    let totalRadioHits = 0;
    let totalIsolationHits = 0;
    let totalHeldAtEnd = 0;
    let totalOutskirtsAtEnd = 0;
    const winNodeHoldCounts: Record<BudapestNodeId, number> = {
      parliament: 0,
      radio_building: 0,
      koztarsasag_sq: 0,
      corvin_kilian: 0,
      csepel_island: 0,
      szena_square: 0,
      buda_castle: 0,
      moricz_zsigmond: 0,
    };

      const revCardStats: Record<
      string,
      { ops: number; event: number; reserve: number; eventGames: number; eventWins: number }
    > = {};
    for (const c of CARDS_DATA.revolutionary_deck) {
      revCardStats[c.id] = { ops: 0, event: 0, reserve: 0, eventGames: 0, eventWins: 0 };
    }

    const sovietCardStats: Record<string, { drawn: number; stoodDown: number; fatal: number }> = {};
    for (const c of [...CARDS_DATA.soviet_phase1_deck, ...CARDS_DATA.soviet_phase2_deck]) {
      sovietCardStats[c.id] = { drawn: 0, stoodDown: 0, fatal: 0 };
    }

    for (let i = 0; i < runsPerStrategy; i++) {
      const seed = 19560000 + i * 7919;
      const rng: SimRng = { seed: seed ^ 0x9e3779b9 };
      const checkReplay = i < 15; // Verify full event replay invariant on 15 games per strategy

      let state = createInitialState(seed);
      const eventsPlayedThisGame: TabletopEvent[] = [];
      const eventCardsPlayedThisGame = new Set<string>();
      let phase2Recorded = false;
      let day9Recorded = false;
      let lastSovietCardId: string | null = null;

      const applyPlan = (res: PlanResult) => {
        if (checkReplay) {
          const replayed = res.events.reduce(applyEvent, state);
          if (JSON.stringify(replayed) !== JSON.stringify(res.finalState)) {
            replayCheckFailures++;
          }
        }
        for (const ev of res.events) {
          eventsPlayedThisGame.push(ev);
          if (ev.type === 'COMBAT_ROLL') {
            if (ev.attacker === 'rev') {
              revAssaults++;
              if (ev.success) revAssaultWins++;
            } else {
              enemyAttacks++;
              if (ev.success) enemyAttackWins++;
            }
          } else if (ev.type === 'DRAW_SOVIET_CARD') {
            lastSovietCardId = ev.cardId;
            if (sovietCardStats[ev.cardId]) sovietCardStats[ev.cardId].drawn++;
          } else if (ev.type === 'LOG') {
            if (ev.text.includes('stood down') && lastSovietCardId && sovietCardStats[lastSovietCardId]) {
              sovietCardStats[lastSovietCardId].stoodDown++;
            }
            if (ev.text.includes('Free Radio Kossuth broadcasts')) totalRadioHits++;
            if (ev.text.includes('Bridge Isolation')) totalIsolationHits++;
          } else if (ev.type === 'TRIGGER_PHASE_2' && !phase2Recorded) {
            phase2Recorded = true;
            // Check whether this was triggered at Night Check on Day 9+ or earlier via Alarm/R15
            const isNightEndDay9 =
              state.day >= 9 &&
              res.events.some((e) => e.type === 'SET_STEP' && e.step === 'NIGHT_CHECK');
            if (isNightEndDay9) {
              oct31++;
            } else {
              earlyAlarm++;
            }
          }
        }
        state = res.finalState;
      };

      applyPlan(planDawnAndHeadline(state));

      let steps = 0;
      while (!state.gameOver && steps < 400) {
        steps++;
        if (state.day === 9 && !day9Recorded) {
          day9Recorded = true;
          day9Alarms.push(state.kremlinAlarm);
        }

        if (state.pendingChoice) {
          const choice = resolvePendingChoiceForStrategy(state, strategy, rng);
          applyPlan(planResolvePendingChoice(state, choice));
        } else if (state.step === 'HEADLINE') {
          applyPlan(planResolveHeadline(state));
        } else if (state.step === 'ACTION_IMPULSES') {
          if (state.opsSession) {
            // Clear pinned Parliament if affordable with Supply
            if (
              strategy !== 'random' &&
              state.nodes.parliament.pinned &&
              state.supply >= 1
            ) {
              applyPlan(planClearPinnedWithSupply(state, 'parliament'));
              continue;
            }
            const cmd = chooseOpsCommand(state, strategy, rng);
            if (cmd) {
              const res = planExecuteOpsAction(state, cmd);
              if (res.events.length > 0) {
                applyPlan(res);
              } else {
                applyPlan(planEndOpsSessionEarly(state));
              }
            } else {
              applyPlan(planEndOpsSessionEarly(state));
            }
          } else if (state.revHand.length > 0) {
            const play = chooseCardPlay(state, strategy, rng);
            if (play.mode === 'ops') {
              revCardStats[play.cardId].ops++;
              applyPlan(planPlayCardForOps(state, play.cardId));
            } else if (play.mode === 'event') {
              revCardStats[play.cardId].event++;
              eventCardsPlayedThisGame.add(play.cardId);
              applyPlan(planPlayCardForEvent(state, play.cardId));
            } else {
              revCardStats[play.cardId].reserve++;
              applyPlan(planPlayCardForReserve(state, play.cardId));
            }
          } else {
            applyPlan(planPassImpulse(state));
          }
        } else {
          break;
        }
      }

      if (!state.gameOver) {
        softlocks++;
        defeatReasons['Softlock / Cap'] = (defeatReasons['Softlock / Cap'] ?? 0) + 1;
        continue;
      }

      if (!phase2Recorded) neverReached++;
      survivalDaysAll.push(state.day);
      finalAlarms.push(state.kremlinAlarm);

      const heldEnd = ALL_NODES.filter((id) => state.nodes[id].control === 'revolutionary').length;
      totalHeldAtEnd += heldEnd;
      const outEnd = ALL_TRACKS.filter((t) => isTrackAtOutskirts(t, state)).length;
      totalOutskirtsAtEnd += outEnd;

      for (const cid of eventCardsPlayedThisGame) {
        revCardStats[cid].eventGames++;
      }

      if (state.gameOver.isVictory) {
        wins++;
        winLegacies.push(state.gameOver.finalLegacy);
        const tier = state.gameOver.tierTitle;
        tierCounts[tier] = (tierCounts[tier] ?? 0) + 1;
        for (const cid of eventCardsPlayedThisGame) {
          revCardStats[cid].eventWins++;
        }
        for (const id of ALL_NODES) {
          if (state.nodes[id].control === 'revolutionary') winNodeHoldCounts[id]++;
        }
      } else {
        survivalDaysDefeat.push(state.day);
        const r = state.gameOver.reason;
        const bucket = r.includes('Parliament')
          ? 'Parliament fell'
          : r.includes('Kremlin Alarm')
            ? 'Early Alarm 10 (< Oct 31)'
            : r.includes('All Budapest')
              ? 'All strongholds lost'
              : r;
        defeatReasons[bucket] = (defeatReasons[bucket] ?? 0) + 1;
        if (lastSovietCardId && sovietCardStats[lastSovietCardId]) {
          sovietCardStats[lastSovietCardId].fatal++;
        }
      }
    }

    const sortedWinLeg = [...winLegacies].sort((a, b) => a - b);
    const avg = (arr: number[]) =>
      arr.length === 0 ? 0 : Number((arr.reduce((s, x) => s + x, 0) / arr.length).toFixed(2));

    const revCardsOut: StrategySummary['revCards'] = {};
    for (const c of CARDS_DATA.revolutionary_deck) {
      const st = revCardStats[c.id];
      revCardsOut[c.id] = {
        name: c.name,
        opsPlays: st.ops,
        eventPlays: st.event,
        reservePlays: st.reserve,
        winRateWhenEventPct:
          st.eventGames > 0 ? Number(((st.eventWins / st.eventGames) * 100).toFixed(1)) : null,
      };
    }

    const sovietCardsOut: StrategySummary['sovietCards'] = {};
    for (const c of [...CARDS_DATA.soviet_phase1_deck, ...CARDS_DATA.soviet_phase2_deck]) {
      const st = sovietCardStats[c.id];
      sovietCardsOut[c.id] = {
        name: c.name,
        drawn: st.drawn,
        stoodDown: st.stoodDown,
        fatalTrigger: st.fatal,
      };
    }

    const holdRates: Record<string, number> = {};
    for (const id of ALL_NODES) {
      holdRates[id] =
        wins > 0 ? Number(((winNodeHoldCounts[id] / wins) * 100).toFixed(1)) : 0;
    }

    summaries.push({
      strategy,
      runs: runsPerStrategy,
      wins,
      winRatePct: Number(((wins / runsPerStrategy) * 100).toFixed(1)),
      softlocks,
      replayCheckFailures,
      defeatReasons,
      avgSurvivalDayAll: avg(survivalDaysAll),
      avgSurvivalDayDefeats: avg(survivalDaysDefeat),
      winLegacy: {
        mean: avg(winLegacies),
        median: percentile(sortedWinLeg, 0.5),
        min: sortedWinLeg[0] ?? 0,
        p10: percentile(sortedWinLeg, 0.1),
        p90: percentile(sortedWinLeg, 0.9),
        max: sortedWinLeg[sortedWinLeg.length - 1] ?? 0,
      },
      tierCounts,
      phase2Trigger: {
        earlyAlarm,
        oct31,
        neverReached,
        avgDay9Alarm: avg(day9Alarms),
        avgFinalAlarm: avg(finalAlarms),
      },
      combat: {
        revAssaults,
        revAssaultWinPct:
          revAssaults > 0 ? Number(((revAssaultWins / revAssaults) * 100).toFixed(1)) : 0,
        enemyAttacks,
        enemyAttackWinPct:
          enemyAttacks > 0 ? Number(((enemyAttackWins / enemyAttacks) * 100).toFixed(1)) : 0,
      },
      economyAndMap: {
        avgRadioLegacyEvents: Number((totalRadioHits / runsPerStrategy).toFixed(2)),
        avgIsolationEvents: Number((totalIsolationHits / runsPerStrategy).toFixed(2)),
        avgFinalHeldStrongholds: Number((totalHeldAtEnd / runsPerStrategy).toFixed(2)),
        day13HoldRatesPct: holdRates,
        avgOutskirtsAtEnd: Number((totalOutskirtsAtEnd / runsPerStrategy).toFixed(2)),
      },
      revCards: revCardsOut,
      sovietCards: sovietCardsOut,
    });
  }

  return {
    totalGames: runsPerStrategy * strategyNames.length,
    strategies: summaries,
  };
}
