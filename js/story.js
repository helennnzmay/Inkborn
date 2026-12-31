// 墨诀 · 入世 —— 文游剧本与状态规则
// 所有人物、宗门与事件均为原创虚构。

export const STORY_VERSION = 1;
export const STORY_START = 's0';

export const CHAPTERS = [
  { no: '序', name: '夜读', sub: '纸上惊雷' },
  { no: '卷一', name: '山门', sub: '雨落青岚' },
  { no: '卷二', name: '外门', sub: '以手为符' },
  { no: '卷三', name: '大比', sub: '三十六幡' },
  { no: '卷四', name: '秘境', sub: '幽篁旧梦' },
  { no: '卷五', name: '山雨', sub: '阵心灯灭' },
  { no: '终', name: '归途', sub: '人间一印' },
];

const REALMS = [
  { min: 0, name: '炼气一层' },
  { min: 12, name: '炼气三层' },
  { min: 28, name: '炼气七层' },
  { min: 50, name: '筑基初期' },
  { min: 85, name: '筑基后期' },
  { min: 125, name: '金丹初期' },
  { min: 170, name: '金丹后期' },
];

export const STORY_BG = {
  night: 'assets/story/night.jpg',
  gate: 'assets/story/gate.jpg',
  arena: 'assets/story/arena.jpg',
  secret: 'assets/story/secret.jpg',
  cave: 'assets/story/cave.jpg',
  ritual: 'assets/story/ritual.jpg',
};

export const DEFAULT_STORY_NAME = '墨生';

export function storyName(state) {
  const name = String(state?.name || '').trim();
  return name || DEFAULT_STORY_NAME;
}

export function createStoryState() {
  return {
    nodeId: STORY_START,
    name: '',
    stats: { dao: 0, cultivation: 0, stones: 0, rep: 0 },
    bond: { su: 0, lu: 0, xuanwei: 0 },
    flags: {},
    items: [],
    seals: [],
    choices: 0,
    startedAt: Date.now(),
  };
}

export function clampDao(v) {
  return Math.max(-100, Math.min(100, v));
}

export function realmOf(state) {
  const cult = state?.stats?.cultivation ?? 0;
  let name = REALMS[0].name;
  for (const r of REALMS) if (cult >= r.min) name = r.name;
  return name;
}

export function realmProgressOf(state) {
  const cult = state?.stats?.cultivation ?? 0;
  let idx = 0;
  REALMS.forEach((r, i) => {
    if (cult >= r.min) idx = i;
  });
  const current = REALMS[idx];
  const next = REALMS[idx + 1] || null;
  if (!next) {
    return { current, next: null, into: 0, span: 1, pct: 100 };
  }
  const into = cult - current.min;
  const span = next.min - current.min;
  return { current, next, into, span, pct: Math.max(0, Math.min(100, (into / span) * 100)) };
}

export function daoOf(state) {
  const dao = state?.stats?.dao ?? 0;
  if (dao >= 45) return { label: '浩然正气', tone: 'zheng' };
  if (dao >= 15) return { label: '清正自持', tone: 'zheng' };
  if (dao > -15) return { label: '中庸无执', tone: 'mid' };
  if (dao > -45) return { label: '偏锋渐深', tone: 'xie' };
  return { label: '魔念缠身', tone: 'xie' };
}

export function applyStoryEffects(state, effects) {
  if (!state || !effects) return [];
  const changed = [];
  if (typeof effects.dao === 'number') {
    const before = state.stats.dao;
    state.stats.dao = clampDao(before + effects.dao);
    if (state.stats.dao !== before) changed.push('dao');
  }
  if (effects.cultivation) {
    state.stats.cultivation = Math.max(0, state.stats.cultivation + effects.cultivation);
    changed.push('cultivation');
  }
  if (effects.stones) {
    state.stats.stones = Math.max(0, state.stats.stones + effects.stones);
    changed.push('stones');
  }
  if (effects.rep) {
    state.stats.rep = Math.max(0, state.stats.rep + effects.rep);
    changed.push('rep');
  }
  if (effects.flags) {
    Object.assign(state.flags, effects.flags);
    changed.push('flags');
  }
  if (Array.isArray(effects.items)) {
    for (const item of effects.items) {
      if (item && !state.items.includes(item)) state.items.push(item);
    }
    changed.push('items');
  }
  if (Array.isArray(effects.seals)) {
    for (const seal of effects.seals) {
      if (seal && !state.seals.includes(seal)) state.seals.push(seal);
    }
    changed.push('seals');
  }
  if (Array.isArray(effects.removeItems)) {
    state.items = state.items.filter((item) => !effects.removeItems.includes(item));
    changed.push('items');
  }
  if (effects.bond && typeof effects.bond === 'object') {
    state.bond = state.bond || { su: 0, lu: 0, xuanwei: 0 };
    for (const [key, delta] of Object.entries(effects.bond)) {
      if (!Number.isFinite(delta)) continue;
      state.bond[key] = Math.max(-20, Math.min(40, (state.bond[key] || 0) + delta));
    }
    changed.push('bond');
  }
  return changed;
}

export const BONDS = {
  su: { name: '苏青梧', role: '同门师姐 · 撑伞人', roman: 'SU QINGWU' },
  lu: { name: '陆沉舟', role: '外门师兄 · 持酒人', roman: 'LU CHENZHOU' },
  xuanwei: { name: '玄微真人', role: '授业长老 · 执灯人', roman: 'XUANWEI' },
};

export const FLAG_LABELS = {
  master: {
    xuanwei: '玄微门下',
    lu: '陆沉舟一脉',
    self: '散修自悟',
  },
  system: {
    bound: '天衍已绑',
    kept: '玉简在身',
    refused: '拒之门外',
  },
  manual: {
    shared: '残卷归宗',
    secret: '私藏残卷',
    sold: '残卷已售',
  },
  companion: {
    su: '与苏青梧同行',
    lu: '与陆沉舟同行',
    alone: '独入幽篁',
  },
  tournament: {
    won: '大比夺魁',
    lost: '大比折戟',
    threw: '大比藏锋',
  },
};

