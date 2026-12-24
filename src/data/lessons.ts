import { Card, HandType, LevelRank } from '../engine/types';
import { makeCard } from '../engine/deck';

export interface LessonMeta {
  id: number;
  title: string;
  subtitle: string;
  duration: string;
  tag: string;
}

export const LESSON_LIST: LessonMeta[] = [
  {
    id: 1,
    title: '第一课：认识掼蛋',
    subtitle: '4人分组、对家队友、108张牌与升级目标',
    duration: '3 分钟',
    tag: '零基础必看',
  },
  {
    id: 2,
    title: '第二课：认识扑克牌与级牌',
    subtitle: '牌力大小、大小王、主牌（级牌）与逢人配初识',
    duration: '4 分钟',
    tag: '点击交互',
  },
  {
    id: 3,
    title: '第三课：认识全部 10 种牌型',
    subtitle: '从单张到同花顺与天王炸，附亲手组牌沙盘',
    duration: '6 分钟',
    tag: '核心重点',
  },
  {
    id: 4,
    title: '第四课：学会接牌和压制',
    subtitle: '同牌型比大小、炸弹压制、同花顺排序与拆牌判断',
    duration: '5 分钟',
    tag: '15+ 实战案例',
  },
  {
    id: 5,
    title: '第五课：逢人配专项教学',
    subtitle: '红桃级牌如何确定、组牌威力、两大禁忌与保留时机',
    duration: '5 分钟',
    tag: '灵魂机制',
  },
  {
    id: 6,
    title: '第六课：升级、进贡与还贡',
    subtitle: '打2到打A、上下游、双下/单下、抗贡与还贡实演',
    duration: '5 分钟',
    tag: '局面模拟',
  },
];

export interface HandTypeGuide {
  id: string;
  type: HandType;
  name: string;
  alias: string;
  levelRank: LevelRank;
  cards: Card[];
  condition: string;
  examplePlay: string;
  canBeatNote: string;
  noviceMistake: string;
}

