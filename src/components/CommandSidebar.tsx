import {
  Hammer,
  Landmark,
  Lock,
  MoveRight,
  Radio,
  Shield,
  ShieldAlert,
  SkipForward,
  Swords,
  TrainFront,
  UserPlus,
} from 'lucide-react';
import { FACTION_STYLE } from '../data/gameData';
import {
  UNIT_POOL_LIMITS,
  countEnemyUnitsOnBoard,
  countFactionUnitsOnBoard,
  getBudapestRevStrongholdCount,
  isWestTrackOpen,
} from '../engine/boardHelpers';
import { getOpsActionCost } from '../engine/gameEngine';
import { useAnchorRegistry } from '../hooks/useAnchorRegistry';
import { GameState, OpsActionType, RevUnitType } from '../types/game';
import { WoodenCube } from './WoodenCube';

interface CommandSidebarProps {
  state: GameState;
  isAnimating: boolean;
  onSelectOpsAction: (action: OpsActionType | null) => void;
  onEndOpsEarly: () => void;
  onSkipPendingChoice: () => void;
  onOpenChronicle: () => void;
}

const REV_POOLS: Array<{ key: RevUnitType; label: string; powerText: string }> = [
  { key: 'militia', label: 'Rebel Cubes', powerText: 'Power 1' },
  { key: 'army', label: 'Reformist Army', powerText: 'Power 2' },
];

const CARD_TAG_BONUSES = [
  { tag: 'Students', bonus: '1-Op Reform', color: FACTION_STYLE.Students.color },
  { tag: 'Fighters', bonus: 'Move ≤3 / 1-Op Corvin·Széna', color: FACTION_STYLE['Street Fighters'].color },
  { tag: 'Workers', bonus: '2× Csepel / +1 Sup Hub', color: FACTION_STYLE.Workers.color },
  { tag: 'Army', bonus: '+1 Combat / Army Cube', color: FACTION_STYLE.Army.color },
];

const OPS_BUTTONS: Array<{
  type: OpsActionType;
  label: string;
  hint: string;
  icon: typeof UserPlus;
}> = [
  { type: 'mobilize', label: 'Mobilize', hint: '+1 Unit / Clear Hub', icon: UserPlus },
  { type: 'move', label: 'Move', hint: 'Move ≤2 (3 Fighters)', icon: MoveRight },
  { type: 'fortify', label: 'Fortify', hint: '+1 Fort (max 3)', icon: Shield },
  { type: 'assault', label: 'Assault', hint: 'Attack Enemy', icon: Swords },
  { type: 'reform', label: 'Reform', hint: '+2 Legacy, +1 Alarm', icon: Landmark },
  { type: 'sabotage', label: 'Sabotage', hint: 'Push Track -1', icon: TrainFront },
];

