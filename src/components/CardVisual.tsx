import { AlertTriangle, Flame, Star } from 'lucide-react';
import { FACTION_STYLE, getCardArtPath } from '../data/gameData';
import { RevolutionaryCard } from '../types/game';

interface CardVisualProps {
  card: RevolutionaryCard;
  isSelected?: boolean;
  isDisabled?: boolean;
  compact?: boolean;
}

export function CardVisual({
  card,
  isSelected = false,
  isDisabled = false,
  compact = false,
}: CardVisualProps) {
  const fStyle = FACTION_STYLE[card.faction];
  const art = getCardArtPath(card.id, card.faction);

  return (
    <div
      className={`relative rounded-md overflow-hidden flex flex-col select-none transition-shadow ${
        compact ? 'w-[134px] h-[174px]' : 'w-[144px] h-[196px]'
      } ${
        isSelected
          ? 'ring-2 ring-[#f5c355] shadow-[0_14px_26px_rgba(0,0,0,0.65)]'
          : 'shadow-[0_6px_14px_rgba(0,0,0,0.48)]'
      } ${isDisabled ? 'opacity-65' : ''}`}
      style={{
        backgroundColor: 'var(--parchment-card)',
        border: `1.5px solid ${isSelected ? '#c49a3a' : '#8c6f47'}`,
      }}
    >
      {/* Top Faction Header */}
      <div
        className="px-1.5 py-0.5 flex items-center justify-between gap-1 text-[#fbf6e8] shrink-0"
        style={{ backgroundColor: fStyle.color }}
      >
        <span className="font-display text-[8px] font-bold tracking-tight uppercase whitespace-nowrap">
          {card.faction}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {card.alarm !== 0 && (
            <span
              title={`Kremlin Alarm ${card.alarm > 0 ? `+${card.alarm}` : card.alarm} when played as Event`}
              className="inline-flex items-center gap-0.5 px-1 rounded bg-black/30 font-display text-[8px] font-bold text-[#ffd280]"
            >
              <Flame className="w-2.5 h-2.5" />
              {card.alarm > 0 ? `+${card.alarm}` : card.alarm}
            </span>
          )}
          <span
            title={`${card.ops} Action Ops`}
            className="w-4 h-4 rounded-full bg-[#c49a3a] border border-[#5b452a] text-[#1e1813] font-display text-[9.5px] font-extrabold flex items-center justify-center shadow-sm"
          >
            {card.ops}
          </span>
        </div>
      </div>

      {/* 4:3 Historical Vignette Art Window */}
      <div className="relative h-[60px] w-full overflow-hidden border-b border-[#b9a27b] shrink-0 bg-[#dfd0b0]">
        <img
          src={art.src}
          alt={card.name}
          draggable={false}
          className="w-full h-full object-cover pointer-events-none"
          style={{ objectPosition: art.isPortrait ? '50% 20%' : '50% 50%' }}
        />
        {card.is_friction && (
          <div
            title="Friction Card: Negative event fires even if played for Ops (suppress via Reserve)"
            className="absolute top-1 left-1 px-1 py-0.2 rounded bg-[#7b2d26]/92 border border-[#e2b453] text-[#fbf6e8] font-display text-[7.5px] font-bold flex items-center gap-0.5"
          >
            <AlertTriangle className="w-2.5 h-2.5 text-[#f7d882]" />
            FRICTION
          </div>
        )}
        {card.one_time && (
          <div
            title="One-Time Historical Event (removed from game after firing)"
            className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#241a12]/85 border border-[#c49a3a] flex items-center justify-center"
          >
            <Star className="w-2.5 h-2.5 text-[#f7d882] fill-[#f7d882]" />
          </div>
        )}
      </div>

      {/* Title & Effect */}
      <div className="px-1.5 py-1 flex-1 flex flex-col justify-start gap-0.5 overflow-hidden">
        <div className="font-display text-[9px] font-bold leading-[1.12] text-[#1e1813] line-clamp-2">
          {card.name}
        </div>
        <p className="font-serif-book text-[9.5px] leading-[1.14] text-[#3a2e22] line-clamp-4">
          {card.effect}
        </p>
      </div>
    </div>
  );
}

export function CardBack({
  variant,
  count,
}: {
  variant: 'rev' | 'soviet';
  count?: number;
}) {
  return (
    <div
      className={`w-[78px] h-[108px] rounded-md border-2 flex flex-col items-center justify-center p-1.5 select-none shadow-md ${
        variant === 'rev'
          ? 'bg-[#2a3b2c] border-[#c49a3a]'
          : 'bg-[#4b1819] border-[#a84242]'
      }`}
    >
      <div className="w-full h-full rounded-sm border border-[#c49a3a]/60 flex flex-col items-center justify-center relative overflow-hidden">
        {variant === 'rev' ? (
          <>
            {/* 1956 Hungarian Tricolour with Center Cutout */}
            <div className="w-10 h-6 rounded-sm overflow-hidden border border-[#1e1813]/40 flex flex-col relative shadow">
              <div className="flex-1 bg-[#9e2a2b]" />
              <div className="flex-1 bg-[#fbf6e8]" />
              <div className="flex-1 bg-[#2d6a4f]" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-[#2a3b2c] border border-[#c49a3a]" />
              </div>
            </div>
            <span className="font-display text-[7.5px] font-bold tracking-wider text-[#f3ead3] mt-1.5">
              1956 DECK
            </span>
          </>
        ) : (
          <>
            <span className="text-xl text-[#e26363] leading-none">★</span>
            <span className="font-display text-[7px] font-bold tracking-wider text-[#f3ead3] mt-1 text-center">
              SOVIET AI
            </span>
          </>
        )}
        {count !== undefined && (
          <span className="mt-1 px-1.5 py-0.2 rounded-full bg-[#c49a3a] text-[#1e1813] font-display text-[9px] font-extrabold">
            {count}
          </span>
        )}
      </div>
    </div>
  );
}
