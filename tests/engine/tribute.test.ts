import { describe, expect, it } from 'vitest';
import { makeCard } from '../../src/engine/deck';
import {
  applyReturnTribute,
  computeRoundResult,
  getLegalReturnTributeCards,
  getMandatoryTributeCard,
  initializeTributePhase,
} from '../../src/engine/tribute';
import { Card, DEFAULT_RULE_CONFIG } from '../../src/engine/types';

describe('upgrade, Ace pass, tribute, anti-tribute & return tribute', () => {
  it('computes double_down (+3), single_down (+2), and flat (+1) upgrades', () => {
    const rDouble = computeRoundResult({
      finishOrder: [0, 2, 1, 3],
      teamALevel: 2,
      teamBLevel: 2,
      teamAAceFails: 0,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(rDouble.result.outcomeType).toBe('double_down');
    expect(rDouble.result.upgradeLevels).toBe(3);
    expect(rDouble.result.teamALevelAfter).toBe(5);

    const rSingle = computeRoundResult({
      finishOrder: [0, 1, 2, 3],
      teamALevel: 5,
      teamBLevel: 2,
      teamAAceFails: 0,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(rSingle.result.outcomeType).toBe('single_down');
    expect(rSingle.result.teamALevelAfter).toBe(7);

    const rFlat = computeRoundResult({
      finishOrder: [1, 0, 2, 3],
      teamALevel: 5,
      teamBLevel: 2,
      teamAAceFails: 0,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(rFlat.result.winnerTeam).toBe('B');
    expect(rFlat.result.outcomeType).toBe('flat');
    expect(rFlat.result.teamBLevelAfter).toBe(3);
  });

  it('enforces strict Ace pass (1+4 fails to pass Ace; 1+3 passes Ace)', () => {
    const failAce = computeRoundResult({
      finishOrder: [0, 1, 3, 2],
      teamALevel: 14,
      teamBLevel: 10,
      teamAAceFails: 0,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(failAce.result.matchWinner).toBeNull();
    expect(failAce.result.teamALevelAfter).toBe(14);
    expect(failAce.nextTeamAAceFails).toBe(1);

    const passAce = computeRoundResult({
      finishOrder: [0, 1, 2, 3],
      teamALevel: 14,
      teamBLevel: 10,
      teamAAceFails: 1,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(passAce.result.matchWinner).toBe('A');
  });

  it('selects highest non-wildcard card for tribute and restricts return tribute to <= 10', () => {
    const hand: Card[] = [
      makeCard('H', 5, 0), // wildcard (excluded from tribute!)
      makeCard('S', 5, 0), // non-wild level card (highest eligible!)
      makeCard('S', 14, 0),
      makeCard('C', 9, 0),
      makeCard('D', 3, 0),
    ];
    const trib = getMandatoryTributeCard(hand, 5, DEFAULT_RULE_CONFIG);
    expect(trib.suit).toBe('S');
    expect(trib.rank).toBe(5);

    const legalReturns = getLegalReturnTributeCards(hand, 5, DEFAULT_RULE_CONFIG);
    expect(legalReturns.map((c) => c.rank).sort((a, b) => a - b)).toEqual([3, 9]);
  });

  it('triggers anti-tribute when losers hold 2 Big Jokers (combined in double_down)', () => {
    const prevResult = computeRoundResult({
      finishOrder: [0, 2, 1, 3],
      teamALevel: 2,
      teamBLevel: 2,
      teamAAceFails: 0,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    }).result;

    const hands: [Card[], Card[], Card[], Card[]] = [
      [makeCard('S', 4), makeCard('C', 8)],
      [makeCard('J', 16, 0), makeCard('S', 9)], // seat 1 has 1 Big Joker
      [makeCard('S', 6), makeCard('C', 7)],
      [makeCard('J', 16, 1), makeCard('D', 10)], // seat 3 has 1 Big Joker => combined 2!
    ];

    const { tribute } = initializeTributePhase({
      prevResult,
      hands,
      levelRank: 5,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(tribute.status).toBe('anti_tribute');
    expect(tribute.firstLeadSeat).toBe(0);
  });

  it('executes single-down tribute & human return tribute accurately', () => {
    const prevResult = computeRoundResult({
      finishOrder: [0, 1, 2, 3],
      teamALevel: 2,
      teamBLevel: 2,
      teamAAceFails: 0,
      teamBAceFails: 0,
      config: DEFAULT_RULE_CONFIG,
    }).result;

    const hands: [Card[], Card[], Card[], Card[]] = [
      [makeCard('S', 14), makeCard('C', 6), makeCard('D', 3)], // seat 0 (1st)
      [makeCard('S', 8), makeCard('C', 9)],
      [makeCard('S', 7), makeCard('C', 10)],
      [makeCard('J', 16, 0), makeCard('D', 4)], // seat 3 (4th) pays Big Joker
    ];

    const init = initializeTributePhase({
      prevResult,
      hands,
      levelRank: 4,
      config: DEFAULT_RULE_CONFIG,
    });
    expect(init.tribute.status).toBe('awaiting_return');
    expect(init.tribute.pendingReturnSeat).toBe(0);
    expect(init.updatedHands[0].some((c) => c.rank === 16)).toBe(true);
    expect(init.updatedHands[3].some((c) => c.rank === 16)).toBe(false);

    const done = applyReturnTribute(
      init.updatedHands,
      init.tribute,
      makeCard('D', 3),
      4,
      DEFAULT_RULE_CONFIG
    );
    expect(done.tribute.status).toBe('completed');
    expect(done.hands[3].some((c) => c.rank === 3)).toBe(true);
    expect(done.tribute.firstLeadSeat).toBe(3);
  });
});