export function CommandSidebar({
  state,
  isAnimating,
  onSelectOpsAction,
  onEndOpsEarly,
  onSkipPendingChoice,
  onOpenChronicle,
}: CommandSidebarProps) {
  const { registerAnchor } = useAnchorRegistry();
  const enemy = countEnemyUnitsOnBoard(state);
  const sovietActing = isAnimating && state.stagedCard?.side === 'soviet';
  const westOpen = isWestTrackOpen(state);
  const heldCount = getBudapestRevStrongholdCount(state);

  return (
    <aside className="wargame-panel rounded-sm p-2.5 w-full lg:w-[330px] xl:w-[346px] h-full flex flex-col justify-between gap-2 shrink-0 overflow-hidden">
      {/* 1. Coalition & Soviet Forces Tally */}
      <div className="wargame-subpanel rounded-sm p-2 space-y-1">
        <div className="flex items-center justify-between border-b border-[#8a8475]/50 pb-1">
          <span className="font-ui-display text-[11px] font-bold tracking-wider uppercase text-[#22211e]">
            Forces in Budapest
          </span>
          <span className="font-ui-display text-[10px] font-bold text-[#495240]">
            {heldCount}/8 Strongholds Held
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1">
          {REV_POOLS.map((pool) => {
            const total = countFactionUnitsOnBoard(state, pool.key);
            const isLocked = pool.key === 'army' && !state.flags.armyUnlocked;
            const isCaptured = pool.key === 'army' && state.flags.maleterCaptured;
            return (
              <div
                key={pool.key}
                className={`px-1.5 py-1 rounded-sm bg-[#f2ede2] border border-[#b0a896] flex items-center justify-between gap-1 ${
                  isLocked ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <WoodenCube unitType={pool.key} size={11} />
                  <div className="min-w-0">
                    <div className="font-ui-display text-[10px] font-bold leading-none text-[#22211e] flex items-center gap-1 truncate">
                      <span>{pool.label}</span>
                      {isLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                    </div>
                    <div className="text-[9px] text-[#58554d] leading-tight truncate">
                      {isLocked
                        ? 'Unlock via R04'
                        : isCaptured
                          ? 'Power 1 (Maléter)'
                          : pool.powerText}
                    </div>
                  </div>
                </div>
                <span className="font-ui-display text-[11px] font-bold text-[#22211e] shrink-0">
                  {total}/{UNIT_POOL_LIMITS[pool.key]}
                </span>
              </div>
            );
          })}
        </div>

        {/* Card Faction Tag Bonuses Strip */}
        <div className="grid grid-cols-2 gap-1">
          {CARD_TAG_BONUSES.map((b) => (
            <div
              key={b.tag}
              className="px-1.5 py-0.5 rounded-sm bg-[#f2ede2]/80 border border-[#c7c0ae] flex items-center gap-1 text-[8.5px] leading-none"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: b.color }}
              />
              <span className="font-ui-display font-bold text-[#22211e]">{b.tag}:</span>
              <span className="text-[#58554d] truncate">{b.bonus}</span>
            </div>
          ))}
        </div>

        {/* Soviet / AVH Threat Row */}
        <div
          className={`px-2 py-1 rounded-sm border flex items-center justify-between ${
            sovietActing
              ? 'bg-[#9a3534] border-[#4f1716] text-[#f8f5ee] animate-pulse'
              : 'bg-[#353732] border-[#1f211d] text-[#f2ede2]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <WoodenCube unitType="avh" size={10} />
            <WoodenCube unitType="soviet" size={10} />
            <span className="font-ui-display text-[10.5px] font-bold tracking-wide">
              SOVIET & ÁVH
            </span>
            {sovietActing && (
              <span className="px-1 rounded bg-[#e0b341] text-[#1e1813] font-ui-display text-[8px] font-bold">
                ACTING
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-medium">
            {enemy.avh} ÁVH · {enemy.soviet} Armor
          </span>
        </div>

        {/* Compact Leader Status Row */}
        <div className="grid grid-cols-2 gap-1 pt-0.5">
          <div
            ref={(el) => registerAnchor('leader:nagy', el)}
            className="px-2 py-1 rounded-sm bg-[#f2ede2] border border-[#b0a896] flex items-center justify-between"
          >
            <span className="font-ui-display text-[9.5px] font-bold text-[#22211e]">Imre Nagy</span>
            <span className="text-[9px] font-semibold text-[#255941]">
              {state.nodes.parliament.control === 'revolutionary' ? 'PM Active' : 'At Risk'}
            </span>
          </div>
          <div
            ref={(el) => registerAnchor('leader:maleter', el)}
            className="px-2 py-1 rounded-sm bg-[#f2ede2] border border-[#b0a896] flex items-center justify-between"
          >
            <span className="font-ui-display text-[9.5px] font-bold text-[#22211e]">
              Pál Maléter
            </span>
            <span
              className={`text-[9px] font-semibold ${
                state.flags.maleterCaptured
                  ? 'text-[#9a3534]'
                  : state.flags.armyUnlocked
                    ? 'text-[#255941]'
                    : 'text-[#58554d]'
              }`}
            >
              {state.flags.maleterCaptured
                ? 'Arrested'
                : state.flags.armyUnlocked
                  ? 'Unlocked'
                  : 'Barracks'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Contextual Command Area (Ops / Event Choice / Strategic Status) */}
      {state.pendingChoice ? (
        <div className="wargame-subpanel rounded-sm p-2.5 flex-1 flex flex-col justify-between border-[#9a3534]">
          <div className="space-y-1.5">
            <div className="font-ui-display text-xs font-bold tracking-wider uppercase text-[#9a3534]">
              {state.pendingChoice.kind === 'TWILIGHT_SUPPLY_SHORTAGE'
                ? 'Supply Shortage — Remove Cubes'
                : 'Event Target Required'}
            </div>
            <p className="text-xs leading-snug text-[#22211e]">{state.pendingChoice.prompt}</p>
          </div>
          {state.pendingChoice.kind !== 'TWILIGHT_SUPPLY_SHORTAGE' && (
            <button
              type="button"
              onClick={onSkipPendingChoice}
              className="wargame-btn wargame-btn-ivory px-3 py-1.5 rounded-sm font-ui-display text-[11px] font-bold uppercase tracking-wider"
            >
              Done / Skip Remaining
            </button>
          )}
        </div>
      ) : state.opsSession ? (
        <div className="wargame-subpanel rounded-sm p-2 flex-1 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between border-b border-[#8a8475]/50 pb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <Hammer className="w-3.5 h-3.5 text-[#495240] shrink-0" />
              <span className="font-ui-display text-[11px] font-bold truncate">
                {state.opsSession.cardName}
              </span>
              <span
                className="px-1 rounded text-[8.5px] font-ui-display font-bold text-[#f8f5ee] shrink-0"
                style={{ backgroundColor: FACTION_STYLE[state.opsSession.faction].color }}
              >
                {FACTION_STYLE[state.opsSession.faction].short}
              </span>
            </div>
            <span className="font-ui-display text-xs font-bold text-[#9a3534] shrink-0">
              {state.opsSession.opsRemaining}/{state.opsSession.opsTotal} OPS
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            {OPS_BUTTONS.map((btn) => {
              const Icon = btn.icon;
              const cost = getOpsActionCost(state, btn.type);
              const minCost =
                btn.type === 'assault' && state.opsSession?.faction === 'Street Fighters' ? 1 : cost;
              const affordable = state.opsSession!.opsRemaining >= minCost;
              const isReformBlocked =
                btn.type === 'reform' &&
                (state.nodes.parliament.control !== 'revolutionary' ||
                  state.nodes.parliament.pinned ||
                  state.flags.reformsToday ||
                  state.flags.totalReforms >= 3);
              const isSelected = state.opsSession!.selectedAction === btn.type;
              const hintText =
                btn.type === 'reform'
                  ? state.flags.totalReforms >= 3
                    ? 'Max 3 reached'
                    : state.flags.reformsToday
                      ? '1/day used'
                      : `${btn.hint} (${state.flags.totalReforms}/3)`
                  : btn.hint;

              return (
                <button
                  key={btn.type}
                  type="button"
                  disabled={!affordable || isReformBlocked || isAnimating}
                  onClick={() => onSelectOpsAction(isSelected ? null : btn.type)}
                  className={`wargame-btn rounded-sm px-2 py-1 text-left flex items-center justify-between gap-1 ${
                    isSelected
                      ? 'wargame-btn-olive ring-2 ring-[#9a3534]'
                      : 'wargame-btn-ivory'
                  }`}
                >
                  <div className="flex items-center gap-1 min-w-0">
                    <Icon className="w-3 h-3 shrink-0 text-[#495240]" />
                    <div className="min-w-0">
                      <div className="font-ui-display text-[10px] font-bold leading-none">
                        {btn.label}
                      </div>
                      <div className="text-[8.5px] text-[#58554d] truncate mt-0.5">{hintText}</div>
                    </div>
                  </div>
                  <span className="font-ui-display text-[9px] font-bold px-1 rounded bg-[#d9d3c1] border border-[#8a8475] shrink-0">
                    {btn.type === 'assault' && state.opsSession?.faction === 'Street Fighters'
                      ? '1-2'
                      : cost}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[#8a8475]/40">
            <span className="text-[10px] text-[#58554d] leading-tight">
              {state.opsSession.selectedAction === 'move'
                ? state.opsSession.moveFromNode
                  ? 'Click destination node on map.'
                  : 'Click origin node on map.'
                : state.opsSession.selectedAction
                  ? `Click highlighted ${state.opsSession.selectedAction} target.`
                  : 'Select an action or End Impulse.'}
            </span>
            <button
              type="button"
              disabled={isAnimating}
              onClick={onEndOpsEarly}
              className="wargame-btn wargame-btn-crimson px-2 py-1 rounded-sm font-ui-display text-[10px] font-bold flex items-center gap-1 shrink-0"
            >
              <SkipForward className="w-3 h-3" />
              End
            </button>
          </div>
        </div>
      ) : (
        <div className="wargame-subpanel rounded-sm p-2 flex-1 flex flex-col justify-between gap-1.5 min-h-0">
          <div className="space-y-1">
            <div className="font-ui-display text-[11px] font-bold tracking-wider uppercase text-[#22211e] border-b border-[#8a8475]/50 pb-0.5">
              Strategic Status
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 text-[#22211e]">
                <Radio className="w-3 h-3 text-[#255941]" />
                Radio Building
              </span>
              <span
                className={`font-ui-display text-[9.5px] font-bold px-1.5 rounded-sm ${
                  state.nodes.radio_building.control === 'revolutionary' &&
                  !state.flags.radioJammedToday
                    ? 'bg-[#255941] text-[#f2ede2]'
                    : 'bg-[#6b655a] text-[#f2ede2]'
                }`}
              >
                {state.flags.radioJammedToday
                  ? 'JAMMED'
                  : state.nodes.radio_building.control === 'revolutionary'
                    ? '+1 LEG/DAY'
                    : 'SILENCED'}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#22211e]">West Track (Győr)</span>
              <span
                className={`font-ui-display text-[9.5px] font-bold px-1.5 rounded-sm ${
                  westOpen ? 'bg-[#5a7c8e] text-[#f2ede2]' : 'bg-[#9a3534] text-[#f2ede2]'
                }`}
              >
                {westOpen ? 'OPEN (+1 SUP)' : 'CUT'}
              </span>
            </div>

            {(state.flags.budaPestSeveredToday ||
              state.flags.suezCrisisActive ||
              state.flags.kadarActive) && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {state.flags.budaPestSeveredToday && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-sm bg-[#9a3534] text-[#f8f5ee] font-ui-display text-[8.5px] font-bold">
                    <ShieldAlert className="w-2.5 h-2.5" />
                    COMMS SEVERED
                  </span>
                )}
                {state.flags.suezCrisisActive && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-sm bg-[#9a3534] text-[#f8f5ee] font-ui-display text-[8.5px] font-bold">
                    SUEZ CRISIS
                  </span>
                )}
                {state.flags.kadarActive && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-sm bg-[#9a3534] text-[#f8f5ee] font-ui-display text-[8.5px] font-bold">
                    KÁDÁR REGIME
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Latest Dispatches Preview */}
          <div className="border-t border-[#8a8475]/50 pt-1 flex-1 min-h-0 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-ui-display text-[10px] font-bold tracking-wider uppercase text-[#58554d]">
                  Recent Dispatches
                </span>
                <button
                  type="button"
                  onClick={onOpenChronicle}
                  className="font-ui-display text-[9.5px] font-bold text-[#9a3534] hover:underline cursor-pointer"
                >
                  Full Chronicle →
                </button>
              </div>
              <div className="space-y-1">
                {state.log.slice(0, 3).map((entry) => (
                  <div
                    key={entry.id}
                    className="text-[10px] leading-tight text-[#22211e] bg-[#f2ede2] px-1.5 py-1 rounded-sm border border-[#c7c0ae] line-clamp-2"
                  >
                    <span className="font-ui-display font-bold text-[#58554d] mr-1">
                      [{entry.date}]
                    </span>
                    {entry.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
