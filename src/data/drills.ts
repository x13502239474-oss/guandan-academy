import { Card, HandType, LevelRank } from '../engine/types';
import { makeCard } from '../engine/deck';

export interface MultipleChoiceDrill {
  id: string;
  category: 'recognize' | 'beat' | 'strategy';
  levelRank: LevelRank;
  title: string;
  prompt: string;
  tableContext?: {
    partnerCards: number;
    eastCards: number;
    westCards: number;
    lastActor: string;
    lastPlayCards: Card[];
    lastPlayLabel: string;
  };
  cards: Card[];
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    whyWrong?: string;
  }[];
  explanation: string;
  lessonLink: number;
  mistakeTag: string;
}

export interface InteractiveComposeDrill {
  id: string;
  category: 'compose' | 'wildcard';
  levelRank: LevelRank;
  title: string;
  instruction: string;
  targetType: HandType;
  minCount?: number;
  hand: Card[];
  explanation: string;
  commonTrap: string;
  lessonLink: number;
  mistakeTag: string;
}

export const RECOGNIZE_DRILLS: MultipleChoiceDrill[] = [
  {
    id: 'rec-1',
    category: 'recognize',
    levelRank: 2,
    title: '这手 6 张牌属于什么牌型？',
    prompt: '当前打 2。观察牌面点数结构，选择正确牌型：',
    cards: [
      makeCard('S', 7),
      makeCard('C', 7),
      makeCard('D', 7),
      makeCard('S', 8),
      makeCard('H', 8),
      makeCard('C', 8),
    ],
    options: [
      { id: 'a', label: '钢板（三连二）', isCorrect: true },
      { id: 'b', label: '连对（木板）', isCorrect: false, whyWrong: '连对是「3组连续对子」（如 667788），这里是「2组连续三张」。' },
      { id: 'c', label: '六张炸弹', isCorrect: false, whyWrong: '炸弹要求全部 6 张点数完全相同，这里是 7 和 8 两种点数。' },
      { id: 'd', label: '非法牌型', isCorrect: false, whyWrong: '777888 是完全合法且非常强力的标准钢板。' },
    ],
    explanation: '2 组相邻自然点数的三同张（777+888）在掼蛋中称为「钢板」，共 6 张，不需要带牌。',
    lessonLink: 3,
    mistakeTag: '钢板与连对混淆',
  },
  {
    id: 'rec-2',
    category: 'recognize',
    levelRank: 5,
    title: '带红桃级牌的这手 5 张牌是什么？',
    prompt: '当前打 5（♥5 为逢人配），仔细看花色与点数！',
    cards: [
      makeCard('H', 5),
      makeCard('S', 8),
      makeCard('S', 9),
      makeCard('S', 11),
      makeCard('S', 12),
    ],
    options: [
      { id: 'a', label: '同花顺（黑桃 8-9-10-J-Q）', isCorrect: true },
      { id: 'b', label: '普通顺子', isCorrect: false, whyWrong: '另外 4 张全都是黑桃，逢人配 ♥5 可以直接变成 ♠10，晋升为同花顺！' },
      { id: 'c', label: '非法牌型（缺 10）', isCorrect: false, whyWrong: '打 5 时 ♥5 是逢人配，可以补齐缺失的 ♠10。' },
      { id: 'd', label: '五张炸弹', isCorrect: false, whyWrong: '炸弹必须是 5 张同点数牌。' },
    ],
    explanation: '因为当前打 5，♥5 作为逢人配可以化身为 ♠10，与 ♠8、♠9、♠J、♠Q 组成黑桃同花顺（大过 5 张炸弹）。',
    lessonLink: 5,
    mistakeTag: '未识别逢人配同花顺',
  },
  {
    id: 'rec-3',
    category: 'recognize',
    levelRank: 7,
    title: '这手带 A 和 2 的 5 张牌合法吗？',
    prompt: '当前打 7。请判断 J-Q-K-A-2 属于什么牌型：',
    cards: [
      makeCard('S', 11),
      makeCard('H', 12),
      makeCard('C', 13),
      makeCard('D', 14),
      makeCard('S', 2),
    ],
    options: [
      { id: 'a', label: '非法牌型（不能跨 A-2 成顺）', isCorrect: true },
      { id: 'b', label: '最大顺子', isCorrect: false, whyWrong: '国标掼蛋最大顺子是 10-J-Q-K-A，A 不能同时连着 K 和 2。' },
      { id: 'c', label: '最小顺子', isCorrect: false, whyWrong: '最小顺子是 A-2-3-4-5，A 只能放头或放尾，绝不能放中间。' },
      { id: 'd', label: '同花顺', isCorrect: false, whyWrong: '不仅花色不同，点数也非法跨 A-2。' },
    ],
    explanation: '掼蛋顺子严格为 A2345 到 10JQKA，禁止循环跨 A-2（如 JQKA2、QKA23 均非法）。',
    lessonLink: 3,
    mistakeTag: '顺子边界误判',
  },
  {
    id: 'rec-4',
    category: 'recognize',
    levelRank: 2,
    title: '3 张王 + 1 张逢人配能算天王炸吗？',
    prompt: '当前打 2（♥2 是逢人配）。这 4 张牌可以一起出吗？',
    cards: [
      makeCard('J', 16, 0),
      makeCard('J', 16, 1),
      makeCard('J', 15, 0),
      makeCard('H', 2, 0),
    ],
    options: [
      { id: 'a', label: '非法牌型（逢人配不能当王）', isCorrect: true },
      { id: 'b', label: '天王炸', isCorrect: false, whyWrong: '天王炸必须严格是 2 大王 + 2 小王，逢人配绝对不能充当大王或小王！' },
      { id: 'c', label: '四张炸弹', isCorrect: false, whyWrong: '王不能与普通牌或逢人配组成四张炸弹。' },
      { id: 'd', label: '三带一', isCorrect: false, whyWrong: '掼蛋根本没有三带一，且两张大王一张小王也不是三同张。' },
    ],
    explanation: '这是逢人配最核心的禁区：逢人配只能变 2~A 的普通牌，绝对不能变成小王或大王，也不能配天王炸。',
    lessonLink: 5,
    mistakeTag: '逢人配禁忌误判',
  },
  {
    id: 'rec-5',
    category: 'recognize',
    levelRank: 3,
    title: '仔细数清张数和结构！',
    prompt: '当前打 3。下方 6 张牌属于：',
    cards: [
      makeCard('S', 14),
      makeCard('H', 14),
      makeCard('C', 2),
      makeCard('D', 2),
      makeCard('S', 3),
      makeCard('C', 3),
    ],
    options: [
      { id: 'a', label: '连对（AA2233，最小连对）', isCorrect: true },
      { id: 'b', label: '非法牌型（3 是级牌不能连）', isCorrect: false, whyWrong: '级牌在顺子、连对、钢板中恢复自然点数（3 就当 3 用），AA2233 完全合法！' },
      { id: 'c', label: '钢板', isCorrect: false, whyWrong: '钢板需要每组 3 张（如 AAA222），这里是每组 2 张。' },
      { id: 'd', label: '三带二', isCorrect: false, whyWrong: '这里是 6 张牌，不是 5 张。' },
    ],
    explanation: '在序列牌型中，级牌恢复自然面值参与连续排列；A 可作 1，因此 AA-22-33 是合法的最小连对。',
    lessonLink: 3,
    mistakeTag: '级牌参与顺子连对误判',
  },
  {
    id: 'rec-6',
    category: 'recognize',
    levelRank: 8,
    title: '三张 9 带两张小王合法吗？',
    prompt: '当前打 8。判断这 5 张牌的合法性：',
    cards: [
      makeCard('S', 9),
      makeCard('H', 9),
      makeCard('C', 9),
      makeCard('J', 15, 0),
      makeCard('J', 15, 1),
    ],
    options: [
      { id: 'a', label: '合法三带二（999 带双小王）', isCorrect: true },
      { id: 'b', label: '非法牌型（三带二不能带王）', isCorrect: false, whyWrong: '两张小王本身是合法对子，在规则上可以作为三带二的翅膀（虽然实战很少舍得带双王）。' },
      { id: 'c', label: '五张炸弹', isCorrect: false, whyWrong: '点数不统一，不是炸弹。' },
      { id: 'd', label: '天王炸', isCorrect: false, whyWrong: '天王炸需要两张大王+两张小王。' },
    ],
    explanation: '两张小王（或两张大王）是合法对子，因此可充当三带二里的对子部分（但实战通常只在最后 5 张直接走完时才会这样带）。',
    lessonLink: 3,
    mistakeTag: '三带二规则误判',
  },
];

