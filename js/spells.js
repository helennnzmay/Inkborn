export const SEALS = {
  sword: {
    id: 'sword', name: '剑诀', char: '剑', key: '1',
    art: 'assets/guide/seal-sword-v2.jpg',
    brief: '双手各结剑指，二指朝天。',
    detail: '双手各出食指、中指并拢伸直如剑，无名指、小指屈入掌心，大指压其背，双腕相向，二指朝天。道门以剑诀为万印之始。',
    tip: '剑诀朝天，气贯指尖。',
    hint: '双手各结剑指：食中二指并拢伸直，大指压住屈起的无名指、小指。',
    school: '道门',
    proper: '剑诀',
    source: '道门以剑诀为万印之始：食、中二指并拢为剑，无名、小指屈入掌心，大指压其背。本作取双手对称为势。',
  },
  thunder: {
    id: 'thunder', name: '五雷诀', char: '雷', key: '2',
    art: 'assets/guide/seal-thunder-v2.jpg',
    brief: '双拳交腕，如雷相击。',
    detail: '双手四指屈入掌心，大指压住指背成拳，双腕交叠于胸前，拳心向外。五雷法本出神霄派，本作合左右雷局为一印。',
    tip: '雷拳交腕，五雷蓄于拳。',
    hint: '双手握拳，双腕交叠于胸前，拳心朝镜。',
    school: '道门',
    proper: '五雷诀',
    source: '五雷法为北宋神霄派所重，道门雷局以握固为要。本作合左右雷局为双拳交腕，取“雷霆相击”之意。',
  },
  orchid: {
    id: 'orchid', name: '兰花印', char: '兰', key: '3',
    art: 'assets/guide/seal-orchid.jpg',
    brief: '单手大指掐中指，余指舒展。',
    detail: '单手结印：大拇指与中指指尖相扣成环，道门称掐午诀，取午火之位；食指、无名指、小指舒展如兰叶，掌心朝镜。俗名兰花印。',
    tip: '兰指成环，柔中藏锋。',
    hint: '单手：大指与中指指尖相扣，其余三指舒展张开。',
    school: '道门',
    proper: '掐午诀',
    source: '拇指掐中指指尖，在道门子午诀中取“午”位，故称掐午诀，俗名兰花印。与佛门说法印形似而意不同：一为内炼取位，一为说法表法。',
  },
  lotus: {
    id: 'lotus', name: '莲花印', char: '莲', key: '4',
    art: 'assets/guide/seal-lotus-v2.jpg',
    brief: '双手指尖相合，如莲将开。',
    detail: '双手五指张开，指尖相合于胸前，掌根分开如莲苞；亦可双掌相贴、五指舒展如莲开。佛门称莲华合掌，剧中为玄鹤残卷所录的客印。',
    tip: '掌开如莲，纳气归心。',
    hint: '双手五指张开，指尖或掌心相合于胸前。',
    school: '佛门',
    proper: '莲华合掌',
    source: '双手指尖相合、掌根微开，佛门称莲华合掌，象征莲苞。此印非青岚道门本传，剧中为玄鹤残卷所录的佛门遗印，借其护心之意与道门心法合用。',
  },
};

export const SEAL_ORDER = ['sword', 'thunder', 'orchid', 'lotus'];
export const HOLD_MS = 420;
export const COMBO_WINDOW = 4200;

export const SPELLS = [
  {
    id: 'sword', name: '御剑术', roman: 'SWORD', seals: ['sword', 'sword'],
    kind: 'slash', dmg: 46, targets: 1,
    line: '剑诀双扣 · 墨剑出鞘',
    desc: '两道剑印相叠，凝墨成刃，斩向最近之魇。',
  },
  {
    id: 'thunder', name: '掌心雷', roman: 'THUNDER', seals: ['thunder', 'lotus'],
    kind: 'bolt', dmg: 32, targets: 2,
    line: '握雷于拳 · 开掌为霆',
    desc: '先握五雷诀蓄势，再开莲掌放雷，至多击穿二魇。',
  },
  {
    id: 'lotus', name: '青莲护心', roman: 'GUARDING LOTUS', seals: ['orchid', 'lotus'],
    kind: 'shield',
    line: '兰指成环 · 莲开护心',
    desc: '先掐午诀，再结莲华，六息之内护住道心，若道心有缺亦复其一。',
  },
  {
    id: 'ultimate', name: '万剑归宗', roman: 'MYRIAD SWORDS', seals: ['sword', 'thunder', 'orchid', 'lotus'],
    kind: 'rain', dmg: 130, targets: 'all',
    line: '四印连环 · 万剑归宗',
    desc: '剑、雷、兰、莲四印相续，引万剑倾泻，尽破场上诸魇。',
  },
];
