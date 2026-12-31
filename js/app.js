import { SEALS, SEAL_ORDER, SPELLS, COMBO_WINDOW } from './spells.js';
import { HandSeer } from './gesture.js';
import { TitleScene, GamePainter, makeGrainURL, drawHandOverlay, boltPath } from './ink.js';
import { Sound } from './audio.js';
import {
  STORY_VERSION, STORY_START, STORY_BG, CHAPTERS, ENDINGS, STORY_NODES, BONDS,
  FLAG_LABELS, DEFAULT_STORY_NAME, createStoryState, storyName, realmOf, realmProgressOf,
  daoOf, applyStoryEffects, storyNode, endingOf, resolveStoryValue, visibleStoryChoices,
} from './story.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const TAU = Math.PI * 2;
const KEY_SEALS = Object.fromEntries(SEAL_ORDER.map((id, i) => [String(i + 1), id]));
const SEAL_ROMAN = {
  sword: 'SWORD MUDRA',
  thunder: 'THUNDER MUDRA',
  orchid: 'ORCHID MUDRA',
  lotus: 'LOTUS MUDRA',
};
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十'];
const cn = (n) => CN[n] || String(n);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const randSeed = () => Math.floor(Math.random() * 1e9);

/* ─────────────── 状态 ─────────────── */

const game = {
  screen: 'title',
  playing: false,
  paused: false,
  over: false,
  starting: false,
  score: 0,
  best: Number(localStorage.getItem('mojue.best') || 0),
  hearts: 3,
  wave: 1,
  kills: 0,
  casts: 0,
  wrong: 0,
  combo: [],
  comboUntil: 0,
  lastKeySeal: null,
  enemies: [],
  effects: [],
  spawnIn: 1.4,
  waveIn: 26,
  shieldUntil: 0,
  shake: 0,
  flash: 0,
  pausedAt: 0,
  kb: localStorage.getItem('mojue.kb') === '1',
  mode: 'endless',
  storyBattle: null,
};

const guide = {
  selected: 'sword',
  camera: false,
  keysUsed: false,
  trial: null,
  learnedSeals: new Set(JSON.parse(localStorage.getItem('mojue.seals') || '[]')),
  learnedSpells: new Set(JSON.parse(localStorage.getItem('mojue.spells') || '[]')),
  lastKeySeal: null,
  liveAt: 0,
  stampTimer: 0,
  trialStampTimer: 0,
};

const STORY_SLOTS = [
  { key: 'auto', label: '自动' },
  ...Array.from({ length: 13 }, (_, i) => ({ key: String(i + 1), label: `其${cn(i + 1)}` })),
];
const STORY_SLOT_PREFIX = 'mojue.story.v1.';
const STORY_ENDINGS_KEY = 'mojue.story.endings.v1';

const story = {
  active: false,
  finished: false,
  state: null,
  node: null,
  pages: [],
  page: 0,
  typing: false,
  fullText: '',
  revealed: 0,
  typeTimer: 0,
  visibleChoices: [],
  bgKey: null,
  endingId: null,
  practiceOpen: false,
  practiceNode: null,
  practiceIdx: 0,
  practiceDone: false,
  practiceCamera: false,
  practiceToken: 0,
  lastKeySeal: null,
  liveAt: 0,
  practiceMsg: '',
  practiceMsgUntil: 0,
  saveMode: 'save',
  resetArmed: false,
  resetTimer: 0,
  battleToken: 0,
  battleResolving: false,
};

/* ─────────────── DOM ─────────────── */

const el = {
  titleCanvas: $('#title-canvas'),
  overCanvas: $('#over-canvas'),
  gameCanvas: $('#game-canvas'),
  guideCanvas: $('#guide-canvas'),
  cam: $('#cam'),
  guideVideo: $('#guide-video'),
  practiceStage: $('#practice-stage'),
  practiceArt: $('#practice-art'),
  practiceChar: $('#practice-char'),
  practiceName: $('#practice-name'),
  practiceStatus: $('#practice-status'),
  practiceStamp: $('#practice-stamp'),
  practiceSwitch: $('#practice-switch'),
  practiceDetail: $('#practice-detail'),
  sealGrid: $('#seal-grid'),
  spellList: $('#spell-list'),
  guideScroll: $('#guide-scroll'),
  guideLive: $('#guide-live'),
  btnGuideCam: $('#btn-guide-cam'),
  btnGuideKeyboard: $('#btn-guide-keyboard'),
  trialBox: $('#trial-box'),
  trialTitle: $('#trial-title'),
  trialHint: $('#trial-hint'),
  trialSeq: $('#trial-seq'),
  trialLive: $('#trial-live'),
  trialStamp: $('#trial-stamp'),
  btnTrialCam: $('#btn-trial-cam'),
  btnTrialClose: $('#btn-trial-close'),
  hudScore: $('#hud-score'),
  hudWave: $('#hud-wave'),
  hearts: $('#hud-hearts'),
  rail: $('#spells-rail'),
  liveSeal: $('#live-seal'),
  comboDock: $('#combo-dock'),
  comboSlots: $('#combo-slots'),
  comboTimer: $('#combo-timer'),
  toast: $('#toast'),
  spellFlash: $('#spell-flash'),
  permOverlay: $('#perm-overlay'),
  permStatus: $('#perm-status'),
  pauseOverlay: $('#pause-overlay'),
  countdown: $('#countdown'),
  btnEnableCam: $('#btn-enable-cam'),
  btnKeyboard: $('#btn-keyboard'),
  btnPause: $('#btn-pause'),
  btnResume: $('#btn-resume'),
  btnSound: $('#btn-sound'),
  btnPauseKeyboard: $('#btn-pause-keyboard'),
  screenGame: $('#screen-game'),
  overScore: $('#over-score'),
  overBest: $('#over-best'),
  overWave: $('#over-wave'),
  overKills: $('#over-kills'),
  overFlavor: $('#over-flavor'),
  hudScoreLabel: $('#hud-score-label'),
  hudWaveLabel: $('#hud-wave-label'),
  battleObjective: $('#battle-objective'),
  boTitle: $('#bo-title'),
  boProgress: $('#bo-progress'),
  battleResult: $('#battle-result'),
  battleResultChar: $('#battle-result-char'),
  btnPauseHome: $('#btn-pause-home'),
  screenStory: $('#screen-story'),
  storyBgA: $('#story-bg-a'),
  storyBgB: $('#story-bg-b'),
  storyChNo: $('#story-ch-no'),
  storyChName: $('#story-ch-name'),
  storyChSub: $('#story-ch-sub'),
  storyRealm: $('#story-realm'),
  storyDao: $('#story-dao'),
  storyDaoBar: $('#story-dao-bar'),
  storyStones: $('#story-stones'),
  storyPlace: $('#story-place'),
  storyToast: $('#story-toast'),
  storyChoices: $('#story-choices'),
  storyDialogue: $('#story-dialogue'),
  storySpeaker: $('#story-speaker'),
  storyText: $('#story-text'),
  storyNext: $('#story-next'),
  storyNextLabel: $('#story-next-label'),
  storyStart: $('#story-start'),
  btnStoryContinue: $('#btn-story-continue'),
  btnStoryNew: $('#btn-story-new'),
  btnStoryLoadStart: $('#btn-story-load-start'),
  storyStartMeta: $('#story-start-meta'),
  storyEndingsCount: $('#story-endings-count'),
  btnStoryStatus: $('#btn-story-status'),
  btnStorySave: $('#btn-story-save'),
  btnStoryLoad: $('#btn-story-load'),
  storyPractice: $('#story-practice'),
  spTitle: $('#sp-title'),
  spRoman: $('#sp-roman'),
  spHint: $('#sp-hint'),
  spStage: $('#sp-stage'),
  storyVideo: $('#story-video'),
  storyCanvas: $('#story-canvas'),
  spArt: $('#sp-art'),
  spChar: $('#sp-char'),
  spTarget: $('#sp-target'),
  spStamp: $('#sp-stamp'),
  spSeq: $('#sp-seq'),
  btnSpCam: $('#btn-sp-cam'),
  btnSpKey: $('#btn-sp-key'),
  btnSpLater: $('#btn-sp-later'),
  btnSpClose: $('#btn-sp-close'),
  storySaveModal: $('#story-save-modal'),
  saveTitle: $('#save-title'),
  saveModeSave: $('#save-mode-save'),
  saveModeLoad: $('#save-mode-load'),
  saveSlots: $('#save-slots'),
  btnSaveUp: $('#btn-save-up'),
  btnSaveDown: $('#btn-save-down'),
  storyNameModal: $('#story-name-modal'),
  storyNameForm: $('#story-name-form'),
  storyNameInput: $('#story-name-input'),
  storyNameCount: $('#story-name-count'),
  storyNameError: $('#story-name-error'),
  btnNameDefault: $('#btn-name-default'),
  storyStatusModal: $('#story-status-modal'),
  stName: $('#st-name'),
  stRealm: $('#st-realm'),
  stDao: $('#st-dao'),
  stCult: $('#st-cult'),
  stRep: $('#st-rep'),
  stStones: $('#st-stones'),
  stSeals: $('#st-seals'),
  stItems: $('#st-items'),
  stFlags: $('#st-flags'),
  stBonds: $('#st-bonds'),
  profileArt: $('#profile-art'),
  profileRank: $('#profile-rank'),
  profileStageLabel: $('#profile-stage-label'),
  profileChapter: $('#profile-chapter'),
  profileProgressText: $('#profile-progress-text'),
  profileProgressBar: $('#profile-progress-bar'),
  btnProfileSave: $('#btn-profile-save'),
  btnProfileLoad: $('#btn-profile-load'),
  setMusic: $('#set-music'),
  setSfx: $('#set-sfx'),
  setSound: $('#set-sound'),
  btnStReset: $('#btn-st-reset'),
  storyEnding: $('#story-ending'),
  endingBg: $('#ending-bg'),
  edRoman: $('#ed-roman'),
  edChar: $('#ed-char'),
  edTitle: $('#ed-title'),
  edSub: $('#ed-sub'),
  edPages: $('#ed-pages'),
  edRealm: $('#ed-realm'),
  edDao: $('#ed-dao'),
  edStones: $('#ed-stones'),
  edCount: $('#ed-count'),
  btnEndingNew: $('#btn-ending-new'),
  btnEndingLoad: $('#btn-ending-load'),
};

/* ─────────────── 核心对象 ─────────────── */

const profileTabs = $$('[data-ptab]');
const profilePanels = $$('[data-ppanel]');
const sound = new Sound();
const painter = new GamePainter(el.gameCanvas);
const titleScene = new TitleScene(el.titleCanvas, { seed: 7 });
const overScene = new TitleScene(el.overCanvas, { seed: 41 });

const seer = new HandSeer({
  onSeal: (seal) => routeSeal(seal),
  onStatus: (text) => {
    el.permStatus.textContent = text;
    if (text.includes('难开') || text.includes('已合')) {
      el.practiceStatus.textContent = text;
    }
    if (story.practiceOpen) el.spTarget.textContent = text;
  },
});

let cdToken = 0;
let overToken = 0;
let toastTimer = 0;
let liveAt = 0;
let lastTick = 0;

/* ─────────────── 初始化 ─────────────── */

function boot() {
  $('#grain').style.backgroundImage = `url(${makeGrainURL()})`;
  for (const src of Object.values(STORY_BG)) {
    const im = new Image();
    im.src = src;
  }
  buildHearts();
  buildRail();
  buildSealGrid();
  buildPracticeSwitch();
  buildSpellList();
  selectSeal('sword', { scroll: false });
  bindEvents();
  updateHud();
  updateSoundBtn(sound.muted);
  setKb(game.kb, { silent: true });
  updatePauseKb();
  document.fonts?.ready?.then(() => {
    titleScene.resize();
  });
  requestAnimationFrame(frame);
}