export const ENDINGS = {
  e_zheng: {
    char: '正',
    roman: 'THE RIGHTEOUS',
    title: '浩然 · 青岚剑仙',
    sub: '以手为符，以印为咒',
    bg: 'gate',
    tone: 'zheng',
    pages: [
      '你以莲花印护住同门，以四印反锁大阵。玄微真人的魇身在雨里散尽，像一摊终于被冲走的旧墨。',
      (s) => (s.flags.manual === 'shared'
        ? '你把玄鹤残卷交还给宗门。新立的掌教看完最后一页，沉默了很久，最后朝你行了一礼。'
        : '你没有提起遗府里的那卷书。有些东西，放在心里比放在案上更安稳。'),
      (s) => (s.flags.system === 'bound'
        ? '天衍在你腕骨里安静下来。你没有回应它，只在阵心上又加了一道印。'
        : '山门重新开了。三十六盏心灯，一盏也没有灭。'),
      '三年后，青岚宗有了新的掌教。山门上的墨字是你亲手写的：以手为符，以印为咒。',
      '而每当山雨欲来，总有人看见一个年轻人在山门前结印。四印相续，万剑归宗。',
    ],
  },
  e_mo: {
    char: '魔',
    roman: 'THE DEMONIC',
    title: '血罗 · 墨山魔尊',
    sub: '以魇为阶，以血为酒',
    bg: 'ritual',
    tone: 'xie',
    pages: [
      '你转身，把剑指按进玄微真人的背心。他低头看着透胸而出的墨剑，像在看一件早就该来的旧事。',
      '陆沉舟在雨里笑出了声。血罗教的黑幡一面面插上青岚山。',
      (s) => (s.flags.companion === 'su'
        ? '苏青梧被困在阵里。她没有骂你，只是把眼睛闭上了。那一幕，后来在你梦里出现过很多次。'
        : '苏青梧不知去向。山门上的雨把她的脚印冲得干干净净。'),
      '你成了新的教主。魔道中人提起墨山，都会压低声音：那位教主从不让人看他的手。',
      '因为那双手上，还留着一道莲花印。夜里无人时，它会隐隐发烫。',
    ],
  },
  e_xiao: {
    char: '游',
    roman: 'THE WANDERER',
    title: '逍遥 · 人间散仙',
    sub: '山高水长，不必回头',
    bg: 'gate',
    tone: 'mid',
    pages: [
      (s) => (s.flags.manual === 'sold'
        ? '你没有带走残卷。怀里只剩几枚卖书换来的灵石，和一场没有下完的雨。'
        : '你带着玄鹤残卷，拉着苏青梧往山后走。身后的钟声、剑光、雨声，都被山风留在原地。'),
      '苏青梧问：去哪？你说：哪都行。只要不是这里。',
      '多年后，江南有个结印的游医，替人挡魇，不收钱。有人问师承，他只说：山上下来的。',
      '雨落的时候，他会想起青岚山的石阶。只是不再回头。',
    ],
  },
  e_chaos: {
    char: '混',
    roman: 'THE UNBOUND',
    title: '中立 · 山外看雨',
    sub: '不救，不杀，只取一盏灯',
    bg: 'ritual',
    tone: 'mid',
    pages: [
      '你退到山门外的雨里，看着正道与血罗教互相撕咬。阵眼在你脚下发亮，像一颗被剖出来的心。',
      '苏青梧在阵里叫你的名字。你握紧四印，没有回头。',
      '青岚山那一夜，谁也没有赢。你取走阵眼，远遁人间，既不算好人，也不算坏人。',
      '人间从此多了一个看雨的散人。袖里藏着一盏不肯熄的灯，灯下压着一卷没有署名的旧书。',
    ],
  },
  e_system: {
    char: '衍',
    roman: 'THE SYSTEM',
    title: '天衍 · 天道囚徒',
    sub: '省了百年苦功，也省掉了自己',
    bg: 'ritual',
    tone: 'xie',
    pages: [
      '你点头的那一瞬，天衍接管了识海。万魇顺着腕骨涌进来，像一场倒着下的雨。',
      '玄微真人的阵、陆沉舟的幡、苏青梧的声音，都被压在很远的地方。你听见系统说：叮，破境成功。',
      '后来，人间多了一个不会老去的影子。他见人就问：要加速吗？',
      '没有人知道，他袖中的手一直结着莲花印。只是再也护不住谁。',
    ],
  },
  e_break: {
    char: '破',
    roman: 'THE DEFIANT',
    title: '逆命 · 破系统',
    sub: '我的道，一寸一寸长回来',
    bg: 'gate',
    tone: 'zheng',
    pages: [
      '你以四印锁住天衍，一寸一寸把自己的灵根剜出来。系统在识海里尖叫，然后碎了。',
      '你倒在雨里，第一次听见自己的心跳。苏青梧跑过来，伞掉在地上。',
      '她问：疼吗？你笑了笑：疼。可这是我的疼。',
      '后来，青岚山多了一个灵根残缺的守山人。他教新入门的弟子结印，第一课永远只有一句：',
      '道要自己走。慢一点，也无妨。',
    ],
  },
  e_home: {
    char: '归',
    roman: 'THE READER',
    title: '归去 · 合上书的人',
    sub: '书里的雨，落在书外',
    bg: 'night',
    tone: 'mid',
    pages: [
      '你没有走向阵心。你退回旧洞府，把四印按在枕边那卷残谱上。墨迹一层层退去，纸背下露出一行细小的字：读者，出口一直在这里。',
      '山雨在身后合拢。你听见玄微的怒吼、苏青梧的呼喊，像隔着一层很厚的纸。',
      '再睁眼时，出租屋的灯还亮着。书摊在桌上，停在你被卷走的那一页。窗外，天快亮了。',
      (s) => (s.flags.markedPath
        ? '书页边缘多了一道很淡的墨痕，像谁用指尖替你折了一个角。你伸手去摸，页角是湿的。'
        : '你翻到最后一页，发现结局被改过了。有人用你的笔迹写着：青岚宗，山门重开。'),
      (s) => (s.bond?.su >= 8
        ? '后来你常常在雨夜翻开那本书。掌心总会先闻到一点很淡的兰花香。'
        : '后来你常常在雨夜翻开那本书。书里没有再出现新的字，只有山雨，一直下到天亮。'),
    ],
  },
  e_fallen: {
    char: '殁',
    roman: 'THE FALLEN',
    title: '道消 · 雨落无声',
    sub: '最后一印，未成',
    bg: 'ritual',
    tone: 'xie',
    pages: [
      '最后一印未成。你倒在青岚山的石阶上，雨把墨迹冲得很淡。',
      '后来的人只记得，有个外门弟子曾想改命。',
      '山门依旧，魇潮依旧。只是每逢雨夜，石阶上会多出一枚湿透的剑指印。',
    ],
  },
};

