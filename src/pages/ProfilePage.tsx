import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Compass,
  History,
  Sparkles,
  Trash2,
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

interface ProfilePageProps {
  profile: LearningProfile;
  matches: SavedMatchRecord[];
  onNavigate: (tab: MainTab, param?: string) => void;
  onOpenStrategy: (id?: number) => void;
  onOpenReplay: (match: SavedMatchRecord) => void;
  onResetProgress: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  matches,
  onNavigate,
  onOpenStrategy,
  onOpenReplay,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const level = getLearningLevel(profile);
  const rec = getNextRecommendation(profile);

  const recAcc = getAccuracy(profile.drillStats.recognize);
  const compAcc = getAccuracy(profile.drillStats.compose);
  const wcAcc = getAccuracy(profile.drillStats.wildcard);
  const beatAcc = getAccuracy(profile.drillStats.beat);
  const stratAcc = getAccuracy(profile.drillStats.strategy);
  const aiWinRate =
    profile.aiStats.played > 0
      ? Math.round((profile.aiStats.wins / profile.aiStats.played) * 100)
      : 0;
  const avgDecisionScore =
    profile.aiStats.played > 0
      ? Math.round(profile.aiStats.accuracySum / profile.aiStats.played)
      : 0;

  const topMistakes = Object.entries(profile.mistakes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="pb-24">
      <header className="felt-banner text-white px-4 pt-5 pb-5 safe-pt rounded-b-3xl shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-amber-300">核心模块六 · 个人学习档案</div>
            <h1 className="text-xl font-black mt-0.5 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-300" />
              {level.title}
            </h1>
            <p className="text-xs text-emerald-100/90 mt-1">
              所有课程进度、训练正确率与对局复盘均保存在本地浏览器，离线也可随时查看。
            </p>
          </div>
          <div className="text-center bg-black/25 border border-amber-300/35 rounded-2xl px-3.5 py-2 shrink-0">
            <div className="text-[10px] text-emerald-200">学院等级</div>
            <div className="text-lg font-black text-amber-300">Lv.{level.tier}</div>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
        {/* Core Metrics Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
            <div className="text-[11px] text-slate-500">入门课堂完成</div>
            <div className="text-xl font-black text-emerald-800 mt-1">
              {profile.completedLessons.length} / 6
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">零基础 6 课</div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
            <div className="text-[11px] text-slate-500">策略学院掌握</div>
            <div className="text-xl font-black text-sky-700 mt-1">
              {profile.completedStrategies.length} / 10
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">团队策略 10 节</div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
            <div className="text-[11px] text-slate-500">牌型识别正确率</div>
            <div className="text-xl font-black text-slate-900 mt-1">
              {profile.drillStats.recognize.total > 0 ? `${recAcc}%` : '--'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              已练 {profile.drillStats.recognize.total} 题
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-3.5">
            <div className="text-[11px] text-slate-500">牌型组合正确率</div>
            <div className="text-xl font-black text-slate-900 mt-1">
              {profile.drillStats.compose.total > 0 ? `${compAcc}%` : '--'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              已练 {profile.drillStats.compose.total} 题
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 p-3.5">
            <div className="text-[11px] text-amber-800 font-semibold">逢人配掌握度</div>
            <div className="text-xl font-black text-amber-600 mt-1">
              {profile.drillStats.wildcard.total > 0 ? `${wcAcc}%` : '待练习'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              已练 {profile.drillStats.wildcard.total} 题（压制 {beatAcc}% · 策略 {stratAcc}%）
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 p-3.5">
            <div className="text-[11px] text-emerald-800 font-semibold">AI 实战胜率</div>
            <div className="text-xl font-black text-emerald-700 mt-1">
              {profile.aiStats.played > 0 ? `${aiWinRate}%` : '--'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {profile.aiStats.played} 局 · 均分 {avgDecisionScore}
            </div>
          </div>
        </section>

        {/* Adaptive Recommendation */}
        <section className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-2 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
            <Sparkles className="w-4 h-4 text-amber-500" />
            个性化学习建议
          </div>
          <div className="text-sm font-black text-slate-900">{rec.title}</div>
          <p className="text-xs text-slate-600 leading-relaxed">{rec.reason}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                rec.targetTab === 'strategy'
                  ? onOpenStrategy(rec.param ? Number(rec.param) : undefined)
                  : onNavigate(rec.targetTab, rec.param)
              }
              className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold"
            >
              {rec.actionLabel}
            </button>
            <button
              type="button"
              onClick={() => onOpenStrategy()}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold"
            >
              <Compass className="w-3.5 h-3.5" />
              进入策略学院
            </button>
          </div>
        </section>

        {/* Common Mistakes Tracker */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <AlertCircle className="w-4 h-4 text-rose-500" />
            我的高频易错点
          </div>
          {topMistakes.length === 0 ? (
            <p className="text-xs text-slate-500">
              目前暂无错题记录。多做几道牌型训练或完成一局 AI 对战，这里会自动沉淀你的薄弱环节！
            </p>
          ) : (
            <div className="space-y-1.5">
              {topMistakes.map(([tag, count]) => (
                <div
                  key={tag}
                  className="flex items-center justify-between text-xs bg-rose-50/60 border border-rose-100 rounded-xl px-3 py-2"
                >
                  <span className="font-semibold text-rose-900">{tag}</span>
                  <span className="font-bold text-rose-700">出现 {count} 次</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Saved Match Archive */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <History className="w-4 h-4 text-amber-600" />
              历史牌局复盘库（可重演）
            </div>
            <span className="text-[11px] text-slate-400">保留最近 {matches.length} 局</span>
          </div>

          {matches.length === 0 ? (
            <div className="text-center py-6 space-y-2">
              <BookOpen className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500">
                还没有已保存的对局。完成任意一局 AI 实战后，这里会自动生成深度复盘报告！
              </p>
              <button
                type="button"
                onClick={() => onNavigate('play', 'tutorial')}
                className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold"
              >
                去打一局新手教学局
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {matches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenReplay(m)}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 transition flex items-center justify-between gap-2"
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
                      <span className="text-xs font-bold text-slate-700">
                        评分 {m.accuracyScore}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {new Date(m.playedAt).toLocaleString('zh-CN')} · {m.review.keyTurns.length} 个关键回合可推演
                    </div>
                  </div>
                  <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Local Data Management */}
        <section className="flex justify-end pt-1">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
              重置本地学习档案
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-xs">
              <span className="text-rose-800 font-semibold">确定清空本地进度与复盘记录？</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold"
              >
                确定清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-lg bg-white text-slate-600 border border-slate-200"
              >
                取消
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