export const HAND_TYPE_GUIDES: HandTypeGuide[] = [
  {
    id: 'single',
    type: 'SINGLE',
    name: '1. 单张',
    alias: '单牌',
    levelRank: 2,
    cards: [makeCard('S', 14)],
    condition: '任意 1 张扑克牌。',
    examplePlay: '对手出单张 K，你可以用单张 A、当前级牌 2、小王或大王压过。',
    canBeatNote: '只能压过更小的单张；会被更大的单张或任意炸弹压过。',
    noviceMistake: '容易忘记「当前级牌比 A 大」——打 2 时，一张 ♠2 可以稳稳压过 ♠A！',
  },
  {
    id: 'pair',
    type: 'PAIR',
    name: '2. 对子',
    alias: '一对',
    levelRank: 2,
    cards: [makeCard('S', 10), makeCard('H', 10)],
    condition: '2 张点数相同的牌（含两张小王或两张大王，不能一大小王混搭）。',
    examplePlay: '对手出对 8，你用对 10 压过。',
    canBeatNote: '只能压过更小的对子；不能压单张，也不能压三张。',
    noviceMistake: '把「一大王 + 一小王」当成对子打出——这是非法的！王对必须是两张小王或两张大王。',
  },
  {
    id: 'triple',
    type: 'TRIPLE',
    name: '3. 三张',
    alias: '三同张',
    levelRank: 2,
    cards: [makeCard('S', 9), makeCard('C', 9), makeCard('D', 9)],
    condition: '3 张点数相同的普通牌（不可含王）。',
    examplePlay: '对手出三个 7，你用三个 9 压过。',
    canBeatNote: '只能压更小的三张；与「三带二」属于不同牌型，不能互压。',
    noviceMistake: '新手常在手牌里留着三张却忘了带对子，其实如果手里有小对子，优先组「三带二」能一次多消 2 张牌。',
  },
  {
    id: 'full_house',
    type: 'FULL_HOUSE',
    name: '4. 三带二',
    alias: '夯 / 葫芦',
    levelRank: 2,
    cards: [
      makeCard('S', 11),
      makeCard('C', 11),
      makeCard('H', 11),
      makeCard('S', 4),
      makeCard('D', 4),
    ],
    condition: '3 张同点牌 + 1 组合法对子（共 5 张，对子可以是王对）。',
    examplePlay: '对手出「999 带 KK」，你用「JJJ 带 44」即可压过！',
    canBeatNote: '比较大小时只看「三张」部分，不看带的「对子」大小。',
    noviceMistake: '在斗地主里习惯出「三带一」——注意！掼蛋严格只有「三带二」，没有三带一！',
  },
  {
    id: 'straight',
    type: 'STRAIGHT',
    name: '5. 顺子',
    alias: '杂顺',
    levelRank: 2,
    cards: [
      makeCard('S', 5),
      makeCard('H', 6),
      makeCard('C', 7),
      makeCard('D', 8),
      makeCard('S', 9),
    ],
    condition: '严格 5 张连续自然点数的牌（最小 A2345，最大 10JQKA），花色不全相同。',
    examplePlay: '打 5 时，5 依然按自然点数 5 排进 4-5-6-7-8 顺子。',
    canBeatNote: '只比顺子起点（A2345 最小，10JQKA 最大）；同花色会升级为「同花顺」炸弹！',
    noviceMistake: '以为像斗地主一样能出 6 张、7 张长顺子，或拼出非法的「JQKA2」——国标掼蛋顺子严格 5 张，且不能跨 A-2！',
  },
  {
    id: 'tube',
    type: 'TUBE',
    name: '6. 连对',
    alias: '木板 / 三连对',
    levelRank: 2,
    cards: [
      makeCard('S', 6),
      makeCard('C', 6),
      makeCard('H', 7),
      makeCard('D', 7),
      makeCard('S', 8),
      makeCard('H', 8),
    ],
    condition: '严格 3 组连续自然点数的对子（共 6 张，最小 AA2233，最大 QQKKAA）。',
    examplePlay: '667788 一次出 6 张，效率极高；可压过 334455。',
    canBeatNote: '仅同为连对时按起点大小比较。',
    noviceMistake: '出 4 对（8 张）连对——掼蛋连对固定就是 3 连对（6 张），不能多也不能少。',
  },
  {
    id: 'plate',
    type: 'PLATE',
    name: '7. 钢板',
    alias: '三连二 / 两连三张',
    levelRank: 2,
    cards: [
      makeCard('S', 7, 0),
      makeCard('C', 7, 0),
      makeCard('D', 7, 0),
      makeCard('S', 8, 0),
      makeCard('H', 8, 0),
      makeCard('C', 8, 0),
    ],
    condition: '严格 2 组连续自然点数的三张（共 6 张，最小 AAA222，最大 KKKAAA）。',
    examplePlay: '777888 压过 444555，且因为是 6 张强牌型，别人极难接住！',
    canBeatNote: '虽然也是 6 张，但与「连对」完全不同，不能互压！',
    noviceMistake: '以为钢板像飞机一样必须带翅膀——掼蛋的钢板是纯 6 张，不带单张也不带对子。',
  },
  {
    id: 'bomb',
    type: 'BOMB',
    name: '8. 普通炸弹（4张 / 5张）',
    alias: '四炸 / 五炸',
    levelRank: 2,
    cards: [makeCard('S', 10), makeCard('H', 10), makeCard('C', 10), makeCard('D', 10)],
    condition: '4 张或 5 张同点数普通牌（可用逢人配补齐）。',
    examplePlay: '四张 10 可以炸掉对手的钢板、连对、大王等任何非炸弹牌型！',
    canBeatNote: '张数多的大于张数少的（5 炸 > 4 炸）；同张数比点数（级牌炸弹最大）。',
    noviceMistake: '前期对手刚出个普通对子就急着交 4 炸，结果残局手里没武器挡不住对手。',
  },
  {
    id: 'straight_flush',
    type: 'STRAIGHT_FLUSH',
    name: '9. 同花顺',
    alias: '同花五顺（超级炸弹）',
    levelRank: 2,
    cards: [
      makeCard('S', 6),
      makeCard('S', 7),
      makeCard('S', 8),
      makeCard('S', 9),
      makeCard('S', 10),
    ],
    condition: '5 张同一花色、自然点数连续的牌（可用逢人配补缺失花色牌）。',
    examplePlay: '黑桃 6-7-8-9-10 直接压过五个 A 炸弹！',
    canBeatNote: '排位牢记：5张炸弹 < 同花顺 < 6张炸弹！同为同花顺时比起点大小。',
    noviceMistake: '把同花顺当普通顺子出掉，或者不知道同花顺比 5 张炸弹还要大！',
  },
  {
    id: 'big_bomb',
    type: 'JOKER_BOMB',
    name: '10. 更大炸弹与天王炸',
    alias: '6/7/8炸 & 四王',
    levelRank: 2,
    cards: [
      makeCard('J', 15, 0),
      makeCard('J', 15, 1),
      makeCard('J', 16, 0),
      makeCard('J', 16, 1),
    ],
    condition: '6~10 张同点牌为超大炸弹；两张大王 + 两张小王为「天王炸」。',
    examplePlay: '6 张 3 可以稳压最大同花顺（10JQKA）；天王炸全场无敌，任何牌都压不住！',
    canBeatNote: '总排序：4炸 < 5炸 < 同花顺 < 6炸 < 7炸 < 8炸+ < 天王炸。',
    noviceMistake: '凑了 3 张王 + 1 张逢人配以为是天王炸——大错！逢人配绝对不能当王，也不能配天王炸。',
  },
];

