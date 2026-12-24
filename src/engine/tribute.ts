import {
  Card,
  DEFAULT_RULE_CONFIG,
  LevelRank,
  RoundResult,
  RuleConfig,
  Seat,
  Team,
  TributePhaseState,
  getTeam,
} from './types';
import { getCardPower, isJoker, isLevelCard, isWildcard, sortHand } from './deck';

const LEVEL_PROGRESSION: LevelRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function advanceLevel(current: LevelRank, delta: number): LevelRank {
  const idx = LEVEL_PROGRESSION.indexOf(current);
  const nextIdx = Math.min(LEVEL_PROGRESSION.length - 1, idx + delta);
  return LEVEL_PROGRESSION[nextIdx];
}

/**
 * Computes round outcome, upgrade delta, and Ace-pass logic.
 */
export function computeRoundResult(params: {
  finishOrder: Seat[];
  teamALevel: LevelRank;
  teamBLevel: LevelRank;
  teamAAceFails: number;
  teamBAceFails: number;
  config: RuleConfig;
}): { result: RoundResult; nextTeamAAceFails: number; nextTeamBAceFails: number } {
  const { finishOrder, teamALevel, teamBLevel, config } = params;
  if (finishOrder.length !== 4) {
    throw new Error(`finishOrder must have 4 seats, got ${finishOrder.length}`);
  }

  const first = finishOrder[0];
  const winnerTeam: Team = getTeam(first);
  const partnerPos = finishOrder.findIndex((s, i) => i > 0 && getTeam(s) === winnerTeam);

  let outcomeType: RoundResult['outcomeType'];
  let upgradeLevels: number;
  if (partnerPos === 1) {
    outcomeType = 'double_down';
    upgradeLevels = 3;
  } else if (partnerPos === 2) {
    outcomeType = 'single_down';
    upgradeLevels = 2;
  } else {
    outcomeType = 'flat';
    upgradeLevels = 1;
  }

  let teamALevelAfter = teamALevel;
  let teamBLevelAfter = teamBLevel;
  let nextTeamAAceFails = params.teamAAceFails;
  let nextTeamBAceFails = params.teamBAceFails;
  let matchWinner: Team | null = null;
  let aceFailedNote: string | undefined;

  const winnerCurrentLevel = winnerTeam === 'A' ? teamALevel : teamBLevel;

  if (winnerCurrentLevel === 14) {
    // Playing Ace!
    const passedAce = !config.strictAcePass || outcomeType !== 'flat';
    if (passedAce) {
      matchWinner = winnerTeam;
    } else {
      // Failed Ace pass (1+4 under strict national rules)
      if (winnerTeam === 'A') {
        nextTeamAAceFails += 1;
        if (config.aceResetAfterThreeFails && nextTeamAAceFails >= 3) {
          teamALevelAfter = 2;
          nextTeamAAceFails = 0;
          aceFailedNote = '己方连续三次打A未过关（队友垫底），按国标规则退回打2。';
        } else {
          aceFailedNote = '打A局队友垫底（1+4），按国标规则未过关，下局继续打A。';
        }
      } else {
        nextTeamBAceFails += 1;
        if (config.aceResetAfterThreeFails && nextTeamBAceFails >= 3) {
          teamBLevelAfter = 2;
          nextTeamBAceFails = 0;
          aceFailedNote = '对手连续三次打A未过关，退回打2。';
        } else {
          aceFailedNote = '对手打A局未过关（1+4），下局继续打A。';
        }
      }
    }
  } else {
    if (winnerTeam === 'A') {
      teamALevelAfter = advanceLevel(teamALevel, upgradeLevels);
    } else {
      teamBLevelAfter = advanceLevel(teamBLevel, upgradeLevels);
    }
  }

  return {
    result: {
      finishOrder,
      winnerTeam,
      outcomeType,
      upgradeLevels,
      teamALevelBefore: teamALevel,
      teamBLevelBefore: teamBLevel,
      teamALevelAfter,
      teamBLevelAfter,
      matchWinner,
      aceFailedNote,
    },
    nextTeamAAceFails,
    nextTeamBAceFails,
  };
}

/**
 * Selects the mandatory tribute card: highest non-wildcard card in hand.
 */
export function getMandatoryTributeCard(
  hand: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): Card {
  const eligible = hand.filter((c) => !isWildcard(c, levelRank, config));
  const pool = eligible.length > 0 ? eligible : hand;
  return sortHand(pool, levelRank, config)[0];
}

/**
 * Returns legal return-tribute cards (natural rank <= 10, not level card, not joker).
 * Falls back to lowest non-wildcard card if player somehow holds no <= 10 card.
 */
