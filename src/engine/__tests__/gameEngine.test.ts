import { describe, expect, it } from 'vitest';
import {
  applyEvent,
  createInitialState,
  planDawnAndHeadline,
  planEndOpsSessionEarly,
  planExecuteOpsAction,
  planPassImpulse,
  planPlayCardForEvent,
  planPlayCardForOps,
  planPlayCardForReserve,
  planResolveHeadline,
  planResolvePendingChoice,
} from '../gameEngine';
import {
  MAX_REV_UNITS_PER_NODE,
  computeSupplyConnectivity,
  countFactionUnitsOnBoard,
  getTotalRevUnits,
} from '../boardHelpers';
import { GameState, TabletopEvent } from '../../types/game';

function assertReplayInvariant(startState: GameState, events: TabletopEvent[], finalState: GameState) {
  const replayed = events.reduce(applyEvent, startState);
  expect(replayed).toEqual(finalState);
}

describe('1956 Game Engine & Event Replay Invariant', () => {
  it('initializes with 8 Militia + 0 Army and hidden Kremlin Alarm threshold in {7, 8, 9}', () => {
    for (let s = 1; s <= 25; s++) {
      const st = createInitialState(19560000 + s);
      expect(countFactionUnitsOnBoard(st, 'militia')).toBe(8);
      expect(countFactionUnitsOnBoard(st, 'army')).toBe(0);
      expect([7, 8, 9]).toContain(st.flags.hiddenWhirlwindThreshold);
      expect(st.kremlinAlarm).toBe(1);
      expect(st.phase).toBe(1);
    }
  });

  it('maintains strict replay invariant across Dawn, Headline, Ops, Reserve, and Soviet AI', () => {
    let state = createInitialState(19561023);

    const dawn = planDawnAndHeadline(state);
    assertReplayInvariant(state, dawn.events, dawn.finalState);
    state = dawn.finalState;
    expect(state.day).toBe(1);
    expect(state.revHand.length).toBe(5);
    expect(state.step).toBe('HEADLINE');

    const hl = planResolveHeadline(state);
    assertReplayInvariant(state, hl.events, hl.finalState);
    state = hl.finalState;
    expect(state.step).toBe('ACTION_IMPULSES');

    // Play first card for Ops, mobilize at Parliament, and finish Ops session
    const cardId = state.revHand[0];
    const opsStart = planPlayCardForOps(state, cardId);
    assertReplayInvariant(state, opsStart.events, opsStart.finalState);
    state = opsStart.finalState;
    expect(state.opsSession).not.toBeNull();

    const mob = planExecuteOpsAction(state, { type: 'mobilize', nodeId: 'parliament' });
    assertReplayInvariant(state, mob.events, mob.finalState);
    state = mob.finalState;

    if (state.opsSession) {
      const endOps = planEndOpsSessionEarly(state);
      assertReplayInvariant(state, endOps.events, endOps.finalState);
      state = endOps.finalState;
    }

    // Play second card as Emergency Reserve
    const resCard = state.revHand[0];
    const res = planPlayCardForReserve(state, resCard);
    assertReplayInvariant(state, res.events, res.finalState);
    state = res.finalState;
    expect(state.opsSession?.isReserve).toBe(true);
  });

  it('computes Bridge Isolation BFS accurately when bridges are barricaded or West Track is cut', () => {
    const base = createInitialState(42);
    // All bridges open, Csepel held, Győr open -> all revolutionary nodes supplied
    const openRes = computeSupplyConnectivity(base);
    expect(openRes.isolated).toEqual([]);

    // Barricade all 3 bridges and cut West Track -> Buda nodes become isolated from Csepel
    const severed = {
      ...base,
      bridges: {
        ...base.bridges,
        margaret_bridge: { ...base.bridges.margaret_bridge, state: 'barricaded' as const },
        chain_bridge: { ...base.bridges.chain_bridge, state: 'barricaded' as const },
        southern_bridges: { ...base.bridges.southern_bridges, state: 'barricaded' as const },
      },
      tracks: {
        ...base.tracks,
        west_track: { ...base.tracks.west_track, avhBlockade: true },
      },
    };
    const sevRes = computeSupplyConnectivity(severed);
    expect(sevRes.isolated).toContain('buda_castle');
    expect(sevRes.isolated).toContain('szena_square');
    expect(sevRes.isolated).toContain('moricz_zsigmond');
    expect(sevRes.isolated).not.toContain('csepel_island');
    expect(sevRes.isolated).toContain('parliament');

    // Once Corvin/Kilian and Radio Building are liberated, Parliament connects to Csepel Island
    const pestConnected = {
      ...severed,
      nodes: {
        ...severed.nodes,
        corvin_kilian: { ...severed.nodes.corvin_kilian, control: 'revolutionary' as const },
        radio_building: { ...severed.nodes.radio_building, control: 'revolutionary' as const },
      },
    };
    const pestRes = computeSupplyConnectivity(pestConnected);
    expect(pestRes.isolated).not.toContain('parliament');
    expect(pestRes.isolated).toContain('szena_square');
  });

  it('handles all Revolutionary cards as Events without breaking replay invariant', () => {
    const base = planResolveHeadline(planDawnAndHeadline(createInitialState(99)).finalState).finalState;
    const allCardIds = [
      'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R10',
      'R11', 'R12', 'R13', 'R14', 'R15', 'R16', 'R17', 'R18', 'R19', 'R20',
    ];
    for (const id of allCardIds) {
      const testState: GameState = {
        ...base,
        day: id === 'R18' ? 13 : 5,
        revHand: [id],
        nodes: {
          ...base.nodes,
          corvin_kilian: {
            ...base.nodes.corvin_kilian,
            units: { ...base.nodes.corvin_kilian.units, soviet: 2 },
          },
          szena_square: {
            ...base.nodes.szena_square,
            units: { ...base.nodes.szena_square.units, soviet: 1 },
          },
        },
      };
      const res = planPlayCardForEvent(testState, id);
      assertReplayInvariant(testState, res.events, res.finalState);

      if (res.finalState.pendingChoice) {
        const pc = res.finalState.pendingChoice;
        if (pc.kind === 'R06_MOLOTOV') {
          const fin = planResolvePendingChoice(res.finalState, { nodeId: pc.validNodes[0] });
          assertReplayInvariant(res.finalState, fin.events, fin.finalState);
        } else {
          const fin = planResolvePendingChoice(res.finalState, { skip: true });
          assertReplayInvariant(res.finalState, fin.events, fin.finalState);
        }
      }
    }
  });

  it('simulates a full multi-day campaign through Phase 2 transition and game end with 0 invariant drift', () => {
    let state = planDawnAndHeadline(createInitialState(2026)).finalState;
    let safetySteps = 0;

    while (!state.gameOver && safetySteps < 200) {
      safetySteps++;
      if (state.step === 'HEADLINE') {
        const res = planResolveHeadline(state);
        assertReplayInvariant(state, res.events, res.finalState);
        state = res.finalState;
      } else if (state.step === 'ACTION_IMPULSES') {
        if (state.pendingChoice) {
          const res = planResolvePendingChoice(state, { skip: true });
          assertReplayInvariant(state, res.events, res.finalState);
          state = res.finalState;
        } else if (state.opsSession) {
          const res = planExecuteOpsAction(state, { type: 'mobilize', nodeId: 'parliament' });
          if (res.events.length > 0) {
            assertReplayInvariant(state, res.events, res.finalState);
            state = res.finalState;
          } else {
            const end = planEndOpsSessionEarly(state);
            assertReplayInvariant(state, end.events, end.finalState);
            state = end.finalState;
          }
        } else if (state.revHand.length > 0) {
          const cid = state.revHand[0];
          const res = planPlayCardForOps(state, cid);
          assertReplayInvariant(state, res.events, res.finalState);
          state = res.finalState;
        } else {
          const res = planPassImpulse(state);
          assertReplayInvariant(state, res.events, res.finalState);
          state = res.finalState;
        }
      } else {
        break;
      }
    }

    expect(state.gameOver).not.toBeNull();
    expect(safetySteps).toBeLessThan(200);
  });

  it('enforces 4-unit stacking cap, Reserve Friction Supply cost, and 1/day + max 4 Reform caps', () => {
    const base = planResolveHeadline(planDawnAndHeadline(createInitialState(777)).finalState).finalState;

    // 1. Stacking cap of 4 units per stronghold
    let capped = base;
    for (let i = 0; i < 6; i++) {
      capped = applyEvent(capped, { type: 'ADD_UNITS', nodeId: 'parliament', unitType: 'militia', count: 1 });
    }
    expect(getTotalRevUnits(capped.nodes.parliament)).toBe(MAX_REV_UNITS_PER_NODE);

    // 1b. Army card mobilize falls back to militia when Army is locked
    const armyOpsState = planPlayCardForOps({ ...base, revHand: ['R09'] }, 'R09').finalState;
    const beforeMil = armyOpsState.nodes.parliament.units.militia;
    const armyFallback = planExecuteOpsAction(armyOpsState, { type: 'mobilize', nodeId: 'parliament' });
    assertReplayInvariant(armyOpsState, armyFallback.events, armyFallback.finalState);
    expect(armyFallback.finalState.nodes.parliament.units.militia).toBe(beforeMil + 1);
    expect(armyFallback.finalState.nodes.parliament.units.army).toBe(0);

    // 2. Reserve on Friction card (R07) spends 1 Supply when Supply >= 1
    const withFriction: GameState = { ...base, supply: 2, revHand: ['R07', 'R01'] };
    const resFric = planPlayCardForReserve(withFriction, 'R07');
    assertReplayInvariant(withFriction, resFric.events, resFric.finalState);
    expect(resFric.finalState.supply).toBe(1);

    // 3. Political Reform is limited to once per day
    const opsState = planPlayCardForOps({ ...base, revHand: ['R01'] }, 'R01').finalState;
    const ref1 = planExecuteOpsAction(opsState, { type: 'reform' });
    assertReplayInvariant(opsState, ref1.events, ref1.finalState);
    expect(ref1.finalState.flags.reformsToday).toBe(true);
    expect(ref1.finalState.flags.totalReforms).toBe(1);
    const ref2 = planExecuteOpsAction(ref1.finalState, { type: 'reform' });
    expect(ref2.events.length).toBe(0);

    // 4. Supply is capped at 5
    const maxSupply = applyEvent({ ...base, supply: 4 }, { type: 'CHANGE_SUPPLY', delta: 4 });
    expect(maxSupply.supply).toBe(5);

    // 5. Fortifications are cleared when a node flips to enemy control
    const fortNode = applyEvent(base, { type: 'CHANGE_FORTIFICATION', nodeId: 'parliament', delta: 2 });
    expect(fortNode.nodes.parliament.fortification).toBe(2);
    const flipped = applyEvent(fortNode, { type: 'SET_CONTROL', nodeId: 'parliament', control: 'soviet' });
    expect(flipped.nodes.parliament.fortification).toBe(0);

    // 6. W06 is absent before Day 12, inserted at bottom on Day 12 Dawn, moved to top on Day 13 Dawn if unplayed,
    //    and Day 13 Margaret Bridge already-Soviet fallback spawns +1 Soviet Armor at Parliament.
    const day9 = planPlayCardForEvent({ ...base, day: 9, revHand: ['R15'] }, 'R15');
    expect(day9.finalState.phase).toBe(2);
    expect(day9.finalState.sovietDeck).not.toContain('W06');

    const day11End: GameState = {
      ...base,
      day: 11,
      phase: 2,
      sovietDeck: ['W01', 'W02', 'W03', 'W04'],
      flags: { ...base.flags, phase2Triggered: true, kadarInjected: false },
      bridges: {
        ...base.bridges,
        margaret_bridge: { ...base.bridges.margaret_bridge, state: 'soviet' },
      },
    };
    const day12 = planDawnAndHeadline(day11End);
    assertReplayInvariant(day11End, day12.events, day12.finalState);
    expect(day12.finalState.sovietDeck[day12.finalState.sovietDeck.length - 1]).toBe('W06');
    expect(day12.finalState.flags.kadarInjected).toBe(true);

    const day12End: GameState = { ...day12.finalState, day: 12 };
    const day13 = planDawnAndHeadline(day12End);
    expect(day13.finalState.sovietDeck[0]).toBe('W06');
    const beforeParlSoviet = day13.finalState.nodes.parliament.units.soviet;
    const day13Hl = planResolveHeadline(day13.finalState);
    assertReplayInvariant(day13.finalState, day13Hl.events, day13Hl.finalState);
    expect(day13Hl.finalState.nodes.parliament.units.soviet).toBe(beforeParlSoviet + 1);
  });
});
