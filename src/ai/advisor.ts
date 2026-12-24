import {
  AIDifficulty,
  Card,
  GameState,
  HandEvaluation,
  Seat,
  TurnRecord,
  TurnSnapshot,
  getPartner,
  getSeatName,
  getTeam,
} from '../engine/types';
import { findLegalPlays } from '../engine/handEvaluator';
import { applyPass, applyPlayCards, restoreStateFromSnapshot } from '../engine/gameEngine';
import { AIDecision, ObservableAIContext, chooseAIMove } from './aiEngine';
import { decomposeHand } from './handDecomposer';

export interface LiveHintReport {
  legalPlays: HandEvaluation[];
  recommended: AIDecision;
  shouldBeat: boolean;
  bombAdvice: string;
  partnerAdvice: string;
}

export function buildObservableContext(
  state: GameState,
  seat: Seat,
  difficulty: AIDifficulty = 'expert'
): ObservableAIContext {
  return {
    seat,
    ownHand: state.hands[seat],
    handCounts: [
      state.hands[0].length,
      state.hands[1].length,
      state.hands[2].length,
      state.hands[3].length,
    ],
    lastPlay: state.lastPlay,
    history: state.history,
    finishOrder: state.finishOrder,
    levelRank: state.levelRank,
    config: state.config,
    difficulty,
  };
}

/**
 * Generates real-time beginner hints for the player's current turn.
 */
export function getLiveHint(state: GameState, seat: Seat = 0): LiveHintReport {
  const ctx = buildObservableContext(state, seat, 'expert');
  const legalPlays = findLegalPlays(
    state.hands[seat],
    state.lastPlay?.evaluation ?? null,
    state.levelRank,
    state.config
  );
  const recommended = chooseAIMove(ctx);

  const partner = getPartner(seat);
  const partnerCount = state.hands[partner].length;
  const partnerFinished = state.finishOrder.includes(partner);
  const myTeam = getTeam(seat);
  const minOpp = Math.min(
    ...([0, 1, 2, 3] as Seat[])
      .filter((s) => getTeam(s) !== myTeam && !state.finishOrder.includes(s))
      .map((s) => state.hands[s].length)
  );

  const structure = decomposeHand(state.hands[seat], state.levelRank, state.config);
  const hasBombs = structure.bombs.length + structure.straightFlushes.length > 0;

  let bombAdvice = '当前手牌暂无炸弹或同花顺，重点依靠顺畅牌型与队友配合争牌权。';
  if (hasBombs) {
    if (recommended.kind === 'PLAY' && recommended.evaluation && recommended.evaluation.bombTier > 0) {
      bombAdvice = `建议本手果断动用「${recommended.evaluation.label}」夺回牌权或阻击对手！`;
    } else if (minOpp <= 5) {
      bombAdvice = `手握 ${structure.bombs.length + structure.straightFlushes.length} 手炸弹/同花顺，对手仅剩 ${minOpp} 张，随时准备截停！`;
    } else {
      bombAdvice = `手握 ${structure.bombs.length + structure.straightFlushes.length} 手炸弹/同花顺，当前局势尚早，建议继续保留待残局制胜。`;
    }
  }

  let partnerAdvice = '当前为正常对局阶段，注意观察队友接牌偏好与剩余张数。';
  if (partnerFinished) {
    partnerAdvice = '队友已经走完！你只要顺利跑出前二或前三，本局就能拿下丰厚升级！';
  } else if (state.lastPlay?.seat === partner) {
    partnerAdvice =
      partnerCount <= 5
        ? `队友当前领牌且只剩 ${partnerCount} 张，强烈建议过牌让队友顺走！`
        : `目前是队友掌权（剩余 ${partnerCount} 张），除非你能直接清牌，否则优先让路。`;
  } else if (partnerCount <= 3 && !state.lastPlay) {
    partnerAdvice = `队友仅剩 ${partnerCount} 张牌，你领出时可以优先送出小单张/小对子帮队友过关！`;
  } else if (minOpp <= 4) {
    partnerAdvice = `对手最少仅剩 ${minOpp} 张牌，团队进入防守模式：务必顶住对手，不要送小牌！`;
  }

  return {
    legalPlays,
    recommended,
    shouldBeat: recommended.kind === 'PLAY',
    bombAdvice,
    partnerAdvice,
  };
}

