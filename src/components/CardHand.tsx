import React, { useRef, useState } from 'react';
import { REV_CARDS_BY_ID } from '../data/gameData';
import { canPlayCardAsEvent } from '../engine/gameEngine';
import { GameState } from '../types/game';
import { CardVisual } from './CardVisual';
import { soundEngine } from '../audio/soundEngine';

interface CardHandProps {
  state: GameState;
  selectedCardId: string | null;
  disabled: boolean;
  onSelectCard: (cardId: string | null) => void;
  onPlayOps: (cardId: string) => void;
  onPlayEvent: (cardId: string) => void;
  onPlayReserve: (cardId: string) => void;
  onDragStateChange: (draggingCardId: string | null) => void;
  onDropOnZone: (cardId: string, zone: string) => void;
}

export function CardHand({
  state,
  selectedCardId,
  disabled,
  onSelectCard,
  onPlayOps,
  onPlayEvent,
  onPlayReserve,
  onDragStateChange,
  onDropOnZone,
}: CardHandProps) {
  const dragStateRef = useRef<{
    cardId: string;
    startX: number;
    startY: number;
    hasDragged: boolean;
  } | null>(null);

  const [dragGhost, setDragGhost] = useState<{
    cardId: string;
    x: number;
    y: number;
  } | null>(null);

  const cards = state.revHand.map((id) => REV_CARDS_BY_ID[id]).filter(Boolean);
  const total = cards.length;
  const mid = (total - 1) / 2;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, cardId: string) => {
    if (disabled) return;
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      cardId,
      startX: e.clientX,
      startY: e.clientY,
      hasDragged: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d) return;
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.hasDragged && dist >= 10) {
      d.hasDragged = true;
      soundEngine.cardSlide();
      onSelectCard(null);
      onDragStateChange(d.cardId);
    }
    if (d.hasDragged) {
      setDragGhost({ cardId: d.cardId, x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d) return;
    dragStateRef.current = null;

    if (d.hasDragged) {
      setDragGhost(null);
      onDragStateChange(null);
      const els = document.elementsFromPoint(e.clientX, e.clientY);
      const zoneEl = els.find((el) => el.hasAttribute('data-drop-zone'));
      const zone = zoneEl?.getAttribute('data-drop-zone');
      if (zone) {
        onDropOnZone(d.cardId, zone);
      }
    } else if (!disabled) {
      soundEngine.cardSlide();
      onSelectCard(selectedCardId === d.cardId ? null : d.cardId);
    }
  };

  return (
    <div className="relative flex-1 flex flex-col items-center justify-end h-full min-w-0">
      {/* Header Instruction Line (strictly separated above the pt-10 lift zone) */}
      <div className="h-4 flex items-center justify-center text-[11px] text-[#e8d9ba] italic tracking-wide pointer-events-none">
        {disabled
          ? 'Resolve current action or Soviet impulse...'
          : selectedCardId
            ? 'Choose Ops, Event, or Reserve for the lifted card'
            : 'Click a card to lift & choose Play Ops / Event / Reserve — or drag onto a mat'}
      </div>

      {/* Fanned Arc Hand Container with pt-10 top clearance & pb-2.5 bottom breathing room */}
      <div className="relative w-full flex items-end justify-center pt-10 pb-2.5">
        {total === 0 ? (
          <div className="board-plaque rounded px-4 py-2 text-xs italic text-[#584b3c]">
            Hand empty — awaiting Dawn refill or Pass Impulse.
          </div>
        ) : (
          <div className="flex items-end justify-center">
            {cards.map((card, idx) => {
              const offset = idx - mid;
              const angle = total > 1 ? offset * 2.8 : 0;
              const arcLift = Math.abs(offset) * 3.5;
              const isSelected = selectedCardId === card.id;
              const isBeingDragged = dragGhost?.cardId === card.id;
              const eventCheck = canPlayCardAsEvent(state, card.id);

              return (
                <div
                  key={card.id}
                  onPointerDown={(e) => handlePointerDown(e, card.id)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  style={{
                    marginLeft: idx === 0 ? 0 : total >= 5 ? -18 : -10,
                    zIndex: isSelected ? 40 : 10 + idx,
                    transform: isSelected
                      ? 'translateY(-10px) rotate(0deg) scale(1.03)'
                      : `translateY(${arcLift}px) rotate(${angle}deg)`,
                    transition: 'transform 160ms ease',
                  }}
                  className={`relative cursor-pointer touch-none ${
                    isBeingDragged ? 'opacity-25' : ''
                  }`}
                >
                  {/* Click-to-Lift 3-Button Command Bar Above Selected Card */}
                  {isSelected && !disabled && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 bg-[#241710]/95 border border-[#c49a3a] rounded px-1.5 py-0.5 shadow-xl whitespace-nowrap"
                    >
                      <button
                        type="button"
                        onClick={() => onPlayOps(card.id)}
                        className="tactile-btn tactile-brass px-2 py-0.5 rounded font-display text-[9.5px] font-extrabold"
                      >
                        Ops ({card.ops})
                      </button>
                      <button
                        type="button"
                        disabled={!eventCheck.ok}
                        title={eventCheck.reason ?? card.effect}
                        onClick={() => onPlayEvent(card.id)}
                        className="tactile-btn tactile-crimson px-2 py-0.5 rounded font-display text-[9.5px] font-bold"
                      >
                        Event
                      </button>
                      <button
                        type="button"
                        title="Discard for 1 Op & clear 1 Friction / +1 Supply"
                        onClick={() => onPlayReserve(card.id)}
                        className="tactile-btn tactile-parchment px-2 py-0.5 rounded font-display text-[9.5px] font-bold"
                      >
                        Reserve
                      </button>
                    </div>
                  )}

                  <CardVisual
                    card={card}
                    isSelected={isSelected}
                    isDisabled={disabled}
                    compact
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tilted Floating Drag Ghost */}
      {dragGhost && REV_CARDS_BY_ID[dragGhost.cardId] && (
        <div
          style={{
            left: dragGhost.x,
            top: dragGhost.y,
            transform: 'translate(-50%, -55%) rotate(4deg) scale(1.06)',
          }}
          className="fixed z-50 pointer-events-none"
        >
          <CardVisual card={REV_CARDS_BY_ID[dragGhost.cardId]} isSelected compact />
        </div>
      )}
    </div>
  );
}