export const STORY_NODES = {
  s0: {
    ch: 0,
    place: '人间 · 出租屋',
    bg: 'night',
    speaker: '旁白',
    pages: [
      '凌晨一点，雨敲在出租屋的窗上。你合上电脑，随手点开一本没有署名的旧书——《青岚墨诀》。',
      '书页泛黄，开头只有一句：墨山落雨，山门如墨。你笑了一声，又是灵根未显、被宗门赶下山的套路。',
      '读到第三章，你困得睁不开眼。恍惚间，纸上那行字好像动了一下：崖下有人在等你。',
    ],
    choices: [
      { label: '翻到最后一页，先看结局', effects: { flags: { readEnding: true } }, next: 's0a' },
      { label: '合上书，关灯睡觉', effects: { flags: { closedBook: true } }, next: 's0a' },
      { label: '把那页撕下来，扔进垃圾桶', effects: { dao: 1, flags: { torePage: true } }, next: 's0a' },
    ],
  },

  s0a: {
    ch: 0,
    place: '人间 · 出租屋',
    bg: 'night',
    speaker: '旁白',
    pages: [
      '灯灭了。雨声却没有停，反而越来越近，像是从纸里下出来的。',
      '你听见书页在黑暗里自己翻动。墨从字缝里渗出来，顺着桌沿爬上手背，凉得像一口井。',
      '最后翻到的那一页上，不知何时多了一行新墨：读者，轮到你了。',
      '你想喊，喉咙里却只涌出一阵山雨的气味。整个人被那页纸轻轻一卷，坠了下去。',
    ],
    next: 's0b',
  },

  s0b: {
    ch: 0,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '旁白',
    pages: [
      '再睁眼时，你站在九千级石阶下，身上是一套洗得发白的粗布衣裳。怀里的旧书不见了，只剩半卷残谱和一枚被雨泡软的干粮。',
      '测灵盘在你掌心暗了一瞬。执事连眼皮都没抬：灵根未显，退。身后的人潮挤过，没人多看你一眼。',
      '你忽然想起书里写过这一幕。原著里的那个外门弟子，最多活到第七章。',
    ],
    choices: [
      { label: '跪在雨里，再求一次', effects: { dao: 3, rep: 1, flags: { endured: true } }, next: 's1' },
      { label: '下山去，另寻一条活路', effects: { dao: -1, stones: 10, flags: { wandered: true } }, next: 's1' },
      { label: '趁乱摸走盘边的一枚灵石', effects: { dao: -4, stones: 15, flags: { thief: true } }, next: 's1' },
    ],
  },

  s1: {
    ch: 1,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '苏青梧',
    pages: [
      '雨忽然停了。一个白衣女子替你撑着伞，袖口有很淡的兰花香。',
      '你认得她。苏青梧，原著里活不过终章的人。她会在护山大阵里，被玄微抽尽心火。',
      '「玄微长老今日收徒。你若有胆，结一印给他看。」她说完便走，伞却留在你手里。',
    ],
    choices: [
      { label: '追上去，问她为何帮你', effects: { dao: 1, bond: { su: 2 }, flags: { askedSu: true } }, next: 's1b' },
      { label: '不追。撑着她的伞，上山。', effects: { dao: 0, flags: { cold: true } }, next: 's1b' },
    ],
  },

  s1b: {
    ch: 1,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '旁白',
    pages: [
      '石阶很长。雨从伞骨一滴一滴落下，你数着自己的心跳，把书里知道的结局在心里过了一遍。',
      '山门半开，玄微真人披一件洗旧的青袍，站在灯下。他看你的眼神太久了，像是在看一枚应该已经碎掉的棋子。',
      '你忽然明白：他认得你。或者说，他认得这具身体原来的主人。',
    ],
    choices: [
      { label: '装作什么都不知，先活下来', effects: { flags: { playedDumb: true }, bond: { xuanwei: 1 } }, next: 's2' },
      { label: '试探一句：长老，崖下有人等我吗', effects: { dao: 2, rep: 1, flags: { testedXuanwei: true } }, next: 's2' },
      { label: '什么都不说，只盯着他的手', effects: { flags: { watchedHands: true } }, next: 's2' },
    ],
  },

  s2: {
    ch: 1,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '玄微真人',
    pages: [
      '山门前，玄微真人披一件洗旧的青袍。他看了你的手很久，才道：「剑诀为万印之始。双手各结剑指，二指如剑，无名、小指屈掌，大指压之，持印半息。」',
      '他顿了顿：「道门称掐诀，佛门称手印。名相不同，印还是印。你以后会遇见不是本门的印，不必急着分门户。」',
      '雨水顺着他的指尖滴下，像一截未出鞘的剑。',
      '你想起书的扉页上写着：剑诀为万印之始。原来这一句不是设定，是遗言。',
    ],
    practice: {
      seals: ['sword'],
      title: '剑诀',
      hint: '双手各结剑指：食中二指并拢伸直，大指压住屈起的无名指、小指。正对镜头，持印半息。',
      gain: { cultivation: 8, seals: ['sword'], flags: { learnedSword: true } },
    },
    next: 's3',
  },

  s3: {
    ch: 1,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '玄微真人',
    pages: [
      '「剑诀已会，骨相尚可。」玄微真人收了势，忽然问，「你叫什么名字？」',
      '山风停在檐角。你张了张嘴——书里那个名字到了舌尖，却像隔着一层纸。',
    ],
    askName: true,
    next: 's3a',
  },

  s3a: {
    ch: 1,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '玄微真人',
    pages: [
      (s) => `「${storyName(s)}。」你听见自己的声音落在石阶上。玄微真人点点头，把一枚青岚木牌按进你掌心，指腹在牌上刻下「${storyName(s)}」二字。`,
      (s) => (storyName(s) === DEFAULT_STORY_NAME
        ? '木牌上刻着一个「墨」字。原著的主角也叫墨生。你忽然分不清，是你在读他，还是他在写你。'
        : `木牌上刻着「${storyName(s)}」。原著的主角叫墨生，不是你。你忽然分不清，是你在读他，还是他在借你的手改写。`),
      '山门开了一条缝。廊下站着一个笑意很薄的青年，陆沉舟。他朝你晃了晃一只玉瓶，瓶里是聚气丹。',
    ],
    choices: [
      { label: '拜入玄微真人门下，守正而修', effects: { dao: 6, rep: 3, bond: { xuanwei: 3 }, flags: { master: 'xuanwei' } }, next: 's3b' },
      { label: '收下陆沉舟的聚气丹', effects: { dao: -6, cultivation: 6, bond: { lu: 2 }, items: ['聚气丹'], flags: { master: 'lu' } }, next: 's3b' },
      { label: '谁的师也不拜，只求借书一观', effects: { dao: 0, cultivation: 2, flags: { master: 'self' } }, next: 's3b' },
    ],
  },

  s3b: {
    ch: 2,
    place: '外门 · 弟子房',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      '弟子房很小，一床一桌一面铜镜。你换上青布练功服，把头发高高束起，像书里写的那样。',
      '镜子里的人有些陌生。眉眼是你的，衣裳不是；手腕上有一道旧伤，也不是你的。',
      '窗外，苏青梧提着一盏灯走过，在门口停下：「夜课在东洞。别迟到。」',
      '你看着她的背影，忽然想起书里那句轻描淡写的话——苏青梧，殁于终章。',
    ],
    choices: [
      { label: '叫住她，问她信不信命', effects: { bond: { su: 2 }, dao: 1, flags: { askedFate: true } }, next: 's4' },
      { label: '什么也不说，独自练印到天亮', effects: { cultivation: 4, flags: { trainedAlone: true } }, next: 's4' },
      { label: '去找陆沉舟，套一套他的话', effects: { bond: { lu: 2 }, flags: { probedLu: true } }, next: 's4' },
    ],
  },

  s4: {
    ch: 2,
    place: '外门 · 旧洞府',
    bg: 'cave',
    speaker: '苏青梧',
    pages: [
      '外门的夜课在一处旧洞府里。烛火很小，照得墙上的剑痕像一群沉睡的鱼。',
      '苏青梧把一卷残谱摊在你面前：「墨诀不杀人，只问心。剑诀你已经会了，再学五雷诀。五雷法本出神霄派，道门握雷局；本门合左右雷局为一印——双手握拳，双腕交叠，拳心向镜。」',
      '「你学得很快。」她看着你的手，「快得不像第一次拿剑的人。」你没有接话。',
    ],
    practice: {
      seals: ['thunder'],
      title: '五雷诀',
      hint: '双手握拳，双腕交叠于胸前，拳心朝镜。',
      gain: { cultivation: 8, seals: ['thunder'], flags: { learnedThunder: true } },
    },
    next: 's5',
  },

  s5: {
    ch: 2,
    place: '外门 · 石阶',
    bg: 'gate',
    speaker: '旁白',
    pages: [
      '子夜，外门铜钟无风自鸣。',
      '魇从山雾里爬出来，黑得像被雨水泡开的墨。它们不认人，只认活人的心跳。',
      '苏青梧把你推到廊下：「结印。别让它们近身。」',
    ],
    battle: {
      goal: 2,
      title: '外门夜战',
      place: '青岚宗 · 外门石阶',
      win: 's6',
      lose: 's6b',
      winEffects: { cultivation: 12, rep: 3, stones: 10, flags: { nightWin: true, inner: true } },
      loseEffects: { cultivation: 4, rep: -2, flags: { nightLost: true } },
    },
  },

  s6: {
    ch: 2,
    place: '外门 · 石阶',
    bg: 'gate',
    speaker: '苏青梧',
    pages: [
      '天亮时，外门的石阶上只剩几滩化开的墨。你护住了两个吓得说不出话的外门弟子。',
      '苏青梧替你缠好腕上的布条，忽然笑了一下：「你比我想的能打。」',
      '玄微真人站在廊下看了你很久，什么也没说，只把一枚内门木牌放在门槛上。',
    ],
    choices: [
      { label: '把伞还给她，说一声多谢', effects: { bond: { su: 2 }, dao: 1 }, next: 's6c' },
      { label: '把内门木牌收进袖里，什么也没说', effects: { dao: 0, rep: 1 }, next: 's6c' },
    ],
  },

  s6b: {
    ch: 2,
    place: '药庐',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      '你醒来时躺在药庐。窗外的雨还没停，腕上的伤已经结了一层薄薄的墨痂。',
      '苏青梧守了一夜，只说了一句：「活着就好。」',
      '玄微真人没有来。内门的木牌也没有来。',
      '你盯着药庐的房梁想：书里写到这里时，只用了半页纸。半页纸里，一个人就那样无声无息地废了。',
    ],
    next: 's6c',
  },

  s6c: {
    ch: 3,
    place: '外门 · 夜居',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      '大比前夜，山风把三十六面青幡吹得猎猎作响。你坐在门槛上磨印，掌心一层薄汗。',
      '苏青梧送来一壶热茶；陆沉舟提着一只玉瓶，从另一头走来。两个人都没有先开口。',
      '茶是温的。玉瓶里的丹药却凉得刺骨。',
    ],
    choices: [
      { label: '与苏青梧对练到深夜', effects: { cultivation: 4, bond: { su: 2 } }, next: 's7' },
      { label: '收下陆沉舟的阴符', effects: { bond: { lu: 2 }, flags: { hasYin: true } }, next: 's7' },
      { label: '谁的也不收，独自坐到天亮', effects: { dao: 2, cultivation: 2, flags: { aloneNight: true } }, next: 's7' },
    ],
  },

  s7: {
    ch: 3,
    place: '青岚宗 · 演武台',
    bg: 'arena',
    speaker: '旁白',
    pages: [
      '一月后，宗门大比。演武台上悬着三十六面青幡，风一过，像山雨欲来。',
      '你的名字写在第七场。对面是裴照——内门第一人，也是陆沉舟的拥趸。他朝你抬了抬下巴，像在看一件不合时宜的旧物。',
      '苏青梧在台下比了个口型：「别逞强。」',
      '你记得书的第七场：墨生输给裴照，被打断三根肋骨。后来，他连上台的资格都没有了。',
    ],
    choices: [
      { label: '光明正大，以印会他', effects: { dao: 5, rep: 2, bond: { su: 1 }, flags: { fairFight: true } }, next: 's8' },
      { label: '用陆沉舟塞来的阴符，速战速决', effects: { dao: -8, bond: { lu: 1 }, items: ['阴符'], flags: { cheat: true } }, next: 's8' },
      { label: '收印认输，藏拙', effects: { dao: 0, rep: -3, cultivation: 3, flags: { threwMatch: true, tournament: 'threw' } }, next: 's9c' },
    ],
  },

  s8: {
    ch: 3,
    place: '青岚宗 · 演武台',
    bg: 'arena',
    speaker: '旁白',
    pages: [
      '裴照起手就是三道剑印。台下的呼声像潮水，一浪高过一浪。',
      '你听见自己心跳的声音。四印在指间，一印一印地亮起来。',
    ],
    battle: {
      goal: (s) => (s.flags.cheat ? 2 : 3),
      title: '宗门大比 · 第七场',
      place: '青岚宗 · 演武台',
      win: 's9a',
      lose: 's9b',
      winEffects: { rep: 4, stones: 30, cultivation: 18, flags: { tournament: 'won' } },
      loseEffects: { rep: -2, cultivation: 8, flags: { tournament: 'lost' } },
    },
  },

  s9a: {
    ch: 3,
    place: '青岚宗 · 演武台',
    bg: 'arena',
    speaker: '旁白',
    pages: [
      '最后一印落下，裴照的护身玉「咔」地裂开。满场忽然静了。',
      '玄微真人抚须，第一次在众人面前叫了你的名字。台下的苏青梧没有笑，只把攥紧的手悄悄松开。',
      '人群后面，陆沉舟眯起眼睛。',
    ],
    next: 's9d',
  },

  s9b: {
    ch: 3,
    place: '青岚宗 · 演武台',
    bg: 'arena',
    speaker: '旁白',
    pages: [
      '你倒下时，看见裴照的靴尖停在眼前。「外门的东西，也配站在这里？」',
      '苏青梧扶你下台，一句话也没说。夜里，陆沉舟提着一壶酒来找你。',
    ],
    next: 's9d',
  },

  s9c: {
    ch: 3,
    place: '青岚宗 · 演武台',
    bg: 'arena',
    speaker: '苏青梧',
    pages: [
      '你收了印，认输。台下哗然。裴照愣了一瞬，随即冷笑。',
      '苏青梧没有问你为什么。她只是把你的手攥得更紧，像怕你被风吹走。',
      '当夜，玄微真人遣人送来一句话：藏锋者，未必不能出鞘。',
    ],
    next: 's9d',
  },

  s9d: {
    ch: 3,
    place: '青岚宗 · 观星台',
    bg: 'arena',
    speaker: '旁白',
    pages: [
      (s) => (s.flags.tournament === 'won'
        ? '大比散了。三十六面青幡被一盏盏取下，山门第一次为你亮起灯。'
        : s.flags.tournament === 'threw'
          ? '大比散了。没有人来问你为什么认输，山风替所有人把话咽了回去。'
          : '大比散了。你坐在观星台的石阶上，腕上的伤还在一跳一跳。'),
      '苏青梧在台下等你。陆沉舟靠在远处的廊柱上，朝你举了举酒壶。',
      '你忽然想起，书里没有这一夜。原著写到第七场就翻页了。',
    ],
    choices: [
      { label: '与苏青梧去看山门灯火', effects: { bond: { su: 3 }, dao: 1 }, next: 's10' },
      { label: '与陆沉舟喝一壶酒', effects: { bond: { lu: 3 }, cultivation: 2 }, next: 's10' },
      { label: '独自在山阶坐到天亮', effects: { dao: 2, cultivation: 2 }, next: 's10' },
    ],
  },

  s10: {
    ch: 4,
    place: '外门 · 夜居',
    bg: 'cave',
    speaker: '天衍',
    pages: [
      '当夜，一枚陌生的玉简浮在你枕边。洞里没有风，烛火却齐齐朝它弯下去。',
      '一个冷冰冰的声音在识海里响起：「检测到宿主灵根残缺。绑定『天衍』，可省百年苦功。是否接受？」',
      '你看见自己的手在烛光里发抖。',
      '你想起原著里，墨生也收到过这枚玉简。他拒绝了。后来他死在阵心里，连一页纸的篇幅都没占满。',
    ],
    choices: [
      { label: '绑定天衍', tag: '捷径', effects: { dao: -6, cultivation: 25, items: ['天衍玉简'], flags: { system: 'bound' } }, next: 's10b' },
      { label: '拒绝。道要自己走。', tag: '守正', effects: { dao: 8, cultivation: 6, flags: { system: 'refused' } }, next: 's10b' },
      { label: '收下玉简，暂不启用', tag: '逍遥', effects: { dao: 0, cultivation: 3, items: ['天衍玉简'], flags: { system: 'kept' } }, next: 's10b' },
    ],
  },

  s10b: {
    ch: 4,
    place: '外门 · 夜居',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      (s) => (s.flags.system === 'bound'
        ? '「叮。绑定成功。」腕骨里多了一线冰凉。你试着握拳，灵气像被谁拽着，猛地涨了一截。窗外，一只夜鸟无声地撞死在窗纸上。'
        : s.flags.system === 'refused'
          ? '玉简在你掌心碎成一把细粉。你听见自己的心跳，慢而稳。'
          : '你把玉简压进枕下。它整夜都在发烫，像一枚不肯睡的牙。'),
    ],
    next: 's10c',
  },

  s10c: {
    ch: 4,
    place: '外门 · 夜居',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      (s) => (s.flags.system === 'bound'
        ? '夜深了。腕骨里的冰凉没有退，反而顺着经脉往上爬。你闭上眼，看见一片不属于自己的星空。'
        : '夜深了。洞外的雨声忽远忽近，你翻来覆去，总觉得有人在书页里看着你。'),
      '半梦半醒之间，你听见书页翻动的声音。枕边不知何时多了一行小字，墨迹新鲜得像刚写上去：读者，你改得动吗？',
      '你伸手去摸，指尖只碰到一片潮湿的墙。山雨从瓦缝里漏下来，滴在你手背上。',
    ],
    next: 's11',
  },

  s11: {
    ch: 4,
    place: '幽篁秘境 · 雾径',
    bg: 'secret',
    speaker: '旁白',
    pages: [
      '三日后，幽篁秘境开启。雾里浮着旧年的符火，宗门只准内门弟子入内采药。',
      '你却在雾深处看见一座没有名字的石门。门上的剑痕只有半句：吾道未成，留与后来人。',
      '身后传来脚步声。',
      '原著里，幽篁秘境只写了三行：雾深，路断，同行者不可信。',
    ],
    choices: [
      { label: '与苏青梧同行', effects: { dao: 2, bond: { su: 2 }, flags: { companion: 'su' } }, next: 's11b' },
      { label: '与陆沉舟同行', effects: { dao: -3, bond: { lu: 2 }, flags: { companion: 'lu' } }, next: 's11b' },
      { label: '独自入雾', effects: { dao: 0, cultivation: 3, flags: { companion: 'alone' } }, next: 's11b' },
    ],
  },

  s11b: {
    ch: 4,
    place: '幽篁秘境 · 断碑',
    bg: 'secret',
    speaker: '旁白',
    pages: [
      '雾越来越浓。你在一面断碑前停下，看见碑上倒映着一间亮着灯的屋子——你的出租屋，电脑还开着，书摊在同一页。',
      '屏幕的冷光照在你脸上。你甚至能看见桌上的泡面，和窗外那场没停的雨。',
      '你伸出手。指尖离碑面只差半寸，雾里有人轻轻叫你的名字。',
    ],
    choices: [
      { label: '伸手触碰那片光', effects: { cultivation: 3, dao: -1, flags: { touchedRift: true } }, next: 's12' },
      { label: '收回手，转身入雾', effects: { dao: 2, flags: { leftRift: true } }, next: 's12' },
      { label: '在碑上刻下记号，留一条回去的路', effects: { cultivation: 1, flags: { markedPath: true } }, next: 's12' },
    ],
  },

  s12: {
    ch: 4,
    place: '幽篁秘境 · 石门',
    bg: 'secret',
    speaker: '旁白',
    pages: [
      (s) => (s.flags.companion === 'su'
        ? '苏青梧在雾里握住你的手，替你把拇指与中指扣成一个环。「兰花印——道门正名掐午诀，拇指掐中指，取午火之位。可引雾为障。别走神。」'
        : s.flags.companion === 'lu'
          ? '陆沉舟靠在断碑上，笑得意味不明。「掐午诀，俗名兰花印。拇中相扣，余指舒展，取午火。」他顿了顿，「学不学？」'
          : '雾里没有人。石门上的残痕自己亮了起来，勾出一个环——拇指与中指相扣，余指舒展。旁边有一行旧注：掐午诀，俗名兰花印，取午火之位。'),
      '你照着那一点微光，缓缓结印。',
      '兰印起手时，你忽然听见纸页翻动的声音。很轻，像有人在书外替你按住这一页。',
    ],
    practice: {
      seals: ['orchid'],
      title: '兰花印',
      hint: '单手：大指与中指指尖相扣，其余三指舒展张开。',
      gain: { cultivation: 8, seals: ['orchid'], flags: { learnedOrchid: true } },
    },
    next: 's13',
  },

  s13: {
    ch: 4,
    place: '幽篁秘境 · 石阶',
    bg: 'secret',
    speaker: '旁白',
    pages: [
      '兰印一成，雾像被掀开的帘子。石阶尽头，魇潮正从地底涌出来。',
    ],
    battle: {
      goal: 3,
      title: '幽篁秘境 · 魇潮',
      place: '幽篁秘境 · 石门',
      win: 's14',
      lose: 's14b',
      winEffects: { cultivation: 15, stones: 20, items: ['幽篁草'], flags: { secretWin: true } },
      loseEffects: { cultivation: 5, stones: -10, flags: { injured: true } },
    },
  },

  s14b: {
    ch: 4,
    place: '幽篁秘境 · 石阶',
    bg: 'secret',
    speaker: '旁白',
    pages: [
      '你被魇潮按进泥里。雾里有谁在叫你的名字，声音很远。',
      '再睁眼时，魇潮已经退了。你撑着石壁站起来，掌心还留着兰印的痕。',
      '石阶尽头的石门开着一线，里面有很淡的灯光。',
    ],
    next: 's14',
  },

  s14: {
    ch: 4,
    place: '玄鹤遗府',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      '魇潮退去，石门自己开了。里面没有棺椁，只有一张石案、一盏冷透的灯，和一卷用墨线缝起来的书。',
      '案上刻着三个字：玄鹤。三十年前，青岚宗最后一位墨诀真传，死在一场没有记载的山火里。',
      '书页最末一行，墨迹很新：四印即阵钥。莫交给玄微。',
    ],
    choices: [
      { label: '将残卷收好，日后交还宗门', effects: { dao: 10, rep: 5, bond: { xuanwei: 1 }, items: ['玄鹤残卷'], flags: { manual: 'shared' } }, next: 's15' },
      { label: '私藏残卷，谁也不告诉', effects: { dao: 0, cultivation: 15, items: ['玄鹤残卷'], flags: { manual: 'secret' } }, next: 's15' },
      { label: '把残卷卖给血罗教，换筑基丹', effects: { dao: -15, stones: 80, cultivation: 10, bond: { lu: 2 }, items: ['筑基丹'], flags: { manual: 'sold', blood: true } }, next: 's15' },
    ],
  },

  s15: {
    ch: 4,
    place: '玄鹤遗府',
    bg: 'cave',
    speaker: '玄鹤残魂',
    pages: [
      '石灯忽然亮了。一个淡得几乎看不见的人影从书页里浮出来。',
      '「我等你很久了。」玄鹤真人的残魂看着你，「玄微要借魇潮破境。他会在大比之后，以弟子的心火祭阵。四印，就是阵钥。」',
      '「墨诀传到我这里，就断了。」他的影子开始散，「别让它断在你手里。」',
      (s) => (s.flags.system === 'bound'
        ? '腕骨里的玉简轻轻震了一下：「检测到残魂。吞噬可获百年修为。是否执行？」'
        : ''),
    ],
    choices: [
      { label: '回宗，当面质问玄微', effects: { dao: 4, bond: { xuanwei: -2 }, flags: { confront: true } }, next: 's16' },
      { label: '暗中搜集证据，联络苏青梧', effects: { dao: 3, rep: 2, bond: { su: 2 }, flags: { evidence: true } }, next: 's16' },
      { label: '先毁阵眼，再作打算', effects: { dao: -2, flags: { rash: true } }, next: 's16' },
      {
        label: '让天衍吞了这缕残魂',
        when: (s) => s.flags.system === 'bound',
        effects: { dao: -10, cultivation: 18, flags: { ateElder: true } },
        next: 's16',
      },
    ],
  },

  s16: {
    ch: 5,
    place: '青岚宗 · 山门',
    bg: 'gate',
    speaker: '苏青梧',
    pages: [
      '回山途中，天边压着墨一样的云。护山大阵的灯一盏盏亮起来，又像被什么按灭。',
      '苏青梧在山门前拦住你。她没有问秘境里发生了什么，只把最后一道印按在你掌心：「莲花印。这印不是青岚本传——玄鹤前辈从一卷佛门残经里化出来的，佛门叫莲华合掌。双手指尖相合，如莲护心。无论待会儿看见什么，先护住自己。」',
      '「佛门的印，也能护道门的人？」你问。',
      '「印不分门户，护的是心。」她收回手，「记住这句，比记住手势有用。」',
    ],
    practice: {
      seals: ['lotus'],
      title: '莲花印',
      hint: '双手五指张开，指尖或掌心相合于胸前。',
      gain: { cultivation: 8, seals: ['lotus'], flags: { learnedLotus: true } },
    },
    next: 's16b',
  },

  s16b: {
    ch: 5,
    place: '青岚宗 · 旧洞府',
    bg: 'cave',
    speaker: '旁白',
    pages: [
      '回山之后，你被安排在旧洞府。夜里，山门方向传来很轻的钟声，一声比一声近。',
      (s) => (s.flags.evidence
        ? '苏青梧坐在门边，把你说的每一个字都记在纸上。写到最后，她的手停住了：「如果这是命，我陪你改。」'
        : '你把书里最后一页的内容默写下来：玄微以弟子心火祭阵，四印为钥，阵成则山门尽墨。'),
      '写到最后，纸上的字迹忽然变成了你自己的笔迹。你盯着那行字，第一次觉得，笔在谁手里，也许并非注定。',
    ],
    choices: [
      { label: '去把一切告诉苏青梧', effects: { bond: { su: 3 }, flags: { toldSu: true }, dao: 2 }, next: 's17' },
      { label: '谁也不说，独自赴阵', effects: { dao: 3, flags: { wentAlone: true } }, next: 's17' },
      { label: '去找陆沉舟，做一笔交易', effects: { bond: { lu: 3 }, dao: -2, flags: { dealLu: true } }, next: 's17' },
    ],
  },

  s17: {
    ch: 5,
    place: '青岚宗 · 阵心',
    bg: 'ritual',
    speaker: '玄微真人',
    pages: [
      '你回到青岚宗时，护山大阵已经全亮了。玄微真人站在阵心，脚下是三十六盏弟子心灯。',
      '山门外，陆沉舟撑着伞，身后是血罗教的黑幡。雨把他的笑冲得很淡。',
      (s) => `玄微真人看着你，伸出手：「${storyName(s)}，把四印交出来。你可以活。」`,
      '苏青梧被两道阵法困在廊下，隔着雨望你，轻轻摇头。',
      '你想起书的第一页：墨山落雨，山门如墨。原来从那时起，结局就写好了——除非有人从书外伸手。',
    ],
    choices: [
      {
        label: '守正：护住同门，揭穿玄微',
        effects: { bond: { su: 2 } },
        next: 's18a',
      },
      {
        label: '叛宗：随陆沉舟入血罗教',
        effects: { bond: { lu: 3 } },
        next: 's18b',
      },
      {
        label: (s) => (s.flags.manual === 'sold' ? '远走：带苏青梧离开青岚山' : '携卷远走：带苏青梧离开'),
        effects: { bond: { su: 2 } },
        next: 's19x',
      },
      {
        label: '坐山观虎斗，伺机夺取阵眼',
        next: 's19n',
      },
      {
        label: '应天衍之约：吞尽此间魇潮',
        when: (s) => s.flags.system === 'bound',
        next: 's18c',
      },
      {
        label: '循墨痕归去：回到书外',
        when: (s) => s.flags.touchedRift || s.flags.markedPath || s.flags.readEnding,
        next: 'e_home',
      },
    ],
  },

  s18a: {
    ch: 5,
    place: '青岚宗 · 阵心',
    bg: 'ritual',
    speaker: '旁白',
    pages: [
      '你踏前一步，把莲花印按在胸口。三十六盏心灯同时朝你转过来。',
      '玄微真人的脸在雨里裂开一道缝。缝里没有血肉，只有翻滚的墨。',
    ],
    battle: {
      goal: 5,
      title: '青岚山 · 护山大阵',
      place: '青岚宗 · 阵心',
      win: 'e_zheng',
      lose: 'e_fallen',
      winEffects: { cultivation: 30, rep: 10, dao: 5 },
    },
  },

  s18b: {
    ch: 5,
    place: '青岚宗 · 阵心',
    bg: 'ritual',
    speaker: '旁白',
    pages: [
      '你转身，朝陆沉舟走去。雨里，他笑出了声。',
      (s) => `玄微真人看着你的背影，忽然也笑了：「好。好一个${storyName(s)}。」`,
    ],
    battle: {
      goal: 4,
      title: '血染山门',
      place: '青岚宗 · 阵心',
      win: 'e_mo',
      lose: 'e_fallen',
      winEffects: { cultivation: 30, dao: -10, stones: 60 },
    },
  },

  s18c: {
    ch: 5,
    place: '青岚宗 · 阵心',
    bg: 'ritual',
    speaker: '天衍',
    pages: [
      '腕骨里的天衍第一次用了商量的语气：「宿主，吞尽魇潮，你我同证大道。只需放开识海。」',
      '它的声音很轻，却盖过了满山雨声。',
      '苏青梧在阵里看着你。她的口型只有两个字：不要。',
    ],
    choices: [
      { label: '放开识海，与天衍合一', tag: '捷径', next: 'e_system' },
      { label: '四印归心，把天衍逼出体外', tag: '守正', next: 's18d' },
    ],
  },

  s18d: {
    ch: 5,
    place: '青岚宗 · 阵心',
    bg: 'ritual',
    speaker: '旁白',
    pages: [
      '你把四印一齐按在腕骨上。天衍发出一种不像人的尖啸。',
      '雨停了。满山的魇潮，忽然都朝你一个人涌来。',
    ],
    battle: {
      goal: 5,
      title: '逆命 · 心魔劫',
      place: '青岚宗 · 阵心',
      win: 'e_break',
      lose: 'e_system',
      winEffects: { cultivation: 25, dao: 8 },
    },
  },

  s19x: {
    ch: 5,
    place: '青岚宗 · 后山',
    bg: 'gate',
    speaker: '旁白',
    pages: [
      (s) => (s.flags.manual === 'sold'
        ? '你没有看阵心，只解开苏青梧身上的禁制，拉着她往山后走。'
        : '你没有看阵心，只解开苏青梧身上的禁制，把残卷塞进怀里，拉着她往山后走。'),
      '身后的钟声、剑光、雨声，都被山风留在原地。',
      '苏青梧问：「去哪？」你说：「哪都行。只要不是这里。」',
    ],
    next: 'e_xiao',
  },

  s19n: {
    ch: 5,
    place: '青岚宗 · 山门外',
    bg: 'ritual',
    speaker: '旁白',
    pages: [
      '你退到山门外的雨里，看着正道与血罗教互相撕咬。阵眼在你脚下发亮，像一颗被剖出来的心。',
      '苏青梧在阵里叫你的名字。你握紧四印，没有回头。',
      '远处，玄微真人和陆沉舟同时倒下。青岚山的雨，第一次这么安静。',
    ],
    next: 'e_chaos',
  },
};

export function storyNode(id) {
  return STORY_NODES[id] || null;
}

export function resolveStoryValue(value, state) {
  return typeof value === 'function' ? value(state) : value;
}

export function visibleStoryChoices(node, state) {
  if (!node?.choices) return [];
  return node.choices.filter((choice) => !choice.when || choice.when(state));
}

export function endingOf(id) {
  return ENDINGS[id] || null;
}
