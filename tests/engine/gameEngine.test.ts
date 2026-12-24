import { describe, expect, it } from 'vitest';
import { makeCard } from '../../src/engine/deck';
import {
  applyPass,
  applyPlayCards,
  createNewGame,
  restoreStateFromSnapshot,
} from '../../src/engine/gameEngine';

describe('gameEngine - turn flow, JieFeng (接风), round end & snapshots', () => {
  it('handles trick reset and JieFeng (partner takes lead when finished player is unchallenged)', () => {
    let state = createNewGame({ seed: 101 });
    // Set controlled endgame hands
    state = {
      ...state,
      hands: [
        [makeCard('J', 16, 0)], // Seat 0 will play last card & finish!
        [makeCard('S', 4), makeCard('C', 5)],
        [makeCard('S', 9), makeCard('C', 10)], // Seat 2 is partner of Seat 0
        [makeCard('S', 6), makeCard('D', 7)],
      ],
      currentSeat: 0,
      lastPlay: null,
    };

    // Seat 0 plays Big Joker and finishes!
    state = applyPlayCards(state, 0, [makeCard('J', 16, 0)]);
    expect(state.finishOrder).toEqual([0]);
    expect(state.currentSeat).toBe(1);

    // Seat 1, Seat 2, Seat 3 all pass -> JieFeng hands lead directly to Seat 2 (partner of 0)!
    state = applyPass(state, 1);
    state = applyPass(state, 2);
    state = applyPass(state, 3);

    expect(state.lastPlay).toBeNull();
    expect(state.currentSeat).toBe(2);
    expect(state.jieFengNotice).toContain('接风');
  });

  it('ends round immediately when both teammates finish and records upgrade result', () => {
    let state = createNewGame({ seed: 202 });
    state = {
      ...state,
      hands: [
        [makeCard('S', 14)], // seat 0 finishes 1st
        [makeCard('S', 4), makeCard('C', 5)],
        [makeCard('J', 16)], // seat 2 finishes 2nd -> double down!
        [makeCard('S', 6), makeCard('D', 7)],
      ],
      currentSeat: 0,
      lastPlay: null,
    };

    state = applyPlayCards(state, 0, [makeCard('S', 14)]);
    state = applyPass(state, 1);
    state = applyPlayCards(state, 2, [makeCard('J', 16)]);

    expect(state.phase).toBe('round_over');
    expect(state.finishOrder.slice(0, 2)).toEqual([0, 2]);
    expect(state.lastRoundResult?.outcomeType).toBe('double_down');
    expect(state.lastRoundResult?.upgradeLevels).toBe(3);
  });

  it('restores exact board state from TurnSnapshot for What-If replay branching', () => {
    let state = createNewGame({ seed: 303 });
    const card0 = state.hands[0][state.hands[0].length - 1];
    state = applyPlayCards(state, 0, [card0]);

    const snapshot = state.history[0].snapshotBefore;
    const restored = restoreStateFromSnapshot(state, snapshot);
    expect(restored.hands[0]).toHaveLength(27);
    expect(restored.currentSeat).toBe(0);
    expect(restored.lastPlay).toBeNull();
  });
});
