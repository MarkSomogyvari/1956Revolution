import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ChronicleDrawer } from './components/ChronicleDrawer';
import { CommandSidebar } from './components/CommandSidebar';
import { GameOverModal } from './components/GameOverModal';
import { HeadlineModal } from './components/HeadlineModal';
import { HelpModal } from './components/HelpModal';
import { TabletopDock } from './components/TabletopDock';
import { TabletopFXLayer } from './components/TabletopFXLayer';
import { TabletopHeader } from './components/TabletopHeader';
import { UnifiedMapBoard } from './components/UnifiedMapBoard';
import {
  MAX_REV_UNITS_PER_NODE,
  canAddRevUnitsToNode,
  getAdjacentBudapestNodes,
  getTotalEnemyUnits,
  getTotalRevUnits,
} from './engine/boardHelpers';
import {
  PlanResult,
  canPlayCardAsEvent,
  createInitialState,
  factionToUnitType,
  getOpsActionCost,
  planClearPinnedWithSupply,
  planDawnAndHeadline,
  planEndOpsSessionEarly,
  planExecuteOpsAction,
  planPassImpulse,
  planPlayCardForEvent,
  planPlayCardForOps,
  planPlayCardForReserve,
  planResolveHeadline,
  planResolvePendingChoice,
  planSelectOpsAction,
} from './engine/gameEngine';
import { AnchorRegistryProvider } from './hooks/useAnchorRegistry';
import { useChoreographer } from './hooks/useChoreographer';
import {
  BridgeId,
  BudapestNodeId,
  GameState,
  HungaryTrackId,
  OpsActionType,
} from './types/game';

