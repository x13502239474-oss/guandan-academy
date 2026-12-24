import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Compass, Users, XCircle } from 'lucide-react';
import { STRATEGY_CHAPTERS } from '../data/strategy';
import { LearningProfile } from '../store/progressStore';
import { CardView } from '../components/CardView';
import { formatRank } from '../engine/deck';

interface StrategyPageProps {
  profile: LearningProfile;
  initialChapterId?: number;
  onCompleteStrategy: (id: number) => void;
  onBack: () => void;
}

export const StrategyPage: React.FC<StrategyPageProps> = ({
  profile,
  initialChapterId,
  onCompleteStrategy,
  onBack,
}) => {
  const [selectedId, setSelectedId] = useState<number | null>(initialChapterId ?? null);
  const [catFilter, setCatFilter] = useState<string>('全部');
  const [pickedQuizOpt, setPickedQuizOpt] = useState<string | null>(null);

  const categories = ['全部', '理牌结构', '控场节奏', '团队配合', '炸弹与读牌'];

  if (selectedId === null) {
    const list =
      catFilter === '全部'
        ? STRATEGY_CHAPTERS
        : STRATEGY_CHAPTERS.filter((c) => c.category === catFilter);

    return (
      <div className="pb-24">
        <header className="felt-banner text-white px-4 pt-5 pb-5 safe-pt rounded-b-3xl shadow-md">
          <div className="max-w-3xl mx-auto">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-xs text-emerald-200 hover:text-white mb-2"
            >
              <ArrowLeft className="w-4 h-4" />
              返回
            </button>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-300" />
              <h1 className="text-xl font-black">掼蛋策略学院（10 节实战心法）</h1>
            </div>
            <p className="text-xs text-emerald-100/90 mt-1">
              掼蛋不是四个人各自为战，而是两人之间的团队博弈。每节课配真实手牌推演。
            </p>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar mt-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={[
                    'shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl border',
                    catFilter === cat
                      ? 'bg-amber-400 text-amber-950 border-amber-300'
                      : 'bg-white/10 text-emerald-100 border-white/15',
                  ].join(' ')}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 mt-4 space-y-2.5">
          {list.map((chap) => {
            const done = profile.completedStrategies.includes(chap.id);
            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => {
                  setSelectedId(chap.id);
                  setPickedQuizOpt(null);
                }}
                className="w-full text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 p-4 shadow-xs transition flex items-start gap-3"
              >
                <div
                  className={[
                    'w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0',
                    done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sky-50 text-sky-800 border border-sky-200',
                  ].join(' ')}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : chap.id}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900">{chap.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                      {chap.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{chap.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const chapter = STRATEGY_CHAPTERS.find((c) => c.id === selectedId)!;
  const done = profile.completedStrategies.includes(chapter.id);
  const pickedOption = chapter.caseStudy.options.find((o) => o.id === pickedQuizOpt);

  return (
    <div className="pb-24">
      <div className="sticky top-0 z-30 bg-emerald-950 text-white px-4 py-3 safe-pt shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100"
          >
            <ArrowLeft className="w-4 h-4" />
            策略目录
          </button>
          <span className="text-sm font-extrabold truncate">{chapter.title}</span>
          <span className="text-[11px] text-amber-300 font-bold">{chapter.id}/10</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
            {chapter.category}
          </span>
          <h2 className="text-lg font-black text-slate-900">{chapter.tagline}</h2>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {chapter.corePrinciples.map((p, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
            <Users className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 leading-relaxed">
              <strong>团队博弈核心：</strong>
              {chapter.teamInsight}
            </div>
          </div>
        </div>

        {/* Real Case Study */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">真实牌局演练</h3>
            <span className="text-[11px] text-slate-500">
              当前打 {formatRank(chapter.caseStudy.levelRank)}
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{chapter.caseStudy.situation}</p>

          <div className="felt-surface rounded-2xl p-3.5 flex flex-wrap justify-center gap-1.5">
            {chapter.caseStudy.cards.map((c) => (
              <CardView key={c.id} card={c} levelRank={chapter.caseStudy.levelRank} size="sm" />
            ))}
          </div>

          <div className="text-sm font-bold text-slate-900">{chapter.caseStudy.question}</div>

          <div className="space-y-2">
            {chapter.caseStudy.options.map((opt) => {
              const isSelected = pickedQuizOpt === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPickedQuizOpt(opt.id);
                    if (opt.correct) onCompleteStrategy(chapter.id);
                  }}
                  className={[
                    'w-full text-left rounded-xl border p-3 text-xs transition flex items-start justify-between gap-2',
                    pickedQuizOpt === null
                      ? 'bg-white border-slate-200 hover:border-emerald-500'
                      : opt.correct
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold'
                        : isSelected
                          ? 'bg-rose-50 border-rose-500 text-rose-900 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-500',
                  ].join(' ')}
                >
                  <span>{opt.text}</span>
                  {pickedQuizOpt !== null && opt.correct && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  {pickedQuizOpt !== null && isSelected && !opt.correct && (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOption && (
            <div
              className={[
                'rounded-xl p-3 text-xs leading-relaxed border',
                pickedOption.correct
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900',
              ].join(' ')}
            >
              {pickedOption.feedback}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          {!done && (
            <button
              type="button"
              onClick={() => onCompleteStrategy(chapter.id)}
              className="px-4 py-2.5 rounded-xl bg-emerald-800 text-white text-xs font-bold"
            >
              标记已掌握
            </button>
          )}
          {chapter.id < 10 ? (
            <button
              type="button"
              onClick={() => {
                if (!done) onCompleteStrategy(chapter.id);
                setSelectedId(chapter.id + 1);
                setPickedQuizOpt(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="ml-auto px-4 py-2.5 rounded-xl bg-amber-400 text-amber-950 text-xs font-bold"
            >
              下一节策略 →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!done) onCompleteStrategy(10);
                setSelectedId(null);
              }}
              className="ml-auto px-4 py-2.5 rounded-xl bg-emerald-800 text-white text-xs font-bold"
            >
              完成全部 10 节策略！
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
