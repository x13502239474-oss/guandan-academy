import {
  AIDifficulty,
  Card,
  DEFAULT_RULE_CONFIG,
  GameMode,
  GameState,
  LevelRank,
  PlayAction,
  RuleConfig,
  Seat,
  Team,
  TurnRecord,
  TurnSnapshot,
  getNextSeat,
  getPartner,
  getSeatName,
  getTeam,
} from './types';
import { createDoubleDeck, dealHands, shuffleDeck, sortHand } from './deck';
import { evaluatePlayAgainstTarget } from './handEvaluator';
import { applyReturnTribute, computeRoundResult, initializeTributePhase } from './tribute';

export interface StartGameOptions {
  mode?: GameMode;
  difficulty?: AIDifficulty;
  config?: RuleConfig;
  seed?: number;
  teamALevel?: LevelRank;
  teamBLevel?: LevelRank;
  activeTeam?: Team;
  firstSeat?: Seat;
}

export function createNewGame(options: StartGameOptions = {}): GameState {
  const mode = options.mode ?? 'practice';
  const difficulty = options.difficulty ?? 'normal';
  const config = options.config ?? DEFAULT_RULE_CONFIG;
  const teamALevel = options.teamALevel ?? 2;
  const teamBLevel = options.teamBLevel ?? 2;
  const activeTeam = options.activeTeam ?? 'A';
  const levelRank = activeTeam === 'A' ? teamALevel : teamBLevel;

  const deck = shuffleDeck(createDoubleDeck(), options.seed);
  const hands = dealHands(deck, levelRank, config);

  return {
    id: `gd-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    mode,
    difficulty,
    config,
    roundNumber: 1,
    teamALevel,
    teamBLevel,
    teamAAceFails: 0,
    teamBAceFails: 0,
    activeTeam,
    levelRank,
    phase: 'playing',
    hands,
    currentSeat: options.firstSeat ?? 0,
    lastPlay: null,
    consecutivePasses: 0,
    trickPlays: [],
    finishOrder: [],
    history: [],
    tribute: {
      status: 'none',
      requiredTributes: [],
      records: [],
      pendingReturnSeat: null,
      pendingReturnToSeat: null,
      firstLeadSeat: options.firstSeat ?? 0,
    },
    lastRoundResult: null,
    jieFengNotice: null,
  };
}

export function startNextRound(prevState: GameState, seed?: number): GameState {
  if (!prevState.lastRoundResult) {
    return createNewGame({
      mode: prevState.mode,
      difficulty: prevState.difficulty,
      config: prevState.config,
      seed,
    });
  }

  const prevResult = prevState.lastRoundResult;
  const nextActiveTeam = prevResult.winnerTeam;
  const teamALevel = prevResult.teamALevelAfter;
  const teamBLevel = prevResult.teamBLevelAfter;
  const levelRank = nextActiveTeam === 'A' ? teamALevel : teamBLevel;

  const deck = shuffleDeck(createDoubleDeck(), seed);
  const dealtHands = dealHands(deck, levelRank, prevState.config);

  const { tribute, updatedHands } = initializeTributePhase({
    prevResult,
    hands: dealtHands,
    levelRank,
    config: prevState.config,
  });

  const phase: GameState['phase'] =
    tribute.status === 'awaiting_return' ? 'tribute' : 'playing';

  return {
    ...prevState,
    roundNumber: prevState.roundNumber + 1,
    teamALevel,
    teamBLevel,
    activeTeam: nextActiveTeam,
    levelRank,
    phase,
    hands: updatedHands,
    currentSeat: tribute.firstLeadSeat,
    lastPlay: null,
    consecutivePasses: 0,
    trickPlays: [],
    finishOrder: [],
    history: [],
    tribute,
    lastRoundResult: null,
    jieFengNotice: null,
  };
}

export function completeHumanReturnTribute(state: GameState, card: Card): GameState {
  const { hands, tribute } = applyReturnTribute(
    state.hands,
    state.tribute,
    card,
    state.levelRank,
    state.config
  );
  return {
    ...state,
    hands,
    tribute,
    phase: 'playing',
    currentSeat: tribute.firstLeadSeat,
  };
}

export function createSnapshot(state: GameState): TurnSnapshot {
  return {
    turnIndex: state.history.length,
    hands: [
      [...state.hands[0]],
      [...state.hands[1]],
      [...state.hands[2]],
      [...state.hands[3]],
    ],
    currentSeat: state.currentSeat,
    lastPlay: state.lastPlay
      ? {
          ...state.lastPlay,
          cards: [...state.lastPlay.cards],
        }
      : null,
    consecutivePasses: state.consecutivePasses,
    finishOrder: [...state.finishOrder],
    trickPlays: state.trickPlays.map((p) => ({ ...p, cards: [...p.cards] })),
    levelRank: state.levelRank,
  };
}

/**
 * Restores a live playable GameState from any historical TurnSnapshot (for What-If replay branching).
 */
export function restoreStateFromSnapshot(baseState: GameState, snapshot: TurnSnapshot): GameState {
  return {
    ...baseState,
    phase: 'playing',
    levelRank: snapshot.levelRank,
    hands: [
      sortHand([...snapshot.hands[0]], snapshot.levelRank, baseState.config),
      sortHand([...snapshot.hands[1]], snapshot.levelRank, baseState.config),
      sortHand([...snapshot.hands[2]], snapshot.levelRank, baseState.config),
      sortHand([...snapshot.hands[3]], snapshot.levelRank, baseState.config),
    ],
    currentSeat: snapshot.currentSeat,
    lastPlay: snapshot.lastPlay ? { ...snapshot.lastPlay, cards: [...snapshot.lastPlay.cards] } : null,
    consecutivePasses: snapshot.consecutivePasses,
    finishOrder: [...snapshot.finishOrder],
    trickPlays: snapshot.trickPlays.map((p) => ({ ...p, cards: [...p.cards] })),
    history: [],
    lastRoundResult: null,
    jieFengNotice: null,
  };
}

function getNextActiveSeat(from: Seat, finishOrder: Seat[]): Seat {
  let seat = getNextSeat(from);
  for (let i = 0; i < 4; i++) {
    if (!finishOrder.includes(seat)) return seat;
    seat = getNextSeat(seat);
  }
  return from;
}

function checkRoundOver(finishOrder: Seat[]): Seat[] | null {
  const teamAFinished = finishOrder.filter((s) => getTeam(s) === 'A').length;
  const teamBFinished = finishOrder.filter((s) => getTeam(s) === 'B').length;

  if (teamAFinished === 2 || teamBFinished === 2) {
    const remaining: Seat[] = ([0, 1, 2, 3] as Seat[]).filter((s) => !finishOrder.includes(s));
    return [...finishOrder, ...remaining];
  }
  return null;
}

export function applyPlayCards(
  state: GameState,
  seat: Seat,
  cards: Card[],
  reason?: string
): GameState {
  if (state.phase !== 'playing') {
    throw new Error(`Cannot play cards in phase ${state.phase}`);
  }
  if (state.currentSeat !== seat) {
    throw new Error(`Not seat ${seat}'s turn (current: ${state.currentSeat})`);
  }

  const hand = state.hands[seat];
  const cardIdSet = new Set(cards.map((c) => c.id));
  if (cardIdSet.size !== cards.length) {
    throw new Error('Duplicate cards in play');
  }
  for (const c of cards) {
    if (!hand.some((h) => h.id === c.id)) {
      throw new Error(`Card ${c.id} not in seat ${seat}'s hand`);
    }
  }

  const targetEval = state.lastPlay?.evaluation ?? null;
  const evaluation = evaluatePlayAgainstTarget(cards, targetEval, state.levelRank, state.config);
  if (!evaluation) {
    throw new Error('Illegal play or does not beat current table hand');
  }

  const snapshotBefore = createSnapshot(state);
  const nextHands: [Card[], Card[], Card[], Card[]] = [
    [...state.hands[0]],
    [...state.hands[1]],
    [...state.hands[2]],
    [...state.hands[3]],
  ];
  nextHands[seat] = nextHands[seat].filter((c) => !cardIdSet.has(c.id));

  const action: PlayAction = {
    seat,
    kind: 'PLAY',
    cards: [...cards],
    evaluation,
  };

  const record: TurnRecord = {
    turnIndex: state.history.length,
    action,
    handBefore: [...hand],
    handCountAfter: nextHands[seat].length,
    wasLeading: state.lastPlay === null,
    targetBefore: targetEval,
    targetOwnerBefore: state.lastPlay?.seat ?? null,
    snapshotBefore,
    reason,
  };

  const nextFinishOrder = [...state.finishOrder];
  if (nextHands[seat].length === 0 && !nextFinishOrder.includes(seat)) {
    nextFinishOrder.push(seat);
  }

  const finalOrder = checkRoundOver(nextFinishOrder);
  if (finalOrder) {
    const { result, nextTeamAAceFails, nextTeamBAceFails } = computeRoundResult({
      finishOrder: finalOrder,
      teamALevel: state.teamALevel,
      teamBLevel: state.teamBLevel,
      teamAAceFails: state.teamAAceFails,
      teamBAceFails: state.teamBAceFails,
      config: state.config,
    });

    return {
      ...state,
      hands: nextHands,
      lastPlay: action,
      trickPlays: [...state.trickPlays, action],
      consecutivePasses: 0,
      finishOrder: finalOrder,
      history: [...state.history, record],
      teamAAceFails: nextTeamAAceFails,
      teamBAceFails: nextTeamBAceFails,
      lastRoundResult: result,
      phase: result.matchWinner ? 'match_over' : 'round_over',
      jieFengNotice: null,
    };
  }

  const nextSeat = getNextActiveSeat(seat, nextFinishOrder);

  return {
    ...state,
    hands: nextHands,
    currentSeat: nextSeat,
    lastPlay: action,
    consecutivePasses: 0,
    trickPlays: [...state.trickPlays, action],
    finishOrder: nextFinishOrder,
    history: [...state.history, record],
    jieFengNotice: null,
  };
}

