import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Settings2,
  Shield,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  AIDifficulty,
  CASUAL_RULE_CONFIG,
  Card,
  DEFAULT_RULE_CONFIG,
  GameMode,
  GameState,
  RuleConfig,
  Seat,
  applyPass,
  applyPlayCards,
  completeHumanReturnTribute,
  createNewGame,
  evaluatePlayAgainstTarget,
  formatCard,
  formatRank,
  getLegalReturnTributeCards,
  getSeatName,
  startNextRound,
} from '../engine';
import {
  buildObservableContext,
  chooseAIMove,
  describeDifficulty,
  explainTurnDecision,
  generateMatchReview,
  getLiveHint,
} from '../ai';
import { SavedMatchRecord } from '../store/progressStore';
import { CardView } from '../components/CardView';
import { StackedHand } from '../components/StackedHand';

interface PlayPageProps {
  initialMode?: GameMode;
  ruleConfig: RuleConfig;
  onUpdateRuleConfig: (cfg: RuleConfig) => void;
  onMatchFinished: (finalState: GameState) => SavedMatchRecord;
  onOpenReplay: (match: SavedMatchRecord) => void;
}

const MODES: { id: GameMode; name: string; badge: string; desc: string }[] = [
  {
    id: 'tutorial',
    name: '新手教学局',
    badge: '强烈推荐新手',
    desc: '全程自动开启实时提示与每步战术解释，边打边懂牌权与队友配合。',
  },
  {
    id: 'practice',
    name: '单人实战练习',
    badge: '标准单局',
    desc: '与 3 名真实合作 AI 对局，可随时切换难度与查看「为什么这样出」。',
  },
  {
    id: 'free',
    name: '自由练习场',
    badge: '自主开关提示',
    desc: '默认关闭提示考验独立判断，随时可一键呼出 AI 建议复核思路。',
  },
  {
    id: 'match',
    name: '完整升级赛',
    badge: '打 2 → 过 A',
    desc: '按苏皖国标连续升级，体验双下升 3 级、进贡、抗贡与还贡完整赛制。',
  },
];

const DIFFICULTIES: AIDifficulty[] = ['beginner', 'normal', 'intermediate', 'advanced', 'expert'];

const RANK_LABELS = ['头游', '二游', '三游', '下游'];

