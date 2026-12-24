import {
  AIDifficulty,
  Card,
  HandEvaluation,
  LevelRank,
  PlayAction,
  RuleConfig,
  Seat,
  TurnRecord,
  getPartner,
  getTeam,
} from '../engine/types';
import { formatRank, isWildcard } from '../engine/deck';
import { findLegalPlays } from '../engine/handEvaluator';
import { decomposeHand, scoreHandQuality } from './handDecomposer';

/**
 * Observable-only AI context — strictly NO access to other players' hidden cards!
 */
export interface ObservableAIContext {
  seat: Seat;
  ownHand: Card[];
  handCounts: [number, number, number, number];
  lastPlay: PlayAction | null;
  history: TurnRecord[];
  finishOrder: Seat[];
  levelRank: LevelRank;
  config: RuleConfig;
  difficulty: AIDifficulty;
}

export interface AIDecision {
  kind: 'PLAY' | 'PASS';
  cards: Card[];
  evaluation: HandEvaluation | null;
  reason: string;
  score: number;
}

interface CardCountIntel {
  remainingBigJokersOutside: number;
  remainingSmallJokersOutside: number;
  remainingLevelCardsOutside: number;
}

/**
 * Computes observable card-counting intel from public played history + own hand only.
 */
function countRemainingHighCards(ctx: ObservableAIContext): CardCountIntel {
  let seenBig = ctx.ownHand.filter((c) => c.rank === 16).length;
  let seenSmall = ctx.ownHand.filter((c) => c.rank === 15).length;
  let seenLevel = ctx.ownHand.filter((c) => c.rank === ctx.levelRank).length;

  for (const rec of ctx.history) {
    if (rec.action.kind !== 'PLAY') continue;
    for (const c of rec.action.cards) {
      if (c.rank === 16) seenBig++;
      else if (c.rank === 15) seenSmall++;
      else if (c.rank === ctx.levelRank) seenLevel++;
    }
  }

  return {
    remainingBigJokersOutside: Math.max(0, 2 - seenBig),
    remainingSmallJokersOutside: Math.max(0, 2 - seenSmall),
    remainingLevelCardsOutside: Math.max(0, 8 - seenLevel),
  };
}

function getPartnerAndOpponentInfo(ctx: ObservableAIContext) {
  const partner = getPartner(ctx.seat);
  const myTeam = getTeam(ctx.seat);
  const partnerFinished = ctx.finishOrder.includes(partner);
  const partnerCount = partnerFinished ? 0 : ctx.handCounts[partner];

  const opponents = ([0, 1, 2, 3] as Seat[]).filter(
    (s) => getTeam(s) !== myTeam && !ctx.finishOrder.includes(s)
  );
  const minOpponentCount =
    opponents.length > 0 ? Math.min(...opponents.map((s) => ctx.handCounts[s])) : 27;

  return { partner, partnerFinished, partnerCount, opponents, minOpponentCount };
}

/**
 * Evaluates a candidate play with multi-factor Guandan strategy.
 * Respects partner cooperation, bomb retention, hand structure, and difficulty skill depth.
 */
