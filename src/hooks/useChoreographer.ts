import { useCallback, useRef, useState } from 'react';
import {
  GameState,
  StagedCardInfo,
  TabletopEvent,
  UnitType,
} from '../types/game';
import { applyEvent } from '../engine/gameEngine';
import { AnchorPoint, useAnchorRegistry } from './useAnchorRegistry';
import { soundEngine } from '../audio/soundEngine';
import { SHORT_NODE_NAMES } from '../data/gameData';

export interface FlyingTokenFX {
  id: string;
  unitType: UnitType | 'supply' | 'legacy';
  from: AnchorPoint;
  to: AnchorPoint;
  arcHeight: number;
  durationMs: number;
}

export interface FloatingCalloutFX {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'gold' | 'crimson' | 'emerald' | 'slate';
}

export interface BannerCalloutFX {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'gold' | 'crimson' | 'emerald';
}

export function useChoreographer(initialState: GameState) {
  const [visualState, setVisualState] = useState<GameState>(initialState);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [flyingTokens, setFlyingTokens] = useState<FlyingTokenFX[]>([]);
  const [floatingCallouts, setFloatingCallouts] = useState<FloatingCalloutFX[]>([]);
  const [bannerCallout, setBannerCallout] = useState<BannerCalloutFX | null>(null);
  const [stagedCard, setStagedCard] = useState<StagedCardInfo | null>(null);

  const { getAnchorCenter } = useAnchorRegistry();
  const speedRef = useRef<1 | 2>(1);
  const runIdRef = useRef(0);
  const fxCounterRef = useRef(0);

  const updateSpeed = useCallback((next: 1 | 2) => {
    speedRef.current = next;
    setSpeed(next);
  }, []);

  const sleep = useCallback((ms: number) => {
    const scaled = Math.max(16, Math.round(ms / speedRef.current));
    return new Promise<void>((resolve) => setTimeout(resolve, scaled));
  }, []);

  const spawnCallout = useCallback(
    (anchorId: string, text: string, tone: FloatingCalloutFX['tone'], fallbackYOffset = 0) => {
      const pt = getAnchorCenter(anchorId) ?? getAnchorCenter('table-center');
      if (!pt) return;
      const id = `callout-${++fxCounterRef.current}`;
      setFloatingCallouts((prev) => [...prev, { id, x: pt.x, y: pt.y + fallbackYOffset, text, tone }]);
      setTimeout(() => {
        setFloatingCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 1350);
    },
    [getAnchorCenter]
  );

  const spawnTokenFlight = useCallback(
    (
      unitType: FlyingTokenFX['unitType'],
      fromAnchor: string,
      toAnchor: string,
      arcHeight: number,
      durationMs: number
    ) => {
      const from = getAnchorCenter(fromAnchor) ?? getAnchorCenter('table-center');
      const to = getAnchorCenter(toAnchor) ?? getAnchorCenter('table-center');
      if (!from || !to) return;
      const id = `tok-${++fxCounterRef.current}`;
      const scaledDur = Math.max(80, Math.round(durationMs / speedRef.current));
      setFlyingTokens((prev) => [...prev, { id, unitType, from, to, arcHeight, durationMs: scaledDur }]);
      setTimeout(() => {
        setFlyingTokens((prev) => prev.filter((t) => t.id !== id));
      }, scaledDur + 60);
    },
    [getAnchorCenter]
  );

  const resetState = useCallback((freshState: GameState) => {
    runIdRef.current += 1;
    setIsAnimating(false);
    setFlyingTokens([]);
    setFloatingCallouts([]);
    setBannerCallout(null);
    setStagedCard(null);
    setVisualState(freshState);
  }, []);

  const dispatchEvents = useCallback(
    async (events: TabletopEvent[]) => {
      if (events.length === 0) return;
      const myRun = ++runIdRef.current;
      setIsAnimating(true);

      for (const ev of events) {
        if (runIdRef.current !== myRun) return;

        switch (ev.type) {
          case 'DRAW_REV_CARD': {
            soundEngine.cardSlide();
            setVisualState((prev) => applyEvent(prev, ev));
            await sleep(75);
            break;
          }

          case 'CARD_STAGE_START': {
            soundEngine.cardSlide();
            setStagedCard(ev.staged);
            setVisualState((prev) => applyEvent(prev, ev));
            await sleep(ev.staged.faceDown ? 200 : 260);
            break;
          }

          case 'CARD_STAGE_FLIP': {
            soundEngine.cardFlip();
            setStagedCard((prev) => (prev ? { ...prev, faceDown: false } : prev));
            setVisualState((prev) => applyEvent(prev, ev));
            await sleep(900); // 220ms flip + 680ms readable pause
            break;
          }

          case 'CARD_STAGE_CLEAR': {
            soundEngine.cardSlide();
            setStagedCard(null);
            setVisualState((prev) => applyEvent(prev, ev));
            await sleep(220);
            break;
          }

          case 'ADD_UNITS': {
            const count = Math.min(ev.count, 3);
            const fromAnchor =
              ev.unitType === 'soviet' || ev.unitType === 'avh' ? 'soviet-deck' : 'supply-tray';
            for (let i = 0; i < count; i++) {
              if (runIdRef.current !== myRun) return;
              spawnTokenFlight(ev.unitType, fromAnchor, `node:${ev.nodeId}`, 44, 310);
              if (i < count - 1) await sleep(135);
            }
            await sleep(310);
            if (runIdRef.current !== myRun) return;
            soundEngine.woodClack();
            setVisualState((prev) => applyEvent(prev, ev));
            break;
          }

          case 'MOVE_UNITS': {
            spawnTokenFlight(ev.unitType, `node:${ev.fromNode}`, `node:${ev.toNode}`, 48, 330);
            await sleep(330);
            if (runIdRef.current !== myRun) return;
            soundEngine.woodClack();
            setVisualState((prev) => applyEvent(prev, ev));
            break;
          }

          case 'REMOVE_UNITS': {
            setVisualState((prev) => applyEvent(prev, ev));
            spawnTokenFlight(ev.unitType, `node:${ev.nodeId}`, 'soviet-discard', 92, 420);
            await sleep(420);
            if (runIdRef.current !== myRun) return;
            soundEngine.arrestThud();
            break;
          }

          case 'SET_BRIDGE_STATE': {
            soundEngine.gavelStamp();
            setVisualState((prev) => applyEvent(prev, ev));
            spawnCallout(
              `bridge:${ev.bridgeId}`,
              ev.state === 'barricaded'
                ? 'BARRICADED'
                : ev.state === 'soviet'
                  ? 'SOVIET HELD'
                  : 'BRIDGE OPEN',
              ev.state === 'soviet' ? 'crimson' : 'gold'
            );
            await sleep(260);
            break;
          }

          case 'SET_CONTROL': {
            setVisualState((prev) => applyEvent(prev, ev));
            if (ev.control === 'revolutionary') {
              soundEngine.gavelStamp();
              spawnCallout(`node:${ev.nodeId}`, 'LIBERATED!', 'emerald', -18);
            } else if (ev.control === 'soviet' || ev.control === 'avh') {
              soundEngine.arrestThud();
              spawnCallout(`node:${ev.nodeId}`, 'FALLEN!', 'crimson', -18);
            }
            await sleep(260);
            break;
          }

          case 'ADVANCE_TRACK': {
            soundEngine.distantDrum();
            setVisualState((prev) => applyEvent(prev, ev));
            spawnCallout(`track:${ev.trackId}`, 'SOVIET ADVANCE', 'crimson', -14);
            await sleep(440);
            break;
          }

          case 'RETREAT_TRACK': {
            soundEngine.woodClack();
            setVisualState((prev) => applyEvent(prev, ev));
            spawnCallout(`track:${ev.trackId}`, 'RAIL SABOTAGED!', 'emerald', -14);
            await sleep(360);
            break;
          }

          case 'CHANGE_ALARM': {
            if (ev.delta > 0) soundEngine.distantDrum();
            else soundEngine.coinClink();
            setVisualState((prev) => applyEvent(prev, ev));
            spawnCallout(
              'alarm-track',
              `ALARM ${ev.delta > 0 ? `+${ev.delta}` : ev.delta}`,
              ev.delta > 0 ? 'crimson' : 'emerald'
            );
            await sleep(240);
            break;
          }

          case 'CHANGE_LEGACY': {
            soundEngine.coinClink();
            setVisualState((prev) => applyEvent(prev, ev));
            spawnCallout(
              'legacy-track',
              `LEGACY ${ev.delta > 0 ? `+${ev.delta}` : ev.delta}`,
              ev.delta > 0 ? 'gold' : 'crimson'
            );
            await sleep(240);
            break;
          }

          case 'CHANGE_SUPPLY': {
            soundEngine.coinClink();
            setVisualState((prev) => applyEvent(prev, ev));
            spawnCallout(
              'supply-tray',
              `SUPPLY ${ev.delta > 0 ? `+${ev.delta}` : ev.delta}`,
              ev.delta > 0 ? 'gold' : 'slate'
            );
            await sleep(200);
            break;
          }

          case 'COMBAT_ROLL': {
            const label = `${SHORT_NODE_NAMES[ev.nodeId]}: 🎲${ev.roll}+${ev.modifier} vs ${ev.targetDefense} (${ev.success ? 'HIT' : 'HOLD'})`;
            spawnCallout(
              `node:${ev.nodeId}`,
              label,
              ev.attacker === 'rev' ? (ev.success ? 'emerald' : 'slate') : ev.success ? 'crimson' : 'gold',
              -22
            );
            await sleep(520);
            break;
          }

          case 'BANNER_CALLOUT': {
            soundEngine.gavelStamp();
            const id = `ban-${++fxCounterRef.current}`;
            setBannerCallout({
              id,
              title: ev.title,
              subtitle: ev.subtitle,
              tone: ev.tone ?? 'gold',
            });
            await sleep(1300);
            if (runIdRef.current !== myRun) return;
            setBannerCallout(null);
            break;
          }

          case 'GAME_OVER': {
            soundEngine.endGameTriad(ev.isVictory);
            setVisualState((prev) => applyEvent(prev, ev));
            break;
          }

          default: {
            setVisualState((prev) => applyEvent(prev, ev));
            break;
          }
        }
      }

      if (runIdRef.current === myRun) {
        setIsAnimating(false);
      }
    },
    [sleep, spawnCallout, spawnTokenFlight]
  );

  return {
    visualState,
    isAnimating,
    speed,
    setSpeed: updateSpeed,
    flyingTokens,
    floatingCallouts,
    bannerCallout,
    stagedCard,
    dispatchEvents,
    resetState,
  };
}
