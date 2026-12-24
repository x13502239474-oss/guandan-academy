import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Card,
  evaluatePlayAgainstTarget,
  formatRank,
  getSeatName,
} from '../engine';
import {
  BranchSimulationComparison,
  KeyTurnAnalysis,
  runWhatIfBranchSimulation,
} from '../ai';
import { SavedMatchRecord } from '../store/progressStore';
import { CardView } from '../components/CardView';
import { StackedHand } from '../components/StackedHand';

interface ReplayPageProps {
  match: SavedMatchRecord;
  onBack: () => void;
  onJumpToLesson: (lessonId: number) => void;
}

const RANK_LABELS = ['头游', '二游', '三游', '下游'];

export const ReplayPage: React.FC<ReplayPageProps> = ({ match, onBack, onJumpToLesson }) => {
  const { finalState, review } = match;
  const [activeKeyTurn, setActiveKeyTurn] = useState<KeyTurnAnalysis | null>(
    review.keyTurns[0] ?? null
  );
  const [branchSelectedIds, setBranchSelectedIds] = useState<Set<string>>(new Set());
  const [branchError, setBranchError] = useState<string | null>(null);
  const [simulation, setSimulation] = useState<BranchSimulationComparison | null>(null);
  const [showFullLog, setShowFullLog] = useState(false);

  const openKeyTurn = (kt: KeyTurnAnalysis) => {
    setActiveKeyTurn(kt);
    setBranchSelectedIds(new Set());
    setBranchError(null);
    setSimulation(null);
  };

  const snap = activeKeyTurn?.snapshot ?? null;

  const branchSelectedCards = useMemo(() => {
    if (!snap) return [];
    return snap.hands[0].filter((c) => branchSelectedIds.has(c.id));
  }, [snap, branchSelectedIds]);

  const branchEval = useMemo(() => {
    if (!snap || branchSelectedCards.length === 0) return null;
    return evaluatePlayAgainstTarget(
      branchSelectedCards,
      snap.lastPlay?.evaluation ?? null,
      snap.levelRank,
      finalState.config
    );
  }, [snap, branchSelectedCards, finalState.config]);

  const toggleCard = (card: Card) => {
    setBranchError(null);
    setBranchSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
  };

  const selectMany = (cards: Card[]) => {
    setBranchError(null);
    setBranchSelectedIds((prev) => {
      const all = cards.every((c) => prev.has(c.id));
      const next = new Set(prev);
      if (all) cards.forEach((c) => next.delete(c.id));
      else {
        next.clear();
        cards.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const runAlternativePlay = () => {
    if (!snap) return;
    if (!branchEval) {
      setBranchError(
        snap.lastPlay
          ? `选中的牌无法压过桌面上的「${snap.lastPlay.evaluation?.label ?? ''}」，请重选或试「改选过牌」。`
          : '选中的牌不是合法牌型，请调整后再推演。'
      );
      return;
    }
    const res = runWhatIfBranchSimulation(finalState, snap, {
      kind: 'PLAY',
      cards: branchSelectedCards,
    });
    setSimulation(res);
    setBranchError(null);
  };

  const runAlternativePass = () => {
    if (!snap) return;
    if (!snap.lastPlay) {
      setBranchError('这一手是你主动领出，不能过牌，请挑选另一手合法牌来对比！');
      return;
    }
    const res = runWhatIfBranchSimulation(finalState, snap, { kind: 'PASS' });
    setSimulation(res);
    setBranchError(null);
  };

  const runExpertRecommended = () => {
    if (!activeKeyTurn || !snap) return;
    const rec = activeKeyTurn.recommendedAction;
    if (rec.kind === 'PASS') {
      runAlternativePass();
    } else {
      setBranchSelectedIds(new Set(rec.cards.map((c) => c.id)));
      const res = runWhatIfBranchSimulation(finalState, snap, {
        kind: 'PLAY',
        cards: rec.cards,
      });
      setSimulation(res);
      setBranchError(null);
    }
  };

  return (
    <div className="pb-24">
      <header className="felt-banner text-white px-4 pt-5 pb-5 safe-pt rounded-b-3xl shadow-md">
        <div className="max-w-3xl mx-auto space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </button>
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-amber-300">核心模块五 · 牌局深度复盘与重演</div>
              <h1 className="text-xl font-black mt-0.5">{review.outcomeLabel}</h1>
            </div>
            <div className="bg-black/30 border border-amber-300/40 rounded-2xl px-3.5 py-2 text-center">
              <div className="text-[10px] text-emerald-200">决策评分</div>
              <div className="text-xl font-black text-amber-300">{review.accuracyScore}</div>
            </div>
          </div>
          <div className="text-xs text-emerald-100/90">{review.upgradeSummary}</div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
        {/* Final Ranking & Overall Diagnostic */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
            {review.finishOrder.map((seat, idx) => (
              <div
                key={seat}
                className={[
                  'rounded-xl py-2 px-1 border font-bold',
                  seat === 0 || seat === 2
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600',
                ].join(' ')}
              >
                <div className="text-[10px] text-slate-500">{RANK_LABELS[idx]}</div>
                <div>{seat === 0 ? '我 (南)' : getSeatName(seat).split(' ')[0]}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
              <div className="font-extrabold text-emerald-900 mb-0.5">队友配合诊断</div>
              <p className="text-emerald-950/85 leading-relaxed">{review.partnerCoopSummary}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
              <div className="font-extrabold text-amber-900 mb-0.5">炸弹时机诊断</div>
              <p className="text-amber-950/85 leading-relaxed">{review.bombUsageSummary}</p>
            </div>
          </div>
        </section>

        {/* Top 3 Key Turns Selector */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              本局最值得学习的 {review.keyTurns.length} 个关键回合
            </h2>
            <span className="text-[11px] text-slate-500">点击任一回合重演对比</span>
          </div>

          <div className="space-y-2">
            {review.keyTurns.map((kt) => {
              const isSelected = activeKeyTurn?.turnIndex === kt.turnIndex;
              return (
                <button
                  key={kt.turnIndex}
                  type="button"
                  onClick={() => openKeyTurn(kt)}
                  className={[
                    'w-full text-left rounded-2xl border p-3.5 transition space-y-1.5',
                    isSelected
                      ? 'bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-500/25'
                      : 'bg-white border-slate-200 hover:border-emerald-400',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                      {kt.severity === 'critical' ? (
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                      ) : (
                        <GitBranch className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {kt.title}
                    </span>
                    <span
                      className={[
                        'text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0',
                        kt.severity === 'critical'
                          ? 'bg-rose-100 text-rose-800'
                          : kt.severity === 'warning'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-800',
                      ].join(' ')}
                    >
                      {kt.severity === 'critical'
                        ? '关键失误'
                        : kt.severity === 'warning'
                          ? '可优化'
                          : '关键决策'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700">
                    <span className="font-semibold">{kt.actualSummary}</span> →{' '}
                    <span className="text-emerald-800 font-bold">{kt.recommendedSummary}</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{kt.explanation}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* What-If Interactive Snapshot Branch Simulator */}
        {activeKeyTurn && snap && (
          <section className="felt-surface text-white rounded-3xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <GitBranch className="w-3.5 h-3.5" />
                  What-If 快照分支沙盘 · 重回第 {activeKeyTurn.turnIndex + 1} 手
                </div>
                <div className="text-[11px] text-emerald-100/90 mt-0.5">
                  已 100% 恢复当时四家真实手牌与桌面，换一种出法看后续走势如何被改写！
                </div>
              </div>
              <button
                type="button"
                onClick={() => onJumpToLesson(activeKeyTurn.lessonLink)}
                className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-200"
              >
                <BookOpen className="w-3.5 h-3.5" />
                复习第 {activeKeyTurn.lessonLink} 课
              </button>
            </div>

            {/* Restored 4-seat counts & table play */}
            <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
              <div className="bg-black/30 rounded-xl py-1.5">
                西家(对手)：<strong>{snap.hands[3].length} 张</strong>
              </div>
              <div className="bg-emerald-500/25 border border-amber-300/40 rounded-xl py-1.5 text-amber-200">
                北家(队友)：<strong>{snap.hands[2].length} 张</strong>
              </div>
              <div className="bg-black/30 rounded-xl py-1.5">
                东家(对手)：<strong>{snap.hands[1].length} 张</strong>
              </div>
            </div>

            <div className="bg-black/25 rounded-2xl p-3 flex flex-col items-center gap-1.5">
              <div className="text-[11px] text-amber-200 font-bold">
                {snap.lastPlay
                  ? `当时桌面：${getSeatName(snap.lastPlay.seat)} 打出 ${snap.lastPlay.evaluation?.label}`
                  : `当时局面：轮到你主动领出（当前打 ${formatRank(snap.levelRank)}）`}
              </div>
              {snap.lastPlay && (
                <div className="flex flex-wrap justify-center gap-1">
                  {snap.lastPlay.cards.map((c) => (
                    <CardView key={c.id} card={c} levelRank={snap.levelRank} size="xs" />
                  ))}
                </div>
              )}
            </div>

            {/* Interactive Hand at that exact historical turn */}
            <div className="bg-black/25 rounded-2xl p-2 border border-white/10">
              <div className="text-[11px] text-emerald-200 px-1 pb-1 font-semibold">
                你当时的手牌（{snap.hands[0].length} 张）—— 选一组不同的牌，或一键试专家推荐：
              </div>
              <StackedHand
                hand={snap.hands[0]}
                selectedIds={branchSelectedIds}
                levelRank={snap.levelRank}
                config={finalState.config}
                onToggleCard={toggleCard}
                onSelectMany={selectMany}
              />
            </div>

            {branchError && (
              <div className="bg-rose-950/90 border border-rose-400/60 text-rose-100 rounded-xl px-3 py-2 text-xs">
                {branchError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={runExpertRecommended}
                className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black flex items-center justify-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                一键推演专家推荐
              </button>
              <button
                type="button"
                onClick={runAlternativePlay}
                className="flex-1 min-w-[130px] py-2.5 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-black flex items-center justify-center gap-1"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {branchEval ? `推演：${branchEval.label}` : '推演所选牌'}
              </button>
              {snap.lastPlay && (
                <button
                  type="button"
                  onClick={runAlternativePass}
                  className="py-2.5 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
                >
                  推演改过牌
                </button>
              )}
              {branchSelectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setBranchSelectedIds(new Set())}
                  className="py-2.5 px-2.5 rounded-xl bg-white/10 text-emerald-100 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Side-by-Side Branch Simulation Result */}
            {simulation && (
              <div className="bg-white text-slate-900 rounded-2xl p-4 space-y-3 shadow-md animate-card-pop">
                <div className="flex items-center gap-2">
                  {simulation.improved ? (
                    <Trophy className="w-5 h-5 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  )}
                  <h3 className="text-sm font-black">
                    {simulation.improved ? '推演结果提升！新路线明显更优' : '真实分支推演结果对比'}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl p-3 bg-slate-50 border border-slate-200">
                    <div className="text-[11px] font-bold text-slate-500">原实战路线</div>
                    <div className="font-extrabold text-slate-900 mt-1">{simulation.originalOutcome}</div>
                  </div>
                  <div
                    className={[
                      'rounded-xl p-3 border',
                      simulation.improved
                        ? 'bg-emerald-50 border-emerald-400'
                        : 'bg-amber-50/70 border-amber-300',
                    ].join(' ')}
                  >
                    <div className="text-[11px] font-bold text-emerald-800">新选择分支路线</div>
                    <div className="font-extrabold text-emerald-950 mt-1">{simulation.branchOutcome}</div>
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{simulation.summary}</p>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1">
                  <div className="text-[11px] font-bold text-slate-600">
                    改出后紧接着的 5 步真实牌局演变：
                  </div>
                  {simulation.branchFirstThreeMoves.map((m, idx) => (
                    <div key={idx} className="text-xs text-slate-700">
                      {idx + 1}. <strong>{m.seatName}</strong>：{m.summary}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Full Turn History Log */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4">
          <button
            type="button"
            onClick={() => setShowFullLog((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-extrabold text-slate-800"
          >
            <span>完整出牌记录（共 {finalState.history.length} 手）</span>
            <span className="text-emerald-700">{showFullLog ? '收起' : '展开查看'}</span>
          </button>

          {showFullLog && (
            <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
              {finalState.history.map((rec) => (
                <div key={rec.turnIndex} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-400 mr-1.5">#{rec.turnIndex + 1}</span>
                    <strong className={rec.action.seat === 0 ? 'text-emerald-800' : 'text-slate-800'}>
                      {getSeatName(rec.action.seat)}
                    </strong>
                    <span className="ml-2 text-slate-600">
                      {rec.action.kind === 'PASS' ? '过牌' : rec.action.evaluation?.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">剩 {rec.handCountAfter} 张</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
