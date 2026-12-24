import { Card, LevelRank } from '../engine/types';
import { makeCard } from '../engine/deck';

export interface StrategyChapter {
  id: number;
  title: string;
  category: '理牌结构' | '控场节奏' | '团队配合' | '炸弹与读牌';
  tagline: string;
  corePrinciples: string[];
  teamInsight: string;
  caseStudy: {
    levelRank: LevelRank;
    situation: string;
    cards: Card[];
    question: string;
    options: { id: string; text: string; correct: boolean; feedback: string }[];
  };
}

export const STRATEGY_CHAPTERS: StrategyChapter[] = [
  {
    id: 1,
    title: '1. 如何整理 27 张手牌',
    category: '理牌结构',
    tagline: '先定强牌，再理长牌，最后数手数',
    corePrinciples: [
      '拿到 27 张牌第一步不是急着出最小的单张，而是按「同花顺 → 炸弹 → 钢板/连对/顺子 → 三带二 → 对子/单张」的优先级理清骨架。',
      '优先检查两张逢人配（红桃级牌）能不能把 4 张同花连续牌点石成金变成同花顺，或把 3 张高牌变成 4 炸。',
      '默算「总手数」：通常 8~10 手以内算好牌（主攻），12 手以上算弱牌（辅攻帮队友）。',
    ],
    teamInsight: '好牌抢头游，弱牌做助攻。理完牌第一秒就该明确本局你是「主跑手」还是「阻击/喂牌手」。',
    caseStudy: {
      levelRank: 2,
      situation: '当前打 2，你手里有 ♥2（逢人配）以及 ♠7、♠8、♠9、♠10 和两张 ♣5。最佳理牌思路是？',
      cards: [
        makeCard('H', 2),
        makeCard('S', 7),
        makeCard('S', 8),
        makeCard('S', 9),
        makeCard('S', 10),
        makeCard('C', 5),
        makeCard('D', 5),
      ],
      question: '这张逢人配 ♥2 应该优先配给谁？',
      options: [
        {
          id: 'a',
          text: '配给 ♠7-8-9-10 组成 ♠7-8-9-10-J 同花顺',
          correct: true,
          feedback: '满分！同花顺比 5 张炸弹还大，一张逢人配直接换来一枚顶级硬炸弹。',
        },
        {
          id: 'b',
          text: '配给两张 5 组成三个 5',
          correct: false,
          feedback: '三个 5 只是极弱的普通牌型，用逢人配换三个 5 属于严重浪费。',
        },
      ],
    },
  },
  {
    id: 2,
    title: '2. 如何识别手牌中的优势组合',
    category: '理牌结构',
    tagline: '看清你的牌是「对子多」「三带多」还是「单张控制强」',
    corePrinciples: [
      '所谓优势组合，是指能「持续拿回牌权」的强牌组：比如成对大王/级牌对、高位钢板、大三带二。',
      '如果你单张有大王、小王、多张级牌，就适合走单张线路；如果你高位对子多，则优先把局势拉入对子节奏。',
      '绝不要盲目用自己最弱的牌型去领出，把出牌节奏拱手送给对手的优势牌型。',
    ],
    teamInsight: '当你发现队友频繁接对子、不接单张时，说明队友的优势组合在对子——你拿到牌权后要主动切回对子帮他顺牌！',
    caseStudy: {
      levelRank: 3,
      situation: '当前打 3，你手里剩：对 5、对 9、对 A、对 3（级牌对）、单张 4。你拿到领出权。',
      cards: [
        makeCard('S', 5),
        makeCard('C', 5),
        makeCard('S', 9),
        makeCard('D', 9),
        makeCard('S', 14),
        makeCard('H', 14),
        makeCard('S', 3),
        makeCard('C', 3),
        makeCard('D', 4),
      ],
      question: '面对这套 4 对 + 1 单的手牌，如何打出优势组合？',
      options: [
        {
          id: 'a',
          text: '先走对 5 / 对 9 消耗对手对子，保留对 A 与级牌对 3 控回牌权，最后清牌',
          correct: true,
          feedback: '思路清晰！你的优势是对子链条完整，先顺小对、用大对拿回牌权，整副牌几乎一气呵成。',
        },
        {
          id: 'b',
          text: '拆开级牌对 3 打单张控场',
          correct: false,
          feedback: '千万别拆级牌对！把最强对子拆成单张会彻底破坏你的对子优势结构。',
        },
      ],
    },
  },
  {
    id: 3,
    title: '3. 如何减少单张和零散小牌',
    category: '理牌结构',
    tagline: '散牌越少，手数越少，翻盘越稳',
    corePrinciples: [
      '27 张牌最怕满手 3、4、5、6、7 零散单张，每张都要单独找机会出，极易卡死在最后。',
      '优先用「顺子（一次消 5 张）」和「三带二（顺带消化小对子）」来清理低位废牌。',
      '遇到对手出小单张时，如果自己手里低位单张很多，宁可用中等单张顺一手，也不要一直憋着不走。',
    ],
    teamInsight: '减少自身散牌不仅能加速自己跑牌，也能减轻队友「既要冲头游又要回头救你」的负担。',
    caseStudy: {
      levelRank: 2,
      situation: '当前打 2。你手里有 3、4、5、6、7 杂顺，但 5 和 6 各有一对（多了一张 5 和一张 6）。',
      cards: [
        makeCard('S', 3),
        makeCard('H', 4),
        makeCard('C', 5),
        makeCard('D', 5),
        makeCard('S', 6),
        makeCard('H', 6),
        makeCard('D', 7),
      ],
      question: '拆成「3-4-5-6-7 顺子 + 单5 + 单6」好，还是保留「对5 + 对6 + 单3 + 单4 + 单7」好？',
      options: [
        {
          id: 'a',
          text: '组成 3-4-5-6-7 顺子（总计 3 手牌，比留 5 手牌足足少 2 手！）',
          correct: true,
          feedback: '算账非常精准！组顺子只要 3 手出完，不组要 5 手且多出 3 张极难走的小单牌。',
        },
        {
          id: 'b',
          text: '坚决不拆对子，硬留 5 手小牌',
          correct: false,
          feedback: '死守小对 5、对 6 反而留下 3、4、7 三张散单，总手数暴涨。',
        },
      ],
    },
  },
  {
    id: 4,
    title: '4. 什么时候主动领出牌权',
    category: '控场节奏',
    tagline: '领出权是掼蛋最值钱的资源，不要白白浪费',
    corePrinciples: [
      '拿到领出权时，优先打「别人最难接、自己又最想消掉」的中长牌型（如顺子、连对、钢板、小三带二）。',
      '不要在手里还有一堆小杂牌时，一上来就把大王、级牌对或大三张直接领出去——大牌是用来「接牌夺权」的，不是用来白送的！',
      '如果自己牌很顺且只剩 3~4 手，要果断利用大牌/炸弹抢权，一鼓作气冲头游。',
    ],
    teamInsight: '当你牌不好时，即使拿到牌权也要优先打「队友曾经表现过强势的牌型」，把牌权安全转交到队友手里。',
    caseStudy: {
      levelRank: 2,
      situation: '你刚拿回领出权，手牌包含：顺子 4-5-6-7-8、单张大王、对 6。对手都还剩 15 张以上。',
      cards: [
        makeCard('S', 4),
        makeCard('C', 5),
        makeCard('D', 6),
        makeCard('H', 7),
        makeCard('S', 8),
        makeCard('C', 6),
        makeCard('H', 6),
        makeCard('J', 16),
      ],
      question: '此刻主动领出，第一手该打什么？',
      options: [
        {
          id: 'a',
          text: '先领出顺子 4-5-6-7-8，把大王留着后续抢回牌权',
          correct: true,
          feedback: '教科书打法！趁自己领出先把 5 张低位顺子送走，大王留在后手既能控场又能兜底。',
        },
        {
          id: 'b',
          text: '直接领出单张大王展示威慑力',
          correct: false,
          feedback: '领出大王只走了 1 张牌，虽然牌权还在你手里，但等于平白少了一张控牌王牌。',
        },
      ],
    },
  },
  {
    id: 5,
    title: '5. 如何帮助队友走牌（传牌与喂牌）',
    category: '团队配合',
    tagline: '送队友拿头游，永远比自己多出两张牌更重要',
    corePrinciples: [
      '「传牌」：观察队友接什么牌型最顺手。如果队友刚才用大三带二接牌，说明他手里有成套三带二，你拿权后可以送小三带二。',
      '「喂牌」：当队友只剩 1 张（报单）或 2 张（报双）时，若对手张数还多，毫不犹豫送出小单张或小对子助队友直接撞线！',
      '「顶牌护航」：下家对手（东家）牌少时，你坐上家要适度顶出中大牌（如单 J/Q/K），卡住下家让对家（北家）舒服过牌或接牌。',
    ],
    teamInsight: '掼蛋的核心魅力就是 2v2 协同。即使你最终第四名，只要掩护队友拿到头游，你们依然是胜方且至少升 1 级！',
    caseStudy: {
      levelRank: 5,
      situation: '队友（北家）仅剩 2 张牌，之前一直积极接对子。你刚用大王抢回牌权，手里有单张 3、对 6、顺子 7-J。',
      cards: [
        makeCard('S', 3),
        makeCard('C', 6),
        makeCard('D', 6),
        makeCard('S', 7),
        makeCard('H', 8),
        makeCard('C', 9),
        makeCard('D', 10),
        makeCard('S', 11),
      ],
      question: '最能帮队友直接走完的一手是？',
      options: [
        {
          id: 'a',
          text: '果断送出「对 6」，大概率直接送队友清牌拿头游！',
          correct: true,
          feedback: '神配合！队友剩 2 张且偏好对子，大概率手握最后一对，送对 6 直接护送夺冠，而且你还能顺便等接风！',
        },
        {
          id: 'b',
          text: '先走自己的顺子 7-J，顾好自己',
          correct: false,
          feedback: '队友只剩 2 张肯定接不了 5 张顺子，如果被对手压住顺子，队友可能错失头游良机。',
        },
      ],
    },
  },
  {
    id: 6,
    title: '6. 如何判断队友需要接牌',
    category: '团队配合',
    tagline: '看懂队友发出的“牌桌信号”',
    corePrinciples: [
      '信号一：队友突然用炸弹抢权后立刻领出一张极小的单牌（如单 3）或小对（如对 4）→ 往往是在向你「递牌权」，暗示自己牌不够顺、需要你接过去主跑。',
      '信号二：队友连续对某类牌型直接过牌，却在另一类牌型果断出大牌压制 → 说明他在等待那一类牌型过关。',
      '信号三：队友只剩 4~6 张牌时主动领出中大牌 → 他已经算好手数准备冲刺，此时绝不要去压他！',
    ],
    teamInsight: '不会说话的牌桌，每一手牌的大小都在传递信息：队友领「极小牌」常是求接力，领「大牌/长牌」常是自冲刺。',
    caseStudy: {
      levelRank: 2,
      situation: '队友（北家）还有 12 张牌，他领出了一张最小的「单张 3」，西家过了，轮到你（剩 6 张好牌，有单 10 和单 A）。',
      cards: [makeCard('S', 10), makeCard('H', 14), makeCard('C', 8), makeCard('D', 8)],
      question: '队友主动领出单张 3，西家没要，你该怎么做？',
      options: [
        {
          id: 'a',
          text: '用单 10（或单 A）稳稳接过来，顺势接管主攻权！',
          correct: true,
          feedback: '看懂暗号了！西家都不要 3，如果再放过，东家（对手）就能白白顺走一张废牌。你剩 6 张正好借机接力控场。',
        },
        {
          id: 'b',
          text: '因为是队友出的牌，绝对不能压，过牌',
          correct: false,
          feedback: '僵化理解“不压队友”也会吃亏！队友出极小牌且下家对手还没表态时，你需要帮队友挡住下家并接管节奏。',
        },
      ],
    },
  },
  {
    id: 7,
    title: '7. 什么时候应该让队友先走',
    category: '团队配合',
    tagline: '双下升 3 级，接风靠让路',
    corePrinciples: [
      '当队友手牌数明显少于你（比如队友剩 5 张，你剩 11 张），立刻把角色切换为「护航者」：让队友先拿头游。',
      '牢记「接风」机制：队友打出最后一张牌如果对手管不上，下一轮领出权直接归你！所以千万别在队友最后一两手时抢他的牌权。',
      '如果队友已确定能拿头游，你只要保住二游就能「双下升 3 级」，哪怕牺牲一枚炸弹阻击对手也是赚的。',
    ],
    teamInsight: '先让快的人冲线，慢的人借「接风」拿牌权紧随其后——这是打成“双下”的黄金公式。',
    caseStudy: {
      levelRank: 2,
      situation: '队友（北家）剩 3 张牌，打出一手三带二（JJJ 带 44）；东家过牌，轮到你（剩 8 张，手里有 AAA 带 55）。',
      cards: [
        makeCard('S', 14),
        makeCard('H', 14),
        makeCard('C', 14),
        makeCard('S', 5),
        makeCard('D', 5),
      ],
      question: '你应该用 AAA 带 55 接队友的牌吗？',
      options: [
        {
          id: 'a',
          text: '坚决过牌！让队友把牌权握牢，下回合顺利冲头游',
          correct: true,
          feedback: '极佳的大局观！一旦队友走完，你的 AAA 带 55 还能留在接风回合收割二游！',
        },
        {
          id: 'b',
          text: '压过去先走掉 5 张，自己也快完了',
          correct: false,
          feedback: '你压完还剩 3 张未必能走完，反倒打断了队友稳拿头游的节奏，得不偿失。',
        },
      ],
    },
  },
  {
    id: 8,
    title: '8. 炸弹什么时候使用最划算',
    category: '炸弹与读牌',
    tagline: '好钢用在刀刃上：截停、冲关、防双下',
    corePrinciples: [
      '最佳时机 1（冲关）：炸完之后自己手里只剩 1~2 手必胜牌，直接炸出头游！',
      '最佳时机 2（截停）：对手只剩 ≤5 张牌且正在领大牌/长牌，果断亮炸打断对手冲线。',
      '最佳时机 3（护航）：队友已经报单/报双，你炸断对手牌权，立刻喂牌送队友走头游。',
      '忌讳：开局对手还剩 20 张时，为了压一个无伤大雅的对子或小顺子乱交炸弹。',
    ],
    teamInsight: '一枚捏在手里的炸弹对对手有持续的心理威慑；一旦过早亮光，对手就会肆无忌惮地连出长牌。',
    caseStudy: {
      levelRank: 6,
      situation: '你手里有 4 张 9 炸弹 + 一手 KKK 带 44（共 9 张）。东家对手剩 3 张牌刚打出一手顺子，北家队友过牌了。',
      cards: [
        makeCard('S', 9),
        makeCard('H', 9),
        makeCard('C', 9),
        makeCard('D', 9),
        makeCard('S', 13),
        makeCard('H', 13),
        makeCard('C', 13),
        makeCard('S', 4),
        makeCard('D', 4),
      ],
      question: '此时该不该果断炸掉东家？',
      options: [
        {
          id: 'a',
          text: '立刻炸！一举双雕：既拦住只剩 3 张的对手，又让自己下一手 KKK44 直接清牌！',
          correct: true,
          feedback: '绝杀时机！这就是炸弹最完美的双收益用法：截停对手 + 自己直接冲关拿头游！',
        },
        {
          id: 'b',
          text: '再等等，留着看西家出什么',
          correct: false,
          feedback: '东家只剩 3 张，不炸下一手东家直接走完头游，你的炸弹就烂在手里了！',
        },
      ],
    },
  },
  {
    id: 9,
    title: '9. 如何判断其他玩家可能剩余的牌型',
    category: '炸弹与读牌',
    tagline: '从「张数」和「他不要什么」反推残局牌型',
    corePrinciples: [
      '盯紧 4 类关键张数：剩 1 张=单张；剩 2 张=大概率是对子（或两大单）；剩 3 张=三张或对+单；剩 5 张=高度警惕顺子/三带二/同花顺/5 炸！',
      '记牌不必记全 108 张，新手先记「核心 12 张」：2 张大王、2 张小王、8 张当前级牌（尤其两张红桃逢人配露面了没有）。',
      '如果整局快结束了还没见过某点数（比如 8 几乎没出过），高度警惕某人手里憋着大炸弹！',
    ],
    teamInsight: '只要记住两张大王和两张逢人配的去向，残局判断准确率立刻翻倍。',
    caseStudy: {
      levelRank: 2,
      situation: '残局你手握一张小王和两张普通牌。整局里已经打出过 2 张大王和另 1 张小王，现在对手领出单张 2（级牌）。',
      cards: [makeCard('J', 15), makeCard('S', 7), makeCard('C', 7)],
      question: '你的小王现在在单张里是什么地位？',
      options: [
        {
          id: 'a',
          text: '全场最大单张（无牌可压，除了炸弹），可以稳稳拿回牌权后用对 7 清牌！',
          correct: true,
          feedback: '记牌显威力！两张大王都出过了，你的小王已经晋升为“单张霸主”，大胆吃下牌权直接收尾！',
        },
        {
          id: 'b',
          text: '外面肯定还有大王，不敢出',
          correct: false,
          feedback: '两副牌一共只有 2 张大王，都出过就不可能再有第三张大王了。',
        },
      ],
    },
  },
  {
    id: 10,
    title: '10. 如何通过出牌顺序推测对手手牌',
    category: '炸弹与读牌',
    tagline: '对手爱打什么、怕接什么，全写在出牌记录里',
    corePrinciples: [
      '对手拿到牌权后，先打小单张 → 说明他手里大单张或顺牌少，往往想快速甩单或给队友喂牌。',
      '对手连续拒绝接中等对子（如对 8），但突然接了单张 K → 说明他手里对子极少（甚至没有大对），后续我们可以继续用对子压制他！',
      '如果某对手一直不出大牌也不炸，直到只剩 6 张或 5 张还在稳稳过牌 → 极可能在憋一手大钢板/连对/同花顺准备一击必杀，要提前留好炸弹防备。',
    ],
    teamInsight: '复盘时回头看每一轮「谁过牌了、谁接牌了」，你会越来越敏锐地“透视”整张牌桌。',
    caseStudy: {
      levelRank: 2,
      situation: '东家对手整局都没接过「对子」，哪怕桌面上只是对 6 他也直接过牌，但他每次都积极接「单张」。现在轮到你领出。',
      cards: [makeCard('S', 7), makeCard('H', 7), makeCard('S', 9), makeCard('C', 11)],
      question: '为了限制东家对手，你优先领出什么？',
      options: [
        {
          id: 'a',
          text: '优先领出「对 7」，专打东家的软肋！',
          correct: true,
          feedback: '读牌大师！既然东家连对 6 都接不住，出对 7 不仅能白白过关，还能把东家死死按住！',
        },
        {
          id: 'b',
          text: '领出单张 9，顺着东家的节奏走',
          correct: false,
          feedback: '东家最擅长的就是单张，领单张 9 等于把牌权送给对手。',
        },
      ],
    },
  },
];
