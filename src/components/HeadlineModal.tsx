import { motion } from 'framer-motion';
import { Newspaper } from 'lucide-react';
import { HeadlineEvent } from '../types/game';

interface HeadlineModalProps {
  headline: HeadlineEvent | null;
  onAcknowledge: () => void;
}

export function HeadlineModal({ headline, onAcknowledge }: HeadlineModalProps) {
  if (!headline) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="wargame-panel rounded-sm max-w-md w-full overflow-hidden bg-[#f2ede2]"
      >
        <div className="px-4 py-2.5 bg-[#2b2f29] text-[#f2ede2] border-b-2 border-[#9a3534] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-[#c2c6b0]" />
            <span className="font-ui-display text-xs font-bold tracking-widest uppercase">
              Morning Dispatch · {headline.date}, 1956
            </span>
          </div>
          <span className="font-ui-display text-[11px] font-semibold text-[#c2c6b0]">
            Day {headline.day} of 13
          </span>
        </div>

        <div className="p-5 space-y-3 text-center">
          <h2 className="font-ui-display text-xl font-bold leading-tight text-[#22211e] uppercase">
            {headline.title}
          </h2>
          <p className="italic text-sm text-[#58554d] leading-relaxed">“{headline.subtitle}”</p>

          <div className="rounded-sm border border-[#8a8475] bg-[#e8e2d2] px-3 py-2 text-xs font-medium text-[#22211e]">
            <span className="font-ui-display text-[10px] font-bold uppercase tracking-wider text-[#9a3534] block mb-0.5">
              Tactical Impact
            </span>
            {headline.effectSummary}
          </div>

          <button
            type="button"
            onClick={onAcknowledge}
            className="wargame-btn wargame-btn-olive px-6 py-2 rounded-sm font-ui-display text-xs font-bold tracking-wider uppercase cursor-pointer"
          >
            Acknowledge & Begin Impulses
          </button>
        </div>
      </motion.div>
    </div>
  );
}
