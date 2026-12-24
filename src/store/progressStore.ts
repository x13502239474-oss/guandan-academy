import { DEFAULT_RULE_CONFIG, GameState, RuleConfig } from '../engine/types';
import { MatchReviewReport, MistakeCategory } from '../ai/advisor';

export type DrillCategory = 'recognize' | 'compose' | 'beat' | 'wildcard' | 'strategy';

export interface DrillStat {
  right: number;
  total: number;
}

export interface SavedMatchRecord {
  id: string;
  playedAt: string;
  mode: GameState['mode'];
  difficulty: GameState['difficulty'];
  levelRank: GameState['levelRank'];
  winnerTeam: 'A' | 'B';
  outcomeLabel: string;
  accuracyScore: number;
  finalState: GameState;
  review: MatchReviewReport;
}

export interface LearningProfile {
  completedLessons: number[];
  completedStrategies: number[];
  drillStats: Record<DrillCategory, DrillStat>;
  aiStats: {
    played: number;
    wins: number;
    doubleDowns: number;
    accuracySum: number;
  };
  mistakes: Record<string, number>;
  lastActiveAt: string;
}

const PROFILE_KEY = 'guandan_academy_profile_v1';
const MATCHES_KEY = 'guandan_academy_matches_v1';
const CONFIG_KEY = 'guandan_academy_rule_config_v1';

export function createDefaultProfile(): LearningProfile {
  return {
    completedLessons: [],
    completedStrategies: [],
    drillStats: {
      recognize: { right: 0, total: 0 },
      compose: { right: 0, total: 0 },
      beat: { right: 0, total: 0 },
      wildcard: { right: 0, total: 0 },
      strategy: { right: 0, total: 0 },
    },
    aiStats: {
      played: 0,
      wins: 0,
      doubleDowns: 0,
      accuracySum: 0,
    },
    mistakes: {},
    lastActiveAt: new Date().toISOString(),
  };
}

export function loadProfile(): LearningProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<LearningProfile>;
    const def = createDefaultProfile();
    return {
      ...def,
      ...parsed,
      drillStats: { ...def.drillStats, ...(parsed.drillStats ?? {}) },
      aiStats: { ...def.aiStats, ...(parsed.aiStats ?? {}) },
      mistakes: parsed.mistakes ?? {},
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: LearningProfile): void {
  try {
    localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({ ...profile, lastActiveAt: new Date().toISOString() })
    );
  } catch {
    // ignore quota errors gracefully
  }
}

export function markLessonCompleted(lessonId: number): LearningProfile {
  const profile = loadProfile();
  if (!profile.completedLessons.includes(lessonId)) {
    profile.completedLessons = [...profile.completedLessons, lessonId].sort((a, b) => a - b);
    saveProfile(profile);
  }
  return profile;
}

export function markStrategyCompleted(strategyId: number): LearningProfile {
  const profile = loadProfile();
  if (!profile.completedStrategies.includes(strategyId)) {
    profile.completedStrategies = [...profile.completedStrategies, strategyId].sort(
      (a, b) => a - b
    );
    saveProfile(profile);
  }
  return profile;
}

export function recordDrillAttempt(
  category: DrillCategory,
  isCorrect: boolean,
  mistakeTag?: string
): LearningProfile {
  const profile = loadProfile();
  profile.drillStats[category].total += 1;
  if (isCorrect) {
    profile.drillStats[category].right += 1;
  } else if (mistakeTag) {
    profile.mistakes[mistakeTag] = (profile.mistakes[mistakeTag] ?? 0) + 1;
  }
  saveProfile(profile);
  return profile;
}

export function loadRuleConfig(): RuleConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_RULE_CONFIG;
    return { ...DEFAULT_RULE_CONFIG, ...(JSON.parse(raw) as Partial<RuleConfig>) };
  } catch {
    return DEFAULT_RULE_CONFIG;
  }
}