function buildHearts() {
  el.hearts.innerHTML = '<i></i><i></i><i></i>';
  updateHearts();
}

function updateHearts() {
  Array.from(el.hearts.children).forEach((heart, i) => {
    heart.classList.toggle('on', i < game.hearts);
    heart.classList.toggle('off', i >= game.hearts);
  });
}

function buildRail() {
  el.rail.innerHTML = SPELLS.map((sp) => `
    <div class="spell-card" data-id="${sp.id}">
      <span class="sc-name">${sp.name}</span>
      <span class="sc-seq">${sp.seals.map((id) => `<span class="mini-seal">${SEALS[id].char}</span>`).join('')}</span>
    </div>
  `).join('') + '<div class="rail-note"></div>';
  updateRailNote();
}

function updateRailNote() {
  const note = el.rail.querySelector('.rail-note');
  if (!note) return;
  note.textContent = game.kb ? '1 剑 · 2 雷 · 3 兰 · 4 莲' : '持印半息 · 连印成术';
}

function buildSealGrid() {
  el.sealGrid.innerHTML = SEAL_ORDER.map((id) => {
    const s = SEALS[id];
    const learned = guide.learnedSeals.has(id);
    return `
      <article class="seal-card" data-seal="${id}">
        <div class="seal-art">
          <img src="${s.art}" alt="${s.name}手势示范" loading="lazy" />
          <span class="seal-school" data-school="${s.school}">${s.school}</span>
          <span class="seal-badge" ${learned ? '' : 'hidden'}>已悟</span>
        </div>
        <div class="seal-copy">
          <div class="seal-head">
            <span class="mini-stamp">${s.char}</span>
            <h4>${s.name}</h4>
            <kbd>${s.key}</kbd>
          </div>
          <p>${s.brief}</p>
          <p class="seal-origin">正名 · ${s.proper}</p>
        </div>
      </article>
    `;
  }).join('');
}

function refreshSealBadges() {
  $$('#seal-grid .seal-card').forEach((card) => {
    const badge = card.querySelector('.seal-badge');
    if (badge) badge.hidden = !guide.learnedSeals.has(card.dataset.seal);
  });
}

function buildPracticeSwitch() {
  el.practiceSwitch.innerHTML = SEAL_ORDER.map((id) => `
    <button data-seal="${id}"><i>${SEALS[id].char}</i>${SEALS[id].name}</button>
  `).join('');
  $$('#practice-switch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.seal === guide.selected);
  });
}

function buildSpellList() {
  el.spellList.innerHTML = SPELLS.map((sp) => {
    const won = guide.learnedSpells.has(sp.id);
    return `
      <article class="spell-row" data-id="${sp.id}">
        <div class="spell-id">
          <h4>${sp.name}${won ? '<span class="spell-won">已悟</span>' : ''}</h4>
          <span class="spell-roman">${sp.roman}</span>
        </div>
        <div class="spell-seq">
          ${sp.seals.map((id, i) => `${i ? '<span class="seq-arrow">›</span>' : ''}<span class="seq-seal"><i>${SEALS[id].char}</i><em>${SEALS[id].key}</em></span>`).join('')}
        </div>
        <div class="spell-copy">
          <p>${sp.desc}</p>
          <button class="link-btn" data-trial="${sp.id}">随诀演练 →</button>
        </div>
      </article>
    `;
  }).join('');
}

function selectSeal(id, { scroll = true } = {}) {
  guide.selected = id;
  const s = SEALS[id];
  el.practiceChar.textContent = s.char;
  el.practiceName.textContent = s.name;
  el.practiceArt.src = s.art;
  el.practiceArt.alt = `${s.name}手势示范`;
  el.practiceDetail.innerHTML = `
    <div class="detail-head">
      <span class="big-stamp">${s.char}</span>
      <div><h4>${s.name}</h4><small>${SEAL_ROMAN[id]}</small></div>
      <kbd>${s.key}</kbd>
    </div>
    <div class="detail-origin">
      <span class="school-tag" data-school="${s.school}">${s.school}</span>
      <span>${s.proper}</span>
    </div>
    <p>${s.detail}</p>
    <p class="detail-source">${s.source}</p>
    <p class="tip">${s.tip}</p>
  `;
  $$('#practice-switch button').forEach((b) => b.classList.toggle('active', b.dataset.seal === id));
  if (guide.camera) {
    el.practiceStatus.textContent = '灵目已开 · 请结所选之印';
  } else if (game.kb) {
    el.practiceStatus.textContent = '以键代印 · 按 1-4 试印';
  } else {
    el.practiceStatus.textContent = '灵目未开 · 可先读印谱';
  }
  if (scroll) {
    $('#practice').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

/* ─────────────── 事件绑定 ─────────────── */

function bindEvents() {
  $$('[data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.ensure();
      const act = btn.dataset.act;
      if (act === 'play' || act === 'replay') startGame();
      else if (act === 'story') openStory();
      else if (act === 'guide') openGuide();
      else if (act === 'home') {
        if (game.screen === 'game' && game.mode === 'story' && game.storyBattle) {
          togglePause(false);
          finishStoryBattle(false);
        } else {
          goHome();
        }
      }
    });
  });

  el.sealGrid.addEventListener('click', (ev) => {
    const card = ev.target.closest('.seal-card');
    if (!card) return;
    selectSeal(card.dataset.seal);
  });

  el.practiceSwitch.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-seal]');
    if (!btn) return;
    selectSeal(btn.dataset.seal, { scroll: false });
  });

  el.spellList.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-trial]');
    if (!btn) return;
    startTrial(btn.dataset.trial);
  });

  el.btnGuideCam.addEventListener('click', () => guideEnableCamera());
  el.btnGuideKeyboard.addEventListener('click', () => {
    sound.ensure();
    setKb(true);
    guide.keysUsed = true;
    el.practiceStatus.textContent = '以键代印 · 按 1-4 试印';
    updateGuideTrial();
    toast('以键代印 · 1 剑 2 雷 3 兰 4 莲');
  });
  el.btnTrialCam.addEventListener('click', () => guideEnableCamera({ trial: true }));
  el.btnTrialClose.addEventListener('click', () => closeTrial());

  el.btnEnableCam.addEventListener('click', async () => {
    const ok = await enableCamera(el.btnEnableCam, el.permStatus, el.cam);
    if (ok) {
      closeOverlay(el.permOverlay);
      syncGameMode();
      beginCountdown();
    }
  });
  el.btnKeyboard.addEventListener('click', () => {
    sound.ensure();
    setKb(true);
    closeOverlay(el.permOverlay);
    syncGameMode();
    beginCountdown();
  });

  el.btnPause.addEventListener('click', () => togglePause(true));
  el.btnResume.addEventListener('click', () => togglePause(false));
  el.btnSound.addEventListener('click', () => {
    sound.ensure();
    updateSoundBtn(sound.toggleMuted());
  });
  el.btnPauseKeyboard.addEventListener('click', () => {
    if (game.kb && !seer.stream) {
      toast('须先开启灵目，方可弃键控');
      return;
    }
    setKb(!game.kb);
    if (game.kb) {
      seer.stopLoop();
    } else if (seer.stream) {
      attachCameraTo(el.cam);
      seer.startLoop();
    }
    syncGameMode();
    updatePauseKb();
    toast(game.kb ? '以键代印已开' : '以键代印已关');
  });

  el.storyNext.addEventListener('click', () => storyAdvance());
  el.storyDialogue.addEventListener('click', (ev) => {
    if (ev.target.closest('button')) return;
    if (story.typing) finishStoryTyping();
    else if (!el.storyNext.hidden) storyAdvance();
  });
  el.storyChoices.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-choice]');
    if (!btn) return;
    chooseStory(Number(btn.dataset.choice));
  });
  el.btnStoryContinue.addEventListener('click', () => continueStory());
  el.btnStoryNew.addEventListener('click', () => startNewStory());
  el.btnStoryLoadStart.addEventListener('click', () => openStorySave('load'));
  el.storyNameForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    sound.ensure();
    commitStoryName(el.storyNameInput.value);
  });
  el.btnNameDefault.addEventListener('click', () => {
    sound.ensure();
    useDefaultStoryName();
  });
  el.storyNameInput.addEventListener('input', () => {
    updateStoryNameCount();
    el.storyNameError.textContent = '';
  });
  el.btnStoryStatus.addEventListener('click', () => openStoryStatus());
  el.btnStorySave.addEventListener('click', () => openStorySave('save'));
  el.btnStoryLoad.addEventListener('click', () => openStorySave('load'));
  el.saveModeSave.addEventListener('click', () => setStorySaveMode('save'));
  el.saveModeLoad.addEventListener('click', () => setStorySaveMode('load'));
  el.saveSlots.addEventListener('click', (ev) => {
    const slot = ev.target.closest('[data-slot]');
    if (!slot || slot.disabled) return;
    handleStorySlot(slot.dataset.slot);
  });
  const scrollStorySlots = (dir) => {
    el.saveSlots.scrollBy({ top: dir * Math.max(160, el.saveSlots.clientHeight * 0.8), behavior: 'smooth' });
  };
  el.btnSaveUp.addEventListener('click', () => scrollStorySlots(-1));
  el.btnSaveDown.addEventListener('click', () => scrollStorySlots(1));
  el.screenStory.addEventListener('click', (ev) => {
    const closer = ev.target.closest('[data-close]');
    if (closer) closeStoryPanel(closer.dataset.close);
  });
  el.btnStReset.addEventListener('click', () => handleStoryReset());
  profileTabs.forEach((btn) => {
    btn.addEventListener('click', () => setProfileTab(btn.dataset.ptab));
  });
  el.btnProfileSave.addEventListener('click', () => openStorySave('save'));
  el.btnProfileLoad.addEventListener('click', () => openStorySave('load'));
  el.setMusic.addEventListener('click', () => {
    sound.setMusic(!sound.musicOn);
    if (!sound.musicOn) sound.ambientStop();
    else if (game.playing) sound.ambientStart();
    updateStorySettings();
  });
  el.setSfx.addEventListener('click', () => {
    sound.setSfx(!sound.sfxOn);
    updateStorySettings();
  });
  el.setSound.addEventListener('click', () => {
    sound.ensure();
    updateSoundBtn(sound.toggleMuted());
    updateStorySettings();
  });
  el.btnSpCam.addEventListener('click', () => storyEnableCamera());
  el.btnSpKey.addEventListener('click', () => {
    sound.ensure();
    toast('以键代印 · 1 剑 2 雷 3 兰 4 莲');
    el.spTarget.textContent = '以键代印 · 1 剑 2 雷 3 兰 4 莲';
  });
  el.btnSpLater.addEventListener('click', () => closeStoryPractice());
  el.btnSpClose.addEventListener('click', () => closeStoryPractice());
  el.btnEndingNew.addEventListener('click', () => startNewStory());
  el.btnEndingLoad.addEventListener('click', () => openStorySave('load'));

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'game' && game.playing && !game.paused) {
      togglePause(true);
    }
  });
}

function onResize() {
  painter.resize();
  titleScene.resize();
  overScene.resize();
  if (guide.camera) sizeGuideCanvas();
  if (story.practiceOpen) sizeStoryCanvas();
}