export interface SandboxBuildChallenge {
  id: string;
  title: string;
  instruction: string;
  targetType: HandType;
  levelRank: LevelRank;
  hand: Card[];
  hint: string;
  successNote: string;
}

export const LESSON3_BUILD_CHALLENGES: SandboxBuildChallenge[] = [
  {
    id: 'l3-fullhouse',
    title: '挑战 1：组出「三带二」',
    instruction: '从下方手牌中挑出 5 张牌，组成合法的三带二（当前打 2）。',
    targetType: 'FULL_HOUSE',
    levelRank: 2,
    hand: [
      makeCard('S', 8),
      makeCard('H', 8),
      makeCard('C', 8),
      makeCard('D', 5),
      makeCard('S', 5),
      makeCard('C', 11),
      makeCard('D', 13),
    ],
    hint: '找 3 张同点数的 8，再配上 1 组对子（对 5）。',
    successNote: '漂亮！三带二固定是 3+2 共 5 张，记牢掼蛋没有“三带一”。',
  },
  {
    id: 'l3-tube',
    title: '挑战 2：组出「连对（木板）」',
    instruction: '挑出 6 张牌组成 3 组连续对子（当前打 2）。',
    targetType: 'TUBE',
    levelRank: 2,
    hand: [
      makeCard('S', 4),
      makeCard('C', 4),
      makeCard('H', 5),
      makeCard('D', 5),
      makeCard('S', 6),
      makeCard('H', 6),
      makeCard('S', 9),
      makeCard('D', 9),
    ],
    hint: '44、55、66 正好是连续的 3 个对子（99 不连续，不要选）。',
    successNote: '正确！连对固定 3 连对共 6 张，一次能高效走掉 6 张牌。',
  },
  {
    id: 'l3-plate',
    title: '挑战 3：组出「钢板」',
    instruction: '挑出 6 张牌组成两连三张（钢板，当前打 2）。',
    targetType: 'PLATE',
    levelRank: 2,
    hand: [
      makeCard('S', 9, 0),
      makeCard('H', 9, 0),
      makeCard('C', 9, 0),
      makeCard('S', 10, 0),
      makeCard('D', 10, 0),
      makeCard('C', 10, 0),
      makeCard('H', 12, 0),
      makeCard('D', 12, 0),
    ],
    hint: '三个 9 + 三个 10 就是经典的 999101010 钢板，不需要带对子！',
    successNote: '太棒了！钢板在实战中极难被接住，是非常好用的领出武器。',
  },
  {
    id: 'l3-sf',
    title: '挑战 4：找出隐藏的「同花顺」',
    instruction: '下面牌里藏着一手比 5 张炸弹还大的同花顺，把它选出来（当前打 2）。',
    targetType: 'STRAIGHT_FLUSH',
    levelRank: 2,
    hand: [
      makeCard('S', 7),
      makeCard('S', 8),
      makeCard('S', 9),
      makeCard('S', 10),
      makeCard('S', 11),
      makeCard('H', 8),
      makeCard('C', 10),
      makeCard('D', 11),
    ],
    hint: '盯着同一花色（♠黑桃）：♠7、♠8、♠9、♠10、♠J。',
    successNote: '精准识别！黑桃 7-J 同花顺大于 5 张炸弹，是翻盘利器。',
  },
];