export const COMPOSE_DRILLS: InteractiveComposeDrill[] = [
  {
    id: 'comp-1',
    category: 'compose',
    levelRank: 2,
    title: '从手牌里挑出「顺子」',
    instruction: '当前打 2。请点击选出 5 张牌组成合法顺子（注意不要选错成非顺子）。',
    targetType: 'STRAIGHT',
    hand: [
      makeCard('S', 14),
      makeCard('C', 2),
      makeCard('D', 3),
      makeCard('H', 4),
      makeCard('S', 5),
      makeCard('C', 9),
      makeCard('D', 11),
      makeCard('H', 13),
    ],
    explanation: 'A-2-3-4-5 是合法的最小顺子！注意哪怕当前打 2，非红桃 2（♣2）在顺子里也按自然点数 2 排列。',
    commonTrap: '很多人以为打 2 时 2 是主牌就不能放进顺子，其实所有非王牌在顺子里都按自然面值排。',
    lessonLink: 3,
    mistakeTag: '组顺子出错',
  },
  {
    id: 'comp-2',
    category: 'compose',
    levelRank: 5,
    title: '挑出最强「钢板」',
    instruction: '当前打 5。从下方 10 张手牌中选出 6 张牌组成钢板。',
    targetType: 'PLATE',
    hand: [
      makeCard('S', 11, 0),
      makeCard('H', 11, 0),
      makeCard('C', 11, 0),
      makeCard('S', 12, 0),
      makeCard('D', 12, 0),
      makeCard('C', 12, 0),
      makeCard('S', 4, 0),
      makeCard('H', 4, 0),
      makeCard('D', 6, 0),
      makeCard('C', 9, 0),
    ],
    explanation: 'JJJ + QQQ 共 6 张组成高牌力钢板，极难被压制。',
    commonTrap: '不要多选一对 4——钢板是纯 6 张，不带翅膀。',
    lessonLink: 3,
    mistakeTag: '组钢板出错',
  },
  {
    id: 'comp-3',
    category: 'compose',
    levelRank: 2,
    title: '找出手牌中的「同花顺」',
    instruction: '当前打 2。选出 5 张同一花色的连续牌，组成同花顺炸弹！',
    targetType: 'STRAIGHT_FLUSH',
    hand: [
      makeCard('D', 4),
      makeCard('D', 5),
      makeCard('D', 6),
      makeCard('D', 7),
      makeCard('D', 8),
      makeCard('S', 5),
      makeCard('H', 6),
      makeCard('C', 7),
      makeCard('S', 13),
    ],
    explanation: '方块 ♦4-♦5-♦6-♦7-♦8 组成同花顺，直接大过 5 张炸弹！',
    commonTrap: '如果混选了黑桃 5 或红桃 6，就会降级成普通杂顺，威力天差地别！',
    lessonLink: 3,
    mistakeTag: '组同花顺出错',
  },
  {
    id: 'comp-4',
    category: 'compose',
    levelRank: 6,
    title: '组合「连对（木板）」',
    instruction: '当前打 6。选出 6 张牌组成合法连对。',
    targetType: 'TUBE',
    hand: [
      makeCard('S', 9),
      makeCard('D', 9),
      makeCard('C', 10),
      makeCard('H', 10),
      makeCard('S', 11),
      makeCard('C', 11),
      makeCard('H', 12),
      makeCard('S', 3),
      makeCard('D', 3),
    ],
    explanation: '99-1010-JJ 是 3 组连续对子，共 6 张连对。',
    commonTrap: '单张 ♥Q 和低位对 3 都不能加入这组连对。',
    lessonLink: 3,
    mistakeTag: '组连对出错',
  },
];