function onKeyDown(ev) {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const tag = (ev.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea') return;

  if (ev.key === 'Escape' || ev.key === 'p' || ev.key === 'P') {
    if (story.practiceOpen) {
      closeStoryPractice();
      return;
    }
    if (game.screen === 'story' && !el.storySaveModal.hidden) {
      closeStoryPanel('save');
      return;
    }
    if (game.screen === 'story' && !el.storyStatusModal.hidden) {
      closeStoryPanel('status');
      return;
    }
    if (game.screen === 'game' && game.playing) togglePause();
    else if (game.screen === 'guide' && guide.trial) closeTrial();
    return;
  }
  if (ev.key === 'm' || ev.key === 'M') {
    sound.ensure();
    updateSoundBtn(sound.toggleMuted());
    return;
  }
  if (game.screen === 'story' && story.active && !story.finished
    && el.storyStart.hidden && el.storySaveModal.hidden
    && el.storyStatusModal.hidden && el.storyNameModal.hidden && !story.practiceOpen) {
    if (ev.key === 'Enter' || ev.key === ' ') {
      if (story.typing) finishStoryTyping();
      else if (!el.storyNext.hidden) storyAdvance();
      if (ev.key === ' ') ev.preventDefault();
    }
  }
  const seal = KEY_SEALS[ev.key];
  if (!seal) return;

  if (game.screen === 'story' && story.practiceOpen && !story.practiceDone) {
    sound.ensure();
    story.lastKeySeal = { seal, until: performance.now() + 1000 };
    storyPracticeSeal(seal);
    return;
  }
  if (game.screen === 'story') return;

  sound.ensure();

  if (game.screen === 'guide') {
    guide.keysUsed = true;
    guide.lastKeySeal = { seal, until: performance.now() + 1100 };
    guideHandleSeal(seal);
  } else if (game.screen === 'game' && game.playing && !game.paused) {
    game.lastKeySeal = { seal, until: performance.now() + 1100 };
    handleGameSeal(seal);
  }
}

/* ─────────────── 屏幕切换 ─────────────── */

function show(name) {
  game.screen = name;
  $$('.screen').forEach((s) => s.classList.toggle('is-active', s.id === `screen-${name}`));
  if (name === 'title') {
    titleScene.resize();
    el.guideScroll.scrollTop = 0;
  }
  if (name === 'over') overScene.resize();
  if (name === 'game') painter.resize();
  if (name === 'story') story.liveAt = 0;
}

function openGuide() {
  sound.ensure();
  ++cdToken;
  ++overToken;
  game.playing = false;
  game.paused = false;
  sound.ambientStop();
  closeOverlay(el.permOverlay);
  closeOverlay(el.pauseOverlay);
  closeTrial();
  show('guide');
  if (seer.stream) {
    guide.camera = true;
    setStageCamera(true);
    attachCameraTo(el.guideVideo);
    seer.startLoop();
    sizeGuideCanvas();
    el.practiceStatus.textContent = '灵目已开 · 请结所选之印';
  } else {
    guide.camera = false;
    setStageCamera(false);
  }
  updateGuideKeyboardLabel();
  el.guideScroll.scrollTop = 0;
}

function goHome() {
  game.playing = false;
  game.paused = false;
  game.starting = false;
  ++cdToken;
  ++overToken;
  ++story.battleToken;
  story.battleResolving = false;
  clearInterval(story.typeTimer);
  story.typing = false;
  closeStoryPractice(true);
  closeStoryPanel('save');
  closeStoryPanel('status');
  closeOverlay(el.permOverlay);
  closeOverlay(el.pauseOverlay);
  closeTrial();
  el.countdown.classList.remove('is-on');
  el.battleObjective.hidden = true;
  el.battleResult.classList.remove('show');
  el.storyStart.hidden = true;
  el.storyEnding.hidden = true;
  game.storyBattle = null;
  game.mode = 'endless';
  sound.ambientStop();
  if (seer.stream) seer.release();
  syncGameMode();
  resetGuideStage();
  show('title');
  titleScene.resize();
}

/* ─────────────── 文游 ─────────────── */

let storyBgFront = null;
let storyToastTimer = 0;
let storyCamDenied = false;

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

function storyToast(text, ms = 2200) {
  el.storyToast.textContent = text;
  el.storyToast.classList.remove('show');
  void el.storyToast.offsetWidth;
  el.storyToast.classList.add('show');
  clearTimeout(storyToastTimer);
  storyToastTimer = setTimeout(() => el.storyToast.classList.remove('show'), ms);
}

function formatStoryDate(ts) {
  const d = new Date(Number(ts) || Date.now());
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function readUnlockedEndings() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORY_ENDINGS_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr.filter((id) => ENDINGS[id]) : []);
  } catch {
    return new Set();
  }
}

function unlockStoryEnding(id) {
  const set = readUnlockedEndings();
  set.add(id);
  try {
    localStorage.setItem(STORY_ENDINGS_KEY, JSON.stringify([...set]));
  } catch { /* 存不下也无妨 */ }
  return set;
}

function reviveStoryState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const base = createStoryState();
  const stats = { ...base.stats };
  for (const key of Object.keys(base.stats)) {
    const value = Number(raw.stats?.[key]);
    if (Number.isFinite(value)) stats[key] = value;
  }
  const bond = { ...base.bond };
  for (const key of Object.keys(bond)) {
    const value = Number(raw.bond?.[key]);
    if (Number.isFinite(value)) bond[key] = value;
  }
  const state = {
    ...base,
    name: Array.from(String(raw.name || '').trim()).slice(0, 8).join(''),
    stats,
    bond,
    flags: { ...(raw.flags || {}) },
    items: Array.isArray(raw.items) ? raw.items.filter(Boolean) : [],
    seals: Array.isArray(raw.seals) ? raw.seals.filter(Boolean) : [],
    nodeId: typeof raw.nodeId === 'string' ? raw.nodeId : STORY_START,
    choices: Number(raw.choices) || 0,
    startedAt: Number(raw.startedAt) || Date.now(),
  };
  if (!storyNode(state.nodeId) && !endingOf(state.nodeId)) return null;
  return state;
}

function readStorySlot(key) {
  try {
    const raw = localStorage.getItem(`${STORY_SLOT_PREFIX}${key}`);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== STORY_VERSION) return null;
    const state = reviveStoryState(data.state);
    if (!state) return null;
    return { ...data, state };
  } catch {
    return null;
  }
}

function saveStory(key) {
  if (!story.state || story.finished) return false;
  try {
    localStorage.setItem(`${STORY_SLOT_PREFIX}${key}`, JSON.stringify({
      version: STORY_VERSION,
      savedAt: Date.now(),
      state: story.state,
    }));
    return true;
  } catch {
    return false;
  }
}

function storyChapterMeta(nodeId) {
  const node = storyNode(nodeId);
  const ch = node ? node.ch : 0;
  return {
    ch,
    chapter: CHAPTERS[ch] || CHAPTERS[0],
    place: node?.place || '',
  };
}

function updateStoryStartMeta() {
  if (!el.storyStartMeta) return;
  const auto = readStorySlot('auto');
  const live = story.active && story.state && !story.finished;
  let meta = '尚无前缘 · 自夜读入书';
  if (story.finished) {
    meta = '此世已终 · 可再入轮回';
  } else if (live) {
    const { chapter } = storyChapterMeta(story.state.nodeId);
    meta = `前缘未了 · ${chapter.no}·${chapter.name} · ${realmOf(story.state)}`;
  } else if (auto) {
    const { chapter } = storyChapterMeta(auto.state.nodeId);
    meta = `前缘 · ${chapter.no}·${chapter.name} · ${realmOf(auto.state)} · ${formatStoryDate(auto.savedAt)}`;
  }
  el.storyStartMeta.textContent = meta;
  el.btnStoryContinue.hidden = story.finished || (!live && !auto);
  const unlocked = readUnlockedEndings();
  el.storyEndingsCount.textContent = `已见结局 ${unlocked.size} / ${Object.keys(ENDINGS).length}`;
}

function showStoryDefaults() {
  el.storyRealm.textContent = '炼气一层';
  el.storyDao.textContent = '中庸无执';
  el.storyStones.textContent = '0';
  const mark = el.storyDaoBar.querySelector('b');
  if (mark) mark.style.left = '50%';
}

function applyStoryChapter(ch) {
  const chapter = CHAPTERS[ch] || CHAPTERS[0];
  el.storyChNo.textContent = chapter.no;
  el.storyChName.textContent = chapter.name;
  el.storyChSub.textContent = chapter.sub;
}

function setStoryBg(key) {
  const src = STORY_BG[key] || STORY_BG.gate;
  if (story.bgKey === key && storyBgFront) return;
  story.bgKey = key;
  const next = storyBgFront === el.storyBgA ? el.storyBgB : el.storyBgA;
  const prev = next === el.storyBgA ? el.storyBgB : el.storyBgA;
  if (next.getAttribute('src') !== src) next.src = src;
  next.classList.add('is-on');
  prev.classList.remove('is-on');
  storyBgFront = next;
}

function updateStoryStats() {
  const state = story.state;
  if (!state) {
    showStoryDefaults();
    return;
  }
  el.storyRealm.textContent = realmOf(state);
  el.storyDao.textContent = daoOf(state).label;
  el.storyStones.textContent = String(state.stats.stones);
  const mark = el.storyDaoBar.querySelector('b');
  if (mark) {
    const pct = Math.max(0, Math.min(100, (state.stats.dao + 100) / 2));
    mark.style.left = `${pct}%`;
  }
}

function pulseStoryStat(node) {
  const parent = node?.closest('.story-stat');
  if (!parent) return;
  parent.classList.remove('is-changed');
  void parent.offsetWidth;
  parent.classList.add('is-changed');
  setTimeout(() => parent.classList.remove('is-changed'), 1000);
}

function commitStoryEffects(effects) {
  if (!story.state) return [];
  const changed = applyStoryEffects(story.state, effects || {});
  updateStoryStats();
  if (changed.includes('dao')) pulseStoryStat(el.storyDao);
  if (changed.includes('cultivation')) pulseStoryStat(el.storyRealm);
  if (changed.includes('stones')) pulseStoryStat(el.storyStones);
  return changed;
}

function storyEffectSummary(effects) {
  if (!effects) return '';
  const signed = (n) => `${n > 0 ? '+' : ''}${n}`;
  const parts = [];
  if (effects.dao) parts.push(`道心 ${signed(effects.dao)}`);
  if (effects.cultivation) parts.push(`修为 ${signed(effects.cultivation)}`);
  if (effects.rep) parts.push(`声望 ${signed(effects.rep)}`);
  if (effects.stones) parts.push(`灵石 ${signed(effects.stones)}`);
  if (effects.bond) {
    for (const [key, delta] of Object.entries(effects.bond)) {
      if (delta) parts.push(`${BONDS[key]?.name || key}好感 ${signed(delta)}`);
    }
  }
  if (Array.isArray(effects.items) && effects.items.length) parts.push(`得「${effects.items.join('、')}」`);
  return parts.join(' · ');
}