export interface Lesson4Case {
  id: string;
  topic: string;
  levelRank: LevelRank;
  tableCards: Card[];
  tableDesc: string;
  myCards: Card[];
  myDesc: string;
  question: string;
  canBeatAnswer: boolean;
  explanation: string;
}

export const LESSON4_CASES: Lesson4Case[] = [
  // Topic 1: 什么情况下可以/不可以接牌 (3 cases)
  {
    id: 'l4-1',
    topic: '基础接牌规则',
    levelRank: 5,
    tableCards: [makeCard('S', 14)],
    tableDesc: '对手出：单张 ♠A（当前打 5）',
    myCards: [makeCard('C', 5)],
    myDesc: '你想出：单张 ♣5',
    question: '当前打 5，你的 ♣5 能接住对手的 ♠A 吗？',
    canBeatAnswer: true,
    explanation: '可以！当前级牌是 5，所有花色的 5 牌力都大于 A（仅次于小王、大王）。',
  },
  {
    id: 'l4-2',
    topic: '基础接牌规则',
    levelRank: 2,
    tableCards: [makeCard('S', 10), makeCard('C', 10)],
    tableDesc: '对手出：对 10（当前打 2）',
    myCards: [makeCard('H', 10), makeCard('D', 10)],
    myDesc: '你想出：对 10（不同花色）',
    question: '红桃+方块对 10 能压过黑桃+梅花对 10 吗？',
    canBeatAnswer: false,
    explanation: '不能！掼蛋比较大小不看花色（除非同花顺），同点数的对 10 一样大，必须严格大于才能接牌。',
  },
  {
    id: 'l4-3',
    topic: '基础接牌规则',
    levelRank: 2,
    tableCards: [
      makeCard('S', 8),
      makeCard('H', 8),
      makeCard('C', 8),
      makeCard('S', 13),
      makeCard('D', 13),
    ],
    tableDesc: '对手出：888 带 KK',
    myCards: [
      makeCard('S', 9),
      makeCard('H', 9),
      makeCard('D', 9),
      makeCard('C', 3),
      makeCard('D', 3),
    ],
    myDesc: '你想出：999 带 33',
    question: '带的 33 比对手的 KK 小很多，这样能接住吗？',
    canBeatAnswer: true,
    explanation: '完全可以！三带二只比较「三张」的大小（9 > 8），带的对子越小反而越省大牌！',
  },
  // Topic 2: 不同牌型为什么不能直接比较 (3 cases)
  {
    id: 'l4-4',
    topic: '不同牌型不可互压',
    levelRank: 2,
    tableCards: [makeCard('S', 4), makeCard('H', 4)],
    tableDesc: '对手出：对 4',
    myCards: [makeCard('J', 16)],
    myDesc: '你想出：单张大王',
    question: '大王是最大的单牌，能压过小小的对 4 吗？',
    canBeatAnswer: false,
    explanation: '不能！对子只能用更大的对子（或炸弹）压制，单张再大也不能压对子。',
  },
  {
    id: 'l4-5',
    topic: '不同牌型不可互压',
    levelRank: 2,
    tableCards: [
      makeCard('S', 3),
      makeCard('C', 3),
      makeCard('H', 4),
      makeCard('D', 4),
      makeCard('S', 5),
      makeCard('H', 5),
    ],
    tableDesc: '对手出：连对 334455（6张）',
    myCards: [
      makeCard('S', 9),
      makeCard('H', 9),
      makeCard('C', 9),
      makeCard('S', 10),
      makeCard('H', 10),
      makeCard('D', 10),
    ],
    myDesc: '你想出：钢板 999101010（6张）',
    question: '都是 6 张且点数更大，钢板能压过连对吗？',
    canBeatAnswer: false,
    explanation: '不能！连对（3对）和钢板（2个三张）属于不同普通牌型，即使张数都是 6 张也不能互压。',
  },
  {
    id: 'l4-6',
    topic: '不同牌型不可互压',
    levelRank: 2,
    tableCards: [makeCard('S', 7), makeCard('H', 7), makeCard('C', 7)],
    tableDesc: '对手出：纯三张 777',
    myCards: [
      makeCard('S', 11),
      makeCard('H', 11),
      makeCard('C', 11),
      makeCard('S', 4),
      makeCard('D', 4),
    ],
    myDesc: '你想出：三带二 JJJ44',
    question: '能用三带二接纯三张吗？',
    canBeatAnswer: false,
    explanation: '不能！三张（3张）和三带二（5张）不是同一牌型，必须出更大的纯三张或用炸弹炸。',
  },
  // Topic 3: 炸弹与同花顺的大小比较 (3 cases)
  {
    id: 'l4-7',
    topic: '炸弹与同花顺排序',
    levelRank: 2,
    tableCards: [
      makeCard('S', 14, 0),
      makeCard('H', 14, 0),
      makeCard('C', 14, 0),
      makeCard('D', 14, 0),
      makeCard('S', 14, 1),
    ],
    tableDesc: '对手出：5 张 A 炸弹',
    myCards: [
      makeCard('C', 3),
      makeCard('C', 4),
      makeCard('C', 5),
      makeCard('C', 6),
      makeCard('C', 7),
    ],
    myDesc: '你想出：梅花 3-4-5-6-7 同花顺',
    question: '点数很小的同花顺，能炸掉五个 A 吗？',
    canBeatAnswer: true,
    explanation: '可以！牢记铁律：任何同花顺 > 任何 5 张炸弹！哪怕是最小的 A2345 同花顺也大于五个级牌炸弹。',
  },
  {
    id: 'l4-8',
    topic: '炸弹与同花顺排序',
    levelRank: 2,
    tableCards: [
      makeCard('S', 10),
      makeCard('S', 11),
      makeCard('S', 12),
      makeCard('S', 13),
      makeCard('S', 14),
    ],
    tableDesc: '对手出：皇家同花顺 ♠10-J-Q-K-A',
    myCards: [
      makeCard('S', 3, 0),
      makeCard('H', 3, 0),
      makeCard('C', 3, 0),
      makeCard('D', 3, 0),
      makeCard('S', 3, 1),
      makeCard('H', 3, 1),
    ],
    myDesc: '你想出：6 张 3 炸弹',
    question: '六个最小的 3，能压住最大的同花顺吗？',
    canBeatAnswer: true,
    explanation: '可以！6 张及以上炸弹严格大于一切同花顺，无论 6 炸的点数有多小。',
  },
  {
    id: 'l4-9',
    topic: '炸弹与同花顺排序',
    levelRank: 2,
    tableCards: [
      makeCard('S', 2, 0),
      makeCard('H', 2, 0),
      makeCard('C', 2, 0),
      makeCard('D', 2, 0),
    ],
    tableDesc: '对手出：4 张级牌 2 炸弹',
    myCards: [
      makeCard('S', 4, 0),
      makeCard('H', 4, 0),
      makeCard('C', 4, 0),
      makeCard('D', 4, 0),
      makeCard('S', 4, 1),
    ],
    myDesc: '你想出：5 张 4 炸弹',
    question: '5 张 4 能压过 4 张级牌 2 炸弹吗？',
    canBeatAnswer: true,
    explanation: '可以！炸弹先比张数（5 炸 > 4 炸），张数相同才比点数（含级牌）。',
  },
  // Topic 4: 是否应该拆牌判断 (3 cases)
  {
    id: 'l4-10',
    topic: '拆牌与让牌判断',
    levelRank: 2,
    tableCards: [makeCard('S', 12)],
    tableDesc: '开局阶段，对手剩 22 张牌，打出单张 Q',
    myCards: [makeCard('S', 14, 0), makeCard('H', 14, 0), makeCard('C', 14, 0), makeCard('D', 14, 0)],
    myDesc: '你手里有四张 A 炸弹（没其他大单张）',
    question: '开局刚打几手，应该拆开四张 A 拿一张 A 去压这张单 Q 吗？',
    canBeatAnswer: false,
    explanation: '绝对不建议！拆掉成型的 4 张 A 炸弹只为了接开局一张无威胁的 Q，会瞬间丧失一枚硬炸弹，性价比极低。',
  },
  {
    id: 'l4-11',
    topic: '拆牌与让牌判断',
    levelRank: 2,
    tableCards: [makeCard('S', 13)],
    tableDesc: '残局阶段，下家对手仅剩 1 张牌，打出单张 K！',
    myCards: [makeCard('S', 14), makeCard('H', 14)],
    myDesc: '你手里有对 A（没有其他能压 K 的单牌）',
    question: '此时应该果断拆开对 A，用单张 A 顶住对手吗？',
    canBeatAnswer: true,
    explanation: '必须拆！对手只剩 1 张牌随时跑掉，拆对 A 顶牌截停对手、保住团队不输双下/头游，比死守对子重要得多。',
  },
  {
    id: 'l4-12',
    topic: '拆牌与让牌判断',
    levelRank: 2,
    tableCards: [makeCard('S', 11), makeCard('C', 11)],
    tableDesc: '队友北家打出对 J，且队友手里只剩 3 张牌',
    myCards: [makeCard('S', 14), makeCard('D', 14)],
    myDesc: '你手里有对 A（自己还剩 11 张牌）',
    question: '你应该用对 A 压过队友的对 J 吗？',
    canBeatAnswer: false,
    explanation: '不应该！队友只剩 3 张牌正在冲头游，压过队友等于抢走他的出牌权、坑了队友。果断过牌护送队友！',
  },
];