export function saveRuleConfig(config: RuleConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadSavedMatches(): SavedMatchRecord[] {
  try {
    const raw = localStorage.getItem(MATCHES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as SavedMatchRecord[];
  } catch {
    return [];
  }
}

const MISTAKE_LABELS: Record<MistakeCategory, string> = {
  partner_clash: '误压队友牌权',
  wasted_bomb: '炸弹出手偏早',
  missed_block: '残局漏顶对手',
  broken_structure: '拆坏炸弹/同花顺',
  suboptimal_choice: '出牌效率待提升',
};

export function saveCompletedMatch(
  finalState: GameState,
  review: MatchReviewReport
): { profile: LearningProfile; match: SavedMatchRecord } {
  const profile = loadProfile();
  profile.aiStats.played += 1;
  if (review.winnerTeam === 'A') profile.aiStats.wins += 1;
  if (finalState.lastRoundResult?.outcomeType === 'double_down' && review.winnerTeam === 'A') {
    profile.aiStats.doubleDowns += 1;
  }
  profile.aiStats.accuracySum += review.accuracyScore;

  for (const [cat, count] of Object.entries(review.mistakeCounts) as [MistakeCategory, number][]) {
    if (count > 0) {
      const label = MISTAKE_LABELS[cat];
      profile.mistakes[label] = (profile.mistakes[label] ?? 0) + count;
    }
  }
  saveProfile(profile);

  const record: SavedMatchRecord = {
    id: finalState.id,
    playedAt: new Date().toISOString(),
    mode: finalState.mode,
    difficulty: finalState.difficulty,
    levelRank: finalState.levelRank,
    winnerTeam: review.winnerTeam,
    outcomeLabel: review.outcomeLabel,
    accuracyScore: review.accuracyScore,
    finalState,
    review,
  };

  try {
    const existing = loadSavedMatches().filter((m) => m.id !== record.id);
    // Keep up to 8 full matches (with turn snapshots for What-If replay) within LocalStorage quota
    const next = [record, ...existing].slice(0, 8);
    localStorage.setItem(MATCHES_KEY, JSON.stringify(next));
  } catch {
    // If quota tight, store at least latest 3 matches
    try {
      const existing = loadSavedMatches().filter((m) => m.id !== record.id);
      localStorage.setItem(MATCHES_KEY, JSON.stringify([record, ...existing].slice(0, 3)));
    } catch {
      // ignore
    }
  }

  return { profile, match: record };
}

export function getAccuracy(stat: DrillStat): number {
  if (stat.total === 0) return 0;
  return Math.round((stat.right / stat.total) * 100);
}

export function getLearningLevel(profile: LearningProfile): {
  title: string;
  tier: number;
  nextGoal: string;
} {
  const lessons = profile.completedLessons.length;
  const totalDrills = Object.values(profile.drillStats).reduce((a, s) => a + s.total, 0);
  const wins = profile.aiStats.wins;
  const strats = profile.completedStrategies.length;

  if (lessons >= 6 && strats >= 8 && wins >= 5) {
    return {
      title: '掼蛋学院大师',
      tier: 6,
      nextGoal: '继续挑战专家级 AI，并打通从打 2 到过 A 的完整升级赛！',
    };
  }
  if (lessons >= 6 && strats >= 4 && wins >= 2) {
    return {
      title: '配合与策略高手',
      tier: 5,
      nextGoal: '完成剩余策略课程，并在高阶 AI 对局中打磨复盘决策。',
    };
  }
  if (lessons >= 5 && totalDrills >= 15) {
    return {
      title: '逢人配熟手',
      tier: 4,
      nextGoal: '进入 AI 实战赢下 2 局，重点体验赛后关键回合重演复盘。',
    };
  }
  if (lessons >= 3 && totalDrills >= 6) {
    return {
      title: '牌型进阶学员',
      tier: 3,
      nextGoal: '学完第 4~6 课（接牌压制、逢人配与进贡），再开新手教学局！',
    };
  }
  if (lessons >= 1) {
    return {
      title: '规则入门学员',
      tier: 2,
      nextGoal: '完成第 1~3 课并做 6 道牌型识别练习，快速告别盲打。',
    };
  }
  return {
    title: '零基础新生',
    tier: 1,
    nextGoal: '从《第一课：认识掼蛋》开始，只需 3 分钟看懂座位与 108 张牌！',
  };
}

export interface StudyRecommendation {
  title: string;
  reason: string;
  actionLabel: string;
  targetTab: 'lessons' | 'trainer' | 'play' | 'strategy';
  param?: string;
}

export function getNextRecommendation(profile: LearningProfile): StudyRecommendation {
  for (let i = 1; i <= 6; i++) {
    if (!profile.completedLessons.includes(i)) {
      const names = [
        '',
        '第一课：认识掼蛋',
        '第二课：认识扑克牌与级牌',
        '第三课：认识所有牌型',
        '第四课：学会接牌和压制',
        '第五课：逢人配专项教学',
        '第六课：升级、进贡与还贡',
      ];
      return {
        title: `先学《${names[i]}》`,
        reason:
          i <= 3
            ? '先建立基础规则和牌型直觉，再上牌桌才不会手忙脚乱。'
            : '掌握接牌、逢人配和进贡后，你就具备独立完成标准掼蛋的能力。',
        actionLabel: '开始本课学习',
        targetTab: 'lessons',
        param: String(i),
      };
    }
  }

  const wcAcc = getAccuracy(profile.drillStats.wildcard);
  if (profile.drillStats.wildcard.total < 3 || wcAcc < 70) {
    return {
      title: '强化「逢人配」组合训练',
      reason:
        profile.drillStats.wildcard.total === 0
          ? '你已完成入门课，趁热练几道逢人配题目，实战才不会浪费红桃级牌。'
          : `当前逢人配训练正确率 ${wcAcc}%，练熟后炸弹与同花顺意识会大幅提升。`,
      actionLabel: '去练逢人配',
      targetTab: 'trainer',
      param: 'wildcard',
    };
  }

  if (profile.aiStats.played === 0) {
    return {
      title: '开启第一场「新手教学局」',
      reason: '规则与牌型都已达标！进教学局由系统边打边讲，体验真实四人配合。',
      actionLabel: '进入新手教学局',
      targetTab: 'play',
      param: 'tutorial',
    };
  }

  const topMistake = Object.entries(profile.mistakes).sort((a, b) => b[1] - a[1])[0];
  if (topMistake && topMistake[0].includes('队友')) {
    return {
      title: '专攻《策略学院 · 队友配合》',
      reason: `你的档案显示「${topMistake[0]}」出现 ${topMistake[1]} 次，学习让牌与顺牌能立刻提升胜率。`,
      actionLabel: '打开策略学院',
      targetTab: 'strategy',
      param: '5',
    };
  }

  if (profile.completedStrategies.length < 5) {
    return {
      title: '进阶《掼蛋策略学院》',
      reason: '已经会打完整对局了，通过 10 节真实牌局策略课学会理牌、控场与读牌。',
      actionLabel: '学习策略课',
      targetTab: 'strategy',
    };
  }

  return {
    title: '挑战「高级 / 专家级」升级赛',
    reason: '你的基础非常扎实，开启完整升级比赛体验打 2 到过 A、进贡还贡与赛后分支复盘！',
    actionLabel: '开始完整比赛',
    targetTab: 'play',
    param: 'match',
  };
}