/**
 * Explains WHY a specific play was good or suboptimal (powers the "为什么这样出" button).
 */
export function explainTurnDecision(record: TurnRecord, baseState: GameState): string {
  const seat = record.action.seat;
  const restored = restoreStateFromSnapshot(baseState, record.snapshotBefore);
  const expert = chooseAIMove(buildObservableContext(restored, seat, 'expert'));

  if (record.action.kind === 'PASS') {
    if (expert.kind === 'PASS') {
      return `这手过牌很合理。${expert.reason}`;
    }
    return `AI 专家复盘认为此处更推荐打出「${expert.evaluation?.label ?? ''}」：${expert.reason}`;
  }

  const label = record.action.evaluation?.label ?? '出牌';
  const sameChoice =
    expert.kind === 'PLAY' &&
    expert.evaluation?.type === record.action.evaluation?.type &&
    expert.evaluation?.mainPower === record.action.evaluation?.mainPower;

  if (sameChoice) {
    return `精彩选择！「${label}」与高阶策略完全一致：${expert.reason}`;
  }

  const partner = getPartner(seat);
  if (record.targetOwnerBefore === partner && (record.action.evaluation?.bombTier ?? 0) > 0) {
    return `风险提示：你用炸弹「${label}」压了队友的牌！除非自己一手能清完，否则会白白削弱团队火力。专家建议：${expert.kind === 'PASS' ? '过牌让路' : `改出「${expert.evaluation?.label}」`}。`;
  }

  if (expert.kind === 'PASS') {
    return `你选择了「${label}」，但从全局看专家更倾向过牌：${expert.reason}`;
  }

  return `你选择了「${label}」（${record.reason ?? '主动推进手牌'}）。专家的另一种更优思路是「${expert.evaluation?.label}」：${expert.reason}`;
}

export type MistakeCategory =
  | 'partner_clash'
  | 'wasted_bomb'
  | 'missed_block'
  | 'broken_structure'
  | 'suboptimal_choice';

export interface KeyTurnAnalysis {
  turnIndex: number;
  record: TurnRecord;
  category: MistakeCategory;
  severity: 'critical' | 'warning' | 'highlight';
  title: string;
  actualSummary: string;
  recommendedSummary: string;
  explanation: string;
  lessonLink: number; // 1..6
  snapshot: TurnSnapshot;
  recommendedAction: AIDecision;
}

export interface MatchReviewReport {
  winnerTeam: 'A' | 'B';
  outcomeLabel: string;
  finishOrder: Seat[];
  upgradeSummary: string;
  totalHumanTurns: number;
  accuracyScore: number; // 0..100
  mistakeCounts: Record<MistakeCategory, number>;
  partnerCoopSummary: string;
  bombUsageSummary: string;
  keyTurns: KeyTurnAnalysis[];
}

/**
 * Generates a comprehensive post-game review report with the 3 most valuable key turns.
 */
