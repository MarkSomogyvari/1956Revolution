import { X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="wargame-panel rounded-sm max-w-2xl w-full max-h-[85vh] flex flex-col bg-[#f2ede2] overflow-hidden"
      >
        <div className="px-4 py-2.5 bg-[#2b2f29] text-[#f2ede2] border-b-2 border-[#9a3534] flex items-center justify-between">
          <h2 className="font-ui-display text-sm font-bold tracking-wider uppercase">
            1956 Field Manual & Rules Reference
          </h2>
          <button
            type="button"
            aria-label="Close Rules Reference"
            onClick={onClose}
            className="wargame-btn wargame-btn-ivory p-1 rounded-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-sm leading-relaxed wargame-scroll text-[#22211e]">
          <section>
            <h3 className="font-ui-display text-xs font-bold tracking-wider text-[#9a3534] uppercase mb-1">
              Victory & Defeat (13 Days: Oct 23 – Nov 4)
            </h3>
            <p>
              You cannot defeat the Soviet Union militarily. Survive to the end of{' '}
              <strong>November 4</strong> while maximizing your <strong>Legacy / Resonance</strong>{' '}
              score through Political Reforms, Free Radio Kossuth broadcasts, and holding Budapest
              strongholds.
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-0.5 text-xs">
              <li>
                <strong>Immediate Defeat:</strong> Parliament falls to Soviet/ÁVH control, all
                Budapest strongholds are lost, or Kremlin Alarm reaches 10 before Oct 31.
              </li>
              <li>
                <strong>Phase Shift:</strong> At the end of Oct 31 (or earlier if Kremlin Alarm hits
                the hidden 7–9 threshold), <em>Operation Whirlwind</em> unleashes Soviet divisions
                across Hungary’s 4 radial tracks (Alarm 10 before Oct 31 is immediate defeat).
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-ui-display text-xs font-bold tracking-wider text-[#9a3534] uppercase mb-1">
              Daily Turn Sequence
            </h3>
            <ol className="list-decimal pl-5 space-y-0.5 text-xs">
              <li>
                <strong>Dawn &amp; Supply:</strong> Advance day, collect Supply from Győr &amp; Csepel (max 5
                Supply cap), refill hand (5 cards in Phase 1; 4 in Phase 2; 3 on Nov 4 if Kádár active).
              </li>
              <li>
                <strong>Morning Headline:</strong> Resolve the day’s historical event.
              </li>
              <li>
                <strong>Action Impulses (3 in Phase 1 / 4 in Phase 2):</strong> Play 1 card for{' '}
                <strong>Ops</strong>, <strong>Event</strong>, or <strong>Emergency Reserve</strong>{' '}
                (1 Op + clears 1 Friction or +1 Supply; suppressing a ⚠ Friction card costs 1 Supply).
                Each player card is followed by 1 Soviet AI card flip.
              </li>
              <li>
                <strong>Stacking &amp; Combat:</strong> Finite cube pool (<strong>17 Rebels</strong>{' '}
                + <strong>4 Reformist Army</strong> cubes; max <strong>4 cubes</strong> per stronghold).
                Enemy pieces are discs (ÁVH purple, Soviet Armor red). Soviet attacks roll{' '}
                <strong>1d6 + Card Strength + Soviet Tanks in space (max +2)</strong> vs{' '}
                <strong>3 + Defenders + Fortifications</strong>. Flipping a stronghold to Soviet/ÁVH
                clears all Fortifications there.
              </li>
              <li>
                <strong>Twilight &amp; Night:</strong> Free Radio Kossuth check: score +1 Legacy if
                Radio Building broadcasts unjammed (and discard 1 Soviet AI card in Phase 2 unless
                Suez Crisis fired). <strong>Encirclement Upkeep (Phase 2 only):</strong> pay{' '}
                <strong>2 Supply</strong> at Twilight; for each point of shortfall, remove 1
                Revolutionary cube from a Budapest stronghold. On Nov 3 Dawn,{' '}
                <em>Kádár’s Counter-Government (W06)</em> enters the bottom of the Phase 2 deck (or
                top on Nov 4 Dawn if still unplayed).
              </li>
            </ol>
          </section>

          <section>
            <h3 className="font-ui-display text-xs font-bold tracking-wider text-[#9a3534] uppercase mb-1">
              6 Ops Actions &amp; Card Faction Bonuses
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-sm border border-[#b0a896] bg-[#e8e2d2] p-2">
                <strong>Mobilize (1 Op):</strong> Place 1 Rebel cube in a controlled stronghold
                (max 4) or clear an ÁVH hub blockade. <em>Workers</em> place 2 Rebels at Csepel;{' '}
                <em>Army</em> places 1 Army cube (once unlocked).
              </div>
              <div className="rounded-sm border border-[#b0a896] bg-[#e8e2d2] p-2">
                <strong>Move / Reinforce (1 Op):</strong> Move up to 2 units across adjacent nodes
                (Danube routes connect Buda &amp; Pest directly unless R20 severed comms today).{' '}
                <em>Street Fighters</em> move up to 3 units.
              </div>
              <div className="rounded-sm border border-[#b0a896] bg-[#e8e2d2] p-2">
                <strong>Fortify (1 Op):</strong> Add +1 Fortification (max 3) to any Revolutionary
                stronghold.
              </div>
              <div className="rounded-sm border border-[#b0a896] bg-[#e8e2d2] p-2">
                <strong>Assault (2 Ops):</strong> Attack an enemy space (1d6 + Strength +1 adj. vs 4
                + Enemy). <em>Street Fighters</em> pay 1 Op &amp; get +2 in Corvin/Kilian or Széna Sq.
              </div>
              <div className="rounded-sm border border-[#b0a896] bg-[#e8e2d2] p-2">
                <strong>Political Reform (2 Ops):</strong> Requires Parliament (max 1/day, 3/game).
                +2 Legacy &amp; +1 Alarm. <em>Students</em> pay only 1 Op!
              </div>
              <div className="rounded-sm border border-[#b0a896] bg-[#e8e2d2] p-2">
                <strong>Sabotage Railways (1 Op):</strong> Push a Soviet armored column back 1 space
                on any Hungary radial track.
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
