import { motion } from 'framer-motion';
import { AlertTriangle, Shield, ShieldAlert } from 'lucide-react';
import {
  MAP_V2_BRIDGES,
  MAP_V2_NODES,
  MAP_V2_TRACKS,
  getKremlinAlarmCoord,
  getLegacyCoord,
  getSupplyCoord,
  getTurnTrackCoord,
} from '../data/mapV1Coords';
import { SHORT_NODE_NAMES, TRACK_HUB_SPACE_INDEX } from '../data/gameData';
import { computeSupplyConnectivity } from '../engine/boardHelpers';
import { useAnchorRegistry } from '../hooks/useAnchorRegistry';
import { BridgeId, BudapestNodeId, GameState, HungaryTrackId } from '../types/game';
import { CubeCluster } from './WoodenCube';

interface UnifiedMapBoardProps {
  state: GameState;
  targetableNodes: Set<BudapestNodeId>;
  targetableBridges: Set<BridgeId>;
  targetableTracks: Set<HungaryTrackId>;
  selectedFromNode: BudapestNodeId | null;
  isDraggingCard: boolean;
  onClickNode: (nodeId: BudapestNodeId) => void;
  onClickBridge: (bridgeId: BridgeId) => void;
  onClickTrack: (trackId: HungaryTrackId) => void;
  onClearPin: (nodeId: BudapestNodeId) => void;
}

