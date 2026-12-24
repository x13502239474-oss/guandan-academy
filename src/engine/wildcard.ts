import {
  Card,
  DEFAULT_RULE_CONFIG,
  HandEvaluation,
  LevelRank,
  Rank,
  RuleConfig,
  Suit,
} from './types';
import { formatRank, formatSuit, getRankPower, isJoker, isWildcard } from './deck';

/** Legal 5-card straight sequences (lowest start=1 A2345 .. highest start=10 10JQKA) */
export const STRAIGHT_SEQUENCES: { start: number; ranks: Rank[] }[] = [
  { start: 1, ranks: [14, 2, 3, 4, 5] },
  { start: 2, ranks: [2, 3, 4, 5, 6] },
  { start: 3, ranks: [3, 4, 5, 6, 7] },
  { start: 4, ranks: [4, 5, 6, 7, 8] },
  { start: 5, ranks: [5, 6, 7, 8, 9] },
  { start: 6, ranks: [6, 7, 8, 9, 10] },
  { start: 7, ranks: [7, 8, 9, 10, 11] },
  { start: 8, ranks: [8, 9, 10, 11, 12] },
  { start: 9, ranks: [9, 10, 11, 12, 13] },
  { start: 10, ranks: [10, 11, 12, 13, 14] },
];

/** Legal 3-pair tube sequences (AA2233 .. QQKKAA) */
export const TUBE_SEQUENCES: { start: number; ranks: Rank[] }[] = [
  { start: 1, ranks: [14, 2, 3] },
  { start: 2, ranks: [2, 3, 4] },
  { start: 3, ranks: [3, 4, 5] },
  { start: 4, ranks: [4, 5, 6] },
  { start: 5, ranks: [5, 6, 7] },
  { start: 6, ranks: [6, 7, 8] },
  { start: 7, ranks: [7, 8, 9] },
  { start: 8, ranks: [8, 9, 10] },
  { start: 9, ranks: [9, 10, 11] },
  { start: 10, ranks: [10, 11, 12] },
  { start: 11, ranks: [11, 12, 13] },
  { start: 12, ranks: [12, 13, 14] },
];

/** Legal 2-triple plate sequences (AAA222 .. KKKAAA) */
export const PLATE_SEQUENCES: { start: number; ranks: Rank[] }[] = [
  { start: 1, ranks: [14, 2] },
  { start: 2, ranks: [2, 3] },
  { start: 3, ranks: [3, 4] },
  { start: 4, ranks: [4, 5] },
  { start: 5, ranks: [5, 6] },
  { start: 6, ranks: [6, 7] },
  { start: 7, ranks: [7, 8] },
  { start: 8, ranks: [8, 9] },
  { start: 9, ranks: [9, 10] },
  { start: 10, ranks: [10, 11] },
  { start: 11, ranks: [11, 12] },
  { start: 12, ranks: [12, 13] },
  { start: 13, ranks: [13, 14] },
];

function evalStrengthScore(e: HandEvaluation): number {
  if (e.bombTier > 0) {
    return 10000 + e.bombTier * 100 + e.mainPower;
  }
  const typePriority: Record<string, number> = {
    PLATE: 600,
    TUBE: 500,
    STRAIGHT: 400,
    FULL_HOUSE: 300,
    TRIPLE: 200,
    PAIR: 100,
    SINGLE: 50,
  };
  return (typePriority[e.type] ?? 0) + e.mainPower;
}

/**
 * Exhaustively resolves all legal Guandan hand interpretations for a card selection,
 * strictly enforcing standard 逢人配 (Red Heart Level Card) rules:
 * - Cannot substitute for Small/Big Joker
 * - Cannot combine with Jokers to form Joker Bomb or Pair/Triple of Jokers
 * - Can form Straight Flush, Bomb, Full House, Straight, Tube, Plate, Triple, Pair
 * Returned sorted from strongest interpretation to weakest.
 */