function TabletopApp() {
  const initialRef = useRef<GameState | null>(null);
  if (!initialRef.current) {
    initialRef.current = createInitialState(19561023);
  }

  const logicalStateRef = useRef<GameState>(initialRef.current);
  const {
    visualState,
    isAnimating,
    speed,
    setSpeed,
    flyingTokens,
    floatingCallouts,
    bannerCallout,
    stagedCard,
    dispatchEvents,
    resetState,
  } = useChoreographer(initialRef.current);

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [chronicleOpen, setChronicleOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [unreadLog, setUnreadLog] = useState(false);
  const lastSeenLogLenRef = useRef(initialRef.current.log.length);

  const runPlan = useCallback(
    (planner: (st: GameState) => PlanResult) => {
      const res = planner(logicalStateRef.current);
      logicalStateRef.current = res.finalState;
      if (res.finalState.log.length > lastSeenLogLenRef.current && !chronicleOpen) {
        setUnreadLog(true);
      }
      setSelectedCardId(null);
      void dispatchEvents(res.events);
    },
    [chronicleOpen, dispatchEvents]
  );

  // Kick off Day 1 Dawn & Headline on first mount
  const bootedRef = useRef(false);
  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    runPlan(planDawnAndHeadline);
  }, [runPlan]);

  // Escape key cancels card selection or active Ops sub-action
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCardId(null);
        if (logicalStateRef.current.opsSession?.selectedAction) {
          runPlan((st) => planSelectOpsAction(st, null));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [runPlan]);

  const handleNewGame = useCallback(() => {
    soundEngine.gavelStamp();
    const fresh = createInitialState((Date.now() ^ 19561023) | 0);
    logicalStateRef.current = fresh;
    lastSeenLogLenRef.current = fresh.log.length;
    setUnreadLog(false);
    setSelectedCardId(null);
    setDraggingCardId(null);
    resetState(fresh);
    const dawn = planDawnAndHeadline(fresh);
    logicalStateRef.current = dawn.finalState;
    void dispatchEvents(dawn.events);
  }, [dispatchEvents, resetState]);

  const handleOpenChronicle = useCallback(() => {
    setChronicleOpen(true);
    setUnreadLog(false);
    lastSeenLogLenRef.current = logicalStateRef.current.log.length;
  }, []);

  // Compute targetable board elements for tactical highlighting
  const { targetableNodes, targetableBridges, targetableTracks } = useMemo(() => {
    const nodes = new Set<BudapestNodeId>();
    const bridges = new Set<BridgeId>();
    const tracks = new Set<HungaryTrackId>();

    if (isAnimating) return { targetableNodes: nodes, targetableBridges: bridges, targetableTracks: tracks };

    const st = visualState;
    if (st.pendingChoice) {
      const pc = st.pendingChoice;
      if (pc.kind === 'R06_MOLOTOV') {
        pc.validNodes.forEach((n) => nodes.add(n));
      } else if (pc.kind === 'R09_FREE_BARRICADE') {
        (Object.keys(st.bridges) as BridgeId[]).forEach((b) => {
          if (st.bridges[b].state === 'open') bridges.add(b);
        });
        (Object.keys(st.nodes) as BudapestNodeId[]).forEach((n) => {
          if (st.nodes[n].control === 'revolutionary' && st.nodes[n].fortification < 3) {
            nodes.add(n);
          }
        });
      } else if (pc.kind === 'R16_BARRICADE_DANUBE') {
        if (pc.bridgesRemaining > 0) {
          (Object.keys(st.bridges) as BridgeId[]).forEach((b) => {
            if (st.bridges[b].state === 'open') bridges.add(b);
          });
        }
        if (pc.fortRemaining > 0) {
          if (st.nodes.szena_square.fortification < 3) nodes.add('szena_square');
          if (st.nodes.corvin_kilian.fortification < 3) nodes.add('corvin_kilian');
        }
      }
      return { targetableNodes: nodes, targetableBridges: bridges, targetableTracks: tracks };
    }

    if (st.opsSession?.selectedAction) {
      const act = st.opsSession.selectedAction;
      const opsLeft = st.opsSession.opsRemaining;

      if (act === 'mobilize') {
        let uType = factionToUnitType(st.opsSession.faction);
        if (uType === 'army' && !st.flags.armyUnlocked) uType = 'fighters';
        (Object.keys(st.nodes) as BudapestNodeId[]).forEach((n) => {
          if (st.nodes[n].control === 'revolutionary' && canAddRevUnitsToNode(st, n, uType)) {
            nodes.add(n);
          }
        });
        (Object.keys(st.tracks) as HungaryTrackId[]).forEach((t) => {
          if (st.tracks[t].avhBlockade || !st.tracks[t].hubControlled) tracks.add(t);
        });
      } else if (act === 'move') {
        if (!st.opsSession.moveFromNode) {
          (Object.keys(st.nodes) as BudapestNodeId[]).forEach((n) => {
            if (!st.nodes[n].pinned && getTotalRevUnits(st.nodes[n]) > 0) nodes.add(n);
          });
        } else {
          const allowBar = st.opsSession.faction === 'Street Fighters';
          const adj = getAdjacentBudapestNodes(st.opsSession.moveFromNode, st, {
            allowBarricadedBridge: allowBar,
          });
          adj.forEach((n) => {
            if (getTotalRevUnits(st.nodes[n]) < MAX_REV_UNITS_PER_NODE) nodes.add(n);
          });
        }
      } else if (act === 'barricade') {
        (Object.keys(st.bridges) as BridgeId[]).forEach((b) => {
          if (st.bridges[b].state === 'open') bridges.add(b);
        });
        (Object.keys(st.nodes) as BudapestNodeId[]).forEach((n) => {
          if (st.nodes[n].control === 'revolutionary' && st.nodes[n].fortification < 3) {
            nodes.add(n);
          }
        });
      } else if (act === 'assault') {
        (Object.keys(st.nodes) as BudapestNodeId[]).forEach((n) => {
          if (getTotalEnemyUnits(st.nodes[n]) > 0) {
            const cost = getOpsActionCost(st, 'assault', n);
            if (opsLeft >= cost) {
              const hasLocal = getTotalRevUnits(st.nodes[n]) > 0 && !st.nodes[n].pinned;
              const adjRev = getAdjacentBudapestNodes(n, st, { allowBarricadedBridge: false }).some(
                (nb) =>
                  st.nodes[nb].control === 'revolutionary' &&
                  !st.nodes[nb].pinned &&
                  getTotalRevUnits(st.nodes[nb]) > 0
              );
              if (hasLocal || adjRev) nodes.add(n);
            }
          }
        });
      } else if (act === 'sabotage') {
        (Object.keys(st.tracks) as HungaryTrackId[]).forEach((t) => {
          if (st.tracks[t].sovietPosition > 0) tracks.add(t);
        });
      }
    }

    return { targetableNodes: nodes, targetableBridges: bridges, targetableTracks: tracks };
  }, [isAnimating, visualState]);

  const handleClickNode = (nodeId: BudapestNodeId) => {
    if (isAnimating) return;
    const st = logicalStateRef.current;

    if (st.pendingChoice) {
      runPlan((cur) => planResolvePendingChoice(cur, { nodeId }));
      return;
    }

    const session = st.opsSession;
    if (!session?.selectedAction) return;

    if (session.selectedAction === 'move') {
      if (!session.moveFromNode) {
        runPlan((cur) => ({
          finalState: {
            ...cur,
            opsSession: cur.opsSession ? { ...cur.opsSession, moveFromNode: nodeId } : null,
          },
          events: [{ type: 'UPDATE_OPS_SESSION', patch: { moveFromNode: nodeId } }],
        }));
      } else if (session.moveFromNode === nodeId) {
        runPlan((cur) => ({
          finalState: {
            ...cur,
            opsSession: cur.opsSession ? { ...cur.opsSession, moveFromNode: null } : null,
          },
          events: [{ type: 'UPDATE_OPS_SESSION', patch: { moveFromNode: null } }],
        }));
      } else {
        const from = session.moveFromNode;
        runPlan((cur) => planExecuteOpsAction(cur, { type: 'move', fromNode: from, toNode: nodeId }));
      }
      return;
    }

    if (session.selectedAction === 'mobilize') {
      runPlan((cur) => planExecuteOpsAction(cur, { type: 'mobilize', nodeId }));
    } else if (session.selectedAction === 'barricade') {
      runPlan((cur) => planExecuteOpsAction(cur, { type: 'barricade', nodeId }));
    } else if (session.selectedAction === 'assault') {
      runPlan((cur) => planExecuteOpsAction(cur, { type: 'assault', nodeId }));
    }
  };

  const handleClickBridge = (bridgeId: BridgeId) => {
    if (isAnimating) return;
    const st = logicalStateRef.current;
    if (st.pendingChoice) {
      runPlan((cur) => planResolvePendingChoice(cur, { bridgeId }));
      return;
    }
    if (st.opsSession?.selectedAction === 'barricade') {
      runPlan((cur) => planExecuteOpsAction(cur, { type: 'barricade', bridgeId }));
    }
  };

  const handleClickTrack = (trackId: HungaryTrackId) => {
    if (isAnimating) return;
    const act = logicalStateRef.current.opsSession?.selectedAction;
    if (act === 'sabotage') {
      runPlan((cur) => planExecuteOpsAction(cur, { type: 'sabotage', trackId }));
    } else if (act === 'mobilize') {
      runPlan((cur) => planExecuteOpsAction(cur, { type: 'mobilize', trackId }));
    }
  };

  const handleDropOnZone = (cardId: string, zone: string) => {
    if (isAnimating) return;
    if (zone === 'ops-mat') {
      runPlan((cur) => planPlayCardForOps(cur, cardId));
    } else if (zone === 'event-mat') {
      if (canPlayCardAsEvent(logicalStateRef.current, cardId).ok) {
        runPlan((cur) => planPlayCardForEvent(cur, cardId));
      }
    } else if (zone === 'reserve-mat') {
      runPlan((cur) => planPlayCardForReserve(cur, cardId));
    } else if (zone.startsWith('node:')) {
      const nodeId = zone.slice(5) as BudapestNodeId;
      runPlan((cur) => {
        const opsRes = planPlayCardForOps(cur, cardId);
        if (opsRes.finalState.gameOver || !opsRes.finalState.opsSession) return opsRes;
        const targetNode = opsRes.finalState.nodes[nodeId];
        const act: OpsActionType = getTotalEnemyUnits(targetNode) > 0 ? 'assault' : 'mobilize';
        const cost = getOpsActionCost(opsRes.finalState, act, nodeId);
        if (opsRes.finalState.opsSession.opsRemaining >= cost) {
          const execRes = planExecuteOpsAction(opsRes.finalState, { type: act, nodeId });
          if (execRes.events.length > 0) {
            return {
              finalState: execRes.finalState,
              events: [...opsRes.events, ...execRes.events],
            };
          }
        }
        return opsRes;
      });
    } else if (zone.startsWith('bridge:')) {
      const bridgeId = zone.slice(7) as BridgeId;
      runPlan((cur) => {
        const opsRes = planPlayCardForOps(cur, cardId);
        if (opsRes.finalState.gameOver || !opsRes.finalState.opsSession) return opsRes;
        const execRes = planExecuteOpsAction(opsRes.finalState, { type: 'barricade', bridgeId });
        if (execRes.events.length > 0) {
          return {
            finalState: execRes.finalState,
            events: [...opsRes.events, ...execRes.events],
          };
        }
        return opsRes;
      });
    }
  };

  return (
    <div
      onPointerDown={() => soundEngine.unlock()}
      className="wargame-desk w-screen h-screen overflow-y-auto lg:overflow-hidden flex flex-col justify-between"
    >
      {/* Top Bar */}
      <TabletopHeader
        state={visualState}
        speed={speed}
        onToggleSpeed={() => setSpeed(speed === 1 ? 2 : 1)}
        muted={muted}
        onToggleMute={() => setMuted(soundEngine.toggleMute())}
        unreadLog={unreadLog}
        onOpenChronicle={handleOpenChronicle}
        onOpenHelp={() => setHelpOpen(true)}
        onNewGame={handleNewGame}
      />

      {/* Main Board + Command Sidebar */}
      <main className="w-full px-3 py-2 flex flex-col lg:flex-row items-center justify-center gap-3 flex-1 min-h-0">
        <div className="h-full flex items-center justify-center min-w-0">
          <UnifiedMapBoard
            state={visualState}
            targetableNodes={targetableNodes}
            targetableBridges={targetableBridges}
            targetableTracks={targetableTracks}
            selectedFromNode={visualState.opsSession?.moveFromNode ?? null}
            isDraggingCard={Boolean(draggingCardId)}
            onClickNode={handleClickNode}
            onClickBridge={handleClickBridge}
            onClickTrack={handleClickTrack}
            onClearPin={(nodeId) => runPlan((cur) => planClearPinnedWithSupply(cur, nodeId))}
          />
        </div>

        <CommandSidebar
          state={visualState}
          isAnimating={isAnimating}
          onSelectOpsAction={(act) => runPlan((cur) => planSelectOpsAction(cur, act))}
          onEndOpsEarly={() => runPlan(planEndOpsSessionEarly)}
          onSkipPendingChoice={() => runPlan((cur) => planResolvePendingChoice(cur, { skip: true }))}
          onOpenChronicle={handleOpenChronicle}
        />
      </main>

      {/* Bottom Card Visualization Dock */}
      <TabletopDock
        state={visualState}
        isAnimating={isAnimating}
        selectedCardId={selectedCardId}
        draggingCardId={draggingCardId}
        onSelectCard={setSelectedCardId}
        onPlayOps={(cid) => runPlan((cur) => planPlayCardForOps(cur, cid))}
        onPlayEvent={(cid) => runPlan((cur) => planPlayCardForEvent(cur, cid))}
        onPlayReserve={(cid) => runPlan((cur) => planPlayCardForReserve(cur, cid))}
        onPassImpulse={() => runPlan(planPassImpulse)}
        onDragStateChange={setDraggingCardId}
        onDropOnZone={handleDropOnZone}
      />

      {/* FX Overlay Layer */}
      <TabletopFXLayer
        flyingTokens={flyingTokens}
        floatingCallouts={floatingCallouts}
        bannerCallout={bannerCallout}
        stagedCard={stagedCard}
      />

      {/* Drawers & Modals */}
      <ChronicleDrawer
        open={chronicleOpen}
        onClose={() => setChronicleOpen(false)}
        log={visualState.log}
      />
      <HeadlineModal
        headline={visualState.activeHeadline}
        onAcknowledge={() => {
          soundEngine.gavelStamp();
          runPlan(planResolveHeadline);
        }}
      />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <GameOverModal state={visualState} onNewGame={handleNewGame} />
    </div>
  );
}

export default function App() {
  return (
    <AnchorRegistryProvider>
      <TabletopApp />
    </AnchorRegistryProvider>
  );
}
