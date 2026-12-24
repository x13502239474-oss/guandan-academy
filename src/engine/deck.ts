import { Card, LevelRank, Rank, RuleConfig, Suit, DEFAULT_RULE_CONFIG } from './types';

export const STANDARD_SUITS: Suit[] = ['S', 'H', 'C', 'D'];
export const STANDARD_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const SUIT_SORT_ORDER: Record<Suit, number> = {
  H: 4,
  S: 3,
  C: 2,
  D: 1,
  J: 5,
};

export function createDoubleDeck(): Card[] {
  const cards: Card[] = [];
  for (const deckIndex of [0, 1] as const) {
    for (const suit of STANDARD_SUITS) {
      for (const rank of STANDARD_RANKS) {
        cards.push({
          id: `d${deckIndex}-${suit}-${rank}`,
          deckIndex,
          suit,
          rank,
        });
      }
    }
    cards.push({ id: `d${deckIndex}-J-15`, deckIndex, suit: 'J', rank: 15 });
    cards.push({ id: `d${deckIndex}-J-16`, deckIndex, suit: 'J', rank: 16 });
  }
  return cards;
}

/** Deterministic PRNG (Mulberry32) for testable shuffles */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleDeck(cards: Card[], seed?: number): Card[] {
  const copy = [...cards];
  const rand = seed !== undefined ? createSeededRandom(seed) : Math.random;
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dealHands(
  deck: Card[],
  levelRank: LevelRank = 2,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): [Card[], Card[], Card[], Card[]] {
  if (deck.length !== 108) {
    throw new Error(`Expected 108 cards, got ${deck.length}`);
  }
  const hands: [Card[], Card[], Card[], Card[]] = [[], [], [], []];
  for (let i = 0; i < 108; i++) {
    hands[i % 4].push(deck[i]);
  }
  return [
    sortHand(hands[0], levelRank, config),
    sortHand(hands[1], levelRank, config),
    sortHand(hands[2], levelRank, config),
    sortHand(hands[3], levelRank, config),
  ];
}

export function isJoker(card: Card): boolean {
  return card.rank === 15 || card.rank === 16;
}

export function isLevelCard(card: Card, levelRank: LevelRank): boolean {
  return card.rank === levelRank;
}

export function isWildcard(
  card: Card,
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): boolean {
  return config.enableWildcard && card.suit === 'H' && card.rank === levelRank;
}

/**
 * Guandan power scale:
 * 2..14 (except levelRank) => 2..14
 * levelRank => 15
 * Small Joker (15) => 16
 * Big Joker (16) => 17
 */
export function getRankPower(rank: Rank, levelRank: LevelRank): number {
  if (rank === 16) return 17;
  if (rank === 15) return 16;
  if (rank === levelRank) return 15;
  return rank;
}

export function getCardPower(card: Card, levelRank: LevelRank): number {
  return getRankPower(card.rank, levelRank);
}

export function compareCardsDesc(
  a: Card,
  b: Card,
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): number {
  const powerDiff = getCardPower(b, levelRank) - getCardPower(a, levelRank);
  if (powerDiff !== 0) return powerDiff;

  const wildDiff =
    (isWildcard(b, levelRank, config) ? 1 : 0) - (isWildcard(a, levelRank, config) ? 1 : 0);
  if (wildDiff !== 0) return wildDiff;

  const suitDiff = SUIT_SORT_ORDER[b.suit] - SUIT_SORT_ORDER[a.suit];
  if (suitDiff !== 0) return suitDiff;

  return a.deckIndex - b.deckIndex;
}

export function sortHand(
  cards: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): Card[] {
  return [...cards].sort((a, b) => compareCardsDesc(a, b, levelRank, config));
}

export interface RankColumn {
  key: string;
  rank: Rank;
  isWildColumn: boolean;
  isLevelColumn: boolean;
  power: number;
  cards: Card[];
}

/**
 * Group hand into vertical stacked columns for mobile-first Guandan hand UI.
 * Wildcards get their own highlighted column right after Jokers (or merged nicely at left).
 */
export function groupHandIntoColumns(
  cards: Card[],
  levelRank: LevelRank,
  config: RuleConfig = DEFAULT_RULE_CONFIG
): RankColumn[] {
  const sorted = sortHand(cards, levelRank, config);
  const map = new Map<string, RankColumn>();

  for (const card of sorted) {
    const wild = isWildcard(card, levelRank, config);
    const key = wild ? `WILD-${card.rank}` : `R-${card.rank}`;
    let col = map.get(key);
    if (!col) {
      col = {
        key,
        rank: card.rank,
        isWildColumn: wild,
        isLevelColumn: isLevelCard(card, levelRank),
        power: getCardPower(card, levelRank) + (wild ? 0.5 : 0),
        cards: [],
      };
      map.set(key, col);
    }
    col.cards.push(card);
  }

  return Array.from(map.values()).sort((a, b) => b.power - a.power);
}

export function formatRank(rank: Rank): string {
  switch (rank) {
    case 11:
      return 'J';
    case 12:
      return 'Q';
    case 13:
      return 'K';
    case 14:
      return 'A';
    case 15:
      return '小王';
    case 16:
      return '大王';
    default:
      return String(rank);
  }
}

export function formatSuit(suit: Suit): string {
  switch (suit) {
    case 'S':
      return '♠';
    case 'H':
      return '♥';
    case 'C':
      return '♣';
    case 'D':
      return '♦';
    case 'J':
      return '';
  }
}

export function formatCard(card: Card): string {
  if (card.suit === 'J') return formatRank(card.rank);
  return `${formatSuit(card.suit)}${formatRank(card.rank)}`;
}

export function makeCard(suit: Suit, rank: Rank, deckIndex: 0 | 1 = 0): Card {
  return {
    id: `d${deckIndex}-${suit}-${rank}`,
    deckIndex,
    suit,
    rank,
  };
}