function openStory() {
  sound.ensure();
  ++cdToken;
  ++overToken;
  game.playing = false;
  game.paused = false;
  game.starting = false;
  sound.ambientStop();
  closeOverlay(el.permOverlay);
  closeOverlay(el.pauseOverlay);
  closeTrial();
  closeStoryPractice(true);
  closeStoryPanel();
  if (seer.stream) {
    guide.camera = false;
    setStageCamera(false);
    seer.stopLoop();
  }
  el.countdown.classList.remove('is-on');
  el.battleObjective.hidden = true;
  el.battleResult.classList.remove('show');
  game.storyBattle = null;
  game.mode = 'endless';
  clearInterval(story.typeTimer);
  story.typing = false;
  story.visibleChoices = [];
  el.storyChoices.innerHTML = '';
  el.storyNext.hidden = true;
  el.storyEnding.hidden = true;
  el.storyText.classList.remove('is-typing');
  if (story.active && story.state) {
    const node = storyNode(story.state.nodeId);
    const ending = endingOf(story.state.nodeId);
    applyStoryChapter(node?.ch ?? 0);
    setStoryBg(node?.bg || ending?.bg || 'gate');
    el.storyPlace.textContent = node?.place || '';
    el.storySpeaker.textContent = node?.speaker || '旁白';
    el.storyText.textContent = '';
    updateStoryStats();
  } else {
    applyStoryChapter(0);
    setStoryBg('night');
    el.storyPlace.textContent = '人间 · 出租屋';
    el.storySpeaker.textContent = '旁白';
    el.storyText.textContent = '';
    showStoryDefaults();
  }
  el.storyStart.hidden = false;
  updateStoryStartMeta();
  show('story');
}

function continueStory() {
  if (story.active && story.state && !story.finished) {
    closeStoryPanel();
    el.storyStart.hidden = true;
    renderStoryNode(story.state.nodeId);
    return;
  }
  if (!loadStorySlot('auto')) storyToast('尚无前缘 · 可从山门问起');
}

function startNewStory() {
  sound.ensure();
  closeStoryPractice(true);
  closeStoryPanel();
  clearInterval(story.typeTimer);
  story.typing = false;
  story.active = true;
  story.finished = false;
  story.endingId = null;
  story.state = createStoryState();
  story.node = null;
  story.visibleChoices = [];
  el.storyEnding.hidden = true;
  el.storyStart.hidden = true;
  el.storyChoices.innerHTML = '';
  el.storyNext.hidden = true;
  seer.stopLoop();
  sound.pluck(392, 0.05, 1.4);
  renderStoryNode(STORY_START);
  updateStoryStartMeta();
  show('story');
}

function loadStorySlot(key) {
  const data = readStorySlot(key);
  if (!data) return false;
  closeStoryPractice(true);
  closeStoryPanel();
  story.state = data.state;
  story.active = true;
  story.finished = false;
  story.endingId = null;
  story.node = null;
  story.visibleChoices = [];
  story.bgKey = null;
  el.storyStart.hidden = true;
  el.storyEnding.hidden = true;
  el.storyText.classList.remove('is-typing');
  seer.stopLoop();
  renderStoryNode(story.state.nodeId);
  updateStoryStartMeta();
  storyToast(`已读档 · ${key === 'auto' ? '自动' : `其${key === '1' ? '一' : key === '2' ? '二' : '三'}`}`);
  return true;
}

function renderStoryNode(id) {
  if (!story.state) return;
  if (endingOf(id)) {
    showStoryEnding(id);
    return;
  }
  const node = storyNode(id);
  if (!node) {
    storyToast('此处无字 · 请归山');
    return;
  }
  story.state.nodeId = id;
  story.node = node;
  story.finished = false;
  story.pages = (node.pages || [])
    .map((page) => String(resolveStoryValue(page, story.state) || '').trim())
    .filter(Boolean);
  story.page = 0;
  story.visibleChoices = visibleStoryChoices(node, story.state);
  story.practiceDone = false;
  story.practiceMsg = '';
  story.practiceMsgUntil = 0;
  applyStoryChapter(node.ch ?? 0);
  setStoryBg(node.bg || 'gate');
  el.storyPlace.textContent = node.place || '';
  el.storySpeaker.textContent = node.speaker || '旁白';
  el.storyStart.hidden = true;
  el.storyEnding.hidden = true;
  updateStoryStats();
  saveStory('auto');
  renderStoryPage();
}

function renderStoryPage() {
  clearInterval(story.typeTimer);
  story.typeTimer = 0;
  const text = story.pages[story.page] || '';
  const node = story.node;
  story.fullText = text;
  story.revealed = 0;
  story.typing = true;
  el.storySpeaker.textContent = node?.speaker || '旁白';
  el.storyText.textContent = '';
  el.storyText.classList.add('is-typing');
  el.storyNext.hidden = true;
  el.storyNextLabel.textContent = '继续';
  el.storyNext.setAttribute('aria-label', '继续');
  el.storyChoices.innerHTML = '';
  if (!text) {
    finishStoryTyping();
    return;
  }
  const step = text.length > 170 ? 2 : 1;
  story.typeTimer = setInterval(() => {
    story.revealed = Math.min(text.length, story.revealed + step);
    el.storyText.textContent = text.slice(0, story.revealed);
    if (story.revealed >= text.length) finishStoryTyping();
  }, 18);
}

function finishStoryTyping() {
  if (!story.typing) return;
  clearInterval(story.typeTimer);
  story.typeTimer = 0;
  story.typing = false;
  el.storyText.textContent = story.fullText;
  el.storyText.classList.remove('is-typing');
  storyTextAfterPage();
}

function storyTextAfterPage() {
  const node = story.node;
  if (!node) return;
  const last = story.page >= story.pages.length - 1;
  if (!last) {
    el.storyNext.hidden = false;
    return;
  }
  if (story.visibleChoices.length) {
    renderStoryChoices();
    el.storyNext.hidden = true;
    return;
  }
  const askPending = !!node.askName && !story.state?.name;
  el.storyNext.hidden = !(askPending || node.practice || node.battle || node.next);
  el.storyNextLabel.textContent = askPending ? '报名' : '继续';
  el.storyNext.setAttribute('aria-label', askPending ? '报上姓名' : '继续');
}

function renderStoryChoices() {
  const choices = story.visibleChoices;
  el.storyChoices.innerHTML = choices.map((choice, i) => {
    const label = String(resolveStoryValue(choice.label, story.state) || '');
    return `
      <button class="story-choice" data-choice="${i}" type="button">
        <span class="choice-label">${esc(label)}</span>
        <span class="choice-arrow">›</span>
      </button>
    `;
  }).join('');
}

function storyAdvance() {
  if (!story.active || story.finished) return;
  if (!el.storyStart.hidden || !el.storySaveModal.hidden
    || !el.storyStatusModal.hidden || !el.storyNameModal.hidden || story.practiceOpen) return;
  if (story.typing) {
    finishStoryTyping();
    return;
  }
  if (el.storyNext.hidden) return;
  const node = story.node;
  if (!node) return;
  if (story.page < story.pages.length - 1) {
    story.page++;
    renderStoryPage();
    return;
  }
  if (node.askName && !story.state.name) {
    openStoryName();
    return;
  }
  if (node.practice) {
    openStoryPractice();
    return;
  }
  if (node.battle) {
    startStoryBattle();
    return;
  }
  if (node.next) {
    renderStoryNode(node.next);
  }
}

function chooseStory(index) {
  const choice = story.visibleChoices[index];
  if (!choice || story.finished || story.practiceOpen) return;
  story.state.choices++;
  sound.pluck(587.25, 0.05, 1.2);
  const summary = storyEffectSummary(choice.effects);
  commitStoryEffects(choice.effects);
  el.storyChoices.innerHTML = '';
  story.visibleChoices = [];
  if (summary) storyToast(summary, 2400);
  if (choice.next) {
    renderStoryNode(choice.next);
  } else {
    saveStory('auto');
    updateStoryStartMeta();
  }
}

function updateStoryNameCount() {
  const length = Array.from(el.storyNameInput.value || '').length;
  el.storyNameCount.textContent = `${length} / 8`;
}

function openStoryName() {
  if (!story.state) return;
  clearTimeout(storyToastTimer);
  el.storyToast.classList.remove('show');
  el.storyNameError.textContent = '';
  el.storyNameInput.value = story.state.name || '';
  updateStoryNameCount();
  el.storyNameModal.hidden = false;
  sound.pluck(659.25, 0.04, 1);
  requestAnimationFrame(() => {
    el.storyNameInput.focus();
    el.storyNameInput.select();
  });
}

function commitStoryName(value) {
  if (!story.state) return;
  const name = Array.from(String(value || '').trim().replace(/\s+/g, ' ')).slice(0, 8).join('');
  if (!name) {
    el.storyNameError.textContent = '总得留个称呼。';
    el.storyNameInput.focus();
    return;
  }
  const nextId = story.node?.next;
  story.state.name = name;
  closeStoryPanel('name');
  saveStory('auto');
  updateStoryStartMeta();
  sound.pluck(523.25, 0.05, 1.2);
  if (nextId) renderStoryNode(nextId);
  storyToast(`此世之名 · ${name}`, 2200);
}

function useDefaultStoryName() {
  el.storyNameError.textContent = '';
  commitStoryName(DEFAULT_STORY_NAME);
}

function closeStoryPanel(which) {
  if (!which || which === 'save') el.storySaveModal.hidden = true;
  if (!which || which === 'name') el.storyNameModal.hidden = true;
  if (!which || which === 'status') {
    el.storyStatusModal.hidden = true;
    disarmStoryReset();
  }
}

function openStorySave(mode = 'load') {
  if (mode === 'save' && !story.state) {
    storyToast('尚无前缘 · 无卷可存');
    return;
  }
  if (mode === 'load' && !STORY_SLOTS.some((slot) => readStorySlot(slot.key))) {
    storyToast('尚无卷宗 · 请先入世');
    return;
  }
  closeStoryPanel('status');
  story.saveMode = mode === 'save' ? 'save' : 'load';
  el.storySaveModal.hidden = false;
  setStorySaveMode(story.saveMode);
}

function setStorySaveMode(mode) {
  story.saveMode = mode === 'save' ? 'save' : 'load';
  el.saveModeSave.classList.toggle('on', story.saveMode === 'save');
  el.saveModeLoad.classList.toggle('on', story.saveMode === 'load');
  el.saveTitle.textContent = story.saveMode === 'save' ? '存档' : '读档';
  renderStorySlots();
  el.saveSlots.scrollTop = 0;
}

function renderStorySlots() {
  const mode = story.saveMode;
  const scrollTop = el.saveSlots.scrollTop;
  el.saveSlots.innerHTML = STORY_SLOTS.map((slot) => {
    const isAuto = slot.key === 'auto';
    const data = readStorySlot(slot.key);
    const disabled = mode === 'save'
      ? (isAuto || !story.state || story.finished)
      : !data;
    const act = mode === 'save'
      ? (isAuto ? '自动' : (data ? '覆盖' : '写入'))
      : (data ? '读取' : '空');
    let title;
    let meta;
    if (data) {
      const { chapter, place } = storyChapterMeta(data.state.nodeId);
      title = `${chapter.no}·${chapter.name}${place ? ` · ${place}` : ''}`;
      meta = `${realmOf(data.state)} · ${daoOf(data.state).label} · ${formatStoryDate(data.savedAt)}`;
    } else {
      title = isAuto ? '尚无自动存档' : '空白卷宗';
      meta = isAuto ? '逐节自动记录' : '—';
    }
    return `
      <button class="save-slot ${isAuto ? 'is-auto' : ''} ${data ? '' : 'is-empty'}"
        data-slot="${slot.key}" type="button" ${disabled ? 'disabled' : ''}>
        <span class="save-slot-key">${esc(isAuto ? '自动' : slot.label)}</span>
        <span class="save-slot-copy">
          <span class="save-slot-title">${esc(title)}</span>
          <span class="save-slot-meta">${esc(meta)}</span>
        </span>
        <span class="save-slot-act">${esc(act)}</span>
      </button>
    `;
  }).join('');
  el.saveSlots.scrollTop = scrollTop;
}