export function getLegalReturnTributeCards(
  hand: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): Card[] {
  if (config.allowReturnAboveTen) {
    return hand.filter((c) => !isWildcard(c, levelRank, config));
  }
  const eligible = hand.filter(
    (c) => !isJoker(c) && !isLevelCard(c, levelRank) && c.rank <= 10
  );
  if (eligible.length > 0) return eligible;
  const nonWilds = hand.filter((c) => !isWildcard(c, levelRank, config));
  const sorted = sortHand(nonWilds.length > 0 ? nonWilds : hand, levelRank, config);
  return [sorted[sorted.length - 1]];
}

/**
 * Chooses a sensible default return-tribute card for AI (lowest isolated single <= 10).
 */
export function chooseAIReturnTributeCard(
  hand: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): Card {
  const legal = getLegalReturnTributeCards(hand, levelRank, config);
  const rankCounts = new Map<number, number>();
  for (const c of hand) {
    rankCounts.set(c.rank, (rankCounts.get(c.rank) ?? 0) + 1);
  }
  // Prefer singletons (count === 1), lowest power
  const sorted = [...legal].sort((a, b) => {
    const cntDiff = (rankCounts.get(a.rank) ?? 1) - (rankCounts.get(b.rank) ?? 1);
    if (cntDiff !== 0) return cntDiff;
    return getCardPower(a, levelRank) - getCardPower(b, levelRank);
  });
  return sorted[0];
}

/**
 * Evaluates tribute & anti-tribute setup at the start of a new round based on previous round result.
 */
export function initializeTributePhase(params: {
  prevResult: RoundResult | null;
  hands: [Card[], Card[], Card[], Card[]];
  levelRank: LevelRank;
  config: RuleConfig;
}): {
  tribute: TributePhaseState;
  updatedHands: [Card[], Card[], Card[], Card[]];
} {
  const { prevResult, hands, levelRank, config } = params;
  const nextHands: [Card[], Card[], Card[], Card[]] = [
    [...hands[0]],
    [...hands[1]],
    [...hands[2]],
    [...hands[3]],
  ];

  if (!prevResult || !config.enableTribute || prevResult.outcomeType === 'flat') {
    const leadSeat: Seat = prevResult ? prevResult.finishOrder[0] : 0;
    return {
      updatedHands: nextHands,
      tribute: {
        status: 'none',
        requiredTributes: [],
        records: [],
        pendingReturnSeat: null,
        pendingReturnToSeat: null,
        firstLeadSeat: leadSeat,
      },
    };
  }

  const [first, second, third, fourth] = prevResult.finishOrder;
  const countBigJokers = (seat: Seat) => nextHands[seat].filter((c) => c.rank === 16).length;

  if (prevResult.outcomeType === 'single_down') {
    // 4th pays to 1st; anti-tribute if 4th has 2 Big Jokers
    if (countBigJokers(fourth) >= 2) {
      return {
        updatedHands: nextHands,
        tribute: {
          status: 'anti_tribute',
          antiTributeReason: '下游抓齐两张大王，触发抗贡！免进贡，由上局头游先出。',
          requiredTributes: [],
          records: [],
          pendingReturnSeat: null,
          pendingReturnToSeat: null,
          firstLeadSeat: first,
        },
      };
    }

    const tribCard = getMandatoryTributeCard(nextHands[fourth], levelRank, config);
    nextHands[fourth] = nextHands[fourth].filter((c) => c.id !== tribCard.id);
    nextHands[first] = sortHand([...nextHands[first], tribCard], levelRank, config);

    const record = {
      fromSeat: fourth,
      toSeat: first,
      tributeCard: tribCard,
      returnCard: null as Card | null,
    };

    // If first is AI, AI immediately returns tribute; if human (0), wait for human to choose return card
    if (first !== 0) {
      const retCard = chooseAIReturnTributeCard(nextHands[first], levelRank, config);
      nextHands[first] = nextHands[first].filter((c) => c.id !== retCard.id);
      nextHands[fourth] = sortHand([...nextHands[fourth], retCard], levelRank, config);
      record.returnCard = retCard;

      return {
        updatedHands: nextHands,
        tribute: {
          status: 'completed',
          requiredTributes: [{ fromSeat: fourth, toSeat: first }],
          records: [record],
          pendingReturnSeat: null,
          pendingReturnToSeat: null,
          firstLeadSeat: fourth,
        },
      };
    }

    return {
      updatedHands: nextHands,
      tribute: {
        status: 'awaiting_return',
        requiredTributes: [{ fromSeat: fourth, toSeat: first }],
        records: [record],
        pendingReturnSeat: first,
        pendingReturnToSeat: fourth,
        firstLeadSeat: fourth,
      },
    };
  }

  // DOUBLE DOWN: 3rd & 4th pay to 1st & 2nd; anti-tribute if combined Big Jokers >= 2
  const combinedBigJokers = countBigJokers(third) + countBigJokers(fourth);
  if (combinedBigJokers >= 2) {
    return {
      updatedHands: nextHands,
      tribute: {
        status: 'anti_tribute',
        antiTributeReason: '双下败方合计拥有两张大王，触发抗贡！免进贡，由上局头游先出。',
        requiredTributes: [],
        records: [],
        pendingReturnSeat: null,
        pendingReturnToSeat: null,
        firstLeadSeat: first,
      },
    };
  }

  const card3 = getMandatoryTributeCard(nextHands[third], levelRank, config);
  const card4 = getMandatoryTributeCard(nextHands[fourth], levelRank, config);

  const p3 = getCardPower(card3, levelRank);
  const p4 = getCardPower(card4, levelRank);

  // Higher tribute goes to 1st, lower goes to 2nd
  const pair1 =
    p4 >= p3
      ? { fromSeat: fourth, toSeat: first, card: card4 }
      : { fromSeat: third, toSeat: first, card: card3 };
  const pair2 =
    p4 >= p3
      ? { fromSeat: third, toSeat: second, card: card3 }
      : { fromSeat: fourth, toSeat: second, card: card4 };

  // Transfer tribute cards
  for (const p of [pair1, pair2]) {
    nextHands[p.fromSeat] = nextHands[p.fromSeat].filter((c) => c.id !== p.card.id);
    nextHands[p.toSeat] = sortHand([...nextHands[p.toSeat], p.card], levelRank, config);
  }

  const records = [
    { fromSeat: pair1.fromSeat, toSeat: pair1.toSeat, tributeCard: pair1.card, returnCard: null as Card | null },
    { fromSeat: pair2.fromSeat, toSeat: pair2.toSeat, tributeCard: pair2.card, returnCard: null as Card | null },
  ];

  let pendingReturnSeat: Seat | null = null;
  let pendingReturnToSeat: Seat | null = null;

  for (const rec of records) {
    if (rec.toSeat === 0) {
      pendingReturnSeat = 0;
      pendingReturnToSeat = rec.fromSeat;
    } else {
      const retCard = chooseAIReturnTributeCard(nextHands[rec.toSeat], levelRank, config);
      nextHands[rec.toSeat] = nextHands[rec.toSeat].filter((c) => c.id !== retCard.id);
      nextHands[rec.fromSeat] = sortHand([...nextHands[rec.fromSeat], retCard], levelRank, config);
      rec.returnCard = retCard;
    }
  }

  const firstLeadSeat = pair1.fromSeat;

  return {
    updatedHands: nextHands,
    tribute: {
      status: pendingReturnSeat !== null ? 'awaiting_return' : 'completed',
      requiredTributes: [
        { fromSeat: pair1.fromSeat, toSeat: pair1.toSeat },
        { fromSeat: pair2.fromSeat, toSeat: pair2.toSeat },
      ],
      records,
      pendingReturnSeat,
      pendingReturnToSeat,
      firstLeadSeat,
    },
  };
}