export const PlayPage: React.FC<PlayPageProps> = ({
  initialMode,
  ruleConfig,
  onUpdateRuleConfig,
  onMatchFinished,
  onOpenReplay,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>(initialMode ?? 'tutorial');
  const [selectedDiff, setSelectedDiff] = useState<AIDifficulty>('beginner');
  const [showRuleDrawer, setShowRuleDrawer] = useState(false);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortMode, setSortMode] = useState<'rank' | 'bombs_first'>('rank');
  const [hintsEnabled, setHintsEnabled] = useState<boolean>(true);
  const [showHintPanel, setShowHintPanel] = useState<boolean>(true);
  const [errorToast, setErrorToast] = useState<string | null>(null);
  const [whyText, setWhyText] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<SavedMatchRecord | null>(null);
  const savedMatchIdRef = useRef<string | null>(null);

  const startGame = (mode = selectedMode, difficulty = selectedDiff) => {
    const newGame = createNewGame({
      mode,
      difficulty,
      config: ruleConfig,
      firstSeat: 0,
    });
    setGameState(newGame);
    setSelectedIds(new Set());
    setHintsEnabled(mode !== 'free');
    setShowHintPanel(mode === 'tutorial');
    setWhyText(null);
    setErrorToast(null);
    setSavedRecord(null);
    savedMatchIdRef.current = null;
  };

  // Drive AI turns automatically with smooth human-readable pacing
  useEffect(() => {
    if (!gameState || gameState.phase !== 'playing') return;
    if (gameState.currentSeat === 0) return;

    const timer = window.setTimeout(() => {
      setGameState((curr) => {
        if (!curr || curr.phase !== 'playing' || curr.currentSeat === 0) return curr;
        const seat = curr.currentSeat;
        const decision = chooseAIMove(buildObservableContext(curr, seat, curr.difficulty));
        if (decision.kind === 'PASS') {
          return applyPass(curr, seat, decision.reason);
        }
        return applyPlayCards(curr, seat, decision.cards, decision.reason);
      });
    }, 620);

    return () => window.clearTimeout(timer);
  }, [gameState]);

  // Persist completed match & build review once per round end
  useEffect(() => {
    if (
      gameState &&
      (gameState.phase === 'round_over' || gameState.phase === 'match_over') &&
      savedMatchIdRef.current !== `${gameState.id}-r${gameState.roundNumber}`
    ) {
      savedMatchIdRef.current = `${gameState.id}-r${gameState.roundNumber}`;
      const rec = onMatchFinished(gameState);
      setSavedRecord(rec);
    }
  }, [gameState, onMatchFinished]);

  const liveHint = useMemo(() => {
    if (!gameState || gameState.phase !== 'playing' || gameState.currentSeat !== 0) return null;
    if (!hintsEnabled) return null;
    return getLiveHint(gameState, 0);
  }, [gameState, hintsEnabled]);

  const selectedCards = useMemo(() => {
    if (!gameState) return [];
    return gameState.hands[0].filter((c) => selectedIds.has(c.id));
  }, [gameState, selectedIds]);

  const selectedEval = useMemo(() => {
    if (!gameState || selectedCards.length === 0) return null;
    return evaluatePlayAgainstTarget(
      selectedCards,
      gameState.lastPlay?.evaluation ?? null,
      gameState.levelRank,
      gameState.config
    );
  }, [gameState, selectedCards]);

  const toggleCard = (card: Card) => {
    setErrorToast(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
  };

  const selectMany = (cards: Card[]) => {
    setErrorToast(null);
    setSelectedIds((prev) => {
      const allAlready = cards.every((c) => prev.has(c.id));
      const next = new Set(prev);
      if (allAlready) {
        cards.forEach((c) => next.delete(c.id));
      } else {
        next.clear();
        cards.forEach((c) => next.add(c.id));
      }
      return next;
    });
  };

  const handleHumanPlay = () => {
    if (!gameState || gameState.currentSeat !== 0 || gameState.phase !== 'playing') return;
    if (selectedCards.length === 0) {
      setErrorToast('请先点选要出的扑克牌，或点击「智能提示」帮你选牌。');
      return;
    }
    if (!selectedEval) {
      setErrorToast(
        gameState.lastPlay
          ? `选中的牌无法压过当前桌面「${gameState.lastPlay.evaluation?.label ?? ''}」，请换牌或选择过牌。`
          : '选中的牌不是合法的掼蛋牌型，请检查张数与组合。'
      );
      return;
    }
    const nextState = applyPlayCards(gameState, 0, selectedCards, `玩家打出 ${selectedEval.label}`);
    setGameState(nextState);
    setSelectedIds(new Set());
    setErrorToast(null);
    setWhyText(null);
  };

  const handleHumanPass = () => {
    if (!gameState || gameState.currentSeat !== 0 || gameState.phase !== 'playing') return;
    if (!gameState.lastPlay) {
      setErrorToast('当前是你主动领出，必须出一手合法牌，不能过牌。');
      return;
    }
    const nextState = applyPass(gameState, 0, '玩家选择过牌');
    setGameState(nextState);
    setSelectedIds(new Set());
    setErrorToast(null);
    setWhyText(null);
  };

  const handleApplyHint = () => {
    if (!gameState || gameState.currentSeat !== 0 || gameState.phase !== 'playing') return;
    const hint = getLiveHint(gameState, 0);
    setShowHintPanel(true);
    if (hint.recommended.kind === 'PLAY') {
      setSelectedIds(new Set(hint.recommended.cards.map((c) => c.id)));
      setErrorToast(null);
    } else {
      setSelectedIds(new Set());
      setErrorToast(`建议本手过牌：${hint.recommended.reason}`);
    }
  };

  const handleAskWhy = () => {
    if (!gameState || gameState.history.length === 0) return;
    const lastRec = gameState.history[gameState.history.length - 1];
    const explanation = explainTurnDecision(lastRec, gameState);
    const actor = getSeatName(lastRec.action.seat);
    setShowHintPanel(false);
    setWhyText(`【${actor}刚刚这手解析】${explanation}`);
  };

  const handleReturnTribute = (card: Card) => {
    if (!gameState || gameState.phase !== 'tribute') return;
    const next = completeHumanReturnTribute(gameState, card);
    setGameState(next);
  };

  const handleNextRound = () => {
    if (!gameState) return;
    const next = startNextRound(gameState);
    setGameState(next);
    setSelectedIds(new Set());
    setWhyText(null);
    setErrorToast(null);
    setSavedRecord(null);
  };

  // ================= LOBBY VIEW =================
  if (!gameState) {
    return (
      <div className="pb-24">
        <header className="felt-banner text-white px-4 pt-5 pb-5 safe-pt rounded-b-3xl shadow-md">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-amber-300">核心模块三 · 本地合作 AI 实战</div>
              <h1 className="text-xl font-black mt-0.5">四人掼蛋牌桌（不作弊 · 真配合）</h1>
              <p className="text-xs text-emerald-100/90 mt-1">
                AI 仅根据公开出牌记录决策，懂让路、懂喂牌、懂留炸；每局自动生成关键回合复盘！
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRuleDrawer((v) => !v)}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20"
            >
              <Settings2 className="w-4 h-4" />
              规则配置
            </button>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
          {/* Configurable RuleConfig drawer */}
          {showRuleDrawer && (
            <section className="bg-white rounded-2xl border border-amber-300 p-4 shadow-sm space-y-3 animate-card-pop">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                  <Shield className="w-4 h-4 text-emerald-700" />
                  可配置规则模块（苏皖国标默认）
                </div>
                <button
                  type="button"
                  onClick={() => setShowRuleDrawer(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateRuleConfig(DEFAULT_RULE_CONFIG)}
                  className={[
                    'flex-1 text-xs font-bold py-2 rounded-xl border',
                    ruleConfig.presetName === 'national_standard'
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-slate-50 text-slate-700 border-slate-200',
                  ].join(' ')}
                >
                  苏皖国标标准（推荐）
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateRuleConfig(CASUAL_RULE_CONFIG)}
                  className={[
                    'flex-1 text-xs font-bold py-2 rounded-xl border',
                    ruleConfig.presetName === 'casual_beginner'
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-slate-50 text-slate-700 border-slate-200',
                  ].join(' ')}
                >
                  新手宽松版（免进贡）
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { key: 'enableWildcard', label: '启用红桃级牌逢人配' },
                  { key: 'enableTribute', label: '多局升级启用进贡 / 抗贡 / 还贡' },
                  { key: 'strictAcePass', label: '打 A 需 1+2 或 1+3 才算过关' },
                  { key: 'enableJieFeng', label: '启用队友接风规则' },
                ].map((item) => {
                  const k = item.key as keyof RuleConfig;
                  const val = Boolean(ruleConfig[k]);
                  return (
                    <label
                      key={item.key}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-700">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={val}
                        onChange={(e) =>
                          onUpdateRuleConfig({
                            ...ruleConfig,
                            presetName: 'custom',
                            [k]: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-emerald-700"
                      />
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* 4 Game Modes */}
          <section className="space-y-2">
            <h2 className="text-sm font-extrabold text-slate-900">1. 选择对局模式</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MODES.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMode(m.id)}
                    className={[
                      'text-left rounded-2xl border p-3.5 transition',
                      active
                        ? 'bg-emerald-50/90 border-emerald-600 ring-2 ring-emerald-500/30'
                        : 'bg-white border-slate-200 hover:border-emerald-400',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{m.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {m.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{m.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5 AI Difficulty Levels */}
          <section className="space-y-2">
            <h2 className="text-sm font-extrabold text-slate-900">2. 选择 AI 对手与队友水平</h2>
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
              <div className="grid grid-cols-5 gap-1.5">
                {DIFFICULTIES.map((d) => {
                  const info = describeDifficulty(d);
                  const active = selectedDiff === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDiff(d)}
                      className={[
                        'py-2 px-1 rounded-xl text-xs font-bold border transition text-center',
                        active
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400',
                      ].join(' ')}
                    >
                      {info.name}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                <strong className="text-emerald-800">{describeDifficulty(selectedDiff).name}：</strong>
                {describeDifficulty(selectedDiff).desc}
              </p>
            </div>
          </section>

          <button
            type="button"
            onClick={() => startGame()}
            className="w-full py-3.5 rounded-2xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-base shadow-md flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <Play className="w-5 h-5 fill-current" />
            发牌开局（每人 27 张）
          </button>
        </div>
      </div>
    );
  }

  // ================= LIVE TABLE VIEW =================
  const seatLastAction = (seat: Seat) => {
    for (let i = gameState.trickPlays.length - 1; i >= 0; i--) {
      if (gameState.trickPlays[i].seat === seat) return gameState.trickPlays[i];
    }
    return null;
  };

  const getRankBadge = (seat: Seat) => {
    const idx = gameState.finishOrder.indexOf(seat);
    return idx >= 0 ? RANK_LABELS[idx] : null;
  };

  const isMyTurn = gameState.phase === 'playing' && gameState.currentSeat === 0;
  const roundOver = gameState.phase === 'round_over' || gameState.phase === 'match_over';
  const legalReturnCards =
    gameState.phase === 'tribute'
      ? getLegalReturnTributeCards(gameState.hands[0], gameState.levelRank, gameState.config)
      : [];

  const renderSeatChip = (seat: Seat, align: 'top' | 'left' | 'right') => {
    const isActive = gameState.phase === 'playing' && gameState.currentSeat === seat;
    const isPartner = seat === 2;
    const count = gameState.hands[seat].length;
    const rankBadge = getRankBadge(seat);
    const lastAct = seatLastAction(seat);

    return (
      <div
        className={[
          'rounded-2xl px-2.5 py-2 border backdrop-blur-xs transition flex flex-col gap-1',
          align === 'top' ? 'items-center min-w-[140px]' : 'items-center min-w-[92px] max-w-[118px]',
          isActive
            ? 'bg-amber-400/25 border-amber-300 ring-2 ring-amber-300/60'
            : isPartner
              ? 'bg-emerald-950/65 border-emerald-400/45'
              : 'bg-black/35 border-white/15',
        ].join(' ')}
      >
        <div className="flex items-center gap-1 text-[11px] font-bold text-white">
          {isPartner && <Users className="w-3 h-3 text-amber-300" />}
          <span>{seat === 2 ? '北家·队友' : seat === 1 ? '东家·对手' : '西家·对手'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {rankBadge ? (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-amber-950">
              {rankBadge}
            </span>
          ) : (
            <span
              className={[
                'text-xs font-black px-2 py-0.5 rounded-full',
                count <= 4
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-black/40 text-amber-200',
              ].join(' ')}
            >
              剩 {count} 张
            </span>
          )}
        </div>
        {lastAct && (
          <div className="text-[10px] font-semibold text-emerald-100/95 truncate max-w-full">
            {lastAct.kind === 'PASS' ? '不出' : lastAct.evaluation?.label}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-dvh felt-surface text-white pb-24 flex flex-col">
      {/* Top Status Bar */}
      <div className="bg-black/35 border-b border-white/10 px-3 py-2 safe-pt">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGameState(null)}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold"
            >
              退出牌桌
            </button>
            <span className="font-black text-amber-300 bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 rounded-full">
              打 {formatRank(gameState.levelRank)} · ♥{formatRank(gameState.levelRank)}配
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] text-emerald-200">
              我方打{formatRank(gameState.teamALevel)} : 对手打{formatRank(gameState.teamBLevel)}
            </span>
            <button
              type="button"
              onClick={() => {
                setHintsEnabled((v) => !v);
                setShowHintPanel((v) => !v);
              }}
              className={[
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border',
                hintsEnabled
                  ? 'bg-amber-400 text-amber-950 border-amber-300'
                  : 'bg-white/10 text-emerald-100 border-white/20',
              ].join(' ')}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {hintsEnabled ? '提示开' : '提示关'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Table Arena */}
      <div className="max-w-3xl w-full mx-auto px-3 pt-2.5 flex-1 flex flex-col justify-between gap-2.5">
        {/* Top Seat (Partner North) */}
        <div className="flex justify-center">{renderSeatChip(2, 'top')}</div>

        {/* Middle Row: West + Center Table Play + East */}
        <div className="flex items-center justify-between gap-2 min-h-[126px]">
          {renderSeatChip(3, 'left')}

          {/* Center Felt Play Area */}
          <div className="flex-1 flex flex-col items-center justify-center text-center px-1 min-w-0">
            {gameState.jieFengNotice && (
              <div className="mb-2 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-[11px] font-black shadow-md animate-card-pop">
                {gameState.jieFengNotice}
              </div>
            )}

            {gameState.tribute.status === 'anti_tribute' && gameState.history.length === 0 && (
              <div className="mb-2 px-3 py-1 rounded-xl bg-amber-500/25 border border-amber-300/60 text-amber-100 text-[11px] font-bold">
                {gameState.tribute.antiTributeReason}
              </div>
            )}

            {gameState.lastPlay ? (
              <div className="space-y-1.5 animate-card-pop">
                <div className="text-[11px] font-bold text-amber-200">
                  {getSeatName(gameState.lastPlay.seat)} 出牌 · {gameState.lastPlay.evaluation?.label}
                </div>
                <div className="flex flex-wrap justify-center gap-1">
                  {gameState.lastPlay.cards.map((c) => (
                    <CardView
                      key={c.id}
                      card={c}
                      levelRank={gameState.levelRank}
                      config={gameState.config}
                      size="sm"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="px-4 py-3 rounded-2xl bg-black/20 border border-white/10 text-xs text-emerald-100/90">
                {roundOver
                  ? '本局已分胜负！'
                  : gameState.phase === 'tribute'
                    ? '等待还贡完成后开局'
                    : isMyTurn
                      ? '轮到你主动领出！请选出任意合法牌型'
                      : `等待 ${getSeatName(gameState.currentSeat)} 领出…`}
              </div>
            )}

            {/* "Why this play" trigger whenever there is at least 1 turn */}
            {gameState.history.length > 0 && !roundOver && (
              <button
                type="button"
                onClick={handleAskWhy}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-black/35 hover:bg-black/50 border border-white/15 text-emerald-100"
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
                为什么这样出？
              </button>
            )}
          </div>

          {renderSeatChip(1, 'right')}
        </div>

        {/* "Why this play" Explanation Box */}
        {whyText && (
          <div className="bg-slate-900/90 border border-amber-300/50 rounded-2xl p-3 text-xs text-amber-50 flex items-start justify-between gap-2 animate-card-pop">
            <span className="leading-relaxed">{whyText}</span>
            <button
              type="button"
              onClick={() => setWhyText(null)}
              className="text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Tribute Return Prompt */}
        {gameState.phase === 'tribute' && (
          <div className="bg-amber-950/90 border border-amber-400 rounded-2xl p-4 space-y-2.5 shadow-lg">
            <div className="text-sm font-black text-amber-300">进贡与还贡阶段</div>
            <p className="text-xs text-amber-100 leading-relaxed">
              你收到了对手进贡的最大牌：
              {gameState.tribute.records
                .filter((r) => r.toSeat === 0)
                .map((r) => `${getSeatName(r.fromSeat)} → ${formatCard(r.tributeCard)}`)
                .join('；')}
              。请从下方选择一张 <strong>点数 ≤ 10 的普通牌</strong> 还贡给对手：
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {legalReturnCards.map((c) => (
                <CardView
                  key={c.id}
                  card={c}
                  levelRank={gameState.levelRank}
                  size="sm"
                  onClick={() => handleReturnTribute(c)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Round Over / Match Over Card */}
        {roundOver && gameState.lastRoundResult && (
          <div className="bg-white text-slate-900 rounded-2xl border-2 border-amber-400 p-4 shadow-xl space-y-3 animate-card-pop">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <h2 className="text-base font-black">
                  {gameState.lastRoundResult.winnerTeam === 'A' ? '本局己方获胜！' : '本局对手获胜'}
                </h2>
              </div>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                {gameState.lastRoundResult.outcomeType === 'double_down'
                  ? '双下 (+3级)'
                  : gameState.lastRoundResult.outcomeType === 'single_down'
                    ? '单下 (+2级)'
                    : '平局 (+1级)'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
              {gameState.lastRoundResult.finishOrder.map((seat, i) => (
                <div
                  key={seat}
                  className={[
                    'rounded-xl py-1.5 px-1 border font-bold',
                    seat === 0 || seat === 2
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700',
                  ].join(' ')}
                >
                  <div className="text-[10px] text-slate-500">{RANK_LABELS[i]}</div>
                  <div className="truncate">{seat === 0 ? '我' : getSeatName(seat).split(' ')[0]}</div>
                </div>
              ))}
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5 border border-slate-200">
              升级变动：我方 打{formatRank(gameState.lastRoundResult.teamALevelBefore)} → 打
              {formatRank(gameState.lastRoundResult.teamALevelAfter)} ｜ 对手 打
              {formatRank(gameState.lastRoundResult.teamBLevelBefore)} → 打
              {formatRank(gameState.lastRoundResult.teamBLevelAfter)}
              {gameState.lastRoundResult.aceFailedNote && (
                <div className="text-amber-800 font-semibold mt-1">
                  {gameState.lastRoundResult.aceFailedNote}
                </div>
              )}
              {gameState.lastRoundResult.matchWinner && (
                <div className="text-emerald-700 font-black mt-1">
                  🎉 {gameState.lastRoundResult.matchWinner === 'A' ? '恭喜己方成功过 A 夺得整场总冠军！' : '对手成功过 A 赢得本场比赛！'}
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => {
                  const rec =
                    savedRecord ?? {
                      id: gameState.id,
                      playedAt: new Date().toISOString(),
                      mode: gameState.mode,
                      difficulty: gameState.difficulty,
                      levelRank: gameState.levelRank,
                      winnerTeam: gameState.lastRoundResult!.winnerTeam,
                      outcomeLabel: '本局复盘',
                      accuracyScore: 80,
                      finalState: gameState,
                      review: generateMatchReview(gameState),
                    };
                  onOpenReplay(rec);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Sparkles className="w-4 h-4" />
                查看深度复盘与 3 个关键回合重演
              </button>

              {gameState.mode === 'match' && gameState.phase !== 'match_over' ? (
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
                >
                  进入第 {gameState.roundNumber + 1} 局（升级/进贡）→
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
                >
                  再来一局
                </button>
              )}
            </div>
          </div>
        )}

        {/* Live Beginner Hint Panel */}
        {isMyTurn && liveHint && showHintPanel && (
          <div className="bg-black/45 border border-amber-300/45 rounded-2xl p-3 text-xs space-y-1.5 animate-card-pop">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-extrabold text-amber-300">
                <Lightbulb className="w-4 h-4" />
                新手战术提示（可出 {liveHint.legalPlays.length} 种组合）
              </div>
              <button
                type="button"
                onClick={() => setShowHintPanel(false)}
                className="text-emerald-200/80 hover:text-white text-[11px]"
              >
                收起
              </button>
            </div>
            <div className="text-white leading-relaxed">
              <strong>推荐：</strong>
              <span className="text-amber-200 font-bold">
                {liveHint.recommended.kind === 'PASS'
                  ? '过牌让路'
                  : liveHint.recommended.evaluation?.label}
              </span>
              —— {liveHint.recommended.reason}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-emerald-100/90">
              <div>• 队友配合：{liveHint.partnerAdvice}</div>
              <div>• 炸弹建议：{liveHint.bombAdvice}</div>
            </div>
          </div>
        )}

        {/* Error / Feedback Toast */}
        {errorToast && (
          <div className="bg-rose-950/90 border border-rose-400/60 text-rose-100 rounded-xl px-3 py-2 text-xs text-center">
            {errorToast}
          </div>
        )}

        {/* Action Controls Bar */}
        {!roundOver && gameState.phase === 'playing' && (
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSortMode((m) => (m === 'rank' ? 'bombs_first' : 'rank'))}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-black/35 hover:bg-black/50 border border-white/15 text-[11px] font-bold"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                {sortMode === 'rank' ? '理炸弹' : '按点数'}
              </button>
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={handleApplyHint}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/50 text-amber-200 text-[11px] font-bold disabled:opacity-40"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                提示选牌
              </button>
              {selectedIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 text-[11px] font-bold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  重选
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                disabled={!isMyTurn || !gameState.lastPlay}
                onClick={handleHumanPass}
                className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-extrabold disabled:opacity-35"
              >
                过牌
              </button>
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={handleHumanPlay}
                className={[
                  'px-5 py-2 rounded-xl text-xs font-black shadow-md transition disabled:opacity-40',
                  selectedEval
                    ? 'bg-amber-400 hover:bg-amber-300 text-amber-950'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-emerald-950',
                ].join(' ')}
              >
                {selectedEval ? `出牌 · ${selectedEval.label}` : '出牌'}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Player Stacked 27-Card Hand */}
        <div className="bg-black/25 border border-white/10 rounded-2xl p-2">
          <div className="flex items-center justify-between px-1 pb-1 text-[11px] text-emerald-200">
            <span className="font-bold">
              我的手牌（剩 {gameState.hands[0].length} 张）
              {isMyTurn && <span className="ml-2 text-amber-300">● 轮到你出牌</span>}
            </span>
            <span className="text-[10px] text-emerald-200/80">点列顶角标可全选同点数</span>
          </div>
          <StackedHand
            hand={gameState.hands[0]}
            selectedIds={selectedIds}
            levelRank={gameState.levelRank}
            config={gameState.config}
            sortMode={sortMode}
            disabled={!isMyTurn}
            onToggleCard={toggleCard}
            onSelectMany={selectMany}
          />
        </div>
      </div>
    </div>
  );
};