function handleStorySlot(key) {
  if (story.saveMode === 'save') {
    if (key === 'auto' || !story.state || story.finished) return;
    if (!saveStory(key)) {
      storyToast('存档未成 · 洞府已满');
      return;
    }
    sound.pluck(659.25, 0.05, 1);
    renderStorySlots();
    updateStoryStartMeta();
    storyToast(`已存于「${STORY_SLOTS.find((s) => s.key === key)?.label || key}」`);
    return;
  }
  if (!loadStorySlot(key)) {
    storyToast('此卷空白');
    return;
  }
  el.storySaveModal.hidden = true;
}

function openStoryStatus() {
  if (!story.state) {
    storyToast('尚无道牒 · 请先入世');
    return;
  }
  closeStoryPanel('save');
  disarmStoryReset();
  el.storyToast.classList.remove('show');
  setProfileTab('stats');
  fillStoryStatus();
  el.storyStatusModal.hidden = false;
}

const PROFILE_STAGES = [
  { art: 'assets/story/profile-1.jpg', label: '青布练功服 · 初入山门', rank: '炼' },
  { art: 'assets/story/profile-2.jpg', label: '外门青衫 · 束发习剑', rank: '筑' },
  { art: 'assets/story/profile-3.jpg', label: '内门墨袍 · 负剑而行', rank: '金' },
];

function profileStageOf(state) {
  const cult = state?.stats?.cultivation ?? 0;
  if (cult >= 85) return 2;
  if (cult >= 28) return 1;
  return 0;
}

function bondLevel(value) {
  if (value >= 20) return '莫逆';
  if (value >= 12) return '亲近';
  if (value >= 6) return '相知';
  if (value >= 2) return '相识';
  if (value < 0) return '疏离';
  return '陌路';
}

function updateStorySettings() {
  const sync = (btn, on) => {
    if (!btn) return;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? '开' : '关';
  };
  sync(el.setMusic, sound.musicOn);
  sync(el.setSfx, sound.sfxOn);
  sync(el.setSound, !sound.muted);
}

function setProfileTab(name) {
  profileTabs.forEach((btn) => btn.classList.toggle('on', btn.dataset.ptab === name));
  profilePanels.forEach((panel) => {
    panel.hidden = panel.dataset.ppanel !== name;
  });
}

function fillStoryStatus() {
  const state = story.state;
  if (!state) return;
  el.stName.textContent = storyName(state);
  el.stRealm.textContent = realmOf(state);
  el.stDao.textContent = daoOf(state).label;
  const mark = el.storyStatusModal.querySelector('.st-dao-line b');
  if (mark) {
    const pct = Math.max(0, Math.min(100, (state.stats.dao + 100) / 2));
    mark.style.left = `${pct}%`;
  }
  el.stCult.textContent = String(state.stats.cultivation);
  el.stRep.textContent = String(state.stats.rep);
  el.stStones.textContent = String(state.stats.stones);
  el.stSeals.innerHTML = SEAL_ORDER.map((id) => `
    <span class="st-seal ${state.seals.includes(id) ? 'on' : ''}" title="${SEALS[id].name} · ${SEALS[id].school}">${SEALS[id].char}</span>
  `).join('');
  el.stItems.innerHTML = state.items.length
    ? state.items.map((item) => `<span class="st-tag">${esc(item)}</span>`).join('')
    : '<span class="st-tag empty">空空如也</span>';
  const labels = [];
  for (const [group, map] of Object.entries(FLAG_LABELS)) {
    const value = state.flags[group];
    if (value && map[value]) labels.push(map[value]);
  }
  el.stFlags.innerHTML = labels.length
    ? labels.map((label) => `<span class="st-tag">${esc(label)}</span>`).join('')
    : '<span class="st-tag empty">心念未定</span>';

  const stage = PROFILE_STAGES[profileStageOf(state)];
  el.profileArt.src = stage.art;
  el.profileStageLabel.textContent = stage.label;
  el.profileRank.textContent = stage.rank;

  const prog = realmProgressOf(state);
  el.profileProgressText.textContent = prog.next
    ? `${prog.into} / ${prog.span} · 至${prog.next.name}`
    : '已至当前极境';
  el.profileProgressBar.style.width = `${prog.pct}%`;

  const { chapter } = storyChapterMeta(state.nodeId);
  el.profileChapter.textContent = `${chapter.no} · ${chapter.name}`;

  const bond = state.bond || {};
  el.stBonds.innerHTML = Object.entries(BONDS).map(([key, meta]) => {
    const value = Number(bond[key]) || 0;
    const pct = Math.max(0, Math.min(100, (value / 24) * 100));
    return `
      <div class="bond-row">
        <div class="bond-who"><strong>${esc(meta.name)}</strong><span>${esc(meta.role)}</span></div>
        <div class="bond-track"><i><b style="width:${pct}%"></b></i><em>${bondLevel(value)}</em></div>
        <div class="bond-val">${value > 0 ? '+' : ''}${value}</div>
      </div>
    `;
  }).join('');

  updateStorySettings();
}

function disarmStoryReset() {
  clearTimeout(story.resetTimer);
  story.resetTimer = 0;
  story.resetArmed = false;
  el.btnStReset.classList.remove('armed');
  el.btnStReset.textContent = '重启此世';
}

function handleStoryReset() {
  if (!story.resetArmed) {
    story.resetArmed = true;
    el.btnStReset.classList.add('armed');
    el.btnStReset.textContent = '再点一次 · 抹去此世';
    clearTimeout(story.resetTimer);
    story.resetTimer = setTimeout(disarmStoryReset, 3200);
    return;
  }
  disarmStoryReset();
  try {
    localStorage.removeItem(`${STORY_SLOT_PREFIX}auto`);
  } catch { /* ignore */ }
  clearInterval(story.typeTimer);
  story.typing = false;
  story.active = false;
  story.finished = false;
  story.endingId = null;
  story.state = null;
  story.node = null;
  story.visibleChoices = [];
  story.pages = [];
  story.page = 0;
  closeStoryPanel();
  el.storyStart.hidden = false;
  el.storyEnding.hidden = true;
  el.storyChoices.innerHTML = '';
  el.storyNext.hidden = true;
  el.storyText.textContent = '';
  el.storyText.classList.remove('is-typing');
  el.storySpeaker.textContent = '旁白';
  el.storyPlace.textContent = '人间 · 出租屋';
  applyStoryChapter(0);
  setStoryBg('night');
  showStoryDefaults();
  updateStoryStartMeta();
  storyToast('此世已抹去 · 可从夜读重来');
}

function showStoryEnding(id) {
  const end = endingOf(id);
  if (!end || !story.state) return;
  closeStoryPractice(true);
  closeStoryPanel('name');
  clearInterval(story.typeTimer);
  story.typing = false;
  story.finished = true;
  story.active = true;
  story.endingId = id;
  story.visibleChoices = [];
  el.storyText.classList.remove('is-typing');
  el.storyChoices.innerHTML = '';
  el.storyNext.hidden = true;
  el.storyStart.hidden = true;
  seer.stopLoop();
  const unlocked = unlockStoryEnding(id);
  el.endingBg.src = STORY_BG[end.bg] || STORY_BG.gate;
  el.edRoman.textContent = end.roman;
  el.edChar.textContent = end.char;
  el.edTitle.textContent = end.title;
  el.edSub.textContent = end.sub;
  el.edPages.innerHTML = '';
  for (const page of end.pages || []) {
    const text = String(resolveStoryValue(page, story.state) || '').trim();
    if (!text) continue;
    const p = document.createElement('p');
    p.textContent = text;
    el.edPages.appendChild(p);
  }
  el.edRealm.textContent = realmOf(story.state);
  el.edDao.textContent = daoOf(story.state).label;
  el.edStones.textContent = String(story.state.stats.stones);
  el.edCount.textContent = `${unlocked.size} / ${Object.keys(ENDINGS).length}`;
  updateStoryStats();
  updateStoryStartMeta();
  el.storyEnding.hidden = false;
  el.storyEnding.scrollTop = 0;
  show('story');
  sound.gong();
  setTimeout(() => sound.chime(), 320);
}

function syncGameMode() {
  el.screenGame.classList.toggle('kb-mode', game.kb || !seer.stream);
}

function resetGuideStage() {
  guide.camera = false;
  setStageCamera(false);
  el.practiceStatus.textContent = '灵目未开 · 可先读印谱';
  el.btnGuideCam.hidden = false;
  el.btnTrialCam.hidden = true;
  el.guideLive.textContent = '—';
  if (guide.trial) {
    el.trialLive.textContent = '—';
  }
  const ctx = el.guideCanvas.getContext('2d');
  ctx.clearRect(0, 0, el.guideCanvas.width, el.guideCanvas.height);
}

function setStageCamera(on) {
  el.practiceStage.classList.toggle('camera-on', on);
}

/* ─────────────── 文游 · 修行 ─────────────── */

function openStoryPractice() {
  const node = story.node;
  const practice = node?.practice;
  if (!practice || !story.state) return;
  story.practiceNode = node;
  story.practiceIdx = 0;
  story.practiceDone = false;
  story.practiceOpen = true;
  story.practiceCamera = false;
  story.practiceMsg = '';
  story.practiceMsgUntil = 0;
  ++story.practiceToken;
  const seals = practice.seals || [];
  const first = seals[0];
  el.spTitle.textContent = practice.title || (first ? SEALS[first].name : '修行');
  el.spRoman.textContent = first ? SEAL_ROMAN[first] : 'MUDRA';
  el.spHint.textContent = practice.hint || (first ? SEALS[first].hint : '');
  if (first) {
    el.spArt.src = SEALS[first].art;
    el.spArt.alt = `${SEALS[first].name}手势示范`;
    el.spChar.textContent = SEALS[first].char;
  }
  el.spStamp.classList.remove('show');
  el.spStage.classList.remove('camera-on');
  el.storyPractice.querySelector('.sp-card')?.classList.remove('shake');
  renderStoryPracticeSeq();
  el.storyNext.hidden = true;
  el.spTarget.textContent = '灵目未开 · 可开灵目或以键演印';
  el.storyPractice.hidden = false;
  sound.ensure();
  sound.pluck(392, 0.05, 1.1);
  if (seer.stream) {
    story.practiceCamera = true;
    el.spStage.classList.add('camera-on');
    attachCameraTo(el.storyVideo);
    seer.startLoop();
    sizeStoryCanvas();
    el.spTarget.textContent = '灵目已开 · 请结印';
  } else if (!storyCamDenied) {
    storyEnableCamera();
  }
}

function renderStoryPracticeSeq() {
  const practice = story.practiceNode?.practice;
  if (!practice) return;
  const seals = practice.seals || [];
  el.spSeq.innerHTML = seals.map((id, i) => `
    ${i ? '<span class="sp-arrow">›</span>' : ''}
    <span class="sp-seal ${i < story.practiceIdx ? 'done' : ''} ${i === story.practiceIdx && !story.practiceDone ? 'current' : ''}">
      <i>${SEALS[id]?.char || '印'}</i><em>${SEALS[id]?.key || ''}</em>
    </span>
  `).join('');
}

async function storyEnableCamera() {
  if (!story.practiceOpen) return;
  sound.ensure();
  const ok = await enableCamera(el.btnSpCam, el.spTarget, el.storyVideo, { silent: true });
  if (!ok) {
    storyCamDenied = true;
    if (story.practiceOpen) el.spTarget.textContent = '灵目难开 · 可按键演印';
    return;
  }
  storyCamDenied = false;
  if (!story.practiceOpen) {
    seer.stopLoop();
    return;
  }
  story.practiceCamera = true;
  el.spStage.classList.add('camera-on');
  attachCameraTo(el.storyVideo);
  seer.startLoop();
  sizeStoryCanvas();
  el.spTarget.textContent = story.practiceDone ? '印已结成' : '灵目已开 · 请结印';
}

