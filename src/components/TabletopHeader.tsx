import {
  BookOpen,
  FastForward,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CONFIG_DATA } from '../data/gameData';
import { GameState } from '../types/game';
import { useAnchorRegistry } from '../hooks/useAnchorRegistry';

interface TabletopHeaderProps {
  state: GameState;
  speed: 1 | 2;
  onToggleSpeed: () => void;
  muted: boolean;
  onToggleMute: () => void;
  unreadLog: boolean;
  onOpenChronicle: () => void;
  onOpenHelp: () => void;
  onNewGame: () => void;
}

export function TabletopHeader({
  state,
  speed,
  onToggleSpeed,
  muted,
  onToggleMute,
  unreadLog,
  onOpenChronicle,
  onOpenHelp,
  onNewGame,
}: TabletopHeaderProps) {
  const { registerAnchor } = useAnchorRegistry();
  const dateLabel = CONFIG_DATA.dates[Math.max(0, state.day - 1)] ?? 'Oct 23';

  return (
    <header className="w-full h-[44px] px-3 flex items-center justify-between gap-3 bg-[#2b2f29] border-b border-[#5a574f] shadow shrink-0">
      {/* Left: Title & Current Phase/Day/Impulse */}
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="font-ui-display text-base font-bold tracking-wider uppercase text-[#f2ede2] whitespace-nowrap">
          1956: The Hungarian Revolution
        </h1>

        <span
          className={`font-ui-display text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-sm border whitespace-nowrap ${
            state.phase === 1
              ? 'bg-[#c2c6b0] border-[#495240] text-[#22211e]'
              : 'bg-[#9a3534] border-[#521716] text-[#f8f5ee]'
          }`}
        >
          {state.phase === 1 ? 'Phase I: The Uprising' : 'Phase II: Operation Whirlwind'}
        </span>

        <span className="hidden sm:inline-block font-ui-display text-xs font-semibold text-[#d9d3c1] whitespace-nowrap">
          Day {Math.max(1, state.day)}/13 ({dateLabel}) · Impulse {state.impulse}/{state.maxImpulses}
        </span>
      </div>

      {/* Right: Supply Counter & Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          ref={(el) => registerAnchor('supply-tray', el)}
          title="Revolutionary Supply & Logistics (max 5; -2 Supply/night in Phase 2, clears snipers or suppresses Friction)"
          className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-[#222521] border border-[#6e7365] text-[#f2ede2]"
        >
          <span className="w-2 h-2 rounded-full bg-[#c2c6b0] border border-[#f2ede2]" />
          <span className="font-ui-display text-[11px] uppercase tracking-wider text-[#c2c6b0]">
            Supply
          </span>
          <span className="font-ui-display text-sm font-bold text-[#f2ede2]">
            {state.supply} / {CONFIG_DATA.tracks.supply.max}
          </span>
          {state.phase === 2 && (
            <span className="font-ui-display text-[10px] font-semibold text-[#f3b6b5] border-l border-[#6e7365] pl-1.5">
              -2/night
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSpeed}
          title="Toggle animation speed (1x Tabletop / 2x Brisk)"
          className="wargame-btn wargame-btn-ivory px-2 py-1 rounded-sm flex items-center gap-1 font-ui-display text-[11px] font-bold"
        >
          <FastForward className="w-3 h-3" />
          {speed}x
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute tabletop foley' : 'Mute tabletop foley'}
          className="wargame-btn wargame-btn-ivory p-1.5 rounded-sm"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenChronicle}
          className="wargame-btn wargame-btn-ivory relative px-2.5 py-1 rounded-sm flex items-center gap-1 font-ui-display text-[11px] font-bold uppercase"
        >
          <BookOpen className="w-3 h-3" />
          <span>Chronicle</span>
          {unreadLog && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#9a3534] border border-[#f2ede2] animate-pulse" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenHelp}
          className="wargame-btn wargame-btn-ivory px-2.5 py-1 rounded-sm flex items-center gap-1 font-ui-display text-[11px] font-bold uppercase"
        >
          <HelpCircle className="w-3 h-3" />
          <span>Rules</span>
        </button>

        <button
          type="button"
          onClick={onNewGame}
          title="Start a new campaign"
          className="wargame-btn wargame-btn-olive px-2.5 py-1 rounded-sm flex items-center gap-1 font-ui-display text-[11px] font-bold uppercase"
        >
          <RotateCcw className="w-3 h-3" />
          <span>New</span>
        </button>
      </div>
    </header>
  );
}