export const BEAT_DRILLS: MultipleChoiceDrill[] = [
  {
    id: 'beat-1',
    category: 'beat',
    levelRank: 7,
    title: '5 张炸弹 vs 同花顺，谁大？',
    prompt: '当前打 7。对手刚打出 5 张 K 炸弹，你手里有如下牌，能否压过？',
    cards: [
      makeCard('H', 3),
      makeCard('H', 4),
      makeCard('H', 5),
      makeCard('H', 6),
      makeCard('H', 7),
      makeCard('S', 14),
      makeCard('C', 14),
      makeCard('D', 14),
      makeCard('H', 14),
    ],
    tableContext: {
      partnerCards: 11,
      eastCards: 6,
      westCards: 15,
      lastActor: '东家 (对手)',
      lastPlayCards: [
        makeCard('S', 13, 0),
        makeCard('H', 13, 0),
        makeCard('C', 13, 0),
        makeCard('D', 13, 0),
        makeCard('S', 13, 1),
      ],
      lastPlayLabel: '5 张 K 炸弹',
    },
    options: [
      { id: 'a', label: '可以！出红桃 3-4-5-6-7 同花顺压制', isCorrect: true },
      { id: 'b', label: '可以！出四张 A 炸弹压制（因为 A > K）', isCorrect: false, whyWrong: '4 张炸弹永远小于 5 张炸弹，即便 A 大于 K 也不行！' },
      { id: 'c', label: '压不住，因为 7 比 K 小', isCorrect: false, whyWrong: '同花顺是高于 5 炸的独立层级，哪怕 34567 同花顺也能稳压五个 K（甚至五个级牌）！' },
    ],
    explanation: '炸弹排序铁律：4炸 < 5炸 < 同花顺 < 6炸 < 天王炸。红桃 3-4-5-6-7 同花顺（♥7 既可当本色 7 也可作逢人配）轻松反炸五个 K！',
    lessonLink: 4,
    mistakeTag: '炸弹与同花顺排序混淆',
  },
  {
    id: 'beat-2',
    category: 'beat',
    levelRank: 10,
    title: '对手出三带二，你怎么接最划算？',
    prompt: '当前打 10。对手打出「QQQ 带 AA」，你手里有以下牌，选最佳接法：',
    cards: [
      makeCard('S', 10),
      makeCard('C', 10),
      makeCard('D', 10),
      makeCard('S', 3),
      makeCard('H', 3),
      makeCard('S', 13),
      makeCard('H', 13),
    ],
    tableContext: {
      partnerCards: 14,
      eastCards: 9,
      westCards: 12,
      lastActor: '西家 (对手)',
      lastPlayCards: [
        makeCard('S', 12),
        makeCard('H', 12),
        makeCard('C', 12),
        makeCard('S', 14),
        makeCard('D', 14),
      ],
      lastPlayLabel: '三带二 (QQQ带AA)',
    },
    options: [
      { id: 'a', label: '出「三个 10（级牌）带对 3」稳压并顺走小对子', isCorrect: true },
      { id: 'b', label: '出「三个 10 带对 K」，因为要压过对手的对 A 附近点数', isCorrect: false, whyWrong: '三带二根本不比翅膀对子的大小！带对 K 白白浪费大对子，应该带最小的对 3。' },
      { id: 'c', label: '压不住，因为 10 比 Q 小', isCorrect: false, whyWrong: '当前打 10！10 是当前级牌，比 Q、K、A 都要大！' },
    ],
    explanation: '两个关键点同时考到：①当前打 10，级牌 10 大于 Q；②三带二只比三张不比对子，所以一定要趁机把小对 3 带走！',
    lessonLink: 4,
    mistakeTag: '级牌大小或三带二翅膀误判',
  },
  {
    id: 'beat-3',
    category: 'beat',
    levelRank: 2,
    title: '6 张炸弹 vs 最大同花顺',
    prompt: '当前打 2。对手亮出 ♠10-J-Q-K-A 最大同花顺，你的 6 张 3 炸弹能接吗？',
    cards: [
      makeCard('S', 3, 0),
      makeCard('H', 3, 0),
      makeCard('C', 3, 0),
      makeCard('D', 3, 0),
      makeCard('S', 3, 1),
      makeCard('H', 3, 1),
    ],
    tableContext: {
      partnerCards: 5,
      eastCards: 4,
      westCards: 10,
      lastActor: '东家 (对手)',
      lastPlayCards: [
        makeCard('S', 10),
        makeCard('S', 11),
        makeCard('S', 12),
        makeCard('S', 13),
        makeCard('S', 14),
      ],
      lastPlayLabel: '同花顺 (♠10-A)',
    },
    options: [
      { id: 'a', label: '能压过！6 张炸弹严格大于一切同花顺', isCorrect: true },
      { id: 'b', label: '压不过，皇家同花顺是除了天王炸外最大的', isCorrect: false, whyWrong: '这是德州扑克思维！在掼蛋里，同花顺仅排在 5 炸和 6 炸之间，任何 6 炸都能压住最大同花顺。' },
      { id: 'c', label: '打平，谁先出谁大', isCorrect: false, whyWrong: '掼蛋炸弹层级严格区分，6 炸 > 同花顺。' },
    ],
    explanation: '记住口诀：「四五同花六七八，四王天王顶呱呱」。6 张 3 就能把最大同花顺轻松拿下！',
    lessonLink: 4,
    mistakeTag: '炸弹与同花顺排序混淆',
  },
];