function scoreCandidatePlay(
  play: HandEvaluation,
  ctx: ObservableAIContext,
  baseQuality: number,
  baseStructure: ReturnType<typeof decomposeHand>,
  intel: CardCountIntel
): { score: number; reason: string } {
  const { partner, partnerFinished, partnerCount, minOpponentCount } =
    getPartnerAndOpponentInfo(ctx);
  const isLeading = ctx.lastPlay === null;
  const targetOwner = ctx.lastPlay?.seat ?? null;
  const partnerLeadsTrick = targetOwner === partner;
  const opponentUrgent = minOpponentCount <= 5;
  const opponentCritical = minOpponentCount <= 2;
  const partnerUrgent = !partnerFinished && partnerCount <= 4;

  const playIds = new Set(play.cards.map((c) => c.id));
  const remHand = ctx.ownHand.filter((c) => !playIds.has(c.id));

  // Immediate win is ALWAYS top priority!
  if (remHand.length === 0) {
    return {
      score: 100000,
      reason: `打出「${play.label}」直接清完手牌走人！`,
    };
  }

  const diff = ctx.difficulty;
  const remQuality = scoreHandQuality(remHand, ctx.levelRank, ctx.config);
  const qualityDelta = remQuality - baseQuality;

  // Did this non-bomb play break one of our bombs or straight flushes?
  let brokeBombPenalty = 0;
  if (play.bombTier === 0) {
    const brokenBombCards = play.cards.filter((c) => baseStructure.bombCardIds.has(c.id)).length;
    if (brokenBombCards > 0) {
      brokeBombPenalty = brokenBombCards * (diff === 'beginner' ? 5 : 42);
    }
  }

  // Did we burn a wildcard cheaply on a tiny non-bomb hand?
  const wildsInPlay = play.cards.filter((c) =>
    isWildcard(c, ctx.levelRank, ctx.config)
  ).length;
  let wildWastePenalty = 0;
  if (wildsInPlay > 0 && play.bombTier === 0 && remHand.length > 6 && !opponentUrgent) {
    wildWastePenalty = wildsInPlay * (diff === 'beginner' ? 4 : 34);
  }

  let score = 0;
  let reason = '';

  if (isLeading) {
    // --- LEADING A NEW TRICK ---
    if (diff === 'beginner') {
      // Beginner prefers simple small hands (single/pair/triple)
      const simpleBonus =
        play.type === 'SINGLE' || play.type === 'PAIR' || play.type === 'TRIPLE' ? 20 : 0;
      const bombPenalty = play.bombTier > 0 ? -90 : 0;
      score = simpleBonus + bombPenalty - play.mainPower * 2 + play.count * 3;
      reason = `主动领出「${play.label}」，先走小牌。`;
    } else {
      // Intermediate / Advanced / Expert leading logic
      // 1. Prefer multi-card structural hands (plates, tubes, straights, full houses) that shed cards cleanly
      const shedBonus = play.count * 10;
      const comboTypeBonus: Record<string, number> = {
        PLATE: 28,
        TUBE: 24,
        STRAIGHT: 22,
        FULL_HOUSE: 20,
        TRIPLE: 12,
        PAIR: 10,
        SINGLE: 4,
        BOMB: -85,
        STRAIGHT_FLUSH: -95,
        JOKER_BOMB: -130,
      };
      score = (comboTypeBonus[play.type] ?? 0) + shedBonus + qualityDelta * 0.9 - brokeBombPenalty - wildWastePenalty;

      // Prefer leading lower cards first so big cards stay for control
      if (play.bombTier === 0) {
        score -= play.mainPower * 2.2;
      }

      // Partner cooperation (Advanced & Expert): if partner has very few cards (1 or 2), feed them!
      if ((diff === 'advanced' || diff === 'expert') && partnerUrgent) {
        if (partnerCount === 1 && play.type === 'SINGLE' && play.mainPower <= 10) {
          score += 55;
          reason = `队友仅剩 1 张牌，主动送出小单张「${play.label}」掩护队友顺走！`;
        } else if (partnerCount === 2 && play.type === 'PAIR' && play.mainPower <= 10) {
          score += 52;
          reason = `队友仅剩 2 张牌，主动送出小对子「${play.label}」协助队友收尾！`;
        } else if (partnerCount <= 4 && play.mainPower <= 9 && play.bombTier === 0) {
          score += 22;
          reason = `队友手牌不多，领出温和牌型「${play.label}」方便队友接牌。`;
        }
      }

      // If opponent is about to finish with 1 card, AVOID leading weak singles!
      if ((diff === 'advanced' || diff === 'expert') && minOpponentCount === 1) {
        if (play.type === 'SINGLE' && play.mainPower < 14) {
          score -= 75;
        } else if (play.count >= 2 && play.bombTier === 0) {
          score += 35;
          reason = `对手仅剩 1 张牌，改领多张牌型「${play.label}」防止对手偷跑！`;
        }
      }

      // Endgame bomb lead: if after throwing bomb we have <= 1 turn left, fire bomb to lock win!
      if (play.bombTier > 0 && remHand.length <= 5) {
        const remStruct = decomposeHand(remHand, ctx.levelRank, ctx.config);
        if (remStruct.estimatedTurns <= 1) {
          score += 180;
          reason = `残局亮出「${play.label}」夺回牌权，下一手即可稳稳清牌！`;
        }
      }

      if (!reason) {
        if (play.count >= 5 && play.bombTier === 0) {
          reason = `领出「${play.label}」高效消牌，优化手牌结构并减少零散单张。`;
        } else if (play.bombTier > 0) {
          reason = `主动祭出「${play.label}」强抢牌权掌控节奏。`;
        } else {
          reason = `领出「${play.label}」，保留大牌与炸弹待关键回合发力。`;
        }
      }
    }
  } else {
    // --- RESPONDING TO TABLE PLAY ---
    const target = ctx.lastPlay!.evaluation!;

    // Case 1: Partner currently owns the trick!
    if (partnerLeadsTrick) {
      if (diff === 'beginner') {
        // Beginner occasionally overplays partner if they have an easy cheap beat
        score = play.bombTier > 0 ? -150 : -18 - play.mainPower;
        reason = `尝试用「${play.label}」顺手接牌。`;
      } else {
        // Smart AI strongly respects partner's control!
        const partnerControlStrong =
          target.bombTier > 0 ||
          target.mainPower >= 13 ||
          partnerCount <= 5 ||
          partnerFinished;

        if (partnerControlStrong) {
          score = -220 - (play.bombTier > 0 ? 150 : 0);
          reason = `队友已掌控高牌力，正常不应压队友。`;
        } else if (remHand.length <= 3 && play.bombTier === 0) {
          // I am about to win myself -> ok to take over and finish!
          score = 45 - play.mainPower;
          reason = `自身已接近清牌，用「${play.label}」接力冲刺头游！`;
        } else if (play.bombTier === 0 && play.mainPower <= 11 && target.mainPower <= 7 && remHand.length < partnerCount) {
          // Mild顺牌 over partner's very small card when I am the main runner
          score = 12 + qualityDelta * 0.6 - brokeBombPenalty - wildWastePenalty;
          reason = `队友出小牌试探，顺势用「${play.label}」接力提速，不浪费大牌。`;
        } else {
          score = -95 - play.mainPower * 2 - (play.bombTier > 0 ? 160 : 0);
          reason = `队友当前领牌，优先让路配合队友。`;
        }
      }
    } else {
      // Case 2: Opponent owns the trick!
      score = 25 + qualityDelta * 0.85 - brokeBombPenalty - wildWastePenalty;

      if (play.bombTier === 0) {
        // Prefer minimal winning beat unless opponent is urgent
        const overpay = play.mainPower - target.mainPower;
        score -= overpay * (opponentUrgent ? 0.5 : 2.0);

        // Expert card-counting bonus: if playing a top card that no one outside can beat!
        if (diff === 'expert') {
          const isUnbeatableSingle =
            play.type === 'SINGLE' &&
            ((play.mainPower === 17) ||
              (play.mainPower === 16 && intel.remainingBigJokersOutside === 0) ||
              (play.mainPower === 15 &&
                intel.remainingBigJokersOutside === 0 &&
                intel.remainingSmallJokersOutside === 0));
          if (isUnbeatableSingle && remHand.length <= 8) {
            score += 24;
            reason = `记牌判断外场已无更大单张，用「${play.label}」稳拿牌权！`;
          }
        }

        if (opponentUrgent) {
          score += opponentCritical ? 65 : 35;
          if (!reason) {
            reason = `对手仅剩 ${minOpponentCount} 张牌，果断用「${play.label}」顶牌截断对手！`;
          }
        } else if (!reason) {
          reason = `用「${play.label}」稳健压制对手，顺带优化手牌结构。`;
        }
      } else {
        // Playing a BOMB or STRAIGHT FLUSH against opponent
        const bombCost = play.bombTier * 12;
        const targetDangerous =
          opponentUrgent ||
          target.bombTier > 0 ||
          target.count >= 5 ||
          target.mainPower >= 15;

        if (diff === 'beginner') {
          score = opponentUrgent ? 45 - bombCost * 0.4 : -25 - bombCost * 0.5;
          reason = `亮出「${play.label}」直接炸掉对手！`;
        } else if (opponentCritical || (opponentUrgent && targetDangerous)) {
          score = 85 - bombCost * 0.45 + (remHand.length <= 6 ? 40 : 0);
          reason = `对手已濒临走牌（仅剩 ${minOpponentCount} 张），必须果断祭出「${play.label}」强行截停！`;
        } else if (remHand.length <= 6 && decomposeHand(remHand, ctx.levelRank, ctx.config).estimatedTurns <= 2) {
          score = 70 - bombCost * 0.5;
          reason = `己方进入冲刺阶段，打出「${play.label}」抢回牌权一举冲关！`;
        } else if (target.bombTier > 0 && play.bombTier <= target.bombTier + 1.5 && ctx.ownHand.length <= 14) {
          score = 22 - bombCost * 0.35;
          reason = `反炸对手「${target.label}」，不让对手白白拿走牌权！`;
        } else {
          // Early/mid game against harmless normal play: strongly retain bombs!
          score = -65 - bombCost;
          reason = `当前局势未到危急时刻，过早消耗「${play.label}」不划算。`;
        }
      }
    }
  }

  return { score, reason };
}