export function generateMatchReview(finalState: GameState): MatchReviewReport {
  const result = finalState.lastRoundResult;
  const winnerTeam = result?.winnerTeam ?? 'A';
  const finishOrder = result?.finishOrder ?? finalState.finishOrder;

  const outcomeLabel =
    result?.outcomeType === 'double_down'
      ? winnerTeam === 'A'
        ? '己方双下大胜（升 3 级）'
        : '遭对手双下（对手升 3 级）'
      : result?.outcomeType === 'single_down'
        ? winnerTeam === 'A'
          ? '己方单下获胜（升 2 级）'
          : '己方惜败单下（对手升 2 级）'
        : winnerTeam === 'A'
          ? '己方平局险胜（升 1 级）'
          : '己方平局小负（对手升 1 级）';

  const upgradeSummary = result
    ? `己方：打${result.teamALevelBefore} → 打${result.teamALevelAfter} ｜ 对手：打${result.teamBLevelBefore} → 打${result.teamBLevelAfter}${result.aceFailedNote ? `（${result.aceFailedNote}）` : ''}`
    : '单局练习已完成';

  const humanTurns = finalState.history.filter((r) => r.action.seat === 0);
  const mistakeCounts: Record<MistakeCategory, number> = {
    partner_clash: 0,
    wasted_bomb: 0,
    missed_block: 0,
    broken_structure: 0,
    suboptimal_choice: 0,
  };

  const candidates: (KeyTurnAnalysis & { priority: number })[] = [];
  let goodDecisions = 0;
  let bombsPlayed = 0;
  let badBombs = 0;
  let partnerClashes = 0;

  for (const rec of humanTurns) {
    const restored = restoreStateFromSnapshot(finalState, rec.snapshotBefore);
    const expert = chooseAIMove(buildObservableContext(restored, 0, 'expert'));
    const actual = rec.action;
    const structureBefore = decomposeHand(rec.handBefore, finalState.levelRank, finalState.config);

    const minOppBefore = Math.min(
      rec.snapshotBefore.hands[1].length || 27,
      rec.snapshotBefore.hands[3].length || 27
    );

    if (actual.kind === 'PLAY' && (actual.evaluation?.bombTier ?? 0) > 0) {
      bombsPlayed++;
    }

    const isSameAsExpert =
      (actual.kind === 'PASS' && expert.kind === 'PASS') ||
      (actual.kind === 'PLAY' &&
        expert.kind === 'PLAY' &&
        actual.evaluation?.type === expert.evaluation?.type &&
        actual.evaluation?.mainPower === expert.evaluation?.mainPower);

    if (isSameAsExpert) {
      goodDecisions++;
      // Still keep high-impact pivotal turns as fallback highlights if few mistakes
      if (actual.kind === 'PLAY' && (actual.evaluation?.bombTier ?? 0) > 0) {
        candidates.push({
          turnIndex: rec.turnIndex,
          record: rec,
          category: 'suboptimal_choice',
          severity: 'highlight',
          title: `第 ${rec.turnIndex + 1} 手 · 关键炸弹时机`,
          actualSummary: `你打出了「${actual.evaluation?.label}」`,
          recommendedSummary: `与专家策略一致：${expert.evaluation?.label}`,
          explanation: `这是一手决定牌权的精彩出牌：${expert.reason} 你也可以尝试改出其他牌，验证如果不炸局势会如何变化。`,
          lessonLink: 4,
          snapshot: rec.snapshotBefore,
          recommendedAction: expert,
          priority: 15,
        });
      }
      continue;
    }

    // Classify mistake!
    const partnerOwned = rec.targetOwnerBefore === 2;
    const actualSummary =
      actual.kind === 'PASS' ? '你选择了「过牌」' : `你打出了「${actual.evaluation?.label}」`;
    const recommendedSummary =
      expert.kind === 'PASS'
        ? '推荐「过牌让路 / 保留牌力」'
        : `推荐打出「${expert.evaluation?.label}」`;

    if (partnerOwned && actual.kind === 'PLAY' && expert.kind === 'PASS' && rec.handCountAfter > 0) {
      partnerClashes++;
      mistakeCounts.partner_clash++;
      candidates.push({
        turnIndex: rec.turnIndex,
        record: rec,
        category: 'partner_clash',
        severity: 'critical',
        title: `第 ${rec.turnIndex + 1} 手 · 误压队友牌权`,
        actualSummary,
        recommendedSummary,
        explanation: `当时队友北家已经掌权，你强行用「${actual.evaluation?.label}」接牌打断了队友节奏。掼蛋是 2v2 团队博弈，队友占优时应果断过牌让路。`,
        lessonLink: 1,
        snapshot: rec.snapshotBefore,
        recommendedAction: expert,
        priority: 95,
      });
    } else if (
      actual.kind === 'PLAY' &&
      (actual.evaluation?.bombTier ?? 0) > 0 &&
      (expert.kind === 'PASS' || (expert.evaluation?.bombTier ?? 0) === 0)
    ) {
      badBombs++;
      mistakeCounts.wasted_bomb++;
      candidates.push({
        turnIndex: rec.turnIndex,
        record: rec,
        category: 'wasted_bomb',
        severity: 'critical',
        title: `第 ${rec.turnIndex + 1} 手 · 炸弹使用偏早`,
        actualSummary,
        recommendedSummary,
        explanation: `这手过早消耗了宝贵的「${actual.evaluation?.label}」。${expert.reason} 留到对手只剩几张牌或自己准备冲刺时再炸，收益高得多。`,
        lessonLink: 4,
        snapshot: rec.snapshotBefore,
        recommendedAction: expert,
        priority: 90,
      });
    } else if (actual.kind === 'PASS' && expert.kind === 'PLAY' && !partnerOwned && minOppBefore <= 7) {
      mistakeCounts.missed_block++;
      candidates.push({
        turnIndex: rec.turnIndex,
        record: rec,
        category: 'missed_block',
        severity: 'critical',
        title: `第 ${rec.turnIndex + 1} 手 · 错过关键截停机会`,
        actualSummary,
        recommendedSummary,
        explanation: `当时对手最少仅剩 ${minOppBefore} 张牌，你选择过牌放对手顺走。${expert.reason}`,
        lessonLink: 4,
        snapshot: rec.snapshotBefore,
        recommendedAction: expert,
        priority: 88,
      });
    } else if (
      actual.kind === 'PLAY' &&
      (actual.evaluation?.bombTier ?? 0) === 0 &&
      actual.cards.some((c) => structureBefore.bombCardIds.has(c.id))
    ) {
      mistakeCounts.broken_structure++;
      candidates.push({
        turnIndex: rec.turnIndex,
        record: rec,
        category: 'broken_structure',
        severity: 'warning',
        title: `第 ${rec.turnIndex + 1} 手 · 拆坏炸弹/同花顺结构`,
        actualSummary,
        recommendedSummary,
        explanation: `打出「${actual.evaluation?.label}」拆分了原本成型的炸弹或同花顺，导致后续缺少控牌武器。${expert.reason}`,
        lessonLink: 3,
        snapshot: rec.snapshotBefore,
        recommendedAction: expert,
        priority: 82,
      });
    } else {
      mistakeCounts.suboptimal_choice++;
      candidates.push({
        turnIndex: rec.turnIndex,
        record: rec,
        category: 'suboptimal_choice',
        severity: 'warning',
        title: `第 ${rec.turnIndex + 1} 手 · 有更优出牌路线`,
        actualSummary,
        recommendedSummary,
        explanation: `${expert.reason}`,
        lessonLink: rec.wasLeading ? 3 : 4,
        snapshot: rec.snapshotBefore,
        recommendedAction: expert,
        priority: 60 + (rec.wasLeading ? 8 : 0),
      });
    }
  }

  candidates.sort((a, b) => b.priority - a.priority);
  const keyTurns: KeyTurnAnalysis[] = candidates.slice(0, 3);

  // Guarantee up to 3 replayable turns if game had at least 3 human turns
  if (keyTurns.length < 3) {
    const used = new Set(keyTurns.map((k) => k.turnIndex));
    for (const rec of humanTurns) {
      if (used.has(rec.turnIndex)) continue;
      const restored = restoreStateFromSnapshot(finalState, rec.snapshotBefore);
      const expert = chooseAIMove(buildObservableContext(restored, 0, 'expert'));
      keyTurns.push({
        turnIndex: rec.turnIndex,
        record: rec,
        category: 'suboptimal_choice',
        severity: 'highlight',
        title: `第 ${rec.turnIndex + 1} 手 · 关键决策点`,
        actualSummary:
          rec.action.kind === 'PASS'
            ? '你选择了「过牌」'
            : `你打出了「${rec.action.evaluation?.label}」`,
        recommendedSummary:
          expert.kind === 'PASS' ? '专家同样建议过牌' : `专家推荐「${expert.evaluation?.label}」`,
        explanation: expert.reason,
        lessonLink: 4,
        snapshot: rec.snapshotBefore,
        recommendedAction: expert,
      });
      used.add(rec.turnIndex);
      if (keyTurns.length >= 3) break;
    }
  }

  const totalHumanTurns = humanTurns.length;
  const accuracyScore =
    totalHumanTurns === 0
      ? 100
      : Math.max(25, Math.min(100, Math.round((goodDecisions / totalHumanTurns) * 100)));

  const partnerCoopSummary =
    partnerClashes === 0
      ? '队友配合意识很好！整局没有误压队友掌权的关键回合。'
      : `本局出现 ${partnerClashes} 次压制队友牌权的情况，记住：队友领大牌或残局冲刺时要果断让路。`;

  const bombUsageSummary =
    bombsPlayed === 0
      ? '本局未打出炸弹（可能手牌无炸或保留到了终局）。'
      : badBombs === 0
        ? `本局打出 ${bombsPlayed} 次炸弹/同花顺，时机拿捏合理。`
        : `本局打出 ${bombsPlayed} 次炸弹，其中 ${badBombs} 次出手偏早，可留到阻击残局对手或自己冲关时再亮剑。`;

  return {
    winnerTeam,
    outcomeLabel,
    finishOrder,
    upgradeSummary,
    totalHumanTurns,
    accuracyScore,
    mistakeCounts,
    partnerCoopSummary,
    bombUsageSummary,
    keyTurns,
  };
}

