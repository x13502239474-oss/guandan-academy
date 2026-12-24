import {
  Card,
  DEFAULT_RULE_CONFIG,
  HandEvaluation,
  LevelRank,
  Rank,
  RuleConfig,
} from '../engine/types';
import { getRankPower, isJoker, isWildcard, STANDARD_SUITS } from '../engine/deck';
import { evaluateHand } from '../engine/handEvaluator';
import { PLATE_SEQUENCES, STRAIGHT_SEQUENCES, TUBE_SEQUENCES } from '../engine/wildcard';

export interface HandStructure {
  bombs: HandEvaluation[];
  straightFlushes: HandEvaluation[];
  plates: HandEvaluation[];
  tubes: HandEvaluation[];
  straights: HandEvaluation[];
  fullHouses: HandEvaluation[];
  triples: HandEvaluation[];
  pairs: HandEvaluation[];
  singles: HandEvaluation[];
  estimatedTurns: number;
  bombCardIds: Set<string>;
  controlCount: number; // Big Jokers + Small Jokers + Level cards + Bombs
}

/**
 * Decomposes a hand into non-overlapping tactical groups to evaluate hand shape,
 * estimated turns to empty ("手数"), and which cards belong to protected bombs/SF.
 */
export function decomposeHand(
  hand: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): HandStructure {
  const remaining = new Map<string, Card>(hand.map((c) => [c.id, c]));
  const take = (cards: Card[]) => {
    for (const c of cards) remaining.delete(c.id);
  };

  const bombs: HandEvaluation[] = [];
  const straightFlushes: HandEvaluation[] = [];
  const plates: HandEvaluation[] = [];
  const tubes: HandEvaluation[] = [];
  const straights: HandEvaluation[] = [];
  const fullHouses: HandEvaluation[] = [];
  const triples: HandEvaluation[] = [];
  const pairs: HandEvaluation[] = [];
  const singles: HandEvaluation[] = [];
  const bombCardIds = new Set<string>();

  const remList = () => Array.from(remaining.values());

  // 1. Joker Bomb
  const jokers = remList().filter(isJoker);
  const smallJ = jokers.filter((c) => c.rank === 15);
  const bigJ = jokers.filter((c) => c.rank === 16);
  if (smallJ.length === 2 && bigJ.length === 2) {
    const ev = evaluateHand([...smallJ, ...bigJ], levelRank, config);
    if (ev) {
      bombs.push(ev);
      ev.cards.forEach((c) => bombCardIds.add(c.id));
      take(ev.cards);
    }
  }

  // 2. Natural Straight Flushes (no wildcards first)
  for (const suit of STANDARD_SUITS) {
    let found = true;
    while (found) {
      found = false;
      const suitCards = remList().filter(
        (c) => c.suit === suit && !isJoker(c) && !isWildcard(c, levelRank, config)
      );
      const map = new Map<Rank, Card>();
      for (const c of suitCards) if (!map.has(c.rank)) map.set(c.rank, c);
      for (let i = STRAIGHT_SEQUENCES.length - 1; i >= 0; i--) {
        const seq = STRAIGHT_SEQUENCES[i];
        if (seq.ranks.every((r) => map.has(r))) {
          const picked = seq.ranks.map((r) => map.get(r)!);
          const ev = evaluateHand(picked, levelRank, config);
          if (ev && ev.type === 'STRAIGHT_FLUSH') {
            straightFlushes.push(ev);
            ev.cards.forEach((c) => bombCardIds.add(c.id));
            take(ev.cards);
            found = true;
            break;
          }
        }
      }
    }
  }

  // 3. Natural Bombs (4+ of same non-joker rank)
  const groupByRank = () => {
    const map = new Map<Rank, Card[]>();
    for (const c of remList()) {
      if (isWildcard(c, levelRank, config)) continue;
      const arr = map.get(c.rank) ?? [];
      arr.push(c);
      map.set(c.rank, arr);
    }
    return map;
  };

  for (const [rank, cards] of groupByRank()) {
    if (rank < 15 && cards.length >= 4) {
      const ev = evaluateHand(cards, levelRank, config);
      if (ev && ev.type === 'BOMB') {
        bombs.push(ev);
        ev.cards.forEach((c) => bombCardIds.add(c.id));
        take(ev.cards);
      }
    }
  }

  // 4. Use wildcards to upgrade 4-card SF or 3-of-a-kind high bomb if available
  const getWilds = () => remList().filter((c) => isWildcard(c, levelRank, config));
  if (getWilds().length > 0) {
    for (const suit of STANDARD_SUITS) {
      const wilds = getWilds();
      if (wilds.length === 0) break;
      const suitCards = remList().filter(
        (c) => c.suit === suit && !isJoker(c) && !isWildcard(c, levelRank, config)
      );
      const map = new Map<Rank, Card>();
      for (const c of suitCards) if (!map.has(c.rank)) map.set(c.rank, c);
      for (let i = STRAIGHT_SEQUENCES.length - 1; i >= 0; i--) {
        const seq = STRAIGHT_SEQUENCES[i];
        const present = seq.ranks.filter((r) => map.has(r));
        if (present.length === 4) {
          const picked = [...present.map((r) => map.get(r)!), wilds[0]];
          const ev = evaluateHand(picked, levelRank, config);
          if (ev && ev.type === 'STRAIGHT_FLUSH') {
            straightFlushes.push(ev);
            ev.cards.forEach((c) => bombCardIds.add(c.id));
            take(ev.cards);
            break;
          }
        }
      }
    }
  }

  // Upgrade triple + wildcard to 4-bomb if triple is high or we still hold a wildcard
  for (const [rank, cards] of Array.from(groupByRank().entries()).sort(
    (a, b) => getRankPower(b[0], levelRank) - getRankPower(a[0], levelRank)
  )) {
    const wilds = getWilds();
    if (wilds.length === 0) break;
    if (rank < 15 && cards.length === 3) {
      const ev = evaluateHand([...cards, wilds[0]], levelRank, config);
      if (ev && ev.type === 'BOMB') {
        bombs.push(ev);
        ev.cards.forEach((c) => bombCardIds.add(c.id));
        take(ev.cards);
      }
    }
  }

  // 5. Plates (钢板)
  let foundPlate = true;
  while (foundPlate) {
    foundPlate = false;
    const byRank = groupByRank();
    for (const seq of PLATE_SEQUENCES) {
      const c1 = byRank.get(seq.ranks[0]) ?? [];
      const c2 = byRank.get(seq.ranks[1]) ?? [];
      if (c1.length === 3 && c2.length === 3) {
        const picked = [...c1, ...c2];
        const ev = evaluateHand(picked, levelRank, config);
        if (ev && ev.type === 'PLATE') {
          plates.push(ev);
          take(ev.cards);
          foundPlate = true;
          break;
        }
      }
    }
  }

  // 6. Tubes (连对)
  let foundTube = true;
  while (foundTube) {
    foundTube = false;
    const byRank = groupByRank();
    for (const seq of TUBE_SEQUENCES) {
      if (seq.ranks.every((r) => (byRank.get(r)?.length ?? 0) === 2)) {
        const picked = seq.ranks.flatMap((r) => byRank.get(r)!.slice(0, 2));
        const ev = evaluateHand(picked, levelRank, config);
        if (ev && ev.type === 'TUBE') {
          tubes.push(ev);
          take(ev.cards);
          foundTube = true;
          break;
        }
      }
    }
  }

  // 7. Straights (5-card)
  let foundStraight = true;
  while (foundStraight) {
    foundStraight = false;
    const byRank = groupByRank();
    for (const seq of STRAIGHT_SEQUENCES) {
      if (
        seq.ranks.every((r) => {
          const len = byRank.get(r)?.length ?? 0;
          return len >= 1 && len <= 2; // avoid breaking triples unnecessarily
        })
      ) {
        const picked = seq.ranks.map((r) => byRank.get(r)![0]);
        const ev = evaluateHand(picked, levelRank, config);
        if (ev && ev.type === 'STRAIGHT') {
          straights.push(ev);
          take(ev.cards);
          foundStraight = true;
          break;
        }
      }
    }
  }

  // 8. Triples + Pairs => Full Houses
  const finalByRank = groupByRank();
  const rawTriples: Card[][] = [];
  const rawPairs: Card[][] = [];
  const rawSingles: Card[][] = [];

  for (const [rank, cards] of Array.from(finalByRank.entries()).sort(
    (a, b) => getRankPower(a[0], levelRank) - getRankPower(b[0], levelRank)
  )) {
    if (rank < 15 && cards.length === 3) {
      rawTriples.push(cards);
    } else if (cards.length === 2) {
      rawPairs.push(cards);
    } else if (cards.length === 1) {
      rawSingles.push(cards);
    }
  }

  // Pair remaining wildcards as level singles/pairs
  const leftoverWilds = getWilds();
  if (leftoverWilds.length === 2) {
    rawPairs.push(leftoverWilds);
  } else if (leftoverWilds.length === 1) {
    if (rawPairs.length > 0 && rawPairs[0][0].rank < 15) {
      const p = rawPairs.shift()!;
      rawTriples.push([...p, leftoverWilds[0]]);
    } else {
      rawSingles.push(leftoverWilds);
    }
  }

  // Combine low pairs with triples into Full Houses
  while (rawTriples.length > 0 && rawPairs.length > 0 && rawPairs[0][0].rank < 14) {
    const t = rawTriples.shift()!;
    const p = rawPairs.shift()!;
    const ev = evaluateHand([...t, ...p], levelRank, config);
    if (ev && ev.type === 'FULL_HOUSE') {
      fullHouses.push(ev);
    } else {
      const te = evaluateHand(t, levelRank, config);
      const pe = evaluateHand(p, levelRank, config);
      if (te) triples.push(te);
      if (pe) pairs.push(pe);
    }
  }

  for (const t of rawTriples) {
    const ev = evaluateHand(t, levelRank, config);
    if (ev) triples.push(ev);
  }
  for (const p of rawPairs) {
    const ev = evaluateHand(p, levelRank, config);
    if (ev) pairs.push(ev);
  }
  for (const s of rawSingles) {
    const ev = evaluateHand(s, levelRank, config);
    if (ev) singles.push(ev);
  }

  const estimatedTurns =
    bombs.length +
    straightFlushes.length +
    plates.length +
    tubes.length +
    straights.length +
    fullHouses.length +
    triples.length +
    pairs.length +
    singles.length;

  const highControlSingles = hand.filter(
    (c) => c.rank >= 15 || c.rank === levelRank
  ).length;
  const controlCount = bombs.length + straightFlushes.length + Math.floor(highControlSingles / 2);

  return {
    bombs,
    straightFlushes,
    plates,
    tubes,
    straights,
    fullHouses,
    triples,
    pairs,
    singles,
    estimatedTurns,
    bombCardIds,
    controlCount,
  };
}

/**
 * Evaluates the structural quality of a remaining hand (higher is better).
 */
export function scoreHandQuality(
  hand: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): number {
  if (hand.length === 0) return 10000;
  const s = decomposeHand(hand, levelRank, config);
  const bombBonus = s.bombs.reduce((acc, b) => acc + b.bombTier * 7, 0) + s.straightFlushes.length * 42;
  const controlBonus = hand.reduce((acc, c) => {
    const p = getRankPower(c.rank, levelRank);
    if (p >= 17) return acc + 18;
    if (p >= 16) return acc + 13;
    if (p >= 15) return acc + 10;
    if (p >= 14) return acc + 5;
    return acc;
  }, 0);
  // Fewer estimated turns & fewer weak isolated singles = much stronger hand
  const weakSinglesPenalty = s.singles.filter((x) => x.mainPower <= 10).length * 9;
  return bombBonus + controlBonus - s.estimatedTurns * 14 - weakSinglesPenalty;
}
