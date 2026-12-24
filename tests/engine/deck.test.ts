import { describe, expect, it } from 'vitest';
import {
  createDoubleDeck,
  dealHands,
  getRankPower,
  groupHandIntoColumns,
  isWildcard,
  makeCard,
  shuffleDeck,
} from '../../src/engine/deck';
import { DEFAULT_RULE_CONFIG } from '../../src/engine/types';

describe('deck & dealing', () => {
  it('creates an exact 108-card double deck with unique ids', () => {
    const deck = createDoubleDeck();
    expect(deck).toHaveLength(108);
    const ids = new Set(deck.map((c) => c.id));
    expect(ids.size).toBe(108);

    const smallJokers = deck.filter((c) => c.rank === 15);
    const bigJokers = deck.filter((c) => c.rank === 16);
    expect(smallJokers).toHaveLength(2);
    expect(bigJokers).toHaveLength(2);
  });

  it('deals all 108 cards evenly (4 players x 27 cards) with zero duplicates or missing cards', () => {
    const deck = shuffleDeck(createDoubleDeck(), 42);
    const hands = dealHands(deck, 2, DEFAULT_RULE_CONFIG);
    expect(hands).toHaveLength(4);
    for (const h of hands) {
      expect(h).toHaveLength(27);
    }
    const allIds = new Set(hands.flat().map((c) => c.id));
    expect(allIds.size).toBe(108);
  });

  it('orders rank powers accurately with dynamic level rank', () => {
    // Playing 2: 3..A < 2 < Small Joker < Big Joker
    expect(getRankPower(3, 2)).toBeLessThan(getRankPower(14, 2));
    expect(getRankPower(14, 2)).toBeLessThan(getRankPower(2, 2));
    expect(getRankPower(2, 2)).toBeLessThan(getRankPower(15, 2));
    expect(getRankPower(15, 2)).toBeLessThan(getRankPower(16, 2));

    // Playing 7: 2 < 6 < 8 < A < 7 < Small Joker < Big Joker
    expect(getRankPower(2, 7)).toBeLessThan(getRankPower(6, 7));
    expect(getRankPower(6, 7)).toBeLessThan(getRankPower(8, 7));
    expect(getRankPower(14, 7)).toBeLessThan(getRankPower(7, 7));
    expect(getRankPower(7, 7)).toBeLessThan(getRankPower(15, 7));
  });

  it('identifies only Red Heart level cards as wildcards', () => {
    expect(isWildcard(makeCard('H', 5), 5, DEFAULT_RULE_CONFIG)).toBe(true);
    expect(isWildcard(makeCard('S', 5), 5, DEFAULT_RULE_CONFIG)).toBe(false);
    expect(isWildcard(makeCard('H', 2), 5, DEFAULT_RULE_CONFIG)).toBe(false);
    expect(isWildcard(makeCard('H', 5), 5, { ...DEFAULT_RULE_CONFIG, enableWildcard: false })).toBe(
      false
    );
  });

  it('groups hand into vertical rank columns with wildcards highlighted separately', () => {
    const hand = [
      makeCard('J', 16, 0),
      makeCard('H', 5, 0),
      makeCard('S', 5, 0),
      makeCard('D', 5, 0),
      makeCard('S', 14, 0),
      makeCard('C', 14, 0),
    ];
    const cols = groupHandIntoColumns(hand, 5, DEFAULT_RULE_CONFIG);
    expect(cols[0].rank).toBe(16);
    expect(cols[1].isWildColumn).toBe(true);
    expect(cols[1].cards).toHaveLength(1);
    expect(cols[2].rank).toBe(5);
    expect(cols[2].isWildColumn).toBe(false);
    expect(cols[2].cards).toHaveLength(2);
    expect(cols[3].rank).toBe(14);
  });
});