function storyPracticeSeal(seal) {
  if (!story.practiceOpen || story.practiceDone) return;
  const practice = story.practiceNode?.practice;
  const seals = practice?.seals || [];
  const expected = seals[story.practiceIdx];
  if (!expected) return;
  if (seal !== expected) {
    sound.wrong();
    story.practiceMsg = `此印未合 · 请结${SEALS[expected]?.name || ''}`;
    story.practiceMsgUntil = performance.now() + 1500;
    el.spTarget.textContent = story.practiceMsg;
    const card = el.storyPractice.querySelector('.sp-card');
    if (card) {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
    }
    return;
  }
  story.practiceIdx++;
  sound.seal();
  renderStoryPracticeSeq();
  if (story.practiceIdx >= seals.length) {
    storyPracticeSuccess();
    return;
  }
  const nextSeal = seals[story.practiceIdx];
  story.practiceMsg = `请结第${cn(story.practiceIdx + 1)}印 · ${SEALS[nextSeal]?.name || ''}`;
  story.practiceMsgUntil = performance.now() + 2200;
  el.spTarget.textContent = story.practiceMsg;
}

function storyPracticeSuccess() {
  const node = story.practiceNode;
  const practice = node?.practice;
  if (!node || !practice) return;
  story.practiceDone = true;
  const seals = practice.seals || [];
  for (const seal of seals) {
    if (!SEALS[seal]) continue;
    guide.learnedSeals.add(seal);
  }
  try {
    localStorage.setItem('mojue.seals', JSON.stringify([...guide.learnedSeals]));
  } catch { /* ignore */ }
  refreshSealBadges();
  const trainKey = `practice:${story.state?.nodeId || node.id}`;
  if (story.state && !story.state.flags[trainKey]) {
    story.state.flags[trainKey] = true;
    commitStoryEffects(practice.gain || {});
  } else {
    updateStoryStats();
  }
  saveStory('auto');
  renderStoryPracticeSeq();
  sound.chime();
  sound.stamp();
  el.spStamp.classList.remove('show');
  void el.spStamp.offsetWidth;
  el.spStamp.classList.add('show');
  el.spTarget.textContent = `${practice.title || '印'}已成 · 修为精进`;
  const token = story.practiceToken;
  const next = node.next;
  setTimeout(() => {
    if (token !== story.practiceToken || !story.practiceOpen) return;
    closeStoryPractice(true);
    if (next) renderStoryNode(next);
    else el.storyNext.hidden = false;
  }, 1350);
}

function closeStoryPractice(silent = false) {
  if (!story.practiceOpen && el.storyPractice.hidden) return;
  ++story.practiceToken;
  story.practiceOpen = false;
  story.practiceNode = null;
  story.practiceIdx = 0;
  story.practiceDone = false;
  story.practiceCamera = false;
  story.practiceMsg = '';
  story.practiceMsgUntil = 0;
  el.storyPractice.hidden = true;
  el.storyPractice.querySelector('.sp-card')?.classList.remove('shake');
  el.spStage.classList.remove('camera-on');
  el.spStamp.classList.remove('show');
  el.spTarget.textContent = '灵目未开 · 可按键演印';
  seer.stopLoop();
  const ctx = el.storyCanvas.getContext('2d');
  if (ctx) ctx.clearRect(0, 0, el.storyCanvas.width, el.storyCanvas.height);
  if (!silent && story.node) el.storyNext.hidden = false;
}

function storyFrame(ts) {
  if (!story.practiceOpen) return;
  if (story.practiceCamera) {
    sizeStoryCanvas();
    const rect = el.storyCanvas._css;
    if (rect) {
      const ctx = el.storyCanvas.getContext('2d');
      ctx.clearRect(0, 0, rect.w, rect.h);
      const latest = seer.latest;
      const hands = latest.hands?.length ? latest.hands : (latest.landmarks ? [latest.landmarks] : []);
      if (hands.length) {
        const char = latest.seal ? SEALS[latest.seal].char : null;
        hands.forEach((hand, i) => drawHandOverlay(ctx, rect.w, rect.h, hand, i === 0 ? char : null, ts));
      }
    }
  }
  if (story.practiceDone) return;
  if (ts - story.liveAt < 140) return;
  story.liveAt = ts;
  const now = performance.now();
  if (story.practiceMsg && now < story.practiceMsgUntil) {
    el.spTarget.textContent = story.practiceMsg;
    return;
  }
  if (story.lastKeySeal && now < story.lastKeySeal.until) {
    el.spTarget.textContent = `${SEALS[story.lastKeySeal.seal].name}（键）`;
    return;
  }
  if (!story.practiceCamera) return;
  const latest = seer.latest;
  if (!latest.present) {
    el.spTarget.textContent = '未见手印 · 请以掌示镜';
  } else if (latest.seal) {
    el.spTarget.textContent = `已结 · ${SEALS[latest.seal].name}`;
  } else if (latest.scale > 0 && latest.scale < 0.055) {
    el.spTarget.textContent = '手离镜远 · 请近前';
  } else {
    el.spTarget.textContent = '未成印 · 持印半息';
  }
}

function sizeStoryCanvas() {
  const rect = el.storyCanvas.getBoundingClientRect();
  if (!rect.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const wpx = Math.round(rect.width * dpr);
  const hpx = Math.round(rect.height * dpr);
  if (el.storyCanvas.width !== wpx || el.storyCanvas.height !== hpx) {
    el.storyCanvas.width = wpx;
    el.storyCanvas.height = hpx;
  }
  el.storyCanvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  el.storyCanvas._css = { w: rect.width, h: rect.height, dpr };
}

/* ─────────────── 文游 · 斗法 ─────────────── */

function updateBattleObjective() {
  const battle = game.mode === 'story' ? game.storyBattle : null;
  if (!battle) {
    el.battleObjective.hidden = true;
    return;
  }
  el.battleObjective.hidden = false;
  el.boTitle.textContent = battle.def.title || '斗法';
  el.boProgress.textContent = `${game.kills} / ${battle.goal}`;
}

function startStoryBattle() {
  const node = story.node || storyNode(story.state?.nodeId);
  const def = node?.battle;
  if (!def || !story.state) return;
  closeStoryPanel();
  closeStoryPractice(true);
  const goal = Math.max(1, Number(resolveStoryValue(def.goal, story.state)) || 2);
  ++story.battleToken;
  story.battleResolving = false;
  game.mode = 'endless';
  game.storyBattle = null;
  resetGame();
  game.mode = 'story';
  game.storyBattle = { node, def, goal, token: story.battleToken };
  game.wave = Math.max(1, Math.round(goal / 2));
  game.storyBattle.token = story.battleToken;
  game.over = false;
  show('game');
  painter.resize();
  updateHud();
  updateBattleObjective();
  sound.ambientStop();
  if (seer.stream) {
    if (game.kb) {
      seer.stopLoop();
    } else {
      attachCameraTo(el.cam);
      seer.startLoop();
    }
    syncGameMode();
    beginCountdown();
    return;
  }
  syncGameMode();
  openOverlay(el.permOverlay);
}

function finishStoryBattle(win) {
  const battle = game.storyBattle;
  if (!battle || story.battleResolving) return;
  story.battleResolving = true;
  const token = battle.token;
  const def = battle.def;
  game.playing = false;
  game.paused = false;
  game.starting = false;
  ++cdToken;
  sound.ambientStop();
  seer.stopLoop();
  closeOverlay(el.permOverlay);
  closeOverlay(el.pauseOverlay);
  el.countdown.classList.remove('is-on');
  const effects = win ? def.winEffects : def.loseEffects;
  const summary = storyEffectSummary(effects);
  commitStoryEffects(effects);
  el.battleResultChar.textContent = win ? '胜' : '败';
  el.battleResult.classList.remove('show');
  void el.battleResult.offsetWidth;
  el.battleResult.classList.add('show');
  sound.gong();
  if (win) setTimeout(() => sound.chime(), 260);
  const nextId = resolveStoryValue(win ? def.win : def.lose, story.state);
  setTimeout(() => {
    if (token !== story.battleToken) return;
    el.battleResult.classList.remove('show');
    el.battleObjective.hidden = true;
    game.storyBattle = null;
    game.mode = 'endless';
    game.enemies = [];
    game.effects = [];
    game.over = false;
    story.battleResolving = false;
    show('story');
    updateHud();
    if (nextId) renderStoryNode(nextId);
    else el.storyNext.hidden = false;
    if (summary && el.storyEnding.hidden) storyToast(`${win ? '胜' : '败'} · ${summary}`, 2600);
  }, 1450);
}

/* ─────────────── 相机 ─────────────── */

function attachCameraTo(video) {
  if (!seer.stream || !video) return;
  if (video.srcObject !== seer.stream) video.srcObject = seer.stream;
  const p = video.play?.();
  if (p && p.catch) p.catch(() => {});
  seer.setVideo(video);
}

async function enableCamera(button, statusEl, video, { silent = false } = {}) {
  const span = button?.querySelector('span');
  const old = span ? span.textContent : '';
  if (span) span.textContent = '灵目开启中…';
  if (button) button.disabled = true;
  if (statusEl) statusEl.textContent = '正在开启灵目…';
  try {
    await seer.enable(video);
    if (statusEl) statusEl.textContent = '灵目已开 · 请以掌示镜';
    syncGameMode();
    if (guide.camera) {
      attachCameraTo(el.guideVideo);
      seer.startLoop();
      sizeGuideCanvas();
    }
    return true;
  } catch (err) {
    console.error('[mojue] camera', err);
    const msg = err?.name === 'NotAllowedError'
      ? '相机未获允许'
      : err?.name === 'NotFoundError'
        ? '未寻得相机'
        : err?.name === 'NotReadableError'
          ? '相机被占用'
          : '灵目难开';
    if (statusEl) statusEl.textContent = `${msg} · 可改用键盘演印`;
    if (!silent) toast(`${msg} · 可改用键盘演印`);
    return false;
  } finally {
    if (span) span.textContent = old;
    if (button) button.disabled = false;
  }
}

async function guideEnableCamera({ trial = false } = {}) {
  sound.ensure();
  const ok = await enableCamera(el.btnGuideCam, el.practiceStatus, el.guideVideo, { silent: true });
  if (ok) {
    guide.camera = true;
    setStageCamera(true);
    attachCameraTo(el.guideVideo);
    seer.startLoop();
    sizeGuideCanvas();
    el.practiceStatus.textContent = '灵目已开 · 请结所选之印';
    el.btnGuideCam.hidden = true;
    if (guide.trial) {
      el.btnTrialCam.hidden = true;
      updateGuideTrial();
    }
    toast('灵目已开 · 持印半息');
  } else {
    el.practiceStatus.textContent = '灵目难开 · 可点右下以键代印';
    if (trial) toast('灵目难开 · 可按键演印');
  }
}

/* ─────────────── 开局 / 结束 ─────────────── */

function resetGame() {
  ++overToken;
  game.score = 0;
  game.hearts = 3;
  game.wave = 1;
  game.kills = 0;
  game.casts = 0;
  game.wrong = 0;
  game.combo = [];
  game.comboUntil = 0;
  game.lastKeySeal = null;
  game.enemies = [];
  game.effects = [];
  game.spawnIn = 1.5;
  game.waveIn = 26;
  game.shieldUntil = 0;
  game.shake = 0;
  game.flash = 0;
  game.playing = false;
  game.paused = false;
  game.over = false;
  updateHud();
  updateHearts();
  renderCombo();
  renderRail();
  el.spellFlash.classList.remove('is-on');
  closeOverlay(el.pauseOverlay);
  closeOverlay(el.permOverlay);
  el.countdown.classList.remove('is-on');
  el.battleObjective.hidden = true;
  el.battleResult.classList.remove('show');
}

async function startGame() {
  sound.ensure();
  ++cdToken;
  ++overToken;
  closeTrial();
  game.mode = 'endless';
  game.storyBattle = null;
  resetGame();
  show('game');
  painter.resize();
  game.starting = true;
  sound.ambientStop();

  if (game.kb) {
    seer.stopLoop();
    syncGameMode();
    beginCountdown();
    return;
  }
  if (seer.stream) {
    attachCameraTo(el.cam);
    seer.startLoop();
    syncGameMode();
    beginCountdown();
    return;
  }
  syncGameMode();
  openOverlay(el.permOverlay);
}

function openOverlay(node) {
  node.classList.add('is-open');
}
function closeOverlay(node) {
  node.classList.remove('is-open');
}

async function beginCountdown() {
  closeOverlay(el.permOverlay);
  closeOverlay(el.pauseOverlay);
  game.playing = false;
  game.paused = false;
  game.starting = true;
  const token = ++cdToken;
  const span = el.countdown.querySelector('span');
  el.countdown.classList.add('is-on');
  syncGameMode();

  if (!game.kb && seer.ready) seer.startLoop();

  for (const ch of ['三', '二', '一']) {
    if (token !== cdToken || game.screen !== 'game') return;
    span.textContent = ch;
    span.classList.remove('pop');
    void span.offsetWidth;
    span.classList.add('pop');
    sound.tick(ch !== '一');
    await wait(640);
  }
  if (token !== cdToken || game.screen !== 'game') return;
  span.textContent = '起';
  span.classList.remove('pop');
  void span.offsetWidth;
  span.classList.add('pop');
  sound.gong();
  await wait(520);
  if (token !== cdToken || game.screen !== 'game') return;

  el.countdown.classList.remove('is-on');
  game.starting = false;
  game.playing = true;
  sound.ambientStart();
  toast(game.mode === 'story' && game.storyBattle
    ? `破魇 ${game.storyBattle.goal} · 护住道心`
    : '持印半息 · 连印成术');
  updateHud();
}

function endGame() {
  if (!game.playing) return;
  if (game.mode === 'story' && game.storyBattle) {
    finishStoryBattle(false);
    return;
  }
  game.playing = false;
  game.over = true;
  sound.ambientStop();
  sound.gong();
  if (game.score > game.best) {
    game.best = game.score;
    localStorage.setItem('mojue.best', String(game.best));
  }
  const token = ++overToken;
  setTimeout(() => {
    if (token !== overToken) return;
    fillOver();
    show('over');
    seer.stopLoop();
  }, 1100);
}

function fillOver() {
  el.overScore.textContent = game.score;
  el.overBest.textContent = game.best;
  el.overWave.textContent = cn(game.wave);
  el.overKills.textContent = game.kills;
  el.overFlavor.textContent = game.wave >= 6
    ? '万魇皆散，道心澄明。'
    : game.wave >= 3
      ? '印从心起，术随念生。'
      : '魇退山静，道心初定。';
}

function togglePause(force) {
  if (game.screen !== 'game' || (!game.playing && !game.paused)) return;
  game.paused = typeof force === 'boolean' ? force : !game.paused;
  if (game.paused) {
    game.pausedAt = performance.now();
    openOverlay(el.pauseOverlay);
    seer.stopLoop();
    updatePauseKb();
  } else {
    const delta = performance.now() - game.pausedAt;
    if (game.combo.length) game.comboUntil += delta;
    closeOverlay(el.pauseOverlay);
    seer.startLoop();
  }
}

function updatePauseKb() {
  el.btnPauseKeyboard.textContent = game.kb ? '以键代印：开' : '以键代印：关';
}

function updateSoundBtn(muted) {
  el.btnSound.textContent = muted ? '静' : '音';
  el.btnSound.title = muted ? '音声已关' : '音声已开';
}

function setKb(value, { silent = false } = {}) {
  game.kb = !!value;
  localStorage.setItem('mojue.kb', game.kb ? '1' : '0');
  updateRailNote();
  updatePauseKb();
  updateGuideKeyboardLabel();
  if (!silent) {
    const span = el.liveSeal.querySelector('span');
    if (game.kb) span.textContent = '所结 · 键盘演印';
    toast(game.kb ? '以键代印 · 1 剑 2 雷 3 兰 4 莲' : '相机结印');
  }
}

function updateGuideKeyboardLabel() {
  el.btnGuideKeyboard.textContent = game.kb ? '键盘演印：开（1-4）' : '以键代印（无相机）';
}

/* ─────────────── 战斗循环 ─────────────── */

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = lastTick ? Math.min(0.05, (ts - lastTick) / 1000) : 0;
  lastTick = ts;

  if (game.screen === 'title') {
    titleScene.draw(ts);
  } else if (game.screen === 'over') {
    overScene.draw(ts);
  } else if (game.screen === 'guide') {
    guideFrame(ts);
  } else if (game.screen === 'story') {
    storyFrame(ts);
  } else if (game.screen === 'game') {
    gameFrame(ts, dt);
  }
}

