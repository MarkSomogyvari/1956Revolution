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
  countFactionUnitsOnBoard,
  getAdjacentBudapestNodes,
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
      expect('bridges' in st).toBe(false);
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

  it('supports direct Danube adjacency, R20 cross-Danube severing, Street Fighters 3-cube move, and no Twilight isolation loss', () => {
    const base = planResolveHeadline(planDawnAndHeadline(createInitialState(42)).finalState).finalState;

    // 1. Direct Danube node-to-node adjacency
    expect(getAdjacentBudapestNodes('szena_square', base)).toEqual(
      expect.arrayContaining(['parliament', 'buda_castle'])
    );
    expect(getAdjacentBudapestNodes('buda_castle', base)).toEqual(
      expect.arrayContaining(['szena_square', 'radio_building', 'moricz_zsigmond'])
    );
    expect(getAdjacentBudapestNodes('moricz_zsigmond', base)).toEqual(
      expect.arrayContaining(['buda_castle', 'corvin_kilian', 'csepel_island'])
    );

    // 2. R20 Severed Communications blocks cross-Danube movement while permitting same-side movement
    const severed: GameState = {
      ...base,
      flags: { ...base.flags, budaPestSeveredToday: true },
    };
    const fromSzenaSevered = getAdjacentBudapestNodes('szena_square', severed, { respectDanubeSever: true });
    expect(fromSzenaSevered).toEqual(['buda_castle']);
    expect(fromSzenaSevered).not.toContain('parliament');

    const fightersOps = planPlayCardForOps(
      {
        ...base,
        revHand: ['R03'], // Street Fighters 3 Ops
        nodes: {
          ...base.nodes,
          buda_castle: {
            ...base.nodes.buda_castle,
            units: { ...base.nodes.buda_castle.units, militia: 3 },
          },
          szena_square: {
            ...base.nodes.szena_square,
            units: { ...base.nodes.szena_square.units, militia: 0 },
          },
        },
      },
      'R03'
    ).finalState;
    const move3 = planExecuteOpsAction(fightersOps, {
      type: 'move',
      fromNode: 'buda_castle',
      toNode: 'szena_square',
    });
    assertReplayInvariant(fightersOps, move3.events, move3.finalState);
    expect(move3.finalState.nodes.szena_square.units.militia).toBe(3);

    // 3. Fortify (1 Op) and R16 multi-stronghold fortification
    const fortifyRes = planExecuteOpsAction(move3.finalState, { type: 'fortify', nodeId: 'parliament' });
    assertReplayInvariant(move3.finalState, fortifyRes.events, fortifyRes.finalState);
    expect(fortifyRes.finalState.nodes.parliament.fortification).toBe(1);

    const r16Play = planPlayCardForEvent(
      { ...base, day: 8, revHand: ['R16'] },
      'R16'
    );
    expect(r16Play.finalState.pendingChoice?.kind).toBe('R16_FORTIFY_STRONGHOLDS');
    const r16Step1 = planResolvePendingChoice(r16Play.finalState, { nodeId: 'parliament' });
    expect(r16Step1.finalState.nodes.parliament.fortification).toBe(1);
    const r16Step2 = planResolvePendingChoice(r16Step1.finalState, { nodeId: 'szena_square' });
    assertReplayInvariant(r16Step1.finalState, r16Step2.events, r16Step2.finalState);
    expect(r16Step2.finalState.nodes.szena_square.fortification).toBe(1);
    expect(r16Step2.finalState.pendingChoice).toBeNull();

    // 4. Twilight has no Bridge Isolation Supply loss (only Radio Building check)
    const beforeTwilightSupply = base.supply;
    const twilightState: GameState = {
      ...base,
      day: 1,
      impulse: 3,
      maxImpulses: 3,
      revHand: ['R05'],
      sovietDeck: ['S04'],
      nodes: {
        ...base.nodes,
        csepel_island: { ...base.nodes.csepel_island, control: 'soviet', units: { ...base.nodes.csepel_island.units, militia: 0, soviet: 1 } },
      },
      tracks: {
        ...base.tracks,
        west_track: { ...base.tracks.west_track, avhBlockade: true },
      },
    };
    const endDayOps = planPlayCardForOps(twilightState, 'R05').finalState;
    const passTurn = planEndOpsSessionEarly(endDayOps);
    assertReplayInvariant(endDayOps, passTurn.events, passTurn.finalState);
    expect(passTurn.finalState.day).toBe(2);
    expect(passTurn.finalState.supply).toBe(beforeTwilightSupply);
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
      if (state.pendingChoice) {
        const pc = state.pendingChoice;
        if (pc.kind === 'TWILIGHT_SUPPLY_SHORTAGE') {
          const order = [
            'moricz_zsigmond',
            'koztarsasag_sq',
            'buda_castle',
            'corvin_kilian',
            'szena_square',
            'csepel_island',
            'radio_building',
            'parliament',
          ] as const;
          const pick = order.find((id) => getTotalRevUnits(state.nodes[id]) > 0);
          const res = planResolvePendingChoice(state, { nodeId: pick });
          assertReplayInvariant(state, res.events, res.finalState);
          state = res.finalState;
        } else {
          const res = planResolvePendingChoice(state, { skip: true });
          assertReplayInvariant(state, res.events, res.finalState);
          state = res.finalState;
        }
      } else if (state.step === 'HEADLINE') {
        const res = planResolveHeadline(state);
        assertReplayInvariant(state, res.events, res.finalState);
        state = res.finalState;
      } else if (state.step === 'ACTION_IMPULSES') {
        if (state.opsSession) {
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
    //    and Day 13 Headline spawns +1 Soviet Armor at Parliament and +1 Soviet Armor at Corvin/Kilian.
    const day9 = planPlayCardForEvent({ ...base, day: 9, revHand: ['R15'] }, 'R15');
    expect(day9.finalState.phase).toBe(2);
    expect(day9.finalState.sovietDeck).not.toContain('W06');

    const day11End: GameState = {
      ...base,
      day: 11,
      phase: 2,
      sovietDeck: ['W01', 'W02', 'W03', 'W04'],
      flags: { ...base.flags, phase2Triggered: true, kadarInjected: false },
    };
    const day12 = planDawnAndHeadline(day11End);
    assertReplayInvariant(day11End, day12.events, day12.finalState);
    expect(day12.finalState.sovietDeck[day12.finalState.sovietDeck.length - 1]).toBe('W06');
    expect(day12.finalState.flags.kadarInjected).toBe(true);

    const day12End: GameState = { ...day12.finalState, day: 12 };
    const day13 = planDawnAndHeadline(day12End);
    expect(day13.finalState.sovietDeck[0]).toBe('W06');
    const beforeParlSoviet = day13.finalState.nodes.parliament.units.soviet;
    const beforeCorvinSoviet = day13.finalState.nodes.corvin_kilian.units.soviet;
    const day13Hl = planResolveHeadline(day13.finalState);
    assertReplayInvariant(day13.finalState, day13Hl.events, day13Hl.finalState);
    expect(day13Hl.finalState.nodes.parliament.units.soviet).toBe(beforeParlSoviet + 1);
    expect(day13Hl.finalState.nodes.corvin_kilian.units.soviet).toBe(beforeCorvinSoviet + 1);

    // 7. W04 (Bridgehead Push) targets first Revolutionary Buda stronghold (Széna Sq.) and spawns +1 Soviet Armor
    const w04State: GameState = {
      ...day12.finalState,
      step: 'ACTION_IMPULSES',
      impulse: 1,
      sovietDeck: ['W04'],
      revHand: ['R01'],
      opsSession: {
        cardId: 'R01',
        cardName: 'The 16 Points',
        faction: 'Students',
        opsTotal: 2,
        opsRemaining: 1,
        isReserve: false,
        selectedAction: null,
        moveFromNode: null,
      },
    };
    const w04BeforeSzena = w04State.nodes.szena_square.units.soviet;
    const w04Res = planEndOpsSessionEarly(w04State);
    assertReplayInvariant(w04State, w04Res.events, w04Res.finalState);
    expect(w04Res.events.some(
        (e) => e.type === 'ADD_UNITS' && e.nodeId === 'szena_square' && e.unitType === 'soviet' && e.count === 1
      )
    ).toBe(true);
    expect(w04Res.finalState.nodes.szena_square.units.soviet).toBe(w04BeforeSzena + 1);
  });

  it('enforces Phase 2 Encirclement Upkeep (-2 Supply/night or remove shortfall Revolutionary cubes)', () => {
    const base = planResolveHeadline(planDawnAndHeadline(createInitialState(956)).finalState).finalState;

    // (a) Phase 1 Twilight deducts 0 Supply
    const p1Twilight: GameState = {
      ...base,
      phase: 1,
      day: 2,
      impulse: 3,
      maxImpulses: 3,
      supply: 3,
      tracks: {
        ...base.tracks,
        west_track: { ...base.tracks.west_track, avhBlockade: true },
      },
      revHand: ['R05'],
      sovietDeck: ['S04'],
    };
    const p1Ops = planPlayCardForOps(p1Twilight, 'R05').finalState;
    const p1End = planEndOpsSessionEarly(p1Ops);
    assertReplayInvariant(p1Ops, p1End.events, p1End.finalState);
    expect(p1End.finalState.pendingChoice).toBeNull();
    expect(p1End.finalState.day).toBe(3);
    expect(p1End.finalState.supply).toBe(3);
    expect(p1End.events.some((e) => e.type === 'LOG' && e.text.includes('Encirclement Upkeep'))).toBe(false);

    // (b) Phase 2 Twilight deducts 2 Supply when supply >= 2
    const p2RichTwilight: GameState = {
      ...base,
      phase: 2,
      day: 10,
      impulse: 4,
      maxImpulses: 4,
      supply: 3,
      flags: { ...base.flags, phase2Triggered: true },
      tracks: {
        ...base.tracks,
        west_track: { ...base.tracks.west_track, avhBlockade: true }, // prevent Dawn Győr +1 Supply confounding assertion
      },
      revHand: ['R05'],
      sovietDeck: ['W03'],
    };
    const p2RichOps = planPlayCardForOps(p2RichTwilight, 'R05').finalState;
    const p2RichEnd = planEndOpsSessionEarly(p2RichOps);
    assertReplayInvariant(p2RichOps, p2RichEnd.events, p2RichEnd.finalState);
    expect(p2RichEnd.finalState.pendingChoice).toBeNull();
    expect(p2RichEnd.finalState.day).toBe(11);
    expect(p2RichEnd.finalState.supply).toBe(1);
    expect(p2RichEnd.events.some((e) => e.type === 'LOG' && e.text.includes('Encirclement Upkeep: -2 Supply.'))).toBe(true);

    // (c) Phase 2 Twilight with 1 Supply drops Supply to 0 and requires removing 1 Revolutionary cube
    const p2ShortTwilight: GameState = {
      ...p2RichTwilight,
      supply: 1,
    };
    const p2ShortOps = planPlayCardForOps(p2ShortTwilight, 'R05').finalState;
    const p2ShortEnd = planEndOpsSessionEarly(p2ShortOps);
    assertReplayInvariant(p2ShortOps, p2ShortEnd.events, p2ShortEnd.finalState);
    expect(p2ShortEnd.finalState.supply).toBe(0);
    expect(p2ShortEnd.finalState.day).toBe(10);
    expect(p2ShortEnd.finalState.step).toBe('TWILIGHT_ATTRITION');
    expect(p2ShortEnd.finalState.pendingChoice?.kind).toBe('TWILIGHT_SUPPLY_SHORTAGE');
    if (p2ShortEnd.finalState.pendingChoice?.kind === 'TWILIGHT_SUPPLY_SHORTAGE') {
      expect(p2ShortEnd.finalState.pendingChoice.cubesRemaining).toBe(1);
    }

    // Cannot skip mandatory shortage removal
    const skipAttempt = planResolvePendingChoice(p2ShortEnd.finalState, { skip: true });
    expect(skipAttempt.events.length).toBe(0);

    // Choose a stronghold (e.g. Csepel Island) to lose 1 cube -> finishes Night and rolls into Day 11
    const beforeCsepel = p2ShortEnd.finalState.nodes.csepel_island.units.militia;
    const chosen = planResolvePendingChoice(p2ShortEnd.finalState, { nodeId: 'csepel_island' });
    assertReplayInvariant(p2ShortEnd.finalState, chosen.events, chosen.finalState);
    expect(chosen.finalState.nodes.csepel_island.units.militia).toBe(beforeCsepel - 1);
    expect(chosen.finalState.pendingChoice).toBeNull();
    expect(chosen.finalState.day).toBe(11);
  });
});
