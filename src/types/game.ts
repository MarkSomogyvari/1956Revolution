export type BudapestNodeId =
  | 'parliament'
  | 'radio_building'
  | 'koztarsasag_sq'
  | 'corvin_kilian'
  | 'csepel_island'
  | 'szena_square'
  | 'buda_castle'
  | 'moricz_zsigmond';

export type BridgeId = 'margaret_bridge' | 'chain_bridge' | 'southern_bridges';

export type HungaryTrackId =
  | 'northeast_track'
  | 'east_track'
  | 'west_track'
  | 'south_track';

export type RevFaction = 'Students' | 'Street Fighters' | 'Workers' | 'Army';
export type CardFaction = RevFaction | 'Friction';

export type UnitType =
  | 'students'
  | 'fighters'
  | 'workers'
  | 'army'
  | 'avh'
  | 'soviet';

export type RevUnitType = 'students' | 'fighters' | 'workers' | 'army';
export type EnemyUnitType = 'avh' | 'soviet';

export type BridgeState = 'open' | 'barricaded' | 'soviet';
export type ControlState = 'revolutionary' | 'avh' | 'soviet' | 'neutral';

export type DailyStep =
  | 'DAWN_SUPPLY'
  | 'HEADLINE'
  | 'ACTION_IMPULSES'
  | 'TWILIGHT_ATTRITION'
  | 'NIGHT_CHECK'
  | 'GAME_OVER';

export type CardWave = 'early' | 'mid' | 'late';

export interface RevolutionaryCard {
  id: string;
  name: string;
  wave: CardWave;
  ops: number;
  faction: CardFaction;
  alarm: number;
  one_time: boolean;
  is_friction: boolean;
  effect: string;
}

export interface SovietCard {
  id: string;
  name: string;
  strength: number;
  type: string;
  target_priority: string[];
  min_alarm?: number;
  one_time?: boolean;
  effect: string;
}

export interface HeadlineEvent {
  day: number;
  date: string;
  title: string;
  subtitle: string;
  effectSummary: string;
  effectId:
    | 'DAY1_MARCH'
    | 'DAY2_KILIAN'
    | 'DAY3_BLOODY_THURSDAY'
    | 'DAY4_WORKERS'
    | 'DAY5_ARMISTICE'
    | 'DAY6_NAGY_BROADCAST'
    | 'DAY7_PULLBACK'
    | 'DAY8_PARTY_HQ'
    | 'DAY9_MULTIPARTY'
    | 'DAY10_ENCIRCLEMENT'
    | 'DAY11_SUEZ_PRESSURE'
    | 'DAY12_TOKOL'
    | 'DAY13_WHIRLWIND';
}

export type UnitCounts = Record<UnitType, number>;

export interface BudapestNodeState {
  id: BudapestNodeId;
  name: string;
  side: 'Buda' | 'Pest';
  control: ControlState;
  units: UnitCounts;
  fortification: number;
  pinned: boolean;
  antiTankBonus: boolean;
  isVital: boolean;
  supplySource: boolean;
}

export interface BridgeNodeState {
  id: BridgeId;
  name: string;
  connects: [BudapestNodeId, ...BudapestNodeId[]];
  state: BridgeState;
}

export interface HungaryTrackState {
  id: HungaryTrackId;
  name: string;
  spaces: string[];
  /** Index of the Soviet column (0 = border/first space, spaces.length-1 = outskirts) */
  sovietPosition: number;
  /** Whether the regional hub (index 1 for 3-space tracks, 0 for 2-space south track) is controlled by Revolutionaries */
  hubControlled: boolean;
  /** Whether AVH secret police have blockaded the regional hub */
  avhBlockade: boolean;
  phase1Supply: string;
  phase2SpawnTargets: BudapestNodeId[];
}

export type OpsActionType =
  | 'mobilize'
  | 'move'
  | 'barricade'
  | 'assault'
  | 'reform'
  | 'sabotage';

export interface OpsSession {
  cardId: string;
  cardName: string;
  faction: CardFaction;
  opsTotal: number;
  opsRemaining: number;
  isReserve: boolean;
  /** When player clicked an Ops action button and needs to pick target(s) on the map */
  selectedAction: OpsActionType | null;
  moveFromNode: BudapestNodeId | null;
}

export type PendingChoice =
  | {
      kind: 'R06_MOLOTOV';
      cardId: string;
      prompt: string;
      validNodes: BudapestNodeId[];
    }
  | {
      kind: 'R08_SNIPERS';
      cardId: string;
      prompt: string;
      validNodes: BudapestNodeId[];
    }
  | {
      kind: 'R09_FREE_BARRICADE';
      cardId: string;
      prompt: string;
    }
  | {
      kind: 'R16_BARRICADE_DANUBE';
      cardId: string;
      prompt: string;
      bridgesRemaining: number;
      fortRemaining: number;
    };

export interface StagedCardInfo {
  side: 'rev' | 'soviet';
  cardId: string;
  name: string;
  subtitle?: string;
  mode?: 'ops' | 'event' | 'reserve' | 'ai';
  faceDown?: boolean;
}

export interface LogEntry {
  id: string;
  day: number;
  date: string;
  category: 'dawn' | 'headline' | 'player' | 'soviet' | 'twilight' | 'system';
  text: string;
}

export interface GameFlags {
  armyUnlocked: boolean;
  maleterCaptured: boolean;
  csepelBonusActive: boolean;
  suezCrisisActive: boolean;
  kadarActive: boolean;
  kadarInjected: boolean;
  radioJammedToday: boolean;
  budaPestSeveredToday: boolean;
  extraDrawNextDawn: boolean;
  phase2Triggered: boolean;
  reformsToday: boolean;
  totalReforms: number;
  r11LegacyClaimed: boolean;
  r12LegacyClaimed: boolean;
  /** Hidden Kremlin Alarm threshold (7, 8, or 9) creating Oct 30-Nov 1 historical uncertainty */
  hiddenWhirlwindThreshold: number;
}