export function applyPass(state: GameState, seat: Seat, reason?: string): GameState {
  if (state.phase !== 'playing') {
    throw new Error(`Cannot pass in phase ${state.phase}`);
  }
  if (state.currentSeat !== seat) {
    throw new Error(`Not seat ${seat}'s turn (current: ${state.currentSeat})`);
  }
  if (!state.lastPlay) {
    throw new Error('Cannot pass when leading a new trick');
  }

  const snapshotBefore = createSnapshot(state);
  const action: PlayAction = {
    seat,
    kind: 'PASS',
    cards: [],
    evaluation: null,
  };

  const record: TurnRecord = {
    turnIndex: state.history.length,
    action,
    handBefore: [...state.hands[seat]],
    handCountAfter: state.hands[seat].length,
    wasLeading: false,
    targetBefore: state.lastPlay.evaluation,
    targetOwnerBefore: state.lastPlay.seat,
    snapshotBefore,
    reason,
  };

  const activeSeats = ([0, 1, 2, 3] as Seat[]).filter((s) => !state.finishOrder.includes(s));
  const lastOwner = state.lastPlay.seat;
  const lastOwnerFinished = state.finishOrder.includes(lastOwner);

  const nextPasses = state.consecutivePasses + 1;
  // Number of other active players who must pass to end the trick:
  // If lastOwner is still active, activeSeats.length - 1 passes end the trick.
  // If lastOwner already finished, ALL activeSeats.length players must pass -> triggers JieFeng (接风)!
  const passesNeeded = lastOwnerFinished ? activeSeats.length : activeSeats.length - 1;

  if (nextPasses >= passesNeeded) {
    let nextLead: Seat;
    let jieFengNotice: string | null = null;

    if (lastOwnerFinished) {
      const partner = getPartner(lastOwner);
      if (state.config.enableJieFeng && !state.finishOrder.includes(partner)) {
        nextLead = partner;
        jieFengNotice = `接风！${getSeatName(lastOwner)}已走完且无人管牌，牌权直接交给队友 ${getSeatName(partner)}！`;
      } else {
        nextLead = getNextActiveSeat(lastOwner, state.finishOrder);
      }
    } else {
      nextLead = lastOwner;
    }

    return {
      ...state,
      currentSeat: nextLead,
      lastPlay: null,
      consecutivePasses: 0,
      trickPlays: [],
      history: [...state.history, record],
      jieFengNotice,
    };
  }

  const nextSeat = getNextActiveSeat(seat, state.finishOrder);
  return {
    ...state,
    currentSeat: nextSeat,
    consecutivePasses: nextPasses,
    trickPlays: [...state.trickPlays, action],
    history: [...state.history, record],
    jieFengNotice: null,
  };
}