export const WILDCARD_DRILLS: InteractiveComposeDrill[] = [
  {
    id: 'wc-1',
    category: 'wildcard',
    levelRank: 3,
    title: '用逢人配补出「同花顺」',
    instruction: '当前打 3（♥3 为逢人配）。请从手牌中选出 5 张牌，利用 ♥3 组出黑桃同花顺！',
    targetType: 'STRAIGHT_FLUSH',
    hand: [
      makeCard('H', 3, 0),
      makeCard('S', 9),
      makeCard('S', 10),
      makeCard('S', 12),
      makeCard('S', 13),
      makeCard('D', 11),
      makeCard('C', 11),
    ],
    explanation: '用 ♥3 代替缺失的 ♠J，与 ♠9、♠10、♠Q、♠K 组成 ♠9-10-J-Q-K 同花顺！',
    commonTrap: '如果选了 ♦J 或 ♣J，花色不统一，就只能沦为普通杂顺了。',
    lessonLink: 5,
    mistakeTag: '逢人配组同花顺失败',
  },
  {
    id: 'wc-2',
    category: 'wildcard',
    levelRank: 8,
    title: '双逢人配升级「6 张超级炸弹」',
    instruction: '当前打 8（两张 ♥8 都是逢人配）。选出 6 张牌组成大过同花顺的 6 张炸弹！',
    targetType: 'BOMB',
    minCount: 6,
    hand: [
      makeCard('H', 8, 0),
      makeCard('H', 8, 1),
      makeCard('S', 11, 0),
      makeCard('H', 11, 0),
      makeCard('C', 11, 0),
      makeCard('D', 11, 0),
      makeCard('J', 16, 0),
      makeCard('J', 15, 0),
    ],
    explanation: '4 张 J + 2 张逢人配 ♥8 = 6 张 J 炸弹，直接跨过同花顺门槛！',
    commonTrap: '切记逢人配不能和大小王配成王炸。',
    lessonLink: 5,
    mistakeTag: '逢人配组大炸弹失败',
  },
  {
    id: 'wc-3',
    category: 'wildcard',
    levelRank: 5,
    title: '逢人配补齐「连对（木板）」',
    instruction: '当前打 5（♥5 是逢人配）。用逢人配把下面残缺的对子补成 6 张连对。',
    targetType: 'TUBE',
    hand: [
      makeCard('H', 5, 0),
      makeCard('S', 10),
      makeCard('D', 10),
      makeCard('C', 11),
      makeCard('S', 12),
      makeCard('H', 12),
      makeCard('S', 6),
    ],
    explanation: '10-10 + J + ♥5(配J) + Q-Q = 1010JJQQ，一张逢人配救活整套连对！',
    commonTrap: '多选 ♠6 会变成 7 张非法牌。',
    lessonLink: 5,
    mistakeTag: '逢人配组连对失败',
  },
  {
    id: 'wc-4',
    category: 'wildcard',
    levelRank: 9,
    title: '逢人配组「高牌力三带二」',
    instruction: '当前打 9（♥9 是逢人配）。用 5 张牌组出 AAA 带对 4 的三带二。',
    targetType: 'FULL_HOUSE',
    hand: [
      makeCard('H', 9, 0),
      makeCard('S', 14),
      makeCard('C', 14),
      makeCard('S', 4),
      makeCard('D', 4),
      makeCard('C', 7),
      makeCard('D', 12),
    ],
    explanation: '♥9 配给两张 A 形成 AAA，再带上对 4，成为极难被压的高点三带二。',
    commonTrap: '不要把 ♥9 配给 44 组成 444 带 AA——那样三张部分只有 4，白白浪费高牌力！',
    lessonLink: 5,
    mistakeTag: '逢人配配牌方向不佳',
  },
];

