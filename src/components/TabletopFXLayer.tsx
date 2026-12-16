import { AnimatePresence, motion } from 'framer-motion';
import {
  BannerCalloutFX,
  FloatingCalloutFX,
  FlyingTokenFX,
} from '../hooks/useChoreographer';
import { StagedCardInfo, UnitType } from '../types/game';
import { WoodenCube } from './WoodenCube';
import { REV_CARDS_BY_ID, SOVIET_CARDS_BY_ID, getCardArtPath } from '../data/gameData';

interface TabletopFXLayerProps {
  flyingTokens: FlyingTokenFX[];
  floatingCallouts: FloatingCalloutFX[];
  bannerCallout: BannerCalloutFX | null;
  stagedCard: StagedCardInfo | null;
}

export function TabletopFXLayer({
  flyingTokens,
  floatingCallouts,
  bannerCallout,
  stagedCard,
}: TabletopFXLayerProps) {
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {/* Flying Parabolic Tokens */}
      {flyingTokens.map((tok) => {
        const midX = (tok.from.x + tok.to.x) / 2;
        const midY = Math.min(tok.from.y, tok.to.y) - tok.arcHeight;
        return (
          <motion.div
            key={tok.id}
            initial={{ x: tok.from.x - 8, y: tok.from.y - 8, scale: 1.15, opacity: 0.95 }}
            animate={{
              x: [tok.from.x - 8, midX - 8, tok.to.x - 8],
              y: [tok.from.y - 8, midY - 8, tok.to.y - 8],
              scale: [1.15, 1.35, 1],
              opacity: [0.95, 1, 0.95],
            }}
            transition={{ duration: tok.durationMs / 1000, ease: 'easeInOut' }}
            className="absolute top-0 left-0"
          >
            {tok.unitType === 'supply' || tok.unitType === 'legacy' ? (
              <div className="w-4 h-4 rounded-full bg-[#d4a53a] border border-[#7e5d19] shadow-md" />
            ) : (
              <WoodenCube unitType={tok.unitType as UnitType} size={15} />
            )}
          </motion.div>
        );
      })}

      {/* Floating Callouts */}
      <AnimatePresence>
        {floatingCallouts.map((c) => {
          const toneCls =
            c.tone === 'crimson'
              ? 'bg-[#8f2122] text-[#fbf6e8] border-[#4c0f10]'
              : c.tone === 'emerald'
                ? 'bg-[#255941] text-[#fbf6e8] border-[#133324]'
                : c.tone === 'gold'
                  ? 'bg-[#c49a3a] text-[#1e1813] border-[#7e5d19]'
                  : 'bg-[#3f4b56] text-[#fbf6e8] border-[#242c33]';
          return (
            <motion.div
              key={c.id}
              initial={{ x: c.x, y: c.y, opacity: 0, scale: 0.85 }}
              animate={{ x: c.x, y: c.y - 34, opacity: 1, scale: 1 }}
              exit={{ y: c.y - 52, opacity: 0 }}
              transition={{ duration: 0.45 }}
              style={{ transform: 'translate(-50%, -50%)' }}
              className={`absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded border shadow-lg font-display text-[11px] font-bold tracking-wide whitespace-nowrap ${toneCls}`}
            >
              {c.text}
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Center Staged Card (with 3D flip for Soviet AI cards) */}
      <AnimatePresence>
        {stagedCard && (
          <motion.div
            key={stagedCard.cardId + (stagedCard.side ?? '')}
            initial={{ opacity: 0, scale: 0.72, y: 36 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -24 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 flex items-center justify-center"
          >
            <StagedCardDisplay staged={stagedCard} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dramatic Phase / Event Banner Callout */}
      <AnimatePresence>
        {bannerCallout && (
          <motion.div
            key={bannerCallout.id}
            initial={{ opacity: 0, scale: 1.35 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 flex items-center justify-center bg-black/35"
          >
            <div
              className={`px-8 py-4 rounded border-2 shadow-2xl text-center max-w-lg ${
                bannerCallout.tone === 'crimson'
                  ? 'bg-[#691819] border-[#c49a3a] text-[#fbf6e8]'
                  : bannerCallout.tone === 'emerald'
                    ? 'bg-[#1b4332] border-[#c49a3a] text-[#fbf6e8]'
                    : 'bg-[#f3ead3] border-[#7e5d19] text-[#1e1813]'
              }`}
            >
              <div className="font-display text-xl font-extrabold tracking-widest">
                {bannerCallout.title}
              </div>
              {bannerCallout.subtitle && (
                <div className="font-serif-book italic text-sm mt-1 opacity-90">
                  {bannerCallout.subtitle}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StagedCardDisplay({ staged }: { staged: StagedCardInfo }) {
  const isSoviet = staged.side === 'soviet';
  const sovCard = isSoviet ? SOVIET_CARDS_BY_ID[staged.cardId] : undefined;
  const revCard = !isSoviet ? REV_CARDS_BY_ID[staged.cardId] : undefined;
  const art = getCardArtPath(staged.cardId, revCard?.faction);

  return (
    <div className="perspective-1000 w-[236px] h-[310px]">
      <motion.div
        animate={{ rotateY: staged.faceDown ? 180 : 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="relative w-full h-full preserve-3d"
      >
        {/* Front Face */}
        <div
          className={`absolute inset-0 backface-hidden rounded-lg border-2 shadow-2xl overflow-hidden flex flex-col ${
            isSoviet
              ? 'bg-[#2a2220] border-[#8c3232] text-[#fbf6e8]'
              : 'bg-[#fbf6e8] border-[#8c6f47] text-[#1e1813]'
          }`}
        >
          <div
            className={`px-3 py-1.5 flex items-center justify-between border-b ${
              isSoviet ? 'bg-[#691819] border-[#a84242]' : 'bg-[#e4d4b3] border-[#b9a27b]'
            }`}
          >
            <span className="font-display text-[10px] font-bold tracking-wider uppercase">
              {isSoviet ? 'SOVIET / ÁVH AI' : staged.mode?.toUpperCase()}
            </span>
            <span className="font-display text-[11px] font-extrabold">
              {isSoviet && sovCard ? `STR ${sovCard.strength}` : revCard ? `${revCard.ops} OPS` : ''}
            </span>
          </div>
          <div className="h-[118px] w-full overflow-hidden border-b border-black/20">
            <img
              src={art.src}
              alt={staged.name}
              className="w-full h-full object-cover"
              style={{ objectPosition: art.isPortrait ? '50% 20%' : '50% 50%' }}
            />
          </div>
          <div className="p-3 flex-1 flex flex-col justify-between">
            <div>
              <div className="font-display text-sm font-bold leading-tight">{staged.name}</div>
              {staged.subtitle && (
                <div className="text-[11px] opacity-80 italic mt-0.5">{staged.subtitle}</div>
              )}
            </div>
            <p className="text-xs leading-snug mt-2">
              {isSoviet ? sovCard?.effect : revCard?.effect}
            </p>
          </div>
        </div>

        {/* Back Face (Soviet Star / Hungarian Tricolour) */}
        <div
          style={{ transform: 'rotateY(180deg)' }}
          className="absolute inset-0 backface-hidden rounded-lg border-2 border-[#a34646] bg-[#3b1516] shadow-2xl flex flex-col items-center justify-center p-4"
        >
          <div className="w-full h-full border border-[#c49a3a]/60 rounded flex flex-col items-center justify-center">
            <div className="text-4xl text-[#c93b3b]">★</div>
            <div className="font-display text-xs tracking-widest text-[#e6d5b8] mt-2">
              MOSCOW DIRECTIVE
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