export interface GameState {
  rngSeed: number;
  day: number; // 1..13
  phase: 1 | 2;
  step: DailyStep;
  impulse: number; // 1..3 (Phase 1) or 1..4 (Phase 2)
  maxImpulses: number;

  kremlinAlarm: number; // 0..10
  legacy: number; // 0..20+
  supply: number; // usable for emergency combat boost or clearing friction

  nodes: Record<BudapestNodeId, BudapestNodeState>;
  bridges: Record<BridgeId, BridgeNodeState>;
  tracks: Record<HungaryTrackId, HungaryTrackState>;

  revDeck: string[];
  revHand: string[];
  revDiscard: string[];
  revRemoved: string[];
  wavesInjected: { mid: boolean; late: boolean };

  sovietDeck: string[];
  sovietDiscard: string[];
  sovietRemoved: string[];

  activeHeadline: HeadlineEvent | null;
  stagedCard: StagedCardInfo | null;
  opsSession: OpsSession | null;
  pendingChoice: PendingChoice | null;

  flags: GameFlags;
  log: LogEntry[];

  gameOver: {
    isVictory: boolean;
    reason: string;
    finalLegacy: number;
    tierTitle: string;
  } | null;
}

export type TabletopEvent =
  | { type: 'ADVANCE_DAY'; day: number }
  | { type: 'SET_STEP'; step: DailyStep }
  | { type: 'SET_IMPULSE'; impulse: number; maxImpulses: number }
  | { type: 'SHOW_HEADLINE'; headline: HeadlineEvent }
  | { type: 'RESOLVE_HEADLINE' }
  | { type: 'INJECT_WAVE'; wave: 'mid' | 'late'; newDeckOrder: string[] }
  | { type: 'RESHUFFLE_REV_DECK'; newDeckOrder: string[] }
  | { type: 'RESHUFFLE_SOVIET_DECK'; newDeckOrder: string[] }
  | { type: 'DRAW_REV_CARD'; cardId: string }
  | { type: 'DISCARD_REV_CARD'; cardId: string; fromHand: boolean }
  | { type: 'REMOVE_REV_CARD'; cardId: string; fromHand: boolean }
  | { type: 'CARD_STAGE_START'; staged: StagedCardInfo }
  | { type: 'CARD_STAGE_FLIP' }
  | { type: 'CARD_STAGE_CLEAR' }
  | { type: 'DRAW_SOVIET_CARD'; cardId: string }
  | { type: 'INJECT_SOVIET_CARD'; cardId: string; positionIndex: number }
  | { type: 'DISCARD_SOVIET_CARD'; cardId: string }
  | { type: 'REMOVE_SOVIET_CARD'; cardId: string }
  | { type: 'ADD_UNITS'; nodeId: BudapestNodeId; unitType: UnitType; count: number }
  | { type: 'REMOVE_UNITS'; nodeId: BudapestNodeId; unitType: UnitType; count: number }
  | {
      type: 'MOVE_UNITS';
      fromNode: BudapestNodeId;
      toNode: BudapestNodeId;
      unitType: UnitType;
      count: number;
    }
  | { type: 'SET_CONTROL'; nodeId: BudapestNodeId; control: ControlState }
  | { type: 'CHANGE_FORTIFICATION'; nodeId: BudapestNodeId; delta: number }
  | { type: 'SET_NODE_PINNED'; nodeId: BudapestNodeId; pinned: boolean }
  | { type: 'SET_BRIDGE_STATE'; bridgeId: BridgeId; state: BridgeState }
  | { type: 'ADVANCE_TRACK'; trackId: HungaryTrackId; delta: number }
  | { type: 'RETREAT_TRACK'; trackId: HungaryTrackId; delta: number }
  | { type: 'SET_TRACK_HUB_CONTROL'; trackId: HungaryTrackId; controlled: boolean }
  | { type: 'SET_TRACK_AVH_BLOCKADE'; trackId: HungaryTrackId; blocked: boolean }
  | { type: 'CHANGE_ALARM'; delta: number }
  | { type: 'CHANGE_LEGACY'; delta: number }
  | { type: 'CHANGE_SUPPLY'; delta: number }
  | { type: 'SET_FLAG'; key: keyof GameFlags; value: boolean | number }
  | { type: 'SET_RNG_SEED'; seed: number }
  | { type: 'START_OPS_SESSION'; session: OpsSession }
  | { type: 'UPDATE_OPS_SESSION'; patch: Partial<OpsSession> }
  | { type: 'END_OPS_SESSION' }
  | { type: 'SET_PENDING_CHOICE'; choice: PendingChoice | null }
  | { type: 'TRIGGER_PHASE_2'; newSovietDeckOrder: string[]; newRevDeckOrder: string[] }
  | {
      type: 'COMBAT_ROLL';
      nodeId: BudapestNodeId;
      attacker: 'rev' | 'enemy';
      roll: number;
      modifier: number;
      targetDefense: number;
      success: boolean;
    }
  | {
      type: 'BANNER_CALLOUT';
      title: string;
      subtitle?: string;
      tone?: 'gold' | 'crimson' | 'emerald';
    }
  | { type: 'LOG'; category: LogEntry['category']; text: string }
  | {
      type: 'GAME_OVER';
      isVictory: boolean;
      reason: string;
      finalLegacy: number;
      tierTitle: string;
    };
