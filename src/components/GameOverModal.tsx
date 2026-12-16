import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { evaluateFinalLegacy } from '../engine/boardHelpers';
import { GameState } from '../types/game';

interface GameOverModalProps {
  state: GameState;
  onNewGame: () => void;
}

export function GameOverModal({ state, onNewGame }: GameOverModalProps) {
  if (!state.gameOver) return null;
  const { isVictory, reason, finalLegacy, tierTitle } = state.gameOver;
  const evalDetails = evaluateFinalLegacy(state);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="wargame-panel rounded-sm max-w-lg w-full bg-[#f2ede2] overflow-hidden relative"
      >
        <div
          className={`px-5 py-3 border-b-2 flex items-center justify-between ${
            isVictory
              ? 'bg-[#255941] border-[#c2c6b0] text-[#f2ede2]'
              : 'bg-[#9a3534] border-[#521716] text-[#f8f5ee]'
          }`}
        >
          <span className="font-ui-display text-sm font-bold tracking-widest uppercase">
            {isVictory ? 'Historical Legacy Secured' : 'Revolution Crushed'}
          </span>
          <span className="font-ui-display text-xs font-semibold">Day {state.day}/13</span>
        </div>

        <div className="p-6 space-y-4 relative">
          <div
            className={`absolute top-4 right-5 w-20 h-20 rounded-full border-4 flex flex-col items-center justify-center shadow-lg pointer-events-none ${
              isVictory
                ? 'bg-[#c2c6b0] border-[#495240] text-[#22211e]'
                : 'bg-[#9a3534] border-[#521716] text-[#f8f5ee]'
            }`}
          >
            <span className="font-ui-display text-[9px] font-bold tracking-wider uppercase">
              {isVictory ? 'Resonance' : 'Defeat'}
            </span>
            <span className="font-ui-display text-2xl font-bold leading-none">{finalLegacy}</span>
          </div>

          <div className="pr-24">
            <h2 className="font-ui-display text-xl font-bold uppercase text-[#22211e]">
              {tierTitle}
            </h2>
            <p className="text-sm text-[#58554d] mt-1 leading-snug">{reason}</p>
          </div>

          {isVictory && (
            <div className="rounded-sm border border-[#8a8475] bg-[#e8e2d2] p-3 space-y-1.5">
              <div className="font-ui-display text-[10px] font-bold tracking-wider text-[#22211e] uppercase">
                Legacy Breakdown
              </div>
              {evalDetails.breakdown.map((row) => (
                <div key={row.label} className="flex items-center justify-between text-xs">
                  <span>{row.label}</span>
                  <span className="font-ui-display font-bold text-[#255941]">+{row.points}</span>
                </div>
              ))}
              <div className="border-t border-[#8a8475] pt-1 flex items-center justify-between font-ui-display text-sm font-bold">
                <span>Total Legacy</span>
                <span>{finalLegacy}</span>
              </div>
            </div>
          )}

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onNewGame}
              className="wargame-btn wargame-btn-olive px-6 py-2 rounded-sm font-ui-display text-xs font-bold tracking-wider uppercase flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Begin New Campaign
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
