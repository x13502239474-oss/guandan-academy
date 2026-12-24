import React, { useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { Card } from '../engine/types';
import { formatRank } from '../engine/deck';
import { evaluateHand } from '../engine/handEvaluator';
import {
  BEAT_DRILLS,
  COMPOSE_DRILLS,
  InteractiveComposeDrill,
  MultipleChoiceDrill,
  RECOGNIZE_DRILLS,
  STRATEGY_DRILLS,
  WILDCARD_DRILLS,
} from '../data/drills';
import { DrillCategory, LearningProfile, getAccuracy } from '../store/progressStore';
import { CardView } from '../components/CardView';

interface TrainerPageProps {
  profile: LearningProfile;
  initialCategory?: DrillCategory;
  onRecordAttempt: (category: DrillCategory, isCorrect: boolean, mistakeTag?: string) => void;
  onJumpToLesson: (lessonId: number) => void;
}

const CATEGORIES: { id: DrillCategory; label: string; short: string }[] = [
  { id: 'recognize', label: '1. 牌型识别', short: '识别' },
  { id: 'compose', label: '2. 牌型组合', short: '组合' },
  { id: 'beat', label: '3. 压制判断', short: '压制' },
  { id: 'wildcard', label: '4. 逢人配训练', short: '逢人配' },
  { id: 'strategy', label: '5. 策略选择', short: '策略' },
];

export const TrainerPage: React.FC<TrainerPageProps> = ({
  profile,
  initialCategory = 'recognize',
  onRecordAttempt,
  onJumpToLesson,
}) => {
  const [category, setCategory] = useState<DrillCategory>(initialCategory);
  const [indexByCat, setIndexByCat] = useState<Record<DrillCategory, number>>({
    recognize: 0,
    compose: 0,
    beat: 0,
    wildcard: 0,
    strategy: 0,
  });

  // Choice drill state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  // Interactive compose/wildcard drill state
  const [pickedIds, setPickedIds] = useState<Set<string>>(new Set());
  const [composeResult, setComposeResult] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);

  const switchCategory = (cat: DrillCategory) => {
    setCategory(cat);
    setSelectedOptionId(null);
    setPickedIds(new Set());
    setComposeResult(null);
  };

  const getMCList = (): MultipleChoiceDrill[] => {
    if (category === 'recognize') return RECOGNIZE_DRILLS;
    if (category === 'beat') return BEAT_DRILLS;
    return STRATEGY_DRILLS;
  };

  const getComposeList = (): InteractiveComposeDrill[] => {
    if (category === 'compose') return COMPOSE_DRILLS;
    return WILDCARD_DRILLS;
  };

  const isComposeMode = category === 'compose' || category === 'wildcard';
  const currentListLen = isComposeMode ? getComposeList().length : getMCList().length;
  const curIdx = indexByCat[category] % currentListLen;

  const goNext = () => {
    setIndexByCat((prev) => ({ ...prev, [category]: (prev[category] + 1) % currentListLen }));
    setSelectedOptionId(null);
    setPickedIds(new Set());
    setComposeResult(null);
  };

  const handleChooseOption = (drill: MultipleChoiceDrill, optId: string) => {
    if (selectedOptionId !== null) return;
    setSelectedOptionId(optId);
    const chosen = drill.options.find((o) => o.id === optId);
    onRecordAttempt(category, Boolean(chosen?.isCorrect), drill.mistakeTag);
  };

  const toggleCard = (card: Card) => {
    if (composeResult?.correct) return;
    setComposeResult(null);
    setPickedIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
  };

  const submitCompose = (drill: InteractiveComposeDrill) => {
    const picked = drill.hand.filter((c) => pickedIds.has(c.id));
    if (picked.length === 0) {
      setComposeResult({ correct: false, message: '请先点选下方扑克牌组成目标牌型。' });
      return;
    }
    const ev = evaluateHand(picked, drill.levelRank);
    const matchesType = ev && ev.type === drill.targetType;
    const matchesMinCount = !drill.minCount || (ev && ev.count >= drill.minCount);
    const ok = Boolean(matchesType && matchesMinCount);

    onRecordAttempt(category, ok, drill.mistakeTag);

    if (ok && ev) {
      setComposeResult({
        correct: true,
        message: `答对了！你成功组出了「${ev.label}」。`,
      });
    } else if (ev) {
      setComposeResult({
        correct: false,
        message: `你组出了「${ev.label}」，但未满足本题要求（${drill.minCount ? `至少 ${drill.minCount} 张` : '目标牌型不符'}）。看下方解析后可重新选牌再试！`,
      });
    } else {
      setComposeResult({
        correct: false,
        message: '你选中的牌目前不是合法的掼蛋牌型。注意检查张数、花色与逢人配规则！',
      });
    }
  };

  const curStat = profile.drillStats[category];

  return (
    <div className="pb-24">
      <header className="felt-banner text-white px-4 pt-5 pb-5 safe-pt rounded-b-3xl shadow-md">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-amber-300">核心模块二 · 互动牌型训练场</div>
              <h1 className="text-xl font-black mt-0.5">边练边纠错，练出牌桌直觉</h1>
            </div>
            <div className="text-right bg-black/25 px-3 py-1.5 rounded-xl border border-white/10">
              <div className="text-[10px] text-emerald-200">本项正确率</div>
              <div className="text-base font-black text-amber-300">
                {curStat.total > 0 ? `${getAccuracy(curStat)}%` : '--'}
              </div>
            </div>
          </div>

          {/* 5 Mode Tabs */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar mt-3.5 pb-0.5">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => switchCategory(c.id)}
                  className={[
                    'shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition border',
                    active
                      ? 'bg-amber-400 text-amber-950 border-amber-300 shadow-sm'
                      : 'bg-white/10 text-emerald-100 border-white/15 hover:bg-white/20',
                  ].join(' ')}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
        {!isComposeMode ? (
          (() => {
            const drill = getMCList()[curIdx];
            const answered = selectedOptionId !== null;
            const chosenOpt = drill.options.find((o) => o.id === selectedOptionId);
            const correctOpt = drill.options.find((o) => o.isCorrect)!;

            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">
                    第 {curIdx + 1} / {currentListLen} 题 · 当前打 {formatRank(drill.levelRank)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToLesson(drill.lessonLink)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    关联第 {drill.lessonLink} 课
                  </button>
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{drill.title}</h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{drill.prompt}</p>
                </div>

                {/* Optional 4-seat table context for Beat & Strategy drills */}
                {drill.tableContext && (
                  <div className="felt-surface rounded-2xl p-3 text-white space-y-2.5">
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="bg-black/25 rounded-lg py-1">
                        西家(对手)：<strong>{drill.tableContext.westCards} 张</strong>
                      </div>
                      <div className="bg-emerald-500/30 border border-amber-300/40 rounded-lg py-1 text-amber-200">
                        北家(队友)：<strong>{drill.tableContext.partnerCards} 张</strong>
                      </div>
                      <div className="bg-black/25 rounded-lg py-1">
                        东家(对手)：<strong>{drill.tableContext.eastCards} 张</strong>
                      </div>
                    </div>
                    <div className="bg-black/25 rounded-xl p-2.5 flex flex-col items-center gap-1.5">
                      <span className="text-[11px] text-amber-200 font-semibold">
                        桌面动态：{drill.tableContext.lastActor} → {drill.tableContext.lastPlayLabel}
                      </span>
                      {drill.tableContext.lastPlayCards.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-1">
                          {drill.tableContext.lastPlayCards.map((c) => (
                            <CardView key={c.id} card={c} levelRank={drill.levelRank} size="xs" />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Display cards */}
                <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500 mb-2 text-center">
                    {drill.tableContext ? '你的当前手牌' : '待识别牌组'}
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {drill.cards.map((card) => (
                      <CardView key={card.id} card={card} levelRank={drill.levelRank} size="md" />
                    ))}
                  </div>
                </div>

                {/* Options */}
                <div className="space-y-2">
                  {drill.options.map((opt) => {
                    const isPicked = selectedOptionId === opt.id;
                    let cls =
                      'bg-white border-slate-200 text-slate-800 hover:border-emerald-500 hover:bg-emerald-50/40';
                    if (answered) {
                      if (opt.isCorrect) {
                        cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                      } else if (isPicked) {
                        cls = 'bg-rose-50 border-rose-500 text-rose-900 font-bold';
                      } else {
                        cls = 'bg-slate-50 border-slate-200 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={answered}
                        onClick={() => handleChooseOption(drill, opt.id)}
                        className={[
                          'w-full text-left rounded-xl border p-3 text-xs sm:text-sm transition flex items-start justify-between gap-2',
                          cls,
                        ].join(' ')}
                      >
                        <span>{opt.label}</span>
                        {answered && opt.isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                        {answered && isPicked && !opt.isCorrect && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Detailed Post-Answer Analysis */}
                {answered && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 animate-card-pop">
                    <div className="flex items-center gap-2">
                      {chosenOpt?.isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600" />
                      )}
                      <span
                        className={[
                          'text-sm font-extrabold',
                          chosenOpt?.isCorrect ? 'text-emerald-800' : 'text-rose-700',
                        ].join(' ')}
                      >
                        {chosenOpt?.isCorrect ? '回答正确！' : `正确答案：${correctOpt.label}`}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      <strong>详细解释：</strong>
                      {drill.explanation}
                    </p>

                    <div className="space-y-1 pt-1 border-t border-slate-200">
                      <div className="text-[11px] font-bold text-slate-600">为什么其他选项不合适：</div>
                      {drill.options
                        .filter((o) => !o.isCorrect && o.whyWrong)
                        .map((o) => (
                          <div key={o.id} className="text-[11px] text-slate-600 leading-relaxed">
                            • <span className="font-semibold">{o.label}：</span>
                            {o.whyWrong}
                          </div>
                        ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onJumpToLesson(drill.lessonLink)}
                        className="text-xs font-bold text-emerald-800 hover:underline"
                      >
                        复习第 {drill.lessonLink} 课知识点 →
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
                      >
                        下一题 →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          (() => {
            const drill = getComposeList()[curIdx];
            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    <Sparkles className="w-3.5 h-3.5" />
                    第 {curIdx + 1} / {currentListLen} 题 · 当前打 {formatRank(drill.levelRank)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToLesson(drill.lessonLink)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    关联第 {drill.lessonLink} 课
                  </button>
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-slate-900">{drill.title}</h2>
                  <p className="text-xs text-slate-600 mt-1">{drill.instruction}</p>
                </div>

                <div className="felt-surface rounded-2xl p-4">
                  <div className="flex flex-wrap justify-center gap-1.5 pt-3 pb-1">
                    {drill.hand.map((card) => (
                      <CardView
                        key={card.id}
                        card={card}
                        levelRank={drill.levelRank}
                        size="sm"
                        selected={pickedIds.has(card.id)}
                        onClick={() => toggleCard(card)}
                      />
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPickedIds(new Set());
                        setComposeResult(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs px-3 py-2 rounded-xl bg-white/10 text-emerald-100 hover:bg-white/20"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      重置
                    </button>
                    <button
                      type="button"
                      onClick={() => submitCompose(drill)}
                      className="flex-1 text-xs font-bold px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950"
                    >
                      提交组合（已选 {pickedIds.size} 张）
                    </button>
                  </div>
                </div>

                {composeResult && (
                  <div
                    className={[
                      'rounded-2xl p-4 space-y-2 border animate-card-pop',
                      composeResult.correct
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-rose-50 border-rose-200',
                    ].join(' ')}
                  >
                    <div className="flex items-center gap-2 text-sm font-extrabold">
                      {composeResult.correct ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600" />
                      )}
                      <span className={composeResult.correct ? 'text-emerald-900' : 'text-rose-800'}>
                        {composeResult.message}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      <strong>标准解析：</strong>
                      {drill.explanation}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <strong>避坑提醒：</strong>
                      {drill.commonTrap}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => onJumpToLesson(drill.lessonLink)}
                        className="text-xs font-bold text-emerald-800 hover:underline"
                      >
                        去第 {drill.lessonLink} 课巩固 →
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold"
                      >
                        下一题 →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
};