export const LESSON5_WILDCARD_CHALLENGES: SandboxBuildChallenge[] = [
  {
    id: 'l5-sf',
    title: '逢人配实战 1：神来之笔组同花顺',
    instruction: '当前打 6，♥6 是逢人配！请选出 5 张牌组成黑桃同花顺。',
    targetType: 'STRAIGHT_FLUSH',
    levelRank: 6,
    hand: [
      makeCard('H', 6, 0), // wildcard!
      makeCard('S', 7),
      makeCard('S', 8),
      makeCard('S', 10),
      makeCard('S', 11),
      makeCard('C', 9),
      makeCard('D', 12),
    ],
    hint: '♠7、♠8、♠10、♠J 缺一张 ♠9，把逢人配 ♥6 放进去顶替 ♠9！不要选梅花 9。',
    successNote: '神操作！原本只是杂顺，放进 ♥6 瞬间升级成大过 5 炸的同花顺！',
  },
  {
    id: 'l5-bomb5',
    title: '逢人配实战 2：升级 5 张炸弹',
    instruction: '当前打 4，♥4 是逢人配！把手牌里的 3 张 K 升级成 5 张 K 炸弹。',
    targetType: 'BOMB',
    levelRank: 4,
    hand: [
      makeCard('H', 4, 0),
      makeCard('H', 4, 1),
      makeCard('S', 13, 0),
      makeCard('C', 13, 0),
      makeCard('D', 13, 0),
      makeCard('J', 16, 0),
      makeCard('S', 7, 0),
    ],
    hint: '选中两张逢人配 ♥4 + 三张 K（共 5 张）。注意大王不能和逢人配混搭。',
    successNote: '精准升级！三张 K 变 5 张 K 炸弹，直接压过所有 4 张炸弹。',
  },
  {
    id: 'l5-plate',
    title: '逢人配实战 3：补齐残缺钢板',
    instruction: '当前打 3，♥3 是逢人配！补齐 888999 钢板。',
    targetType: 'PLATE',
    levelRank: 3,
    hand: [
      makeCard('H', 3, 0),
      makeCard('S', 8),
      makeCard('C', 8),
      makeCard('D', 8),
      makeCard('S', 9),
      makeCard('H', 9),
      makeCard('S', 12),
    ],
    hint: '三个 8 + 两个 9 + 一张 ♥3（当第三个 9），刚好 6 张钢板！',
    successNote: '太稳了！用一张逢人配把难走的零散牌合成强势钢板，减少手数。',
  },
];
