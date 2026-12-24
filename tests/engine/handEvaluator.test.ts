import { describe, expect, it } from 'vitest';
import { makeCard } from '../../src/engine/deck';
import { canBeat, evaluateHand, findLegalPlays } from '../../src/engine/handEvaluator';

describe('handEvaluator - all standard hand types & comparisons', () => {
  it('recognizes all 10 standard hand types accurately', () => {
    // 1. Single
    expect(evaluateHand([makeCard('S', 9)], 2)?.type).toBe('SINGLE');
    // 2. Pair
    expect(evaluateHand([makeCard('S', 9), makeCard('C', 9)], 2)?.type).toBe('PAIR');
    // 3. Triple
    expect(evaluateHand([makeCard('S', 9), makeCard('C', 9), makeCard('D', 9)], 2)?.type).toBe(
      'TRIPLE'
    );
    // 4. Full House
    expect(
      evaluateHand(
        [makeCard('S', 9), makeCard('C', 9), makeCard('D', 9), makeCard('S', 4), makeCard('H', 4)],
        2
      )?.type
    ).toBe('FULL_HOUSE');
    // 5. Straight (A2345 and 10JQKA)
    const lowStraight = evaluateHand(
      [makeCard('S', 14), makeCard('C', 2), makeCard('D', 3), makeCard('S', 4), makeCard('H', 5)],
      7
    );
    expect(lowStraight?.type).toBe('STRAIGHT');
    expect(lowStraight?.mainPower).toBe(1);

    const highStraight = evaluateHand(
      [
        makeCard('S', 10),
        makeCard('C', 11),
        makeCard('D', 12),
        makeCard('S', 13),
        makeCard('H', 14),
      ],
      7
    );
    expect(highStraight?.type).toBe('STRAIGHT');
    expect(highStraight?.mainPower).toBe(10);

    // Reject illegal wrap-around straight JQKA2
    const wrapStraight = evaluateHand(
      [
        makeCard('S', 11),
        makeCard('C', 12),
        makeCard('D', 13),
        makeCard('S', 14),
        makeCard('H', 2),
      ],
      7
    );
    expect(wrapStraight).toBeNull();

    // 6. Tube (连对)
    const tube = evaluateHand(
      [
        makeCard('S', 6),
        makeCard('C', 6),
        makeCard('S', 7),
        makeCard('D', 7),
        makeCard('H', 8),
        makeCard('C', 8),
      ],
      2
    );
    expect(tube?.type).toBe('TUBE');

    // 7. Plate (钢板)
    const plate = evaluateHand(
      [
        makeCard('S', 7, 0),
        makeCard('C', 7, 0),
        makeCard('D', 7, 0),
        makeCard('S', 8, 0),
        makeCard('C', 8, 0),
        makeCard('H', 8, 0),
      ],
      2
    );
    expect(plate?.type).toBe('PLATE');

    // 8. 4-card Bomb
    const bomb4 = evaluateHand(
      [makeCard('S', 10), makeCard('H', 10), makeCard('C', 10), makeCard('D', 10)],
      2
    );
    expect(bomb4?.type).toBe('BOMB');
    expect(bomb4?.bombTier).toBe(4);

    // 9. Straight Flush
    const sf = evaluateHand(
      [makeCard('S', 5), makeCard('S', 6), makeCard('S', 7), makeCard('S', 8), makeCard('S', 9)],
      2
    );
    expect(sf?.type).toBe('STRAIGHT_FLUSH');
    expect(sf?.bombTier).toBe(5.5);

    // 10. Joker Bomb (天王炸)
    const jb = evaluateHand(
      [makeCard('J', 15, 0), makeCard('J', 15, 1), makeCard('J', 16, 0), makeCard('J', 16, 1)],
      2
    );
    expect(jb?.type).toBe('JOKER_BOMB');
    expect(jb?.bombTier).toBe(100);
  });

  it('enforces exact bomb hierarchy: 4-bomb < 5-bomb < Straight Flush < 6-bomb < Joker Bomb', () => {
    const level = 2;
    const bomb4A = evaluateHand(
      [makeCard('S', 14), makeCard('H', 14), makeCard('C', 14), makeCard('D', 14)],
      level
    )!;
    const bomb5_3 = evaluateHand(
      [
        makeCard('S', 3, 0),
        makeCard('H', 3, 0),
        makeCard('C', 3, 0),
        makeCard('D', 3, 0),
        makeCard('S', 3, 1),
      ],
      level
    )!;
    const sfLow = evaluateHand(
      [makeCard('C', 14), makeCard('C', 2), makeCard('C', 3), makeCard('C', 4), makeCard('C', 5)],
      7
    )!;
    const sfHigh = evaluateHand(
      [makeCard('S', 6), makeCard('S', 7), makeCard('S', 8), makeCard('S', 9), makeCard('S', 10)],
      7
    )!;
    const bomb6_3 = evaluateHand(
      [
        makeCard('S', 3, 0),
        makeCard('H', 3, 0),
        makeCard('C', 3, 0),
        makeCard('D', 3, 0),
        makeCard('S', 3, 1),
        makeCard('H', 3, 1),
      ],
      level
    )!;
    const jokerBomb = evaluateHand(
      [makeCard('J', 15, 0), makeCard('J', 15, 1), makeCard('J', 16, 0), makeCard('J', 16, 1)],
      level
    )!;

    expect(canBeat(bomb5_3, bomb4A)).toBe(true);
    expect(canBeat(bomb4A, bomb5_3)).toBe(false);

    expect(canBeat(sfLow, bomb5_3)).toBe(true);
    expect(canBeat(bomb5_3, sfLow)).toBe(false);

    expect(canBeat(sfHigh, sfLow)).toBe(true);
    expect(canBeat(sfLow, sfHigh)).toBe(false);

    expect(canBeat(bomb6_3, sfHigh)).toBe(true);
    expect(canBeat(sfHigh, bomb6_3)).toBe(false);

    expect(canBeat(jokerBomb, bomb6_3)).toBe(true);
    expect(canBeat(bomb6_3, jokerBomb)).toBe(false);
  });

  it('prevents comparing different normal hand types and compares Full House by triple rank only', () => {
    const pairA = evaluateHand([makeCard('S', 14), makeCard('C', 14)], 2)!;
    const singleBigJoker = evaluateHand([makeCard('J', 16)], 2)!;
    expect(canBeat(singleBigJoker, pairA)).toBe(false);
    expect(canBeat(pairA, singleBigJoker)).toBe(false);

    const fh8WithK = evaluateHand(
      [makeCard('S', 8), makeCard('C', 8), makeCard('D', 8), makeCard('S', 13), makeCard('H', 13)],
      2
    )!;
    const fh9With3 = evaluateHand(
      [makeCard('S', 9), makeCard('C', 9), makeCard('D', 9), makeCard('S', 3), makeCard('H', 3)],
      2
    )!;
    expect(canBeat(fh9With3, fh8WithK)).toBe(true);
    expect(canBeat(fh8WithK, fh9With3)).toBe(false);
  });

  it('compares level-card singles/pairs/bombs higher than Aces', () => {
    const level = 5;
    const singleA = evaluateHand([makeCard('S', 14)], level)!;
    const single5 = evaluateHand([makeCard('S', 5)], level)!;
    const singleSmallJoker = evaluateHand([makeCard('J', 15)], level)!;

    expect(canBeat(single5, singleA)).toBe(true);
    expect(canBeat(singleSmallJoker, single5)).toBe(true);
  });

  it('finds all legal beating plays including bombs', () => {
    const hand = [
      makeCard('S', 6),
      makeCard('C', 6),
      makeCard('S', 10),
      makeCard('H', 10),
      makeCard('S', 4, 0),
      makeCard('H', 4, 0),
      makeCard('C', 4, 0),
      makeCard('D', 4, 0),
    ];
    const target = evaluateHand([makeCard('S', 8), makeCard('D', 8)], 2)!;
    const plays = findLegalPlays(hand, target, 2);
    expect(plays.some((p) => p.type === 'PAIR' && p.mainPower === 10)).toBe(true);
    expect(plays.some((p) => p.type === 'BOMB' && p.bombTier === 4)).toBe(true);
    expect(plays.some((p) => p.type === 'PAIR' && p.mainPower === 6)).toBe(false);
  });
});