export const STRATEGY_DRILLS: MultipleChoiceDrill[] = [
  {
    id: 'strat-1',
    category: 'strategy',
    levelRank: 2,
    title: '队友仅剩 2 张且刚领牌，你该怎么办？',
    prompt: '队友（北家）打出「对 10」，自己还剩 2 张牌。东家已过牌，轮到你（手里有对 A 和四张 7 炸弹，还剩 10 张牌）：',
    cards: [
      makeCard('S', 14),
      makeCard('H', 14),
      makeCard('S', 7, 0),
      makeCard('H', 7, 0),
      makeCard('C', 7, 0),
      makeCard('D', 7, 0),
    ],
    tableContext: {
      partnerCards: 2,
      eastCards: 9,
      westCards: 8,
      lastActor: '北家 (队友)',
      lastPlayCards: [makeCard('S', 10), makeCard('D', 10)],
      lastPlayLabel: '对 10',
    },
    options: [
      { id: 'a', label: '果断过牌！让队友拿牌权直接冲头游', isCorrect: true },
      { id: 'b', label: '出对 A 压过队友，然后我再打小牌', isCorrect: false, whyWrong: '队友只剩 2 张大概率下一手就走完拿头游！你压了队友不仅抢权，还可能把西家对手送出来反压。' },
      { id: 'c', label: '炸掉队友的对 10 炫耀火力', isCorrect: false, whyWrong: '严重内耗！炸队友会让己方瞬间失去头游和炸弹双重优势。' },
    ],
    explanation: '掼蛋是 2v2 团队游戏：只要队友拿头游，全队就有升级基础。队友剩 2 张领牌时，坚决过牌护送，且一旦队友走完无人管牌还能触发「接风」让你白拿牌权！',
    lessonLink: 1,
    mistakeTag: '误压队友牌权',
  },
  {
    id: 'strat-2',
    category: 'strategy',
    levelRank: 2,
    title: '对手仅剩 1 张牌，你握有领出权！',
    prompt: '轮到你主动领出！东家对手只剩最后 1 张牌，你手牌如下，最合理的第一手是？',
    cards: [
      makeCard('S', 4),
      makeCard('S', 6),
      makeCard('H', 6),
      makeCard('C', 9),
      makeCard('D', 9),
      makeCard('J', 16),
    ],
    tableContext: {
      partnerCards: 7,
      eastCards: 1,
      westCards: 10,
      lastActor: '你 (主动领出)',
      lastPlayCards: [],
      lastPlayLabel: '新一轮领出',
    },
    options: [
      { id: 'a', label: '先出「对 6」（或对 9），避开对手最容易走的单张！', isCorrect: true },
      { id: 'b', label: '先出最小的「单张 4」，先把烂牌扔了', isCorrect: false, whyWrong: '东家只剩 1 张牌，你出小单张 4 几乎等于直接把头游送给对手！' },
      { id: 'c', label: '先出单张大王，然后再出单张 4', isCorrect: false, whyWrong: '大王虽能拿到牌权，但随后还是得面对对子与单张；不如先打对子消耗对手机会，留大王在关键单张回合收官。' },
    ],
    explanation: '对手剩 1 张（报单）时，绝对禁止随意领出小单张！优先走对子、三带二、顺子等多张牌型，把大王留在手里防单张。',
    lessonLink: 4,
    mistakeTag: '报单放走对手',
  },
  {
    id: 'strat-3',
    category: 'strategy',
    levelRank: 4,
    title: '开局手握 4 张炸弹，该不该现在炸？',
    prompt: '刚开局第 2 轮，四家都还剩 20+ 张牌。东家打出顺子 5-6-7-8-9，你没有更大顺子，但有一手四张 8 炸弹：',
    cards: [
      makeCard('S', 8),
      makeCard('H', 8),
      makeCard('C', 8),
      makeCard('D', 8),
      makeCard('S', 5),
      makeCard('C', 11),
      makeCard('H', 14),
    ],
    tableContext: {
      partnerCards: 22,
      eastCards: 21,
      westCards: 24,
      lastActor: '东家 (对手)',
      lastPlayCards: [
        makeCard('S', 5),
        makeCard('C', 6),
        makeCard('D', 7),
        makeCard('H', 8),
        makeCard('S', 9),
      ],
      lastPlayLabel: '顺子 (5-9)',
    },
    options: [
      { id: 'a', label: '选择过牌！保留 4 炸到中残局抢关键牌权或阻击对手', isCorrect: true },
      { id: 'b', label: '立刻用四张 8 炸掉，不然他多走了 5 张牌', isCorrect: false, whyWrong: '开局阶段大家牌都还很多，队友手里也可能有更大顺子。为了一个普通小顺子交掉炸弹，后期就会彻底失去话语权。' },
      { id: 'c', label: '拆一张 8 出来假装跟牌', isCorrect: false, whyWrong: '规则上单张根本压不了顺子，且拆炸弹是新手大忌。' },
    ],
    explanation: '炸弹的核心价值不是“每轮都要赢”，而是“在对手濒临走牌时截停”或“自己即将清牌时一锤定音”。前期忍一手，后期赢一局！',
    lessonLink: 4,
    mistakeTag: '炸弹出手偏早',
  },
  {
    id: 'strat-4',
    category: 'strategy',
    levelRank: 2,
    title: '队友剩 1 张牌，你握有领出权！',
    prompt: '队友（北家）只剩最后 1 张牌，东家剩 10 张、西家剩 9 张。你刚拿到领出权，手牌如下：',
    cards: [
      makeCard('S', 3),
      makeCard('S', 9),
      makeCard('H', 9),
      makeCard('C', 13),
      makeCard('D', 13),
    ],
    tableContext: {
      partnerCards: 1,
      eastCards: 10,
      westCards: 9,
      lastActor: '你 (主动领出)',
      lastPlayCards: [],
      lastPlayLabel: '新一轮领出',
    },
    options: [
      { id: 'a', label: '果断送出「单张 3」，掩护队友顺单走头游！', isCorrect: true },
      { id: 'b', label: '先打对 9、对 K，管自己先走完再说', isCorrect: false, whyWrong: '你自己还有 5 张牌（3手牌），万一被对手拦截就全盘皆输；送单 3 给队友，队友大概率直接走完拿下头游！' },
      { id: 'c', label: '拆开对 K 出单张 K', isCorrect: false, whyWrong: '出 K 太大了，队友最后一张如果是 J 或 Q 反而接不住，送小单张才是标准“喂牌”。' },
    ],
    explanation: '经典团队配合「喂牌」：当队友报单（剩 1 张）且你手握牌权时，主动送出最小单张让队友轻松跑掉拿头游，自己再争二/三游就能稳稳升级！',
    lessonLink: 1,
    mistakeTag: '错失掩护队友机会',
  },
];