function gameFrame(ts, dt) {
  if (game.playing && !game.paused) {
    updateGame(dt, ts);
  }
  for (const e of game.enemies) e.flash = Math.max(0, e.flash - dt);
  game.shake = Math.max(0, game.shake - dt * 2.4);
  game.flash = Math.max(0, game.flash - dt * 1.8);

  painter.draw(game, seer.latest, ts);
  updateLiveChip(ts);
  updateComboTimer(ts);
}

function updateGame(dt, ts) {
  game.spawnIn -= dt;
  if (game.spawnIn <= 0) {
    spawnEnemy();
    if (game.mode === 'story' && game.storyBattle) {
      game.spawnIn = Math.max(1.6, 3.9 - game.kills * 0.16) * (0.85 + Math.random() * 0.4);
    } else {
      game.spawnIn = Math.max(1.9, 5.3 - game.wave * 0.34) * (0.82 + Math.random() * 0.45);
    }
  }

  if (!(game.mode === 'story' && game.storyBattle)) {
    game.waveIn -= dt;
    if (game.waveIn <= 0) {
      game.wave++;
      game.waveIn = 26;
      toast(`第${cn(game.wave)}重劫 · 魇势渐盛`);
      sound.pluck(196, 0.06, 1.8);
      updateHud();
    }
  }

  for (const e of game.enemies) {
    e.y += e.speed * dt;
    if (e.y >= 0.885 && !e.dead) enemyAttack(e);
  }
  game.enemies = game.enemies.filter((e) => !e.dead && e.hp > 0);

  for (const fx of game.effects) fx.t += dt;
  game.effects = game.effects.filter((fx) => fx.t < fx.dur);

  if (game.combo.length && ts > game.comboUntil) {
    game.combo = [];
    renderCombo();
    renderRail();
    toast('印念已散 · 再结新印');
  }
}

function spawnEnemy() {
  const cap = game.mode === 'story' ? 7 : 9;
  if (game.enemies.length >= cap) return;
  const hp = 34 + game.wave * 9;
  game.enemies.push({
    x: 0.1 + Math.random() * 0.8,
    y: -0.12,
    hp,
    max: hp,
    speed: 0.042 + game.wave * 0.004,
    r: 0.05 + Math.random() * 0.028,
    seed: randSeed(),
    flash: 0,
    dead: false,
  });
}

function enemyAttack(e) {
  e.dead = true;
  if (!game.playing) return;
  const now = performance.now();
  pushEffect({ type: 'burst', x: e.x, y: e.y, t: 0, dur: 0.8, seed: randSeed(), big: true });
  if (game.shieldUntil > now) {
    game.shieldUntil = 0;
    pushEffect({ type: 'lotus', x: 0.5, y: 0.94, t: 0, dur: 1, seed: randSeed() });
    addNum(e.x, e.y, '莲', true);
    sound.chime();
    toast('莲华挡劫');
    return;
  }
  game.hearts--;
  game.flash = 1;
  game.shake = 1;
  sound.hurt();
  addNum(e.x, Math.min(e.y, 0.8), '道心', true);
  updateHearts();
  if (game.hearts <= 0) {
    if (game.mode === 'story' && game.storyBattle) finishStoryBattle(false);
    else endGame();
  }
}

function handleGameSeal(seal) {
  if (!game.playing || game.paused) return;
  const now = performance.now();
  const seq = [...game.combo, seal];
  const full = SPELLS.find((sp) => sp.seals.length === seq.length && sp.seals.every((s, i) => s === seq[i]));
  const prefix = SPELLS.some((sp) => sp.seals.length > seq.length && seq.every((s, i) => s === sp.seals[i]));

  if (full) {
    castSpell(full);
    game.combo = [];
    renderCombo();
    renderRail();
    return;
  }
  if (prefix) {
    game.combo = seq;
    game.comboUntil = now + COMBO_WINDOW;
    renderCombo();
    renderRail();
    sound.seal();
    return;
  }

  game.wrong++;
  sound.wrong();
  game.combo = SPELLS.some((sp) => sp.seals[0] === seal) ? [seal] : [];
  if (game.combo.length) game.comboUntil = now + COMBO_WINDOW;
  renderCombo();
  renderRail();
  el.comboDock.classList.remove('wrong');
  void el.comboDock.offsetWidth;
  el.comboDock.classList.add('wrong');
  toast(game.combo.length ? '印序不合 · 此印另起' : '印序不合 · 印路自新');
}

function castSpell(spell) {
  const now = performance.now();
  game.casts++;
  const alive = game.enemies
    .filter((e) => !e.dead && e.hp > 0)
    .sort((a, b) => b.y - a.y);
  const targets = spell.targets === 'all' ? alive : alive.slice(0, spell.targets);

  if (spell.kind === 'shield') {
    game.shieldUntil = now + 6500;
    if (game.hearts < 3) {
      game.hearts++;
      updateHearts();
    }
    pushEffect({ type: 'lotus', x: 0.5, y: 0.94, t: 0, dur: 1.1, seed: randSeed() });
    sound.chime();
    sound.stamp();
    flashSpell(spell);
  } else if (spell.kind === 'rain') {
    for (const target of targets) hitEnemy(target, spell.dmg, true);
    pushEffect({ type: 'rain', t: 0, dur: 1.8, seed: randSeed() });
    pushEffect({ type: 'burst', x: 0.5, y: 0.55, t: 0, dur: 1.5, seed: randSeed(), big: true });
    game.shake = 1.3;
    sound.gong();
    setTimeout(() => sound.thunder(), 180);
    flashSpell(spell);
  } else if (spell.kind === 'bolt') {
    if (!targets.length) {
      spawnBolt({ x: 0.5 + (Math.random() - 0.5) * 0.24, y: 0.32 + Math.random() * 0.12 });
    } else {
      for (const target of targets) {
        spawnBolt(target);
        hitEnemy(target, spell.dmg);
      }
    }
    game.shake = 0.55;
    sound.thunder();
    flashSpell(spell);
  } else {
    const target = targets[0];
    if (target) {
      spawnSlash(target);
      hitEnemy(target, spell.dmg);
    } else {
      spawnSlash({ x: 0.5 + (Math.random() - 0.5) * 0.2, y: 0.38 });
    }
    game.shake = 0.45;
    sound.whoosh();
    flashSpell(spell);
  }

  game.enemies = game.enemies.filter((e) => !e.dead && e.hp > 0);
  updateScore();
}