export interface BranchSimulationComparison {
  branchFinalState: GameState;
  branchActionsCount: number;
  branchFirstThreeMoves: { seat: Seat; seatName: string; summary: string }[];
  originalOutcome: string;
  branchOutcome: string;
  improved: boolean;
  summary: string;
}

/**
 * What-If Snapshot Branch Simulator:
 * Rewinds to exact historical TurnSnapshot, applies player's chosen alternative play/pass,
 * then runs the genuine AI engine until round end and compares original vs new outcome!
 */
export function runWhatIfBranchSimulation(
  originalFinalState: GameState,
  snapshot: TurnSnapshot,
  alternative: { kind: 'PLAY'; cards: Card[] } | { kind: 'PASS' }
): BranchSimulationComparison {
  let simState = restoreStateFromSnapshot(originalFinalState, snapshot);

  if (alternative.kind === 'PASS') {
    simState = applyPass(simState, 0, '复盘推演：改选过牌');
  } else {
    simState = applyPlayCards(simState, 0, alternative.cards, '复盘推演：尝试替代出牌');
  }

  // Continue playing out the branch with the genuine AI engine (human seat driven by expert AI after the changed move)
  let safetyCounter = 0;
  while (simState.phase === 'playing' && safetyCounter < 400) {
    const seat = simState.currentSeat;
    const diff: AIDifficulty = seat === 0 ? 'expert' : originalFinalState.difficulty;
    const decision = chooseAIMove(buildObservableContext(simState, seat, diff));
    if (decision.kind === 'PASS') {
      simState = applyPass(simState, seat, decision.reason);
    } else {
      simState = applyPlayCards(simState, seat, decision.cards, decision.reason);
    }
    safetyCounter++;
  }

  const formatOutcome = (st: GameState) => {
    const r = st.lastRoundResult;
    if (!r) return '未分胜负';
    const teamText = r.winnerTeam === 'A' ? '己方胜' : '对手胜';
    const typeText =
      r.outcomeType === 'double_down'
        ? '双下(+3级)'
        : r.outcomeType === 'single_down'
          ? '单下(+2级)'
          : '平局(+1级)';
    const myRank = r.finishOrder.indexOf(0) + 1;
    return `${teamText} · ${typeText}（你获第${myRank}名）`;
  };

  const scoreOutcome = (st: GameState) => {
    const r = st.lastRoundResult;
    if (!r) return 0;
    const base = r.outcomeType === 'double_down' ? 3 : r.outcomeType === 'single_down' ? 2 : 1;
    return r.winnerTeam === 'A' ? base : -base;
  };

  const origScore = scoreOutcome(originalFinalState);
  const branchScore = scoreOutcome(simState);
  const improved = branchScore > origScore;

  const branchFirstThreeMoves = simState.history.slice(0, 5).map((rec) => ({
    seat: rec.action.seat,
    seatName: getSeatName(rec.action.seat),
    summary:
      rec.action.kind === 'PASS' ? '过牌' : `打出 ${rec.action.evaluation?.label ?? ''}`,
  }));

  const summary =
    branchScore > origScore
      ? '改出这一手明显改善了整局结果！新的出牌路线为你和队友争取到了关键牌权与更高升级。'
      : branchScore === origScore
        ? '两种选择最终胜负结果相同，但你可以观察后续 5 步的牌权流转差异，体会节奏控制。'
        : '推演显示原打法在这手反而更稳健——改出这手后对手抓住了反击机会。这也是复盘最有价值的验证！';

  return {
    branchFinalState: simState,
    branchActionsCount: simState.history.length,
    branchFirstThreeMoves,
    originalOutcome: formatOutcome(originalFinalState),
    branchOutcome: formatOutcome(simState),
    improved,
    summary,
  };
}
