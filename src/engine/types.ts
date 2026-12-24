export type Suit = 'S' | 'H' | 'C' | 'D' | 'J';

/**
 * 2..10 = 2..10, 11 = J, 12 = Q, 13 = K, 14 = A, 15 = 小王, 16 = 大王
 */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export type LevelRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string;
  deckIndex: 0 | 1;
  suit: Suit;
  rank: Rank;
}

/** 0 = 南(玩家), 1 = 东(右对手), 2 = 北(队友), 3 = 西(左对手) */
export type Seat = 0 | 1 | 2 | 3;

export type Team = 'A' | 'B';

export type HandType =
  | 'SINGLE'
  | 'PAIR'
  | 'TRIPLE'
  | 'FULL_HOUSE'
  | 'STRAIGHT'
  | 'TUBE'
  | 'PLATE'
  | 'BOMB'
  | 'STRAIGHT_FLUSH'
  | 'JOKER_BOMB';

export interface HandEvaluation {
  type: HandType;
  cards: Card[];
  /** Comparable strength within same type/tier */
  mainPower: number;
  /** 0 for normal hands; 4, 5, 5.5 (SF), 6..10, 100 (Joker Bomb) */
  bombTier: number;
  count: number;
  wildcardsUsed: number;
  label: string;
  resolvedSuit?: Suit;
  resolvedRanks?: Rank[];
}

export interface RuleConfig {
  presetName: 'national_standard' | 'casual_beginner' | 'custom';
  enableWildcard: boolean;
  enableTribute: boolean;
  strictAcePass: boolean;
  aceResetAfterThreeFails: boolean;
  allowReturnAboveTen: boolean;
  enableJieFeng: boolean;
}

export const DEFAULT_RULE_CONFIG: RuleConfig = {
  presetName: 'national_standard',
  enableWildcard: true,
  enableTribute: true,
  strictAcePass: true,
  aceResetAfterThreeFails: false,
  allowReturnAboveTen: false,
  enableJieFeng: true,
};

export const CASUAL_RULE_CONFIG: RuleConfig = {
  presetName: 'casual_beginner',
  enableWildcard: true,
  enableTribute: false,
  strictAcePass: false,
  aceResetAfterThreeFails: false,
  allowReturnAboveTen: true,
  enableJieFeng: true,
};

export type AIDifficulty = 'beginner' | 'normal' | 'intermediate' | 'advanced' | 'expert';

export type GameMode = 'tutorial' | 'practice' | 'free' | 'match';

export interface PlayAction {
  seat: Seat;
  kind: 'PLAY' | 'PASS';
  cards: Card[];
  evaluation: HandEvaluation | null;
}

export interface TurnSnapshot {
  turnIndex: number;
  hands: [Card[], Card[], Card[], Card[]];
  currentSeat: Seat;
  lastPlay: PlayAction | null;
  consecutivePasses: number;
  finishOrder: Seat[];
  trickPlays: PlayAction[];
  levelRank: LevelRank;
}

export interface TurnRecord {
  turnIndex: number;
  action: PlayAction;
  handBefore: Card[];
  handCountAfter: number;
  wasLeading: boolean;
  targetBefore: HandEvaluation | null;
  targetOwnerBefore: Seat | null;
  snapshotBefore: TurnSnapshot;
  reason?: string;
}

export interface TributeRecord {
  fromSeat: Seat;
  toSeat: Seat;
  tributeCard: Card;
  returnCard: Card | null;
}

export interface TributePhaseState {
  status: 'none' | 'anti_tribute' | 'awaiting_tribute' | 'awaiting_return' | 'completed';
  antiTributeReason?: string;
  requiredTributes: { fromSeat: Seat; toSeat: Seat }[];
  records: TributeRecord[];
  pendingReturnSeat: Seat | null;
  pendingReturnToSeat: Seat | null;
  firstLeadSeat: Seat;
}

export interface RoundResult {
  finishOrder: Seat[];
  winnerTeam: Team;
  outcomeType: 'double_down' | 'single_down' | 'flat';
  upgradeLevels: number;
  teamALevelBefore: LevelRank;
  teamBLevelBefore: LevelRank;
  teamALevelAfter: LevelRank;
  teamBLevelAfter: LevelRank;
  matchWinner: Team | null;
  aceFailedNote?: string;
}

export interface GameState {
  id: string;
  mode: GameMode;
  difficulty: AIDifficulty;
  config: RuleConfig;
  roundNumber: number;
  teamALevel: LevelRank;
  teamBLevel: LevelRank;
  teamAAceFails: number;
  teamBAceFails: number;
  activeTeam: Team;
  levelRank: LevelRank;
  phase: 'tribute' | 'playing' | 'round_over' | 'match_over';
  hands: [Card[], Card[], Card[], Card[]];
  currentSeat: Seat;
  lastPlay: PlayAction | null;
  consecutivePasses: number;
  trickPlays: PlayAction[];
  finishOrder: Seat[];
  history: TurnRecord[];
  tribute: TributePhaseState;
  lastRoundResult: RoundResult | null;
  jieFengNotice: string | null;
}

export function getTeam(seat: Seat): Team {
  return seat === 0 || seat === 2 ? 'A' : 'B';
}

export function getPartner(seat: Seat): Seat {
  return ((seat + 2) % 4) as Seat;
}

export function getNextSeat(seat: Seat): Seat {
  return ((seat + 1) % 4) as Seat;
}

export function getSeatName(seat: Seat): string {
  switch (seat) {
    case 0:
      return '我 (南)';
    case 1:
      return '东家 (对手)';
    case 2:
      return '北家 (队友)';
    case 3:
      return '西家 (对手)';
  }
}
