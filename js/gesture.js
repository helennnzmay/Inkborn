import { HandLandmarker, FilesetResolver } from '../vendor/mediapipe/vision_bundle.mjs';

// 结印稳定性：同势需保持 HOLD_MS；松印 RELEASE_MS 后方可同印再结。
const HOLD_MS = 420;
const RELEASE_MS = 150;
const SMOOTH = 0.5;
const MIN_SCALE = 0.052;
const DETECT_INTERVAL = 45;

const FINGERS = {
  index: { mcp: 5, pip: 6, tip: 8, reach: 1.05 },
  middle: { mcp: 9, pip: 10, tip: 12, reach: 1.05 },
  ring: { mcp: 13, pip: 14, tip: 16, reach: 1.02 },
  pinky: { mcp: 17, pip: 18, tip: 20, reach: 0.97 },
};

function d3(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z - b.z) * 0.8;
  return Math.hypot(dx, dy, dz);
}

function angleAt(a, vertex, b) {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v1z = (a.z - vertex.z) * 0.8;
  const v2x = b.x - vertex.x;
  const v2y = b.y - vertex.y;
  const v2z = (b.z - vertex.z) * 0.8;
  const m1 = Math.hypot(v1x, v1y, v1z) || 1e-6;
  const m2 = Math.hypot(v2x, v2y, v2z) || 1e-6;
  const dot = (v1x * v2x + v1y * v2y + v1z * v2z) / (m1 * m2);
  return Math.acos(Math.min(1, Math.max(-1, dot)));
}

function fingerState(lm, finger, wrist, scale) {
  const bend = angleAt(lm[finger.mcp], lm[finger.pip], lm[finger.tip]);
  const reach = d3(lm[finger.tip], wrist) / Math.max(1e-6, d3(lm[finger.pip], wrist));
  const extended = (bend > 2.32 && reach > finger.reach) || bend > 2.72 || reach > 1.26;
  const curled = bend < 1.98 || reach < 0.94;
  return { extended, curled, bend, reach };
}

function readHand(lm) {
  const wrist = lm[0];
  const scale = Math.max(d3(wrist, lm[9]), 1e-4);
  const fingers = {};
  for (const [name, cfg] of Object.entries(FINGERS)) {
    fingers[name] = fingerState(lm, cfg, wrist, scale);
  }
  const extI = fingers.index.extended;
  const extM = fingers.middle.extended;
  const extR = fingers.ring.extended;
  const extP = fingers.pinky.extended;
  // 大指内收程度：剑诀、五雷诀都要求大指压住屈起的指背
  const thumbIn = d3(lm[4], lm[9]) / scale;
  // 大指掐中指：掐午诀（俗名兰花印）的环
  const pinch = d3(lm[4], lm[12]) / scale < 0.52;
  return {
    lm,
    wrist,
    scale,
    sword: extI && extM && !extR && !extP && thumbIn < 0.85,
    orchid: pinch && extI && extR && extP,
    fist: !extI && !extM && !extR && !extP && thumbIn < 0.65,
    open: extI && extM && extR && extP,
  };
}

function detectSeal(hands) {
  const orchid = hands.find((h) => h.orchid);
  if (orchid) return 'orchid';

  if (hands.length >= 2) {
    const [a, b] = hands;
    const span = Math.max(1e-4, (a.scale + b.scale) / 2);
    if (a.sword && b.sword) return 'sword';
    if (a.fist && b.fist && d3(a.wrist, b.wrist) / span < 1.0) return 'thunder';
    if (a.open && b.open) {
      const tipGap = d3(a.lm[8], b.lm[8]) / span;
      const palmGap = d3(a.lm[9], b.lm[9]) / span;
      if (tipGap < 0.95 || palmGap < 1.15) return 'lotus';
    }
  }

  // 单手兜底：灵目偶失一手时不至于断印
  const sword = hands.find((h) => h.sword);
  if (sword) return 'sword';
  const fist = hands.find((h) => h.fist);
  if (fist) return 'thunder';
  const open = hands.find((h) => h.open);
  if (open) return 'lotus';
  return null;
}

const cloneHand = (lm) => lm.map((p) => ({ x: p.x, y: p.y, z: p.z }));

function smoothHand(prev, lm) {
  if (!prev || prev.length !== lm.length) return cloneHand(lm);
  return lm.map((p, i) => ({
    x: prev[i].x + (p.x - prev[i].x) * SMOOTH,
    y: prev[i].y + (p.y - prev[i].y) * SMOOTH,
    z: prev[i].z + (p.z - prev[i].z) * SMOOTH,
  }));
}

export class HandSeer {
  constructor({ onSeal, onStatus, onFrame } = {}) {
    this.onSeal = onSeal;
    this.onStatus = onStatus;
    this.onFrame = onFrame;

    this.video = null;
    this.stream = null;
    this.landmarker = null;
    this.modelPromise = null;

    this.loop = false;
    this.lastDetect = 0;
    this.lastStatus = '';

    this.smoothHands = [];
    this.latest = {
      present: false, seal: null, landmarks: null, hands: [], palm: null, scale: 0, ts: 0,
    };

    this.candidate = null;
    this.candidateSince = 0;
    this.lockedSeal = null;
    this.gate = true;
    this.nullSince = 0;
    this.noHandSince = 0;

    this._raf = 0;
    this._videoHandler = null;
  }

  get ready() {
    return !!(this.stream && this.landmarker);
  }

  _status(text) {
    if (text === this.lastStatus) return;
    this.lastStatus = text;
    this.onStatus?.(text);
  }

  setVideo(video) {
    if (!video || this.video === video) return;
    this.video = video;
    this._resetTracking();
    if (this.stream) {
      if (video.srcObject !== this.stream) video.srcObject = this.stream;
      const p = video.play?.();
      if (p && p.catch) p.catch(() => {});
    }
  }

