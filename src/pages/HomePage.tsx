import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Dumbbell,
  History,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  LearningProfile,
  SavedMatchRecord,
  getAccuracy,
  getLearningLevel,
  getNextRecommendation,
} from '../store/progressStore';
import { MainTab } from '../components/BottomNav';
import { CardView } from '../components/CardView';
import { makeCard } from '../engine/deck';

interface HomePageProps {
  profile: LearningProfile;
  recentMatches: SavedMatchRecord[];
  onNavigate: (tab: MainTab, param?: string) => void;
  onOpenStrategy: (chapterId?: number) => void;
  onOpenReplay: (match: SavedMatchRecord) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  profile,
  recentMatches,
  onNavigate,
  onOpenStrategy,
  onOpenReplay,
}) => {
  const level = getLearningLevel(profile);
  const rec = getNextRecommendation(profile);
  const completedLessons = profile.completedLessons.length;
  const totalDrills = Object.values(profile.drillStats).reduce((a, s) => a + s.total, 0);
  const recognizeAcc = getAccuracy(profile.drillStats.recognize);
  const winRate =
    profile.aiStats.played > 0
      ? Math.round((profile.aiStats.wins / profile.aiStats.played) * 100)
      : 0;

  const roadmapSteps = [
    {
      step: 1,
      title: '零基础入门课堂',
      desc: '先认识 108 张牌、级牌、10 种牌型与逢人配',
      done: completedLessons >= 6,
      progress: `${completedLessons}/6 课`,
      action: () => onNavigate('lessons'),
    },
    {
      step: 2,
      title: '牌型与压制训练',
      desc: '亲手选牌组合、练熟同花顺与逢人配再上桌',
      done: totalDrills >= 10,
      progress: `已练 ${totalDrills} 题`,
      action: () => onNavigate('trainer'),
    },
    {
      step: 3,
      title: '新手教学局 & AI 实战',
      desc: '系统边打边解释，体验真配合 AI 与实时提示',
      done: profile.aiStats.played >= 1,
      progress: `已打 ${profile.aiStats.played} 局`,
      action: () => onNavigate('play', completedLessons < 3 ? 'tutorial' : 'practice'),
    },
    {
      step: 4,
      title: '策略学院 & 牌局复盘',
      desc: '看懂 3 个关键失误回合，重演改变胜负走势',
      done: profile.completedStrategies.length >= 5,
      progress: `${profile.completedStrategies.length}/10 策略`,
      action: () => onOpenStrategy(),
    },
  ];

  const handleRecClick = () => {
    if (rec.targetTab === 'strategy') {
      onOpenStrategy(rec.param ? Number(rec.param) : undefined);
    } else {
      onNavigate(rec.targetTab, rec.param);
    }
  };

  return (
    <div className="pb-24">
      {/* Hero Banner */}
      <section className="felt-banner text-white px-4 pt-5 pb-6 safe-pt rounded-b-3xl shadow-lg">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/35">
                <Sparkles className="w-3.5 h-3.5" />
                零基础交互式学习平台
              </span>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-2">
                掼蛋学院
              </h1>
              <p className="text-emerald-100/90 text-xs sm:text-sm mt-1">
                先学会规则，再学会出牌，最后学会配合与复盘。
              </p>
            </div>
            <div className="hidden sm:flex items-center -space-x-3 pt-1">
              <div className="-rotate-6">
                <CardView card={makeCard('H', 2)} levelRank={2} size="sm" />
              </div>
              <div className="rotate-6 translate-y-1">
                <CardView card={makeCard('J', 16)} levelRank={2} size="sm" />
              </div>
            </div>
          </div>

          {/* Learning status pill */}
          <div className="mt-4 bg-black/25 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] text-emerald-200/80">当前学习等级 · Lv.{level.tier}</div>
              <div className="text-base font-extrabold text-amber-300">{level.title}</div>
              <div className="text-xs text-emerald-100/85 mt-0.5">{level.nextGoal}</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition"
            >
              学习档案
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 mt-4 space-y-5">
        {/* Personalized Next Step Card */}
        <section className="bg-white rounded-2xl border border-emerald-200/80 shadow-sm p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">
              为你推荐的下一步
            </span>
            <span className="text-[11px] text-slate-400">循序渐进 · 不盲打</span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 mt-2">{rec.title}</h2>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">{rec.reason}</p>
          <button
            type="button"
            onClick={handleRecClick}
            className="mt-3 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-bold shadow-sm active:scale-[0.99] transition"
          >
            {rec.actionLabel}
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* 4-Stage Guided Learning Path (prevents jumping straight into complex games) */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-base font-extrabold text-slate-900">四步掌握掼蛋路线</h2>
            <span className="text-xs text-slate-500">按顺序学最省力</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {roadmapSteps.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={s.action}
                className="text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 p-3.5 shadow-xs transition group flex items-start gap-3"
              >
                <div
                  className={[
                    'w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0',
                    s.done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
                  ].join(' ')}
                >
                  {s.done ? <CheckCircle2 className="w-4 h-4" /> : s.step}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 group-hover:text-emerald-800">
                      {s.title}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                      {s.progress}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{s.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Quick Module Access Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('lessons')}
            className="bg-white rounded-2xl border border-slate-200 p-3.5 text-left hover:border-emerald-400 transition"
          >
            <BookOpen className="w-5 h-5 text-emerald-700" />
            <div className="font-bold text-sm text-slate-900 mt-2">零基础课堂</div>
            <div className="text-[11px] text-slate-500 mt-0.5">6 课互动教学</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('trainer')}
            className="bg-white rounded-2xl border border-slate-200 p-3.5 text-left hover:border-amber-400 transition"
          >
            <Dumbbell className="w-5 h-5 text-amber-600" />
            <div className="font-bold text-sm text-slate-900 mt-2">牌型训练场</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              识别率 {totalDrills > 0 ? `${recognizeAcc}%` : '待开始'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenStrategy()}
            className="bg-white rounded-2xl border border-slate-200 p-3.5 text-left hover:border-sky-400 transition"
          >
            <Compass className="w-5 h-5 text-sky-700" />
            <div className="font-bold text-sm text-slate-900 mt-2">策略学院</div>
            <div className="text-[11px] text-slate-500 mt-0.5">10 节团队博弈课</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('play')}
            className="bg-white rounded-2xl border border-slate-200 p-3.5 text-left hover:border-rose-400 transition"
          >
            <Swords className="w-5 h-5 text-rose-600" />
            <div className="font-bold text-sm text-slate-900 mt-2">AI 实战牌桌</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {profile.aiStats.played > 0 ? `胜率 ${winRate}%` : '5 档真合作 AI'}
            </div>
          </button>
        </section>

        {/* Recent Match Replay Highlight */}
        {recentMatches.length > 0 && (
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-amber-600" />
                <h2 className="text-sm font-extrabold text-slate-900">最近牌局复盘（可重演）</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-xs font-semibold text-emerald-700"
              >
                全部记录
              </button>
            </div>
            <div className="space-y-2">
              {recentMatches.slice(0, 2).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenReplay(m)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/80 transition text-left"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={[
                          'text-[11px] font-bold px-2 py-0.5 rounded-full',
                          m.winnerTeam === 'A'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700',
                        ].join(' ')}
                      >
                        {m.outcomeLabel}
                      </span>
                      <span className="text-xs text-slate-500">
                        决策评分 {m.accuracyScore} 分
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      含 {m.review.keyTurns.length} 个关键回合 · 点击重入历史回合推演
                    </div>
                  </div>
                  <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