export function UnifiedMapBoard({
  state,
  targetableNodes,
  targetableBridges,
  targetableTracks,
  selectedFromNode,
  isDraggingCard,
  onClickNode,
  onClickBridge,
  onClickTrack,
  onClearPin,
}: UnifiedMapBoardProps) {
  const { registerAnchor } = useAnchorRegistry();
  const { isolated } = computeSupplyConnectivity(state);
  const isolatedSet = new Set(isolated);

  const dayCoord = getTurnTrackCoord(Math.max(1, state.day));
  const alarmCoord = getKremlinAlarmCoord(state.kremlinAlarm);
  const legacyCoord = getLegacyCoord(state.legacy);
  const supplyCoord = getSupplyCoord(state.supply);

  return (
    <div className="wargame-panel rounded-sm p-1 flex items-center justify-center h-full max-w-full">
      <div className="relative aspect-[16/9] h-full max-h-full max-w-full overflow-hidden border border-[#5a574f] bg-[#e8e2d2]">
        <img
          src={`${import.meta.env.BASE_URL}art/map_v2.jpeg`}
          alt="1956: The Hungarian Revolution Game Board"
          draggable={false}
          className="w-full h-full object-contain block pointer-events-none select-none"
        />

        {/* v2 Map Legend Patches (Hidden Alarm Chits [7/8/9] & 17 Rebels / 4 Army Pool) */}
        <div
          style={{ left: '12.0%', top: '87.6%', width: '9.8%', height: '2.1%' }}
          className="absolute z-10 bg-[#f5eedb] flex items-center justify-center pointer-events-none select-none"
        >
          <span className="font-ui-display text-[#1e1d1a] text-[clamp(5.5px,0.68vw,10.5px)] leading-none tracking-tight whitespace-nowrap">
            Hidden Alarm Chit Space: [7 / 8 / 9]
          </span>
        </div>
        <div
          style={{ left: '68.4%', top: '84.5%', width: '22.8%', height: '2.1%' }}
          className="absolute z-10 bg-[#f5edd8] flex items-center justify-start pl-[0.3%] pointer-events-none select-none"
        >
          <span className="font-ui-display text-[#1e1d1a] text-[clamp(6.5px,0.78vw,12px)] leading-none tracking-tight whitespace-nowrap">
            17 Rebels, 4 Army • Max 4 per node
          </span>
        </div>

        {/* Turn Track Live Day Marker */}
        <motion.div
          animate={{ left: `${dayCoord.x}%`, top: `${dayCoord.y}%` }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          style={{ transform: 'translate(-50%, -50%)' }}
          className="absolute w-[6.8%] h-[4.5%] border-[2.5px] border-[#e0b341] bg-[#e0b341]/15 shadow-[0_0_8px_rgba(224,179,65,0.65)] pointer-events-none z-10"
        >
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#9a3534]" />
        </motion.div>

        {/* 8 Budapest Stronghold Circles & Compact Unit Trays */}
        {(Object.keys(MAP_V2_NODES) as BudapestNodeId[]).map((nodeId) => {
          const node = state.nodes[nodeId];
          const coords = MAP_V2_NODES[nodeId];
          const isTarget = targetableNodes.has(nodeId);
          const isSelectedFrom = selectedFromNode === nodeId;
          const isIsolated = isolatedSet.has(nodeId);

          const ringColor =
            node.control === 'revolutionary'
              ? 'border-[#255941] bg-[#255941]/14'
              : node.control === 'avh'
                ? 'border-[#4c3549] bg-[#4c3549]/20'
                : node.control === 'soviet'
                  ? 'border-[#9a3534] bg-[#9a3534]/24'
                  : 'border-[#7a7468] bg-[#7a7468]/14';

          const badgeBg =
            node.control === 'revolutionary'
              ? 'bg-[#255941] text-[#f2ede2]'
              : node.control === 'avh'
                ? 'bg-[#4c3549] text-[#f2ede2]'
                : node.control === 'soviet'
                  ? 'bg-[#9a3534] text-[#f2ede2]'
                  : 'bg-[#6b655a] text-[#f2ede2]';

          return (
            <div key={nodeId}>
              {/* Interactive Stronghold Control Ring centered on printed icon */}
              <button
                type="button"
                ref={(el) => registerAnchor(`node:${nodeId}`, el)}
                data-drop-zone={`node:${nodeId}`}
                onClick={() => isTarget && onClickNode(nodeId)}
                title={`${SHORT_NODE_NAMES[nodeId]} (${node.control.toUpperCase()})`}
                style={{
                  left: `${coords.circle.x}%`,
                  top: `${coords.circle.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute z-20 w-[3.8%] aspect-square rounded-full border-[2.5px] transition-all ${ringColor} ${
                  isSelectedFrom
                    ? 'ring-3 ring-[#255941] scale-110'
                    : isTarget
                      ? 'target-glow hover:scale-110'
                      : isDraggingCard
                        ? 'ring-2 ring-[#c49a3a]/70'
                        : 'cursor-default'
                }`}
              >
                <span
                  className={`absolute -top-1.5 -right-1.5 px-1 rounded-full text-[7px] font-ui-display font-bold leading-tight border border-[#f2ede2] shadow ${badgeBg}`}
                >
                  {node.control === 'revolutionary'
                    ? 'REV'
                    : node.control === 'avh'
                      ? 'ÁVH'
                      : node.control === 'soviet'
                        ? 'SOV'
                        : 'NEU'}
                </span>
              </button>

              {/* Compact Unit Cube Tray tucked adjacent without obscuring printed label */}
              <div
                style={{
                  left: `${coords.circle.x + coords.trayOffset.dx}%`,
                  top: `${coords.circle.y + coords.trayOffset.dy}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                onClick={() => isTarget && onClickNode(nodeId)}
                className={`absolute z-20 flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#f2ede2]/94 border border-[#5a574f] shadow-sm ${
                  isTarget ? 'cursor-pointer' : ''
                }`}
              >
                <CubeCluster units={node.units} seedKey={nodeId} cubeSize={9} />
                {node.fortification > 0 && (
                  <span
                    title={`Fortification +${node.fortification}`}
                    className="inline-flex items-center gap-0.5 px-0.5 rounded bg-[#c2c6b0] border border-[#495240] text-[#22211e] font-ui-display text-[8px] font-bold"
                  >
                    <Shield className="w-2.5 h-2.5" />
                    {node.fortification}
                  </span>
                )}
                {node.pinned && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearPin(nodeId);
                    }}
                    title="Pinned by ÁVH Snipers — click to spend 1 Supply to clear"
                    className="inline-flex items-center gap-0.5 px-1 rounded bg-[#9a3534] text-[#f8f5ee] font-ui-display text-[7.5px] font-bold cursor-pointer"
                  >
                    <ShieldAlert className="w-2.5 h-2.5" />
                    PIN
                  </button>
                )}
                {isIsolated && (
                  <span
                    title="Isolated from Csepel & Győr supply pipelines"
                    className="inline-flex items-center gap-0.5 px-0.5 rounded bg-[#b58300] text-[#1e1813] font-ui-display text-[7.5px] font-bold"
                  >
                    <AlertTriangle className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* 3 Danube Bridges: Highlight active printed slot on map_v2.jpeg */}
        {(Object.keys(MAP_V2_BRIDGES) as BridgeId[]).map((bridgeId) => {
          const bridge = state.bridges[bridgeId];
          const cfg = MAP_V2_BRIDGES[bridgeId];
          const activeSlot = cfg.slots[bridge.state];
          const isTarget = targetableBridges.has(bridgeId);

          const slotRingCls =
            bridge.state === 'open'
              ? 'border-[#255941] bg-[#255941]/20'
              : bridge.state === 'barricaded'
                ? 'border-[#b58300] bg-[#e0b341]/30'
                : 'border-[#9a3534] bg-[#9a3534]/30';

          return (
            <div key={bridgeId}>
              {/* Full bridge plaque drop-zone & click target */}
              <button
                type="button"
                ref={(el) => registerAnchor(`bridge:${bridgeId}`, el)}
                data-drop-zone={`bridge:${bridgeId}`}
                onClick={() => isTarget && onClickBridge(bridgeId)}
                title={`${bridge.name}: ${bridge.state.toUpperCase()}`}
                style={{
                  left: `${cfg.center.x}%`,
                  top: `${cfg.center.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute z-10 w-[8.0%] h-[3.4%] rounded-sm transition-all ${
                  isTarget
                    ? 'target-glow bg-[#e0b341]/20'
                    : isDraggingCard
                      ? 'ring-1 ring-[#c49a3a]/80'
                      : 'cursor-default'
                }`}
              />

              {/* Active Status Highlight Box over printed OPEN | BARRICADED | SOVIET */}
              <motion.div
                animate={{ left: `${activeSlot.x}%`, top: `${activeSlot.y}%` }}
                transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                style={{ transform: 'translate(-50%, -50%)' }}
                className={`absolute z-20 w-[2.7%] h-[1.7%] rounded-[2px] border-2 pointer-events-none ${slotRingCls}`}
              />
            </div>
          );
        })}

        {/* 4 Hungary Track Soviet Column Tokens & Hub Blockades */}
        {(Object.keys(MAP_V2_TRACKS) as HungaryTrackId[]).map((trackId) => {
          const pts = MAP_V2_TRACKS[trackId];
          const track = state.tracks[trackId];
          const posIdx = Math.min(track.sovietPosition, pts.length - 1);
          const pt = pts[posIdx];
          const hubIdx = TRACK_HUB_SPACE_INDEX[trackId];
          const hubPt = pts[hubIdx];
          const isTarget = targetableTracks.has(trackId);

          return (
            <div key={trackId}>
              {/* AVH Hub Blockade Badge if active */}
              {track.avhBlockade && (
                <button
                  type="button"
                  onClick={() => isTarget && onClickTrack(trackId)}
                  title="ÁVH Secret Police Blockade — clear via Mobilize or Workers Sabotage"
                  style={{
                    left: `${hubPt.x}%`,
                    top: `${hubPt.y}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute z-20 px-1 rounded bg-[#4c3549] border border-[#f2ede2] text-[#f2ede2] font-ui-display text-[7.5px] font-bold shadow ${
                    isTarget ? 'target-glow' : ''
                  }`}
                >
                  ÁVH ✕
                </button>
              )}

              {/* Spring-Animated Soviet Armored Column Chit */}
              <motion.button
                type="button"
                ref={(el) => registerAnchor(`track:${trackId}`, el)}
                animate={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                onClick={() => isTarget && onClickTrack(trackId)}
                title={`${track.name}: ${track.spaces[posIdx]}`}
                style={{ transform: 'translate(-50%, -50%)' }}
                className={`absolute z-20 w-[2.0%] aspect-square rounded-sm bg-[#3f4b56] border border-[#1b2126] shadow-md flex items-center justify-center ${
                  isTarget ? 'target-glow scale-115' : 'cursor-default'
                }`}
              >
                <span className="text-[10px] leading-none text-[#e65b5c] font-bold">★</span>
              </motion.button>
            </div>
          );
        })}

        {/* Kremlin Alarm Printed Track Chit (0-10) */}
        <motion.div
          ref={(el) => registerAnchor('alarm-track', el)}
          animate={{ left: `${alarmCoord.x}%`, top: `${alarmCoord.y}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          style={{ transform: 'translate(-50%, -50%)' }}
          className="absolute z-10 w-[1.6%] h-[2.9%] border-2 border-[#9a3534] bg-[#9a3534]/22 shadow-[0_0_6px_rgba(154,53,52,0.5)] pointer-events-none"
        />

        {/* Legacy Printed Track Chit (0-20) */}
        <motion.div
          ref={(el) => registerAnchor('legacy-track', el)}
          animate={{ left: `${legacyCoord.x}%`, top: `${legacyCoord.y}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          style={{ transform: 'translate(-50%, -50%)' }}
          className="absolute z-10 w-[1.55%] h-[2.9%] border-2 border-[#255941] bg-[#255941]/22 shadow-[0_0_6px_rgba(37,89,65,0.5)] pointer-events-none"
        >
          {state.legacy > 20 && (
            <span className="absolute -right-4 -top-1.5 px-0.5 rounded bg-[#255941] text-[#f2ede2] font-ui-display text-[8px] font-bold">
              +{state.legacy - 20}
            </span>
          )}
        </motion.div>

        {/* Supply Printed Track Chit (0-5) */}
        <motion.div
          animate={{ left: `${supplyCoord.x}%`, top: `${supplyCoord.y}%` }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          style={{ transform: 'translate(-50%, -50%)' }}
          className="absolute z-10 w-[1.75%] h-[2.9%] border-2 border-[#495240] bg-[#495240]/22 shadow-[0_0_6px_rgba(73,82,64,0.45)] pointer-events-none"
        />
      </div>
    </div>
  );
}