export function applyReturnTribute(
  hands: [Card[], Card[], Card[], Card[]],
  tribute: TributePhaseState,
  returnCard: Card,
  levelRank: LevelRank,
  config: RuleConfig
): { hands: [Card[], Card[], Card[], Card[]]; tribute: TributePhaseState } {
  if (tribute.status !== 'awaiting_return' || tribute.pendingReturnSeat === null || tribute.pendingReturnToSeat === null) {
    throw new Error('Not awaiting return tribute');
  }
  const fromSeat = tribute.pendingReturnSeat;
  const toSeat = tribute.pendingReturnToSeat;

  const legal = getLegalReturnTributeCards(hands[fromSeat], levelRank, config);
  if (!legal.some((c) => c.id === returnCard.id)) {
    throw new Error('Selected card is not a legal return tribute card (must be <= 10 non-level card)');
  }

  const nextHands: [Card[], Card[], Card[], Card[]] = [
    [...hands[0]],
    [...hands[1]],
    [...hands[2]],
    [...hands[3]],
  ];

  nextHands[fromSeat] = nextHands[fromSeat].filter((c) => c.id !== returnCard.id);
  nextHands[toSeat] = sortHand([...nextHands[toSeat], returnCard], levelRank, config);

  const nextRecords = tribute.records.map((r) =>
    r.toSeat === fromSeat && r.fromSeat === toSeat ? { ...r, returnCard } : r
  );

  return {
    hands: nextHands,
    tribute: {
      ...tribute,
      status: 'completed',
      records: nextRecords,
      pendingReturnSeat: null,
      pendingReturnToSeat: null,
    },
  };
}