  async enable(video) {
    if (video) this.setVideo(video);
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('此浏览器不支持相机');
    }
    if (!this.stream) {
      this._status('灵目开启中…');
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
    }
    if (this.video) {
      if (this.video.srcObject !== this.stream) this.video.srcObject = this.stream;
      const p = this.video.play?.();
      if (p && p.catch) p.catch(() => {});
    }
    await this._loadModel();
    this.startLoop();
    this._status('灵目已开 · 请以掌示镜');
    return this.stream;
  }

  async _loadModel() {
    if (this.landmarker) return;
    if (!this.modelPromise) {
      this.modelPromise = (async () => {
        this._status('灵目开启中…');
        const wasmPath = new URL('../vendor/mediapipe/wasm', import.meta.url).href;
        const modelPath = new URL('../vendor/hand_landmarker.task', import.meta.url).href;
        const vision = await FilesetResolver.forVisionTasks(wasmPath);
        const options = {
          baseOptions: { modelAssetPath: modelPath, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        };
        try {
          this.landmarker = await HandLandmarker.createFromOptions(vision, options);
        } catch (err) {
          options.baseOptions.delegate = 'CPU';
          this.landmarker = await HandLandmarker.createFromOptions(vision, options);
        }
      })();
    }
    try {
      await this.modelPromise;
    } catch (err) {
      this.modelPromise = null;
      this._status('灵目难开 · 可改用键盘演印');
      throw err;
    }
  }

  startLoop() {
    if (this.loop) return;
    this.loop = true;
    this.lastDetect = 0;
    const tick = () => {
      if (!this.loop) return;
      this._tick(performance.now());
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stopLoop() {
    this.loop = false;
    cancelAnimationFrame(this._raf);
    this._resetTracking();
  }

  release() {
    this.stopLoop();
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    for (const id of ['cam', 'guide-video', 'story-video']) {
      const el = document.getElementById(id);
      if (el) {
        el.pause?.();
        el.srcObject = null;
      }
    }
    this.latest = { present: false, seal: null, landmarks: null, hands: [], palm: null, scale: 0, ts: 0 };
    this._status('灵目已合');
  }

  _resetTracking() {
    this.smoothHands = [];
    this.candidate = null;
    this.candidateSince = 0;
    this.lockedSeal = null;
    this.gate = true;
    this.nullSince = 0;
    this.noHandSince = 0;
    this.latest = { present: false, seal: null, landmarks: null, hands: [], palm: null, scale: 0, ts: 0 };
    this.onFrame?.(this.latest);
  }

  _tick(ts) {
    if (!this.loop || !this.landmarker) return;
    const v = this.video;
    if (!v || v.readyState < 2 || v.offsetWidth === 0 || document.hidden) return;
    if (ts - this.lastDetect < DETECT_INTERVAL) return;
    this.lastDetect = ts;

    let result;
    try {
      result = this.landmarker.detectForVideo(v, ts);
    } catch (err) {
      return;
    }

    const rawHands = result?.landmarks || [];
    if (!rawHands.length) {
      if (this.noHandSince === 0) this.noHandSince = ts;
      if (this.noHandSince && ts - this.noHandSince > 120) {
        this.smoothHands = [];
        this.candidate = null;
        this.candidateSince = 0;
        if (this.lockedSeal) this.gate = true;
        this.nullSince = this.nullSince || ts;
        if (this.latest.present) {
          this.latest = { present: false, seal: null, landmarks: null, hands: [], palm: null, scale: 0, ts };
          this.onFrame?.(this.latest);
        }
      }
      return;
    }

    this.noHandSince = 0;
    // 双手各自平滑：按腕部距离把上一帧的轨迹配给本帧的手，交腕时也不串线
    const prev = this.smoothHands;
    const used = new Array(prev.length).fill(false);
    this.smoothHands = rawHands.map((lm) => {
      let best = -1;
      let bestD = 0.25;
      for (let i = 0; i < prev.length; i++) {
        if (used[i] || prev[i].length !== lm.length) continue;
        const d = Math.hypot(prev[i][0].x - lm[0].x, prev[i][0].y - lm[0].y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (best >= 0) {
        used[best] = true;
        return smoothHand(prev[best], lm);
      }
      return cloneHand(lm);
    });

    const infos = this.smoothHands.map(readHand);
    const visible = infos.filter((h) => h.scale >= MIN_SCALE);
    const seal = detectSeal(visible);
    const primary = (visible.length ? visible : infos)
      .reduce((a, b) => (b.scale > a.scale ? b : a));
    const palm = primary.lm[9];

    const next = {
      present: true,
      seal,
      landmarks: primary.lm,
      hands: this.smoothHands,
      palm: { x: palm.x, y: palm.y },
      scale: primary.scale,
      ts,
    };
    this.latest = next;
    this.onFrame?.(next);

    this._sealTick(seal, ts);
  }

  _sealTick(seal, ts) {
    if (seal) {
      this.nullSince = 0;
    } else if (this.lockedSeal) {
      if (!this.nullSince) this.nullSince = ts;
      if (ts - this.nullSince > RELEASE_MS) this.gate = true;
    }

    if (seal !== this.candidate) {
      this.candidate = seal;
      this.candidateSince = ts;
    }

    if (this.lockedSeal && seal && seal !== this.lockedSeal) {
      this.gate = true;
    }

    if (
      seal &&
      this.candidate === seal &&
      (this.gate || seal !== this.lockedSeal) &&
      ts - this.candidateSince >= HOLD_MS
    ) {
      this.lockedSeal = seal;
      this.gate = false;
      this.onSeal?.(seal);
    }
  }
}
