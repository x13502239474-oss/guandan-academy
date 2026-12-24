import {
  Card,
  DEFAULT_RULE_CONFIG,
  HandEvaluation,
  LevelRank,
  Rank,
  RuleConfig,
} from './types';
import { getRankPower, isJoker, isWildcard, STANDARD_SUITS } from './deck';
import {
  evaluateAllHandInterpretations,
  PLATE_SEQUENCES,
  STRAIGHT_SEQUENCES,
  TUBE_SEQUENCES,
} from './wildcard';

export function evaluateHand(
  cards: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): HandEvaluation | null {
  const all = evaluateAllHandInterpretations(cards, levelRank, config);
  return all.length > 0 ? all[0] : null;
}

export function canBeat(challenger: HandEvaluation, target: HandEvaluation): boolean {
  if (target.bombTier === 0) {
    if (challenger.bombTier > 0) return true;
    return (
      challenger.type === target.type &&
      challenger.count === target.count &&
      challenger.mainPower > target.mainPower
    );
  }

  // Target is a bomb / straight flush / joker bomb
  if (challenger.bombTier === 0) return false;
  if (challenger.bombTier !== target.bombTier) {
    return challenger.bombTier > target.bombTier;
  }
  return challenger.mainPower > target.mainPower;
}

/**
 * Evaluates selected cards against an optional table target.
 * Picks the strongest legal interpretation that beats target (or strongest overall if leading).
 */
export function evaluatePlayAgainstTarget(
  cards: Card[],
  target: HandEvaluation | null,
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): HandEvaluation | null {
  const interpretations = evaluateAllHandInterpretations(cards, levelRank, config);
  if (interpretations.length === 0) return null;
  if (!target) return interpretations[0];

  const beating = interpretations.filter((interp) => canBeat(interp, target));
  return beating.length > 0 ? beating[0] : null;
}

/**
 * Generates candidate legal plays from a hand that can beat `target` (or lead if `target === null`).
 * Used by both beginner hints, AI move generation, and legal-play validation.
 */
