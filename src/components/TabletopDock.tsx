import { REV_CARDS_BY_ID } from '../data/gameData';
import { useAnchorRegistry } from '../hooks/useAnchorRegistry';
import { GameState } from '../types/game';
import { CardHand } from './CardHand';
import { CardBack } from './CardVisual';

interface TabletopDockProps {
  state: GameState;
  isAnimating: boolean;
  selectedCardId: string | null;
  draggingCardId: string | null;
  onSelectCard: (cardId: string | null) => void;
  onPlayOps: (cardId: string) => void;
  onPlayEvent: (cardId: string) => void;
  onPlayReserve: (cardId: string) => void;
  onPassImpulse: () => void;
  onDragStateChange: (cardId: string | null) => void;
  onDropOnZone: (cardId: string, zone: string) => void;
}

export function TabletopDock({
  state,
  isAnimating,
  selectedCardId,
  draggingCardId,
  onSelectCard,
  onPlayOps,
  onPlayEvent,
  onPlayReserve,
  onPassImpulse,
  onDragStateChange,
  onDropOnZone,
}: TabletopDockProps) {
  const { registerAnchor } = useAnchorRegistry();
  const topRevDiscard = state.revDiscard[state.revDiscard.length - 1];
  const topDiscardCard = topRevDiscard ? REV_CARDS_BY_ID[topRevDiscard] : null;
  const handDisabled =
    isAnimating ||
    state.step !== 'ACTION_IMPULSES' ||
    Boolean(state.opsSession) ||
    Boolean(state.pendingChoice);

  const deckStackCount = Math.min(4, Math.max(1, Math.ceil(state.revDeck.length / 4)));
  const sovietStackCount = Math.min(3, Math.max(1, Math.ceil(state.sovietDeck.length / 2)));

  return (
    <footer className="w-full px-3 pb-2 pt-1 flex items-end justify-between gap-3 shrink-0 h-[238px] bg-[#1b1e1a]/75 border-t border-[#43473f]">
      {/* Left: Layered Revolutionary Deck & Discard Tray */}
      <div className="flex items-end gap-2.5 pb-1 shrink-0">
        <div className="flex flex-col items-center gap-1">
          <div
            ref={(el) => registerAnchor('rev-deck', el)}
            className="relative w-[82px] h-[112px]"
          >
            {state.revDeck.length > 0 ? (
              Array.from({ length: deckStackCount }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    transform: `translate(${-idx * 2}px, ${-idx * 2}px)`,
                    zIndex: idx,
                  }}
                  className="absolute inset-0"
                >
                  <CardBack
                    variant="rev"
                    count={idx === deckStackCount - 1 ? state.revDeck.length : undefined}
                  />
                </div>
              ))
            ) : (
              <div className="w-[78px] h-[108px] rounded-md border-2 border-dashed border-[#6e7365] flex items-center justify-center text-[10px] italic text-[#c2c6b0]">
                Empty
              </div>
            )}
          </div>
          <span className="font-ui-display text-[10px] font-bold text-[#c2c6b0] tracking-wider uppercase">
            1956 Deck
          </span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div
            ref={(el) => registerAnchor('rev-discard', el)}
            className="w-[82px] h-[112px] rounded-md border border-dashed border-[#6e7365] bg-[#141613]/70 flex items-center justify-center p-1"
          >
            {topDiscardCard ? (
              <div
                style={{ transform: 'rotate(-3deg)' }}
                className="w-full h-full rounded bg-[#fbf6e8] border border-[#8c6f47] p-1.5 flex flex-col justify-between shadow"
              >
                <span className="font-display text-[7.5px] font-bold text-[#584b3c] uppercase">
                  Discard ({state.revDiscard.length})
                </span>
                <span className="font-display text-[9px] font-bold leading-tight text-[#1e1813] line-clamp-3">
                  {topDiscardCard.name}
                </span>
                <span className="font-display text-[8px] text-[#7e5d19] font-bold">
                  {topDiscardCard.ops} OPS
                </span>
              </div>
            ) : (
              <span className="text-[9.5px] italic text-[#8a8475] text-center">Discard</span>
            )}
          </div>
          <span className="font-ui-display text-[10px] font-bold text-[#c2c6b0] tracking-wider uppercase">
            Discard
          </span>
        </div>
      </div>

      {/* Center: Fanned Hand & Drag Drop Mats */}
      <div
        ref={(el) => registerAnchor('table-center', el)}
        className="flex-1 min-w-0 h-full flex flex-col items-center justify-end relative"
      >
        {draggingCardId && (
          <div className="absolute top-1 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3">
            <div
              data-drop-zone="ops-mat"
              className="px-4 py-1.5 rounded-sm border-2 border-dashed border-[#e0b341] bg-[#2b2f29]/95 text-[#f2ede2] font-ui-display text-xs font-bold shadow-lg uppercase"
            >
              Drop for OPS
            </div>
            <div
              data-drop-zone="event-mat"
              className="px-4 py-1.5 rounded-sm border-2 border-dashed border-[#c95958] bg-[#6d2221]/95 text-[#f8f5ee] font-ui-display text-xs font-bold shadow-lg uppercase"
            >
              Drop for EVENT
            </div>
            <div
              data-drop-zone="reserve-mat"
              className="px-4 py-1.5 rounded-sm border-2 border-dashed border-[#c2c6b0] bg-[#353732]/95 text-[#f2ede2] font-ui-display text-xs font-bold shadow-lg uppercase"
            >
              Drop for RESERVE
            </div>
          </div>
        )}

        {state.revHand.length === 0 && !state.opsSession && !state.pendingChoice ? (
          <div className="flex flex-col items-center gap-2 mb-6">
            <div className="wargame-subpanel rounded-sm px-4 py-1.5 text-xs text-[#22211e]">
              Your hand is empty for this impulse.
            </div>
            <button
              type="button"
              disabled={isAnimating || state.step !== 'ACTION_IMPULSES'}
              onClick={onPassImpulse}
              className="wargame-btn wargame-btn-olive px-4 py-1.5 rounded-sm font-ui-display text-xs font-bold uppercase"
            >
              Pass Impulse (+1 Supply)
            </button>
          </div>
        ) : (
          <CardHand
            state={state}
            selectedCardId={selectedCardId}
            disabled={handDisabled}
            onSelectCard={onSelectCard}
            onPlayOps={onPlayOps}
            onPlayEvent={onPlayEvent}
            onPlayReserve={onPlayReserve}
            onDragStateChange={onDragStateChange}
            onDropOnZone={onDropOnZone}
          />
        )}
      </div>

      {/* Right: Layered Soviet AI Deck & Discard */}
      <div className="flex items-end gap-2.5 pb-1 shrink-0">
        <div className="flex flex-col items-center gap-1">
          <div
            ref={(el) => registerAnchor('soviet-discard', el)}
            className="w-[82px] h-[112px] rounded-md border border-dashed border-[#7b4a49] bg-[#1b1414]/70 flex flex-col items-center justify-center p-1.5 text-center"
          >
            <span className="font-ui-display text-[9px] font-bold text-[#d4a5a4] uppercase">
              AI Discard
            </span>
            <span className="font-ui-display text-lg font-bold text-[#f2ede2]">
              {state.sovietDiscard.length}
            </span>
          </div>
          <span className="font-ui-display text-[10px] font-bold text-[#d4a5a4] tracking-wider uppercase">
            Played
          </span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <div
            ref={(el) => registerAnchor('soviet-deck', el)}
            className="relative w-[82px] h-[112px]"
          >
            {state.sovietDeck.length > 0 ? (
              Array.from({ length: sovietStackCount }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    transform: `translate(${-idx * 2}px, ${-idx * 2}px)`,
                    zIndex: idx,
                  }}
                  className="absolute inset-0"
                >
                  <CardBack
                    variant="soviet"
                    count={idx === sovietStackCount - 1 ? state.sovietDeck.length : undefined}
                  />
                </div>
              ))
            ) : (
              <div className="w-[78px] h-[108px] rounded-md border-2 border-dashed border-[#7b4a49] flex items-center justify-center text-[10px] italic text-[#d4a5a4]">
                Reshuffle
              </div>
            )}
          </div>
          <span className="font-ui-display text-[10px] font-bold text-[#d4a5a4] tracking-wider uppercase">
            Soviet AI
          </span>
        </div>
      </div>
    </footer>
  );
}
