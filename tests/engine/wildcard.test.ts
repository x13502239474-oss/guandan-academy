import { describe, expect, it } from 'vitest';
import { makeCard } from '../../src/engine/deck';
import { evaluateHand } from '../../src/engine/handEvaluator';

describe('wildcard (逢人配) strict standard rules', () => {
  const level = 2;
  const wild1 = makeCard('H', 2, 0);
  const wild2 = makeCard('H', 2, 1);

  it('forbids wildcard from pairing with or substituting for Jokers', () => {
    // Wildcard + Big Joker is NOT a legal pair
    expect(evaluateHand([wild1, makeCard('J', 16)], level)).toBeNull();
    // Wildcard + Small Joker is NOT a legal pair
    expect(evaluateHand([wild1, makeCard('J', 15)], level)).toBeNull();
    // Wildcard + 3 Jokers is NOT a Joker Bomb
    expect(
      evaluateHand([wild1, makeCard('J', 15, 0), makeCard('J', 15, 1), makeCard('J', 16, 0)], level)
    ).toBeNull();
  });

  it('allows wildcard to form triple in Full House alongside a natural Joker pair', () => {
    const fh = evaluateHand(
      [wild1, makeCard('S', 10), makeCard('C', 10), makeCard('J', 15, 0), makeCard('J', 15, 1)],
      level
    );
    expect(fh?.type).toBe('FULL_HOUSE');
    expect(fh?.mainPower).toBe(10);
    expect(fh?.wildcardsUsed).toBe(1);
  });

  it('forms Straight Flush when wildcard fills missing same-suit gap and picks highest start', () => {
    // ♥2 (wild) + ♠5 ♠6 ♠7 ♠8 => ♠5-6-7-8-9 (start=5, higher than ♠4-5-6-7-8 start=4)
    const sf = evaluateHand(
      [wild1, makeCard('S', 5), makeCard('S', 6), makeCard('S', 7), makeCard('S', 8)],
      level
    );
    expect(sf?.type).toBe('STRAIGHT_FLUSH');
    expect(sf?.bombTier).toBe(5.5);
    expect(sf?.mainPower).toBe(5);
    expect(sf?.wildcardsUsed).toBe(1);
  });

  it('forms higher-tier bombs with 1 or 2 wildcards', () => {
    const bomb5 = evaluateHand(
      [wild1, wild2, makeCard('S', 13), makeCard('C', 13), makeCard('D', 13)],
      level
    );
    expect(bomb5?.type).toBe('BOMB');
    expect(bomb5?.bombTier).toBe(5);
    expect(bomb5?.mainPower).toBe(13);
    expect(bomb5?.wildcardsUsed).toBe(2);
  });

  it('forms Tube (连对) and Plate (钢板) with wildcards', () => {
    // 77 + 8 + 99 + wild => 778899 Tube
    const tube = evaluateHand(
      [
        makeCard('S', 7),
        makeCard('C', 7),
        makeCard('D', 8),
        makeCard('S', 9),
        makeCard('C', 9),
        wild1,
      ],
      level
    );
    expect(tube?.type).toBe('TUBE');
    expect(tube?.mainPower).toBe(7);

    // 10-10-10 + J-J + wild => 101010JJJ Plate
    const plate = evaluateHand(
      [
        makeCard('S', 10),
        makeCard('C', 10),
        makeCard('D', 10),
        makeCard('S', 11),
        makeCard('C', 11),
        wild1,
      ],
      level
    );
    expect(plate?.type).toBe('PLATE');
    expect(plate?.mainPower).toBe(10);
  });

  it('treats standalone wildcards as level-card single or pair', () => {
    const single = evaluateHand([wild1], level);
    expect(single?.type).toBe('SINGLE');
    expect(single?.mainPower).toBe(15);

    const pair = evaluateHand([wild1, wild2], level);
    expect(pair?.type).toBe('PAIR');
    expect(pair?.mainPower).toBe(15);
  });
});
