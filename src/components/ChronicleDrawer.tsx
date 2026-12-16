import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { LogEntry } from '../types/game';

interface ChronicleDrawerProps {
  open: boolean;
  onClose: () => void;
  log: LogEntry[];
}

const CAT_BADGE: Record<LogEntry['category'], { label: string; cls: string }> = {
  dawn: { label: 'DAWN', cls: 'bg-[#c2c6b0] text-[#22211e] border-[#495240]' },
  headline: { label: 'DISPATCH', cls: 'bg-[#5a7c8e]/20 text-[#264150] border-[#5a7c8e]' },
  player: { label: 'ACTION', cls: 'bg-[#255941]/15 text-[#1b4332] border-[#255941]/40' },
  soviet: { label: 'MOSCOW', cls: 'bg-[#9a3534]/15 text-[#6d2221] border-[#9a3534]/40' },
  twilight: { label: 'TWILIGHT', cls: 'bg-[#4c3549]/15 text-[#3b2538] border-[#4c3549]/40' },
  system: { label: 'HISTORIC', cls: 'bg-[#58554d]/15 text-[#22211e] border-[#58554d]/40' },
};

export function ChronicleDrawer({ open, onClose, log }: ChronicleDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: 400 }}
            animate={{ x: 0 }}
            exit={{ x: 400 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[380px] max-w-[92vw] h-full bg-[#f2ede2] border-l-2 border-[#5a574f] shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3 bg-[#e8e2d2] border-b border-[#8a8475] flex items-center justify-between">
              <div>
                <h2 className="font-ui-display text-sm font-bold tracking-wider uppercase text-[#22211e]">
                  Szabad Nép — Chronicle
                </h2>
                <p className="text-[11px] text-[#58554d]">
                  Daily Revolutionary Dispatch & Battlefield Log
                </p>
              </div>
              <button
                type="button"
                aria-label="Close Chronicle"
                onClick={onClose}
                className="wargame-btn wargame-btn-ivory p-1 rounded-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 wargame-scroll">
              {log.map((entry) => {
                const badge = CAT_BADGE[entry.category];
                return (
                  <div
                    key={entry.id}
                    className="rounded-sm border border-[#b0a896] bg-[#faf7f0] p-2 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span
                        className={`px-1.5 py-0.2 rounded-sm border font-ui-display text-[9px] font-bold tracking-wider ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-ui-display text-[10px] font-semibold text-[#58554d]">
                        {entry.date} (Day {Math.max(1, entry.day)})
                      </span>
                    </div>
                    <p className="text-xs leading-snug text-[#22211e]">{entry.text}</p>
                  </div>
                );
              })}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
