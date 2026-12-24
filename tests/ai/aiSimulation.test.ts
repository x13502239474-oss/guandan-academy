import { describe, expect, it } from 'vitest';
import {
  AIDifficulty,
  applyPass,
  applyPlayCards,
  createNewGame,
  makeCard,
  startNextRound,
} from '../../src/engine';
import {
  buildObservableContext,
  chooseAIMove,
  generateMatchReview,
  runWhatIfBranchSimulation,
} from '../../src/ai';

describe('cooperative AI - legality, partner awareness, multi-game simulation & What-If replay', () => {
  it('completes full 4-player AI games across all 5 difficulties with zero illegal moves or deadlocks', () => {
    const difficulties: AIDifficulty[] = [
      'beginner',
      'normal',
      'intermediate',
      'advanced',
      'expert',
    ];

    for (let idx = 0; idx < difficulties.length; idx++) {
      const diff = difficulties[idx];
      let state = createNewGame({ difficulty: diff, seed: 1000 + idx });
      let steps = 0;

      while (state.phase === 'playing' && steps < 500) {
        const seat = state.currentSeat;
        const decision = chooseAIMove(buildObservableContext(state, seat, diff));
        if (decision.kind === 'PASS') {
          state = applyPass(state, seat, decision.reason);
        } else {
          state = applyPlayCards(state, seat, decision.cards, decision.reason);
        }
        steps++;
      }

      expect(['round_over', 'match_over']).toContain(state.phase);
      expect(state.finishOrder).toHaveLength(4);
      expect(state.lastRoundResult).not.toBeNull();
      expect(steps).toBeLessThan(500);

      // Verify post-game review generates cleanly
      const review = generateMatchReview(state);
      expect(review.keyTurns.length).toBeGreaterThan(0);
      expect(review.accuracyScore).toBeGreaterThanOrEqual(25);
      expect(review.accuracyScore).toBeLessThanOrEqual(100);
    }
  });

  it('yields to partner when partner leads a strong card or is about to finish (advanced/expert AI)', () => {
    let state = createNewGame({ difficulty: 'expert', seed: 77 });
    // Seat 2 (partner of Seat 0) just played Big Joker and has only 2 cards left;
    // Seat 3 passed; Seat 0 holds a 4-bomb that could legally beat it, but MUST PASS to respect partner!
    state = {
      ...state,
      hands: [
        [
          makeCard('S', 9, 0),
          makeCard('H', 9, 0),
          makeCard('C', 9, 0),
          makeCard('D', 9, 0),
          makeCard('S', 5, 0),
          makeCard('C', 6, 0),
        ],
        [makeCard('S', 4), makeCard('C', 7), makeCard('D', 8), makeCard('S', 10)],
        [makeCard('S', 14), makeCard('C', 14)], // partner has 2 cards left
        [makeCard('S', 3), makeCard('D', 11), makeCard('C', 12)],
      ],
      currentSeat: 0,
      lastPlay: {
        seat: 2,
        kind: 'PLAY',
        cards: [makeCard('J', 16, 0)],
        evaluation: {
          type: 'SINGLE',
          cards: [makeCard('J', 16, 0)],
          mainPower: 17,
          bombTier: 0,
          count: 1,
          wildcardsUsed: 0,
          label: '单张 大王',
        },
      },
      consecutivePasses: 1,
    };

    const decision = chooseAIMove(buildObservableContext(state, 0, 'expert'));
    expect(decision.kind).toBe('PASS');
    expect(decision.reason).toContain('队友');
  });

  it('runs a multi-round match with upgrade & tribute transition cleanly', () => {
    let state = createNewGame({ mode: 'match', difficulty: 'normal', seed: 555 });
    for (let round = 0; round < 2; round++) {
      let steps = 0;
      while (state.phase === 'playing' && steps < 500) {
        const seat = state.currentSeat;
        const decision = chooseAIMove(buildObservableContext(state, seat, 'normal'));
        state =
          decision.kind === 'PASS'
            ? applyPass(state, seat, decision.reason)
            : applyPlayCards(state, seat, decision.cards, decision.reason);
        steps++;
      }
      expect(state.phase).toBe('round_over');
      state = startNextRound(state, 600 + round);
      // Verify 108 cards preserved even after tribute
      const totalCards = state.hands.reduce((acc, h) => acc + h.length, 0);
      expect(totalCards).toBe(108);
      if (state.phase === 'tribute') {
        // Human needs to return tribute -> skip playing round 2 in automated check
        break;
      }
    }
  });

  it('executes What-If snapshot branch simulation cleanly from a historical human turn', () => {
    let state = createNewGame({ difficulty: 'intermediate', seed: 888 });
    let steps = 0;
    while (state.phase === 'playing' && steps < 500) {
      const seat = state.currentSeat;
      const decision = chooseAIMove(buildObservableContext(state, seat, 'intermediate'));
      state =
        decision.kind === 'PASS'
          ? applyPass(state, seat, decision.reason)
          : applyPlayCards(state, seat, decision.cards, decision.reason);
      steps++;
    }

    const review = generateMatchReview(state);
    const firstKey = review.keyTurns[0];
    expect(firstKey).toBeDefined();

    const alt =
      firstKey.recommendedAction.kind === 'PASS'
        ? ({ kind: 'PASS' } as const)
        : ({ kind: 'PLAY', cards: firstKey.recommendedAction.cards } as const);

    const sim = runWhatIfBranchSimulation(state, firstKey.snapshot, alt);
    expect(['round_over', 'match_over']).toContain(sim.branchFinalState.phase);
    expect(sim.branchFirstThreeMoves.length).toBeGreaterThan(0);
    expect(sim.summary.length).toBeGreaterThan(10);
  });
});