/**
 * Main AI decision entry point (100% observable info, zero cheating).
 */
export function chooseAIMove(ctx: ObservableAIContext): AIDecision {
  const target = ctx.lastPlay?.evaluation ?? null;
  const legalPlays = findLegalPlays(ctx.ownHand, target, ctx.levelRank, ctx.config);

  if (legalPlays.length === 0) {
    const targetDesc = target ? `对手的「${target.label}」` : '当前牌面';
    return {
      kind: 'PASS',
      cards: [],
      evaluation: null,
      reason: `手牌中没有可压过${targetDesc}的合法组合，只能过牌。`,
      score: 0,
    };
  }

  const baseStructure = decomposeHand(ctx.ownHand, ctx.levelRank, ctx.config);
  const baseQuality = scoreHandQuality(ctx.ownHand, ctx.levelRank, ctx.config);
  const intel = countRemainingHighCards(ctx);

  const scored = legalPlays.map((play) => {
    const res = scoreCandidatePlay(play, ctx, baseQuality, baseStructure, intel);
    return { play, ...res };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];

  // If leading, MUST play (cannot pass)
  if (!ctx.lastPlay) {
    // Beginner introduces slight variance among top 3 simple leads so games feel natural
    if (ctx.difficulty === 'beginner' && scored.length >= 2 && best.score < 50000) {
      const pick = scored[0];
      return {
        kind: 'PLAY',
        cards: pick.play.cards,
        evaluation: pick.play,
        reason: pick.reason,
        score: pick.score,
      };
    }
    return {
      kind: 'PLAY',
      cards: best.play.cards,
      evaluation: best.play,
      reason: best.reason,
      score: best.score,
    };
  }

  // Responding: compute PASS threshold based on who leads and urgency
  const { partner, partnerCount, minOpponentCount } = getPartnerAndOpponentInfo(ctx);
  const partnerLeads = ctx.lastPlay.seat === partner;

  let passScore = 0;
  let passReason = '保留牌力与手牌结构，选择过牌等待更好时机。';

  if (partnerLeads) {
    passScore = ctx.difficulty === 'beginner' ? -5 : 15;
    passReason =
      partnerCount <= 5
        ? `队友北/南家仅剩 ${partnerCount} 张且正在领牌，果断让路护送队友走牌！`
        : '队友目前掌控牌权，选择过牌不抢队友节奏。';
  } else if (minOpponentCount <= 3) {
    passScore = -35;
    passReason = '对手张数告急但现有压制成本过高，被迫暂避锋芒。';
  } else {
    passScore = ctx.difficulty === 'beginner' ? -15 : 4;
    passReason = `对手打出「${target?.label ?? ''}」，强压会拆牌或浪费大牌，选择先过牌蓄力。`;
  }

  if (best.score < passScore) {
    return {
      kind: 'PASS',
      cards: [],
      evaluation: null,
      reason: passReason,
      score: passScore,
    };
  }

  return {
    kind: 'PLAY',
    cards: best.play.cards,
    evaluation: best.play,
    reason: best.reason,
    score: best.score,
  };
}

export function describeDifficulty(diff: AIDifficulty): { name: string; desc: string } {
  switch (diff) {
    case 'beginner':
      return { name: '入门级', desc: '优先出简单牌型，节奏舒缓，适合零基础熟悉规则。' };
    case 'normal':
      return { name: '普通级', desc: '能识别全部牌型并正常接牌，有基础队友意识。' };
    case 'intermediate':
      return { name: '进阶级', desc: '注重手牌结构优化，会保留炸弹与逢人配，减少拆牌。' };
    case 'advanced':
      return { name: '高级', desc: '懂得给队友让路送牌、紧急顶牌压制对手，具备基础记牌。' };
    case 'expert':
      return { name: '专家级', desc: '综合残局手数、外场大牌记牌与团队博弈，策略最全面。' };
  }
}

export function formatLevelBadge(level: LevelRank): string {
  return `打 ${formatRank(level)}`;
}