export function evaluateAllHandInterpretations(
  cards: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): HandEvaluation[] {
  const n = cards.length;
  if (n === 0 || n > 10) return [];

  const wilds = cards.filter((c) => isWildcard(c, levelRank, config));
  const normals = cards.filter((c) => !isWildcard(c, levelRank, config));
  const w = wilds.length;
  const jokers = normals.filter(isJoker);

  const results: HandEvaluation[] = [];

  // 1. SINGLE (1 card)
  if (n === 1) {
    const c = cards[0];
    results.push({
      type: 'SINGLE',
      cards,
      mainPower: getRankPower(c.rank, levelRank),
      bombTier: 0,
      count: 1,
      wildcardsUsed: 0,
      label: `单张 ${formatRank(c.rank)}`,
      resolvedRanks: [c.rank],
    });
    return results;
  }

  // 2. PAIR (2 cards)
  if (n === 2) {
    if (w === 2) {
      results.push({
        type: 'PAIR',
        cards,
        mainPower: getRankPower(levelRank, levelRank),
        bombTier: 0,
        count: 2,
        wildcardsUsed: 0,
        label: `级牌对子 ${formatRank(levelRank)}${formatRank(levelRank)}`,
        resolvedRanks: [levelRank, levelRank],
      });
    } else if (w === 1) {
      const other = normals[0];
      // Wildcard CANNOT pair with a joker!
      if (!isJoker(other)) {
        results.push({
          type: 'PAIR',
          cards,
          mainPower: getRankPower(other.rank, levelRank),
          bombTier: 0,
          count: 2,
          wildcardsUsed: other.rank === levelRank ? 0 : 1,
          label: `对子 ${formatRank(other.rank)}${formatRank(other.rank)}${other.rank === levelRank ? '' : ' (逢人配)'}`,
          resolvedRanks: [other.rank, other.rank],
        });
      }
    } else if (normals[0].rank === normals[1].rank) {
      const r = normals[0].rank;
      results.push({
        type: 'PAIR',
        cards,
        mainPower: getRankPower(r, levelRank),
        bombTier: 0,
        count: 2,
        wildcardsUsed: 0,
        label: `对子 ${formatRank(r)}${formatRank(r)}`,
        resolvedRanks: [r, r],
      });
    }
    return results;
  }

  // 3. TRIPLE (3 cards)
  if (n === 3) {
    if (jokers.length === 0 && normals.length > 0) {
      const firstRank = normals[0].rank;
      if (normals.every((c) => c.rank === firstRank)) {
        const usedWild = firstRank === levelRank ? 0 : w;
        results.push({
          type: 'TRIPLE',
          cards,
          mainPower: getRankPower(firstRank, levelRank),
          bombTier: 0,
          count: 3,
          wildcardsUsed: usedWild,
          label: `三张 ${formatRank(firstRank)}${formatRank(firstRank)}${formatRank(firstRank)}${usedWild > 0 ? ' (逢人配)' : ''}`,
          resolvedRanks: [firstRank, firstRank, firstRank],
        });
      }
    }
    return results;
  }

  // 4. JOKER_BOMB (4 cards: 2 Small + 2 Big, strictly 0 wildcards)
  if (n === 4 && w === 0 && jokers.length === 4) {
    const smallCount = jokers.filter((c) => c.rank === 15).length;
    const bigCount = jokers.filter((c) => c.rank === 16).length;
    if (smallCount === 2 && bigCount === 2) {
      results.push({
        type: 'JOKER_BOMB',
        cards,
        mainPower: 100,
        bombTier: 100,
        count: 4,
        wildcardsUsed: 0,
        label: '天王炸 (四王)',
        resolvedRanks: [15, 15, 16, 16],
      });
    }
    return results;
  }

  // 5. BOMB (4..10 cards of same non-joker rank, wildcards permitted)
  if (n >= 4 && jokers.length === 0 && normals.length > 0) {
    const firstRank = normals[0].rank;
    if (normals.every((c) => c.rank === firstRank)) {
      const usedWild = firstRank === levelRank ? 0 : w;
      results.push({
        type: 'BOMB',
        cards,
        mainPower: getRankPower(firstRank, levelRank),
        bombTier: n,
        count: n,
        wildcardsUsed: usedWild,
        label: `${n}张 ${formatRank(firstRank)} 炸弹${usedWild > 0 ? ' (逢人配)' : ''}`,
        resolvedRanks: Array(n).fill(firstRank) as Rank[],
      });
    }
  }

  // 6. FULL_HOUSE (5 cards: 3 of one non-joker rank + 2 of another rank, pair may be joker pair)
  if (n === 5) {
    // Case A: normals has an exact pair of jokers (2 small or 2 big) + 3 remaining cards form a non-joker triple
    if (jokers.length === 2 && jokers[0].rank === jokers[1].rank) {
      const nonJokers = normals.filter((c) => !isJoker(c));
      if (nonJokers.length > 0 && nonJokers.every((c) => c.rank === nonJokers[0].rank)) {
        const tripleRank = nonJokers[0].rank;
        const pairRank = jokers[0].rank;
        const usedWild = tripleRank === levelRank ? 0 : w;
        results.push({
          type: 'FULL_HOUSE',
          cards,
          mainPower: getRankPower(tripleRank, levelRank),
          bombTier: 0,
          count: 5,
          wildcardsUsed: usedWild,
          label: `三带二 (${formatRank(tripleRank)}带${formatRank(pairRank)})${usedWild > 0 ? ' (逢人配)' : ''}`,
          resolvedRanks: [tripleRank, tripleRank, tripleRank, pairRank, pairRank],
        });
      }
    } else if (jokers.length === 0) {
      const counts = new Map<Rank, number>();
      for (const c of normals) {
        counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
      }
      const distinctRanks = Array.from(counts.keys());
      if (distinctRanks.length === 2) {
        const [r1, r2] = distinctRanks;
        const c1 = counts.get(r1)!;
        const c2 = counts.get(r2)!;
        // Try r1 as triple, r2 as pair
        if (c1 <= 3 && c2 <= 2 && 3 - c1 + (2 - c2) === w) {
          results.push({
            type: 'FULL_HOUSE',
            cards,
            mainPower: getRankPower(r1, levelRank),
            bombTier: 0,
            count: 5,
            wildcardsUsed: w,
            label: `三带二 (${formatRank(r1)}带${formatRank(r2)})${w > 0 ? ' (逢人配)' : ''}`,
            resolvedRanks: [r1, r1, r1, r2, r2],
          });
        }
        // Try r2 as triple, r1 as pair
        if (c2 <= 3 && c1 <= 2 && 3 - c2 + (2 - c1) === w) {
          results.push({
            type: 'FULL_HOUSE',
            cards,
            mainPower: getRankPower(r2, levelRank),
            bombTier: 0,
            count: 5,
            wildcardsUsed: w,
            label: `三带二 (${formatRank(r2)}带${formatRank(r1)})${w > 0 ? ' (逢人配)' : ''}`,
            resolvedRanks: [r2, r2, r2, r1, r1],
          });
        }
      } else if (distinctRanks.length === 1 && w === 2 && distinctRanks[0] !== levelRank) {
        // 3 of r1 + 2 wilds can also be played as Full House (r1 triple + level pair),
        // though 5-bomb of r1 is already added and stronger.
        const r1 = distinctRanks[0];
        results.push({
          type: 'FULL_HOUSE',
          cards,
          mainPower: getRankPower(r1, levelRank),
          bombTier: 0,
          count: 5,
          wildcardsUsed: 0,
          label: `三带二 (${formatRank(r1)}带${formatRank(levelRank)})`,
          resolvedRanks: [r1, r1, r1, levelRank, levelRank],
        });
      }
    }
  }

  // 7. STRAIGHT & STRAIGHT_FLUSH (5 cards, strictly no jokers)
  if (n === 5 && jokers.length === 0) {
    // Check normals have all distinct ranks
    const normalRanks = new Set(normals.map((c) => c.rank));
    if (normalRanks.size === normals.length) {
      const sameSuit = normals.length > 0 && normals.every((c) => c.suit === normals[0].suit);
      const suitCandidate: Suit | undefined = sameSuit ? normals[0].suit : undefined;

      // Also check if wilds naturally belong to Hearts and make a natural straight flush without wildcard substitution
      // Actually if sameSuit is true, wilds can match that suit to make Straight Flush!
      // Wait: what if normals are all Hearts (suitCandidate === 'H')? Wildcard is H anyway, still Straight Flush!
      // Iterate from highest start (10) down to 1 so highest interpretation wins
      let bestSF: HandEvaluation | null = null;
      let bestStraight: HandEvaluation | null = null;

      for (let i = STRAIGHT_SEQUENCES.length - 1; i >= 0; i--) {
        const seq = STRAIGHT_SEQUENCES[i];
        const seqSet = new Set(seq.ranks);
        const allInSeq = normals.every((c) => seqSet.has(c.rank));
        if (!allInSeq) continue;

        // Missing ranks count must equal w (guaranteed because normals have distinct ranks and all in seqSet)
        if (seq.ranks.length - normals.length !== w) continue;

        const rangeText = `${formatRank(seq.ranks[0])}-${formatRank(seq.ranks[4])}`;
        if (sameSuit && suitCandidate) {
          if (!bestSF) {
            bestSF = {
              type: 'STRAIGHT_FLUSH',
              cards,
              mainPower: seq.start,
              bombTier: 5.5,
              count: 5,
              wildcardsUsed: w,
              label: `同花顺 (${formatSuit(suitCandidate)}${rangeText})${w > 0 ? ' (逢人配)' : ''}`,
              resolvedSuit: suitCandidate,
              resolvedRanks: seq.ranks,
            };
          }
        } else if (!bestStraight) {
          bestStraight = {
            type: 'STRAIGHT',
            cards,
            mainPower: seq.start,
            bombTier: 0,
            count: 5,
            wildcardsUsed: w,
            label: `顺子 (${rangeText})${w > 0 ? ' (逢人配)' : ''}`,
            resolvedRanks: seq.ranks,
          };
        }
      }

      if (bestSF) results.push(bestSF);
      if (bestStraight) results.push(bestStraight);
    }
  }

  // 8. TUBE (连对 / 木板, 6 cards, strictly no jokers)
  if (n === 6 && jokers.length === 0) {
    const counts = new Map<Rank, number>();
    for (const c of normals) {
      counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
    }
    let bestTube: HandEvaluation | null = null;
    for (let i = TUBE_SEQUENCES.length - 1; i >= 0; i--) {
      const seq = TUBE_SEQUENCES[i];
      const seqSet = new Set(seq.ranks);
      if (!normals.every((c) => seqSet.has(c.rank))) continue;

      let needed = 0;
      let valid = true;
      for (const r of seq.ranks) {
        const cnt = counts.get(r) ?? 0;
        if (cnt > 2) {
          valid = false;
          break;
        }
        needed += 2 - cnt;
      }
      if (valid && needed === w) {
        const labelRanks = seq.ranks.map((r) => `${formatRank(r)}${formatRank(r)}`).join('');
        bestTube = {
          type: 'TUBE',
          cards,
          mainPower: seq.start,
          bombTier: 0,
          count: 6,
          wildcardsUsed: w,
          label: `连对 (${labelRanks})${w > 0 ? ' (逢人配)' : ''}`,
          resolvedRanks: seq.ranks.flatMap((r) => [r, r]),
        };
        break;
      }
    }
    if (bestTube) results.push(bestTube);
  }

  // 9. PLATE (钢板 / 三连二, 6 cards, strictly no jokers)
  if (n === 6 && jokers.length === 0) {
    const counts = new Map<Rank, number>();
    for (const c of normals) {
      counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
    }
    let bestPlate: HandEvaluation | null = null;
    for (let i = PLATE_SEQUENCES.length - 1; i >= 0; i--) {
      const seq = PLATE_SEQUENCES[i];
      const seqSet = new Set(seq.ranks);
      if (!normals.every((c) => seqSet.has(c.rank))) continue;

      let needed = 0;
      let valid = true;
      for (const r of seq.ranks) {
        const cnt = counts.get(r) ?? 0;
        if (cnt > 3) {
          valid = false;
          break;
        }
        needed += 3 - cnt;
      }
      if (valid && needed === w) {
        const labelRanks = seq.ranks.map((r) => `${formatRank(r)}${formatRank(r)}${formatRank(r)}`).join('');
        bestPlate = {
          type: 'PLATE',
          cards,
          mainPower: seq.start,
          bombTier: 0,
          count: 6,
          wildcardsUsed: w,
          label: `钢板 (${labelRanks})${w > 0 ? ' (逢人配)' : ''}`,
          resolvedRanks: seq.ranks.flatMap((r) => [r, r, r]),
        };
        break;
      }
    }
    if (bestPlate) results.push(bestPlate);
  }

  // Sort strongest interpretation first
  results.sort((a, b) => evalStrengthScore(b) - evalStrengthScore(a));
  return results;
}
