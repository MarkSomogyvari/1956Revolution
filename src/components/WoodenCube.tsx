import { UnitCounts, UnitType } from '../types/game';
import { UNIT_META } from '../data/gameData';

interface WoodenCubeProps {
  unitType: UnitType;
  size?: number;
  isFiveBlock?: boolean;
  rotation?: number;
  className?: string;
}

function deterministicRotation(seedStr: string, index: number): number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) | 0;
  }
  const combined = Math.abs(hash + index * 17) % 13; // 0..12
  return combined - 6; // -6deg to +6deg
}

export function WoodenCube({
  unitType,
  size = 12,
  isFiveBlock = false,
  rotation = 0,
  className = '',
}: WoodenCubeProps) {
  const meta = UNIT_META[unitType];
  const dim = isFiveBlock ? size + 6 : size;
  const isDisc = meta.shape === 'disc';

  return (
    <span
      title={meta.label}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{
        width: dim,
        height: dim,
        backgroundColor: meta.color,
        borderRadius: isDisc ? '9999px' : isFiveBlock ? 3 : 2.5,
        border: '1px solid rgba(0, 0, 0, 0.36)',
        boxShadow: `inset 1px 1px 0 rgba(255, 255, 255, 0.36), 0 2px 0 ${meta.dark}, 1px 2px 3px rgba(0, 0, 0, 0.42)`,
        transform: isDisc ? undefined : `rotate(${rotation}deg)`,
      }}
    >
      {unitType === 'soviet' && (
        <span
          className="text-[7px] leading-none font-bold"
          style={{ color: '#f8e6a0', textShadow: '0 0 1px #000' }}
        >
          ★
        </span>
      )}
      {unitType === 'army' && !isFiveBlock && (
        <span className="w-1 h-1 rounded-full bg-[#1b4332]/75" />
      )}
      {isFiveBlock && (
        <span className="font-display text-[9px] font-extrabold leading-none text-[#fbf6e8]">
          5
        </span>
      )}
    </span>
  );
}

interface CubeClusterProps {
  units: UnitCounts;
  seedKey: string;
  cubeSize?: number;
}

const DISPLAY_ORDER: UnitType[] = ['militia', 'army', 'avh', 'soviet'];

export function CubeCluster({ units, seedKey, cubeSize = 11 }: CubeClusterProps) {
  const entries = DISPLAY_ORDER.filter((ut) => units[ut] > 0);
  if (entries.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {entries.map((ut) => {
        const count = units[ut];
        const fives = Math.floor(count / 5);
        const singles = count % 5;
        const meta = UNIT_META[ut];

        return (
          <div
            key={ut}
            className="inline-flex items-center gap-0.5 rounded px-0.5 py-0.5 bg-[#ede0c3]/75 border border-[#b9a27b]/70"
            title={`${count} × ${meta.label}`}
          >
            {Array.from({ length: fives }).map((_, idx) => (
              <WoodenCube
                key={`5-${idx}`}
                unitType={ut}
                size={cubeSize}
                isFiveBlock
                rotation={deterministicRotation(`${seedKey}-${ut}-5`, idx)}
              />
            ))}
            {Array.from({ length: singles }).map((_, idx) => (
              <WoodenCube
                key={`1-${idx}`}
                unitType={ut}
                size={cubeSize}
                rotation={deterministicRotation(`${seedKey}-${ut}-1`, idx)}
              />
            ))}
            <span className="ml-0.5 font-display text-[9px] font-bold leading-none text-[#1e1813]">
              {count}
            </span>
          </div>
        );
      })}
    </div>
  );
}