function hitEnemy(e, dmg, red = false) {
  if (e.dead) return;
  e.hp -= dmg;
  e.flash = 0.24;
  game.score += dmg;
  addNum(e.x, Math.max(0.1, e.y - 0.02), `−${dmg}`, red);
  if (e.hp <= 0) {
    e.dead = true;
    game.kills++;
    game.score += 30;
    pushEffect({ type: 'burst', x: e.x, y: e.y, t: 0, dur: 0.9, seed: randSeed(), big: true });
    sound.splat();
    if (game.mode === 'story' && game.storyBattle) {
      updateBattleObjective();
      if (game.kills >= game.storyBattle.goal) finishStoryBattle(true);
    }
  } else {
    pushEffect({ type: 'burst', x: e.x, y: e.y, t: 0, dur: 0.55, seed: randSeed() });
  }
  updateScore();
}

function spawnSlash(target) {
  const ang = -0.55 + (Math.random() - 0.5) * 0.5;
  pushEffect({
    type: 'slash', x: target.x, y: target.y, ang,
    len: 0.78, width: 0.062, t: 0, dur: 0.55, seed: randSeed(),
  });
  pushEffect({
    type: 'slash', x: target.x, y: target.y, ang: ang + 1.5,
    len: 0.55, width: 0.034, t: 0, dur: 0.5, seed: randSeed(),
  });
}

function spawnBolt(target) {
  const from = { x: 0.5, y: 0.93 };
  const to = { x: target.x, y: Math.min(0.84, Math.max(0.12, target.y)) };
  const path = boltPath(from, to, randSeed());
  pushEffect({ type: 'bolt', pts: path.pts, branches: path.branches, t: 0, dur: 0.5, seed: randSeed() });
}

function addNum(x, y, text, red = false) {
  pushEffect({ type: 'num', x, y, text, t: 0, dur: 0.95, seed: randSeed(), red, big: red });
}

function pushEffect(fx) {
  game.effects.push(fx);
  if (game.effects.length > 40) game.effects.shift();
}

function updateComboTimer(ts) {
  if (!game.combo.length) return;
  const remain = Math.max(0, (game.comboUntil - ts) / COMBO_WINDOW);
  el.comboTimer.style.transform = `scaleX(${remain})`;
}

function renderCombo() {
  const chars = game.combo.map((id) => SEALS[id].char);
  el.comboDock.classList.toggle('has-combo', chars.length > 0);
  el.comboSlots.innerHTML = Array.from({ length: 4 }, (_, i) => `
    <span class="slot ${chars[i] ? 'filled' : ''}">${chars[i] || '·'}</span>
  `).join('');
  if (!chars.length) el.comboTimer.style.transform = 'scaleX(1)';
}

function renderRail() {
  const combo = game.combo;
  $$('#spells-rail .spell-card').forEach((card) => {
    const spell = SPELLS.find((sp) => sp.id === card.dataset.id);
    if (!spell) return;
    if (!combo.length) {
      card.classList.remove('on', 'off');
      return;
    }
    const possible = spell.seals.length > combo.length && combo.every((s, i) => s === spell.seals[i]);
    card.classList.toggle('on', possible);
    card.classList.toggle('off', !possible);
  });
}

function updateHud() {
  const battle = game.mode === 'story' ? game.storyBattle : null;
  el.hudScoreLabel.textContent = battle ? '破魇' : '道行';
  el.hudWaveLabel.textContent = battle ? '目标' : '劫数';
  el.hudScore.textContent = battle ? String(game.kills) : String(game.score);
  el.hudWave.textContent = battle ? `${game.kills} / ${battle.goal}` : cn(game.wave);
  updateBattleObjective();
}

function updateScore() {
  if (game.mode === 'story' && game.storyBattle) {
    el.hudScore.textContent = String(game.kills);
  } else {
    el.hudScore.textContent = game.score;
  }
}

function updateLiveChip(ts) {
  if (ts - liveAt < 130) return;
  liveAt = ts;
  const span = el.liveSeal.querySelector('span');
  if (game.kb) {
    const key = game.lastKeySeal;
    if (key && ts < key.until) {
      span.textContent = `所结 · ${SEALS[key.seal].name}`;
      el.liveSeal.classList.add('on');
    } else {
      span.textContent = '所结 · 键盘演印';
      el.liveSeal.classList.remove('on');
    }
    return;
  }
  if (!seer.stream) {
    span.textContent = '所结 · 灵目未开';
    el.liveSeal.classList.remove('on');
    return;
  }
  const latest = seer.latest;
  if (!latest.present) {
    span.textContent = '所结 · 未见手印';
    el.liveSeal.classList.remove('on');
  } else if (latest.seal) {
    span.textContent = `所结 · ${SEALS[latest.seal].name}`;
    el.liveSeal.classList.add('on');
  } else if (latest.scale > 0 && latest.scale < 0.055) {
    span.textContent = '手离镜远 · 请近前';
    el.liveSeal.classList.remove('on');
  } else {
    span.textContent = '所结 · 未成印';
    el.liveSeal.classList.remove('on');
  }
}

function flashSpell(spell) {
  const name = el.spellFlash.querySelector('.sf-name');
  const line = el.spellFlash.querySelector('.sf-line');
  name.textContent = spell.name;
  line.textContent = spell.line;
  el.spellFlash.classList.remove('is-on');
  void el.spellFlash.offsetWidth;
  el.spellFlash.classList.add('is-on');
}

function toast(text, ms = 2200) {
  el.toast.textContent = text;
  el.toast.classList.remove('show');
  void el.toast.offsetWidth;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
}

/* ─────────────── 教习 / 试印 ─────────────── */

function routeSeal(seal) {
  if (game.screen === 'story' && story.practiceOpen && !story.practiceDone) storyPracticeSeal(seal);
  else if (game.screen === 'game' && game.playing && !game.paused) handleGameSeal(seal);
  else if (game.screen === 'guide') guideHandleSeal(seal);
}

function guideHandleSeal(seal) {
  if (guide.trial && !guide.trial.done) {
    const trial = guide.trial;
    const expected = trial.spell.seals[trial.idx];
    if (seal === expected) {
      trial.idx++;
      if (trial.idx >= trial.spell.seals.length) {
        trialSuccess();
      } else {
        sound.seal();
        updateGuideTrial();
      }
    } else {
      sound.wrong();
      el.trialBox.classList.remove('shake');
      void el.trialBox.offsetWidth;
      el.trialBox.classList.add('shake');
      el.trialHint.textContent = `此印未合 · 请结${SEALS[expected].name}`;
    }
    return;
  }
  if (seal === guide.selected) {
    practiceSuccess(seal);
  } else {
    sound.seal();
  }
}

function practiceSuccess(seal) {
  guide.learnedSeals.add(seal);
  localStorage.setItem('mojue.seals', JSON.stringify([...guide.learnedSeals]));
  refreshSealBadges();
  sound.chime();
  sound.stamp();
  el.practiceStamp.classList.remove('show');
  void el.practiceStamp.offsetWidth;
  el.practiceStamp.classList.add('show');
  clearTimeout(guide.stampTimer);
  guide.stampTimer = setTimeout(() => el.practiceStamp.classList.remove('show'), 2000);
  el.practiceStatus.textContent = `${SEALS[seal].name}已成 · 四印相续可成术`;
}

function startTrial(id) {
  const spell = SPELLS.find((s) => s.id === id);
  if (!spell) return;
  sound.ensure();
  sound.pluck(392, 0.05, 1.2);
  guide.trial = { spell, idx: 0, done: false };
  el.trialBox.hidden = false;
  el.trialStamp.classList.remove('show');
  el.trialTitle.textContent = `${spell.name} · 随诀演练`;
  el.btnTrialCam.hidden = guide.camera || !!seer.stream;
  updateGuideTrial();
  el.trialBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function updateGuideTrial() {
  const trial = guide.trial;
  if (!trial) return;
  const spell = trial.spell;
  el.trialSeq.innerHTML = spell.seals.map((id, i) => `
    ${i ? '<span class="seq-arrow">›</span>' : ''}
    <span class="seq-seal ${i < trial.idx ? 'done' : ''} ${i === trial.idx && !trial.done ? 'current' : ''}">
      <i>${SEALS[id].char}</i><em>${SEALS[id].key}</em>
    </span>
  `).join('');
  if (trial.done) {
    el.trialHint.textContent = '印序既成 · 术法自出';
  } else {
    const prefix = guide.camera || game.kb || guide.keysUsed ? '' : '先开灵目或以键代印 · ';
    el.trialHint.textContent = `${prefix}请结第${cn(trial.idx + 1)}印：${SEALS[spell.seals[trial.idx]].name}（${SEALS[spell.seals[trial.idx]].hint}）`;
  }
  const live = currentGuideLiveText();
  el.trialLive.textContent = live;
  el.btnTrialCam.hidden = guide.camera || !!seer.stream || trial.done;
}

function trialSuccess() {
  const trial = guide.trial;
  if (!trial) return;
  trial.done = true;
  guide.learnedSpells.add(trial.spell.id);
  localStorage.setItem('mojue.spells', JSON.stringify([...guide.learnedSpells]));
  buildSpellList();
  updateGuideTrial();
  sound.chime();
  sound.gong();
  el.trialStamp.classList.remove('show');
  void el.trialStamp.offsetWidth;
  el.trialStamp.classList.add('show');
  clearTimeout(guide.trialStampTimer);
  guide.trialStampTimer = setTimeout(() => el.trialStamp.classList.remove('show'), 2600);
  toast(`${trial.spell.name} · 印成术出`);
}

function closeTrial() {
  guide.trial = null;
  el.trialBox.hidden = true;
  el.trialStamp.classList.remove('show');
}

function guideFrame(ts) {
  if (guide.camera) {
    sizeGuideCanvas();
    const rect = el.guideCanvas._css;
    if (rect) {
      const ctx = el.guideCanvas.getContext('2d');
      ctx.clearRect(0, 0, rect.w, rect.h);
      const latest = seer.latest;
      const hands = latest.hands?.length ? latest.hands : (latest.landmarks ? [latest.landmarks] : []);
      if (hands.length) {
        const char = latest.seal ? SEALS[latest.seal].char : null;
        hands.forEach((hand, i) => drawHandOverlay(ctx, rect.w, rect.h, hand, i === 0 ? char : null, ts));
      }
    }
  }
  if (ts - guide.liveAt > 130) {
    guide.liveAt = ts;
    el.guideLive.textContent = currentGuideLiveText();
    if (guide.trial) el.trialLive.textContent = currentGuideLiveText();
  }
}

function currentGuideLiveText() {
  const now = performance.now();
  if (guide.lastKeySeal && now < guide.lastKeySeal.until) {
    return `${SEALS[guide.lastKeySeal.seal].name}（键）`;
  }
  if (guide.camera) {
    const latest = seer.latest;
    if (!latest.present) return '未见手印';
    if (latest.seal) return SEALS[latest.seal].name;
    return latest.scale > 0 && latest.scale < 0.055 ? '手离镜远' : '未成印';
  }
  if (game.kb || guide.keysUsed) return '键控演印';
  return '—';
}

function sizeGuideCanvas() {
  const rect = el.guideCanvas.getBoundingClientRect();
  if (!rect.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const wpx = Math.round(rect.width * dpr);
  const hpx = Math.round(rect.height * dpr);
  if (el.guideCanvas.width !== wpx || el.guideCanvas.height !== hpx) {
    el.guideCanvas.width = wpx;
    el.guideCanvas.height = hpx;
  }
  el.guideCanvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  el.guideCanvas._css = { w: rect.width, h: rect.height, dpr };
}

/* ─────────────── 启动 ─────────────── */

boot();