export function findLegalPlays(
  hand: Card[],
  target: HandEvaluation | null,
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): HandEvaluation[] {
  const wilds = hand.filter((c) => isWildcard(c, levelRank, config));
  const normals = hand.filter((c) => !isWildcard(c, levelRank, config));

  const byRank = new Map<Rank, Card[]>();
  for (const c of normals) {
    const arr = byRank.get(c.rank) ?? [];
    arr.push(c);
    byRank.set(c.rank, arr);
  }

  const seen = new Set<string>();
  const candidates: HandEvaluation[] = [];

  const tryAdd = (picked: Card[]) => {
    const key = picked
      .map((c) => c.id)
      .sort()
      .join('|');
    if (seen.has(key)) return;
    seen.add(key);

    const ev = evaluatePlayAgainstTarget(picked, target, levelRank, config);
    if (ev) {
      candidates.push(ev);
    }
  };

  const wantAll = target === null;
  const targetType = target?.type;

  // --- SINGLES ---
  if (wantAll || targetType === 'SINGLE') {
    for (const [, cards] of byRank) {
      tryAdd([cards[0]]);
    }
    if (wilds.length > 0) {
      tryAdd([wilds[0]]);
    }
  }

  // --- PAIRS ---
  if (wantAll || targetType === 'PAIR') {
    for (const [rank, cards] of byRank) {
      if (cards.length >= 2) {
        tryAdd(cards.slice(0, 2));
      } else if (cards.length === 1 && wilds.length >= 1 && rank < 15) {
        tryAdd([cards[0], wilds[0]]);
      }
    }
    if (wilds.length >= 2) {
      tryAdd(wilds.slice(0, 2));
    }
  }

  // --- TRIPLES ---
  if (wantAll || targetType === 'TRIPLE') {
    for (const [rank, cards] of byRank) {
      if (rank >= 15) continue;
      if (cards.length >= 3) {
        tryAdd(cards.slice(0, 3));
      } else if (cards.length + wilds.length >= 3) {
        const need = 3 - cards.length;
        tryAdd([...cards, ...wilds.slice(0, need)]);
      }
    }
  }

  // --- FULL HOUSES ---
  if (wantAll || targetType === 'FULL_HOUSE') {
    // Collect triple bases (using 0..2 wilds)
    const tripleBases: { rank: Rank; cards: Card[]; wildUsed: number }[] = [];
    for (const [rank, cards] of byRank) {
      if (rank >= 15) continue;
      if (cards.length >= 3) {
        tripleBases.push({ rank, cards: cards.slice(0, 3), wildUsed: 0 });
      } else if (cards.length === 2 && wilds.length >= 1) {
        tripleBases.push({ rank, cards: [...cards, wilds[0]], wildUsed: 1 });
      } else if (cards.length === 1 && wilds.length >= 2) {
        tripleBases.push({ rank, cards: [...cards, wilds[0], wilds[1]], wildUsed: 2 });
      }
    }

    // Collect pair bases (ordered lowest power first to keep candidate count crisp)
    const pairRanks = Array.from(byRank.entries())
      .filter(([, cs]) => cs.length >= 2)
      .sort((a, b) => getRankPower(a[0], levelRank) - getRankPower(b[0], levelRank));

    for (const tb of tripleBases) {
      const remWilds = wilds.slice(tb.wildUsed);
      let addedPairs = 0;
      for (const [pRank, pCards] of pairRanks) {
        if (pRank === tb.rank) continue;
        tryAdd([...tb.cards, pCards[0], pCards[1]]);
        addedPairs++;
        if (addedPairs >= 3 && !wantAll) break;
      }
      // Also allow 2 remaining wildcards as level pair
      if (remWilds.length >= 2 && tb.rank !== levelRank) {
        tryAdd([...tb.cards, remWilds[0], remWilds[1]]);
      }
      // Also allow 1 remaining wildcard + 1 single non-joker as pair (only if needed)
      if (remWilds.length >= 1 && addedPairs === 0) {
        for (const [sRank, sCards] of byRank) {
          if (sRank === tb.rank || sRank >= 15) continue;
          tryAdd([...tb.cards, sCards[0], remWilds[0]]);
          break;
        }
      }
    }
  }

  // --- STRAIGHTS (5 cards) ---
  if (wantAll || targetType === 'STRAIGHT') {
    for (const seq of STRAIGHT_SEQUENCES) {
      const picked: Card[] = [];
      let missing = 0;
      for (const r of seq.ranks) {
        const cs = byRank.get(r);
        if (cs && cs.length > 0) {
          picked.push(cs[0]);
        } else {
          missing++;
        }
      }
      if (missing <= wilds.length && picked.length + missing === 5) {
        tryAdd([...picked, ...wilds.slice(0, missing)]);
      }
    }
  }

  // --- TUBES (3 consecutive pairs = 6 cards) ---
  if (wantAll || targetType === 'TUBE') {
    for (const seq of TUBE_SEQUENCES) {
      const picked: Card[] = [];
      let missing = 0;
      for (const r of seq.ranks) {
        const cs = byRank.get(r) ?? [];
        const take = Math.min(2, cs.length);
        picked.push(...cs.slice(0, take));
        missing += 2 - take;
      }
      if (missing <= wilds.length && picked.length + missing === 6) {
        tryAdd([...picked, ...wilds.slice(0, missing)]);
      }
    }
  }

  // --- PLATES (2 consecutive triples = 6 cards) ---
  if (wantAll || targetType === 'PLATE') {
    for (const seq of PLATE_SEQUENCES) {
      const picked: Card[] = [];
      let missing = 0;
      for (const r of seq.ranks) {
        const cs = byRank.get(r) ?? [];
        const take = Math.min(3, cs.length);
        picked.push(...cs.slice(0, take));
        missing += 3 - take;
      }
      if (missing <= wilds.length && picked.length + missing === 6) {
        tryAdd([...picked, ...wilds.slice(0, missing)]);
      }
    }
  }

  // --- ALWAYS CHECK BOMBS, STRAIGHT FLUSHES, AND JOKER BOMB (they can beat anything!) ---
  // Normal bombs (4..10)
  for (const [rank, cards] of byRank) {
    if (rank >= 15) continue;
    const maxLen = cards.length + wilds.length;
    if (maxLen < 4) continue;
    // Pure natural bombs
    for (let len = 4; len <= cards.length; len++) {
      tryAdd(cards.slice(0, len));
    }
    // Wildcard-boosted bombs
    for (let wUse = 1; wUse <= wilds.length; wUse++) {
      const totalLen = cards.length + wUse;
      if (totalLen >= 4) {
        tryAdd([...cards, ...wilds.slice(0, wUse)]);
      }
    }
  }

  // Straight Flushes (tier 5.5)
  for (const suit of STANDARD_SUITS) {
    const suitCards = normals.filter((c) => c.suit === suit && !isJoker(c));
    const suitByRank = new Map<Rank, Card>();
    for (const c of suitCards) {
      if (!suitByRank.has(c.rank)) suitByRank.set(c.rank, c);
    }
    if (suitByRank.size + wilds.length < 5) continue;

    for (const seq of STRAIGHT_SEQUENCES) {
      const picked: Card[] = [];
      let missing = 0;
      for (const r of seq.ranks) {
        const c = suitByRank.get(r);
        if (c) {
          picked.push(c);
        } else {
          missing++;
        }
      }
      if (missing <= wilds.length && picked.length + missing === 5) {
        tryAdd([...picked, ...wilds.slice(0, missing)]);
      }
    }
  }

  // Joker Bomb (2 small + 2 big)
  const smallJokers = byRank.get(15) ?? [];
  const bigJokers = byRank.get(16) ?? [];
  if (smallJokers.length === 2 && bigJokers.length === 2) {
    tryAdd([...smallJokers, ...bigJokers]);
  }

  return candidates;
}

/**
 * Find all bombs & straight flushes in a hand (for smart sorting & hand structure highlighting).
 */
export function findBombsAndStraightFlushes(
  hand: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): HandEvaluation[] {
  const all = findLegalPlays(hand, null, levelRank, config);
  return all
    .filter((ev) => ev.bombTier > 0)
    .sort((a, b) => {
      if (b.bombTier !== a.bombTier) return b.bombTier - a.bombTier;
      return b.mainPower - a.mainPower;
    });
}
