import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { Card, LevelRank, Rank } from '../engine/types';
import { formatRank, getRankPower, isWildcard, makeCard } from '../engine/deck';
import { evaluateHand } from '../engine/handEvaluator';
import {
  HAND_TYPE_GUIDES,
  LESSON3_BUILD_CHALLENGES,
  LESSON4_CASES,
  LESSON5_WILDCARD_CHALLENGES,
  LESSON_LIST,
  SandboxBuildChallenge,
} from '../data/lessons';
import { CardView } from '../components/CardView';
import { LearningProfile } from '../store/progressStore';

interface LessonsPageProps {
  profile: LearningProfile;
  initialLessonId?: number;
  onCompleteLesson: (lessonId: number) => void;
  onGoToTrainer: (mode?: string) => void;
  onGoToPlay: (mode?: string) => void;
}

const SandboxChallengeBox: React.FC<{
  challenge: SandboxBuildChallenge;
  onSolved?: () => void;
}> = ({ challenge, onSolved }) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showHint, setShowHint] = useState(false);

  const toggle = (card: Card) => {
    setFeedback(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
  };

  const check = () => {
    const picked = challenge.hand.filter((c) => selectedIds.has(c.id));
    if (picked.length === 0) {
      setFeedback({ ok: false, text: '请先点击下方扑克牌选出你要组合的牌。' });
      return;
    }
    const ev = evaluateHand(picked, challenge.levelRank);
    if (!ev) {
      setFeedback({
        ok: false,
        text: '你选的这几张目前不能构成合法掼蛋牌型。可以点「查看提示」对照牌型条件再试一次！',
      });
      return;
    }
    if (ev.type === challenge.targetType) {
      setFeedback({
        ok: true,
        text: `识别为「${ev.label}」！${challenge.successNote}`,
      });
      onSolved?.();
    } else {
      setFeedback({
        ok: false,
        text: `你组出的是合法牌型「${ev.label}」，但本题目标是组出指定牌型，请调整选牌再试！`,
      });
    }
  };

  return (
    <div className="bg-emerald-950 text-white rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-amber-300">{challenge.title}</div>
          <div className="text-xs text-emerald-100/90 mt-0.5">{challenge.instruction}</div>
        </div>
        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-200"
        >
          {showHint ? '隐藏提示' : '查看提示'}
        </button>
      </div>

      {showHint && (
        <div className="text-xs bg-amber-400/15 border border-amber-300/30 text-amber-100 rounded-xl px-3 py-2">
          提示：{challenge.hint}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-1 pt-3 pb-1">
        {challenge.hand.map((card) => (
          <CardView
            key={card.id}
            card={card}
            levelRank={challenge.levelRank}
            size="sm"
            selected={selectedIds.has(card.id)}
            onClick={() => toggle(card)}
          />
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedIds(new Set());
            setFeedback(null);
          }}
          className="text-xs px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-100"
        >
          清空重选
        </button>
        <button
          type="button"
          onClick={check}
          className="flex-1 text-xs font-bold px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 transition"
        >
          检验我的组合（已选 {selectedIds.size} 张）
        </button>
      </div>

      {feedback && (
        <div
          className={[
            'rounded-xl px-3 py-2.5 text-xs leading-relaxed flex items-start gap-2',
            feedback.ok
              ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-100'
              : 'bg-rose-500/20 border border-rose-400/40 text-rose-100',
          ].join(' ')}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
};

export const LessonsPage: React.FC<LessonsPageProps> = ({
  profile,
  initialLessonId,
  onCompleteLesson,
  onGoToTrainer,
  onGoToPlay,
}) => {
  const [activeLesson, setActiveLesson] = useState<number | null>(initialLessonId ?? null);

  // Lesson 1 interactive seat highlight
  const [selectedSeat, setSelectedSeat] = useState<'south' | 'north' | 'east' | 'west'>('south');

  // Lesson 2 interactive card explorer
  const [demoLevel, setDemoLevel] = useState<LevelRank>(2);
  const [inspectedCard, setInspectedCard] = useState<Card>(makeCard('H', 2));

  // Lesson 3 selected hand guide & sandbox index
  const [selectedGuideIdx, setSelectedGuideIdx] = useState(0);
  const [l3SandboxIdx, setL3SandboxIdx] = useState(0);

  // Lesson 4 case responses
  const [l4Answers, setL4Answers] = useState<Record<string, boolean>>({});
  const [l4TopicFilter, setL4TopicFilter] = useState<string>('全部');

  // Lesson 5 wildcard sandbox index
  const [l5SandboxIdx, setL5SandboxIdx] = useState(0);

  // Lesson 6 interactive tribute scenario simulator
  const [tributeSim, setTributeSim] = useState<'double' | 'single' | 'anti' | 'flat'>('double');

  const explorerCards = useMemo(() => {
    // Ensure current level's Red Heart & Spade cards are shown dynamically
    const base: Card[] = [
      makeCard('J', 16),
      makeCard('J', 15),
      makeCard('H', demoLevel),
      makeCard('S', demoLevel),
      ...([14, 13, 12, 11, 10, 7, 5, 3, 2] as Rank[])
        .filter((r) => r !== demoLevel)
        .map((r, i) => makeCard((['S', 'H', 'C', 'D'] as const)[i % 4], r)),
    ];
    return base;
  }, [demoLevel]);

  const explainInspectedCard = (card: Card, level: LevelRank) => {
    if (card.rank === 16) {
      return {
        title: '大王（全场最大单牌）',
        power: '单张牌力第 1 名',
        desc: '整副 108 张牌中共有 2 张大王。两张大王 + 两张小王可组成无敌的「天王炸」；败方若抓齐 2 张大王还可触发「抗贡」！',
      };
    }
    if (card.rank === 15) {
      return {
        title: '小王（仅次于大王）',
        power: '单张牌力第 2 名',
        desc: '压制所有级牌与普通牌。注意：1 张大王 + 1 张小王不能组成对子，必须两张小王才算对子。',
      };
    }
    if (isWildcard(card, level)) {
      return {
        title: `红桃 ${formatRank(level)} —— 逢人配（本局灵魂牌！）`,
        power: '单张牌力第 3 名（同级牌）+ 万能配牌',
        desc: `当前打 ${formatRank(level)}，两张红桃 ${formatRank(level)} 是逢人配！除不能变成大/小王外，可以顶替任意普通牌组成同花顺、炸弹、钢板、连对等强牌。`,
      };
    }
    if (card.rank === level) {
      return {
        title: `${formatRank(level)} —— 当前级牌（主牌）`,
        power: '单张牌力第 3 名（大于 A，小于小王）',
        desc: `只要当前打 ${formatRank(level)}，♠/♣/♦/♥ 四种花色的 ${formatRank(level)} 全都晋升为「级牌」，单张、对子、三张、炸弹全部大过 A！`,
      };
    }
    return {
      title: `普通牌 ${formatRank(card.rank)}`,
      power: `自然牌力值 ${getRankPower(card.rank, level)}（小于当前级牌 ${formatRank(level)}）`,
      desc:
        card.rank === 14
          ? 'A 在普通牌中最大（但小于当前级牌），在顺子里既可以作 1（A2345）也可以作最大（10JQKA）。'
          : card.rank >= 11
            ? 'J / Q / K 属于高位普通牌，是组成大对子、大三带二和高端顺子的主力。'
            : '数字小牌单张较弱，实战中尽量通过顺子、连对、三带二翅膀把它们成批消掉。',
    };
  };

  if (activeLesson === null) {
    return (
      <div className="pb-24">
        <header className="felt-banner text-white px-4 pt-5 pb-5 safe-pt rounded-b-3xl shadow-md">
          <div className="max-w-3xl mx-auto">
            <div className="text-xs font-bold text-amber-300">核心模块一 · 零基础入门课堂</div>
            <h1 className="text-xl font-black mt-1">6 课从零学会标准掼蛋</h1>
            <p className="text-xs text-emerald-100/90 mt-1">
              每一课都有真实可点击扑克牌、动态图示与亲手组牌互动，不背枯燥说明书。
            </p>
            <div className="mt-3 bg-black/25 rounded-xl p-2.5 flex items-center justify-between text-xs">
              <span>已完成进度：{profile.completedLessons.length} / 6 课</span>
              <div className="w-28 h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full transition-all"
                  style={{ width: `${(profile.completedLessons.length / 6) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 mt-4 space-y-2.5">
          {LESSON_LIST.map((lesson) => {
            const done = profile.completedLessons.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveLesson(lesson.id)}
                className="w-full text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 p-4 shadow-xs transition flex items-center gap-3.5"
              >
                <div
                  className={[
                    'w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0',
                    done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200',
                  ].join(' ')}
                >
                  {done ? <CheckCircle2 className="w-5 h-5" /> : lesson.id}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm text-slate-900">{lesson.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      {lesson.tag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{lesson.subtitle}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-400">{lesson.duration}</div>
                  <ChevronRight className="w-4 h-4 text-slate-400 ml-auto mt-1" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const currentMeta = LESSON_LIST.find((l) => l.id === activeLesson)!;
  const isDone = profile.completedLessons.includes(activeLesson);
  const inspectedInfo = explainInspectedCard(inspectedCard, demoLevel);
  const activeGuide = HAND_TYPE_GUIDES[selectedGuideIdx];

  const topics4 = ['全部', '基础接牌规则', '不同牌型不可互压', '炸弹与同花顺排序', '拆牌与让牌判断'];
  const filteredL4 =
    l4TopicFilter === '全部'
      ? LESSON4_CASES
      : LESSON4_CASES.filter((c) => c.topic === l4TopicFilter);

  return (
    <div className="pb-24">
      {/* Sticky lesson header */}
      <div className="sticky top-0 z-30 bg-emerald-950 text-white px-4 py-3 safe-pt shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveLesson(null)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            课程目录
          </button>
          <div className="text-sm font-extrabold truncate">{currentMeta.title}</div>
          <span className="text-[11px] text-amber-300 font-bold shrink-0">
            {activeLesson}/6
          </span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 mt-4 space-y-4">
        {/* ================= LESSON 1 ================= */}
        {activeLesson === 1 && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">1. 什么是掼蛋？为什么用 108 张牌？</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                掼蛋起源于江苏淮安、风靡苏皖与全国的<strong>四人扑克团队竞技游戏</strong>。使用<strong>两副完整扑克牌（54 × 2 = 108 张）</strong>，四个人平分，每人整整 <strong>27 张牌</strong>，不留底牌。
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-emerald-50 rounded-xl p-2.5 border border-emerald-100">
                  <div className="text-lg font-black text-emerald-800">4 人</div>
                  <div className="text-[11px] text-slate-600">2 对 2 结对</div>
                </div>
                <div className="bg-amber-50 rounded-xl p-2.5 border border-amber-100">
                  <div className="text-lg font-black text-amber-700">108 张</div>
                  <div className="text-[11px] text-slate-600">每人 27 张</div>
                </div>
                <div className="bg-sky-50 rounded-xl p-2.5 border border-sky-100">
                  <div className="text-lg font-black text-sky-700">2 → A</div>
                  <div className="text-[11px] text-slate-600">逐级升级夺冠</div>
                </div>
              </div>
            </div>

            {/* Interactive 4-seat teammate diagram */}
            <div className="felt-surface rounded-2xl p-4 text-white space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  <Users className="w-4 h-4 text-amber-300" />
                  互动图示：点击座位看队友与对手关系
                </div>
                <span className="text-[11px] text-emerald-200">对家 = 队友</span>
              </div>

              <div className="grid grid-cols-3 grid-rows-3 gap-2 items-center justify-items-center py-2">
                <div />
                <button
                  type="button"
                  onClick={() => setSelectedSeat('north')}
                  className={[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition w-full max-w-[120px]',
                    selectedSeat === 'north' || selectedSeat === 'south'
                      ? 'bg-emerald-500/35 border-amber-300 text-white ring-2 ring-amber-300/60'
                      : 'bg-black/30 border-white/15 text-emerald-100',
                  ].join(' ')}
                >
                  北家（队友）
                  <div className="text-[10px] text-amber-200 font-normal">A 队 · 27 张</div>
                </button>
                <div />

                <button
                  type="button"
                  onClick={() => setSelectedSeat('west')}
                  className={[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition w-full max-w-[110px]',
                    selectedSeat === 'west' || selectedSeat === 'east'
                      ? 'bg-rose-500/35 border-rose-300 text-white ring-2 ring-rose-300/60'
                      : 'bg-black/30 border-white/15 text-emerald-100',
                  ].join(' ')}
                >
                  西家（对手）
                  <div className="text-[10px] text-rose-200 font-normal">B 队 · 27 张</div>
                </button>

                <div className="w-20 h-20 rounded-full border-2 border-dashed border-amber-300/50 flex flex-col items-center justify-center text-center bg-black/20">
                  <span className="text-[10px] text-amber-200 font-bold">逆时针</span>
                  <span className="text-base leading-none my-0.5">↺</span>
                  <span className="text-[10px] text-emerald-200">轮流出牌</span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSeat('east')}
                  className={[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition w-full max-w-[110px]',
                    selectedSeat === 'east' || selectedSeat === 'west'
                      ? 'bg-rose-500/35 border-rose-300 text-white ring-2 ring-rose-300/60'
                      : 'bg-black/30 border-white/15 text-emerald-100',
                  ].join(' ')}
                >
                  东家（对手）
                  <div className="text-[10px] text-rose-200 font-normal">B 队 · 27 张</div>
                </button>

                <div />
                <button
                  type="button"
                  onClick={() => setSelectedSeat('south')}
                  className={[
                    'px-3 py-2 rounded-xl text-xs font-bold border transition w-full max-w-[120px]',
                    selectedSeat === 'south' || selectedSeat === 'north'
                      ? 'bg-emerald-500/35 border-amber-300 text-white ring-2 ring-amber-300/60'
                      : 'bg-black/30 border-white/15 text-emerald-100',
                  ].join(' ')}
                >
                  我 · 南家
                  <div className="text-[10px] text-amber-200 font-normal">A 队 · 27 张</div>
                </button>
                <div />
              </div>

              <div className="bg-black/30 rounded-xl p-3 text-xs text-emerald-50 leading-relaxed">
                {selectedSeat === 'south' || selectedSeat === 'north' ? (
                  <>
                    <strong className="text-amber-300">南家（你）与北家（对家）是队友！</strong>
                    你们共用一个团队目标：争取让你们两人尽快把牌出完。哪怕你手里牌不好，只要掩护对家拿第一名（头游），你们全队就能赢并升级！
                  </>
                ) : (
                  <>
                    <strong className="text-rose-300">东家与西家是对手（B 队）！</strong>
                    他们两人坐你左右两侧（东家是你下家，西家是你上家）。因为队友坐对面，你的下家永远是对手，这样才能形成「阻击下家 + 接应队友」的精彩博弈！
                  </>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h2 className="text-base font-extrabold text-slate-900">2. 终极目标：什么是「升级」？</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                双方都从 <strong>打 2</strong> 开始，按 <code className="bg-slate-100 px-1.5 py-0.5 rounded font-bold text-emerald-800">2 → 3 → 4 → … → K → A</code> 逐级往上打。
                每局谁先拿第一名（头游），哪队就赢并升级：
              </p>
              <ul className="text-xs text-slate-700 space-y-1.5 pl-1">
                <li>• <strong>双下（队友包揽第 1、第 2 名）</strong>：直接连升 <strong className="text-emerald-700">3 级</strong>（如打 2 直接跳到打 5）！</li>
                <li>• <strong>单下（队友拿到第 1、第 3 名）</strong>：升 <strong className="text-emerald-700">2 级</strong>。</li>
                <li>• <strong>平局（队友拿到第 1、第 4 名）</strong>：升 <strong className="text-emerald-700">1 级</strong>。</li>
              </ul>
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                最先成功打过「A」关的队伍，赢得整场比赛胜利！
              </p>
            </div>
          </>
        )}

        {/* ================= LESSON 2 ================= */}
        {activeLesson === 2 && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-slate-900">交互扑克牌探索器</h2>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500">切换当前级牌：</span>
                  {([2, 5, 10, 14] as LevelRank[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setDemoLevel(lvl);
                        setInspectedCard(makeCard('H', lvl));
                      }}
                      className={[
                        'text-xs font-bold px-2.5 py-1 rounded-lg border transition',
                        demoLevel === lvl
                          ? 'bg-emerald-800 text-white border-emerald-800'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400',
                      ].join(' ')}
                    >
                      打 {formatRank(lvl)}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-500">
                下面已按「当前打 {formatRank(demoLevel)}」从大到小排好队，<strong>点击任意一张扑克牌</strong>查看详细解释：
              </p>

              <div className="felt-surface rounded-2xl p-3 flex flex-wrap justify-center gap-1.5">
                {explorerCards.map((card) => (
                  <CardView
                    key={card.id}
                    card={card}
                    levelRank={demoLevel}
                    size="sm"
                    selected={inspectedCard.id === card.id}
                    onClick={() => setInspectedCard(card)}
                  />
                ))}
              </div>

              {/* Dynamic card explanation panel */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-amber-950">{inspectedInfo.title}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-300">
                    {inspectedInfo.power}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{inspectedInfo.desc}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h3 className="text-sm font-extrabold text-slate-900">三句口诀秒懂「主牌 / 级牌 / 逢人配」</h3>
              <div className="space-y-2 text-xs text-slate-700">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <strong>1. 什么是当前级牌（主牌）？</strong> 正在打几，所有的“几”就是主牌（比如打 5 时，♠5 ♥5 ♣5 ♦5 全部大于 A，仅小于大小王）。
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200">
                  <strong>2. 什么是逢人配？</strong> 在当前级牌的 4 种花色里，唯有<strong>两张红桃级牌（如打 5 时的两张 ♥5）</strong>拥有神奇的「万能配牌」能力！
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <strong>3. 单张牌力总排序：</strong>
                  <span className="font-bold text-emerald-800">
                    大王 &gt; 小王 &gt; 当前级牌 &gt; A &gt; K &gt; Q &gt; J &gt; 10 … &gt; 2
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= LESSON 3 ================= */}
        {activeLesson === 3 && (
          <>
            {/* 10 Hand Types Selector Pills */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">逐一认识全部 10 种掼蛋牌型</h2>
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {HAND_TYPE_GUIDES.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGuideIdx(idx)}
                    className={[
                      'shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl border transition',
                      selectedGuideIdx === idx
                        ? 'bg-emerald-800 text-white border-emerald-800'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400',
                    ].join(' ')}
                  >
                    {g.name}
                  </button>
                ))}
              </div>

              {/* Active Hand Type Detail Card */}
              <div className="felt-surface rounded-2xl p-4 flex flex-col items-center gap-3">
                <div className="flex flex-wrap justify-center gap-1.5">
                  {activeGuide.cards.map((c) => (
                    <CardView key={c.id} card={c} levelRank={activeGuide.levelRank} size="md" />
                  ))}
                </div>
                <div className="text-center">
                  <span className="text-sm font-black text-amber-300">{activeGuide.name}</span>
                  <span className="text-xs text-emerald-200 ml-2">（别称：{activeGuide.alias}）</span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <span className="font-bold text-slate-900">组成条件：</span>
                  <span className="text-slate-700">{activeGuide.condition}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                  <span className="font-bold text-emerald-900">实际出牌案例：</span>
                  <span className="text-emerald-900/90">{activeGuide.examplePlay}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200/80">
                  <span className="font-bold text-sky-900">压制关系：</span>
                  <span className="text-sky-900/90">{activeGuide.canBeatNote}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200">
                  <span className="font-bold text-rose-800">新手易犯错误：</span>
                  <span className="text-rose-900/90">{activeGuide.noviceMistake}</span>
                </div>
              </div>
            </div>

            {/* Interactive Build Sandbox */}
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">动手练一练：亲手组合牌型</h3>
                <div className="flex flex-wrap gap-1.5">
                  {LESSON3_BUILD_CHALLENGES.map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setL3SandboxIdx(idx)}
                      className={[
                        'shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border',
                        l3SandboxIdx === idx
                          ? 'bg-emerald-800 text-white border-emerald-800'
                          : 'bg-white text-slate-600 border-slate-200',
                      ].join(' ')}
                    >
                      第 {idx + 1} 关
                    </button>
                  ))}
                </div>
              </div>
              <SandboxChallengeBox
                key={LESSON3_BUILD_CHALLENGES[l3SandboxIdx].id}
                challenge={LESSON3_BUILD_CHALLENGES[l3SandboxIdx]}
              />
            </div>
          </>
        )}

        {/* ================= LESSON 4 ================= */}
        {activeLesson === 4 && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
              <h2 className="text-base font-extrabold text-slate-900">接牌与压制四大铁律</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <strong>1. 同牌型比主点数：</strong>单压单、对压对、钢板压钢板；三带二只比三张不比对子。
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <strong>2. 炸弹通杀普通牌：</strong>任何炸弹或同花顺都能压制非炸弹牌型。
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <strong>3. 炸弹总排序：</strong>4炸 &lt; 5炸 &lt; <span className="text-rose-700 font-bold">同花顺</span> &lt; 6炸 &lt; 7炸 &lt; 8炸 &lt; 天王炸。
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <strong>4. 拆牌与让路：</strong>开局别拆炸弹，队友占优要让路，对手快走必须拆牌硬顶！
                </div>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {topics4.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setL4TopicFilter(t)}
                  className={[
                    'shrink-0 text-xs font-bold px-3 py-1.5 rounded-xl border',
                    l4TopicFilter === t
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-200',
                  ].join(' ')}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredL4.map((item) => {
                const picked = l4Answers[item.id];
                const answered = picked !== undefined;
                const isCorrect = picked === item.canBeatAnswer;
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                        {item.topic}
                      </span>
                      <span className="text-[11px] text-slate-400">当前打 {formatRank(item.levelRank)}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                        <div className="text-[11px] font-semibold text-slate-500 mb-1.5">{item.tableDesc}</div>
                        <div className="flex flex-wrap gap-1">
                          {item.tableCards.map((c) => (
                            <CardView key={c.id} card={c} levelRank={item.levelRank} size="xs" />
                          ))}
                        </div>
                      </div>
                      <div className="bg-emerald-50/50 rounded-xl p-2.5 border border-emerald-200/70">
                        <div className="text-[11px] font-semibold text-emerald-800 mb-1.5">{item.myDesc}</div>
                        <div className="flex flex-wrap gap-1">
                          {item.myCards.map((c) => (
                            <CardView key={c.id} card={c} levelRank={item.levelRank} size="xs" />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="text-sm font-bold text-slate-900">{item.question}</div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setL4Answers((prev) => ({ ...prev, [item.id]: true }))}
                        className={[
                          'py-2 rounded-xl text-xs font-bold border transition',
                          picked === true
                            ? item.canBeatAnswer
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white text-slate-800 border-slate-300 hover:border-emerald-500',
                        ].join(' ')}
                      >
                        可以接 / 应该接
                      </button>
                      <button
                        type="button"
                        onClick={() => setL4Answers((prev) => ({ ...prev, [item.id]: false }))}
                        className={[
                          'py-2 rounded-xl text-xs font-bold border transition',
                          picked === false
                            ? !item.canBeatAnswer
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white text-slate-800 border-slate-300 hover:border-emerald-500',
                        ].join(' ')}
                      >
                        不能接 / 不建议接
                      </button>
                    </div>

                    {answered && (
                      <div
                        className={[
                          'rounded-xl p-3 text-xs leading-relaxed',
                          isCorrect
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border border-rose-200 text-rose-900',
                        ].join(' ')}
                      >
                        <strong>{isCorrect ? '判断正确！' : '判断有误：'}</strong>
                        {item.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ================= LESSON 5 ================= */}
        {activeLesson === 5 && (
          <>
            <div className="bg-white rounded-2xl border border-amber-200 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h2 className="text-base font-extrabold text-slate-900">彻底搞懂「逢人配」</h2>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                每局两副牌里一共有 <strong>2 张红桃当前级牌</strong>（例如打 2 时是两张 ♥2，打 7 时是两张 ♥7），它们就是「逢人配」。
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="font-extrabold text-emerald-900">✓ 逢人配能做什么？</div>
                  <p className="text-emerald-900/90">• 顶替任意普通牌（2~A 任意花色）</p>
                  <p className="text-emerald-900/90">• 补齐同花顺（最大收益！）</p>
                  <p className="text-emerald-900/90">• 3 张变 4 炸、4 张变 5 炸、5 张变 6 炸</p>
                  <p className="text-emerald-900/90">• 补齐顺子、连对、钢板、三带二</p>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
                  <div className="font-extrabold text-rose-900">✗ 逢人配两大铁律禁忌</div>
                  <p className="text-rose-900/90">• <strong>绝对不能变成大王或小王！</strong></p>
                  <p className="text-rose-900/90">• <strong>不能与大小王配成王对或天王炸！</strong></p>
                  <p className="text-rose-900/90">• 单独出 1 张或 2 张时，按普通级牌结算</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <div className="font-extrabold">什么时候保留？什么时候早用？</div>
                <p>• <strong>优先保留：</strong>能配出同花顺或 5/6 张大炸弹时，捏在手里做中残局核武器。</p>
                <p>• <strong>尽早使用：</strong>手牌很散、正好差 1 张就能清掉一手 6 张钢板/连对减少 2 手牌，或需要提前帮队友抢权时。</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">逢人配亲手组牌实验室</h3>
                <div className="flex gap-1">
                  {LESSON5_WILDCARD_CHALLENGES.map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setL5SandboxIdx(idx)}
                      className={[
                        'text-[11px] font-bold px-2.5 py-1 rounded-lg border',
                        l5SandboxIdx === idx
                          ? 'bg-amber-500 text-amber-950 border-amber-500'
                          : 'bg-white text-slate-600 border-slate-200',
                      ].join(' ')}
                    >
                      实验 {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <SandboxChallengeBox
                key={LESSON5_WILDCARD_CHALLENGES[l5SandboxIdx].id}
                challenge={LESSON5_WILDCARD_CHALLENGES[l5SandboxIdx]}
              />
            </div>
          </>
        )}

        {/* ================= LESSON 6 ================= */}
        {activeLesson === 6 && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">上游、二游、三游、下游与升级</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                每局最先出完手牌的人叫<strong>头游（上游）</strong>，依次为二游、三游、下游。当某一队两人都出完牌时本局立即结束。
                头游所在队伍赢得本局，并在下一局由该队「坐庄」——整桌使用胜方的新级别作为当前级牌（如己方从打 2 升到打 5，下局全桌都打 5，♥5 变逢人配！）。
              </p>

              {/* Interactive Tribute Scenario Switcher */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { id: 'double', label: '情况1：双下 (+3级)' },
                  { id: 'single', label: '情况2：单下 (+2级)' },
                  { id: 'anti', label: '情况3：抓双大王抗贡' },
                  { id: 'flat', label: '情况4：平局 1+4 (+1级)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTributeSim(opt.id as typeof tributeSim)}
                    className={[
                      'text-xs font-bold px-3 py-1.5 rounded-xl border transition',
                      tributeSim === opt.id
                        ? 'bg-emerald-800 text-white border-emerald-800'
                        : 'bg-slate-50 text-slate-700 border-slate-200',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Visual simulated tribute flow */}
              <div className="felt-surface text-white rounded-2xl p-4 space-y-3">
                {tributeSim === 'double' && (
                  <>
                    <div className="text-xs font-bold text-amber-300">
                      上局名次：我(头游) · 队友北家(二游) · 东家(三游) · 西家(下游) → 己方双下升 3 级（打2 → 打5）
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="bg-black/30 rounded-xl p-3 space-y-2">
                        <div className="font-bold text-amber-200">① 败方两人各交最大非逢人配牌</div>
                        <div className="flex items-center gap-2">
                          <CardView card={makeCard('J', 16)} levelRank={5} size="xs" />
                          <span>西家交大王（大贡）→ 给头游（我）</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CardView card={makeCard('S', 5)} levelRank={5} size="xs" />
                          <span>东家交 ♠5 级牌（小贡）→ 给二游（队友）</span>
                        </div>
                      </div>
                      <div className="bg-black/30 rounded-xl p-3 space-y-2">
                        <div className="font-bold text-emerald-300">② 胜方各自还一张 ≤10 的普通牌</div>
                        <div className="flex items-center gap-2">
                          <CardView card={makeCard('C', 4)} levelRank={5} size="xs" />
                          <span>我还给西家 ♣4（不能还级牌或大于10）</span>
                        </div>
                        <div className="text-amber-200 font-semibold pt-1">
                          先出权：交最大贡牌的「西家」先出！
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {tributeSim === 'single' && (
                  <>
                    <div className="text-xs font-bold text-amber-300">
                      上局名次：我(头游) · 东家(二游) · 队友(三游) · 西家(下游) → 己方单下升 2 级（打2 → 打4）
                    </div>
                    <div className="bg-black/30 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-center gap-2">
                        <CardView card={makeCard('J', 15)} levelRank={4} size="xs" />
                        <span>只需下游（西家）向头游（我）进贡最大非逢人配牌（如小王）。</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CardView card={makeCard('D', 6)} levelRank={4} size="xs" />
                        <span>我挑选一张 ≤10 的非级牌（如 ♦6）还给西家。</span>
                      </div>
                      <div className="text-amber-200 font-semibold">先出权：下游（西家）先出！</div>
                    </div>
                  </>
                )}

                {tributeSim === 'anti' && (
                  <>
                    <div className="text-xs font-bold text-amber-300">
                      抗贡奇兵：败方凑齐 2 张大王！
                    </div>
                    <div className="flex items-center gap-2">
                      <CardView card={makeCard('J', 16, 0)} levelRank={5} size="sm" />
                      <CardView card={makeCard('J', 16, 1)} levelRank={5} size="sm" />
                      <div className="text-xs leading-relaxed">
                        • 单下时：下游<strong>一人</strong>抓到两张大王 → 抗贡！<br />
                        • 双下时：败方<strong>两人合计</strong>拥有两张大王（一人一张也算！）→ 抗贡！<br />
                        <span className="text-amber-200 font-bold">结果：免进贡、免还贡，由上局头游先出！</span>
                      </div>
                    </div>
                  </>
                )}

                {tributeSim === 'flat' && (
                  <>
                    <div className="text-xs font-bold text-amber-300">
                      上局名次：我(头游) · 东家(二游) · 西家(三游) · 队友(下游) → 己方升 1 级（平局）
                    </div>
                    <div className="bg-black/30 rounded-xl p-3 text-xs leading-relaxed">
                      因为队友垫底（1+4），下局<strong>不进贡、不还贡</strong>，由头游（我）先出。<br />
                      <span className="text-amber-200 font-bold">
                        特别注意「打 A 过关」：
                      </span>
                      正在打 A 时，如果只打出 1+4（队友垫底），按国标规则<strong>不算过关</strong>，下局必须继续打 A，直到打出 1+2 或 1+3 才算夺冠！
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* Lesson footer actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <HelpCircle className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              {isDone ? '本课已标记完成，随时可回来复习。' : '学完本课后点击打卡，记录到你的学习档案。'}
            </span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {!isDone && (
              <button
                type="button"
                onClick={() => onCompleteLesson(activeLesson)}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold"
              >
                完成本课打卡
              </button>
            )}
            {activeLesson < 6 ? (
              <button
                type="button"
                onClick={() => {
                  if (!isDone) onCompleteLesson(activeLesson);
                  setActiveLesson(activeLesson + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-bold"
              >
                进入第 {activeLesson + 1} 课 →
              </button>
            ) : (
              <div className="flex gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    if (!isDone) onCompleteLesson(6);
                    onGoToTrainer('wildcard');
                  }}
                  className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-amber-400 text-amber-950 text-xs font-bold"
                >
                  去牌型训练场
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isDone) onCompleteLesson(6);
                    onGoToPlay('tutorial');
                  }}
                  className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-emerald-800 text-white text-xs font-bold"
                >
                  开新手教学局
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
