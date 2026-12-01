// iPhone 18 Pro: the numbers, and one input — the explode stroke s (0 = assembled, 1 = open). Every part's place,
// every gauge and the stack chart read from poseAt(s), so nothing on screen can disagree with the motion.
// Sources: Apple tech specs, support.apple.com/en-us/148590 (D); iFixit teardown, Oct 2026 (layout facts in SPEC).

export const D = {
  w: 71.9,
  h: 150.0,
  t: 8.75,
  mass: 211,
  r: 11.0, // modelled corner radius
  display: {diagIn: 6.3, px: [2622, 1206], ppi: 460, hz: 120, nits: 3000},
  battery: {mah: 4056, wh: 15.855},
  magsafeW: 25,
  lens: {mm: 24, mp: 48, stops: [1.48, 1.8, 2.8, 4.0], R: 4.2, blades: 6}, // R: modelled open pupil radius, mm
};

// the display's diagonal from its own pixels: 2886 px / 460 ppi = 6.28 in
export const diagPx = Math.hypot(D.display.px[0], D.display.px[1]);
export const diagIn = diagPx / D.display.ppi;

// the thickness budget from the front face backwards. th from Apple where it is published, otherwise modelled;
// the air column is whatever is left, so the bar always adds up to 8.75.
export const STACK = [
  {k: 'glass', name: '超瓷晶面板 2', short: 'GLASS', th: 0.55},
  {k: 'oled', name: 'OLED 显示层', short: 'OLED', th: 0.65},
  {k: 'gap', name: '空气 · 排线 · 容差', short: 'AIR', th: null},
  {k: 'battery', name: '电池', short: 'CELL', th: 4.1},
  {k: 'mag', name: 'MagSafe 线圈', short: 'COIL', th: 0.45},
  {k: 'back', name: '超瓷晶背板', short: 'BACK', th: 0.5},
];
STACK.find((x) => x.k === 'gap').th = +(D.t - STACK.reduce((a, x) => a + (x.th || 0), 0)).toFixed(2);

// the parts, their explode direction along z (+1 toward the display), travel in mm, and the window of s they move in.
// f / b: how far the part reaches in front of / behind its assembled centre, for the span readout.
export const PARTS = [
  {k: 'back', name: '超瓷晶背板', en: 'CERAMIC SHIELD BACK', dir: -1, travel: 46, win: [0.0, 0.22], f: 0.25, b: 2.0},
  {k: 'mag', name: 'MagSafe 线圈 + 磁阵列', en: 'MAGSAFE ARRAY', dir: -1, travel: 30, win: [0.08, 0.3], f: 0.23, b: 0.23},
  {k: 'battery', name: '电池 4,056 mAh', en: 'BATTERY', dir: -1, travel: 30, win: [0.26, 0.48], f: 2.06, b: 2.06},
  {k: 'camera', name: '相机模组', en: 'CAMERA MODULE', dir: -1, travel: 36, win: [0.5, 0.72], f: 2.8, b: 5.25},
  {k: 'haptic', name: 'Taptic Engine · 扬声器', en: 'HAPTICS', dir: -1, travel: 16, win: [0.52, 0.72], f: 1.6, b: 1.6},
  {k: 'board', name: '双层主板', en: 'LOGIC BOARD', dir: 1, travel: 26, win: [0.46, 0.68], f: 2.6, b: 0.15},
  {k: 'display', name: '显示屏总成', en: 'DISPLAY ASSEMBLY', dir: 1, travel: 44, win: [0.74, 0.9], f: 0.6, b: 1.5},
];

// the assembled z centre of every part, for the span readout
export const ZC = {back: -4.125, mag: -3.55, battery: -1.275, camera: -1.0, haptic: -1.5, board: 1.75, display: 3.8};

export const STEPS = [
  {k: 'assembled', label: '整机', s: 0},
  {k: 'display', label: '屏幕', s: 0.2},
  {k: 'battery', label: '电池', s: 0.4},
  {k: 'board', label: '主板', s: 0.58},
  {k: 'camera', label: '相机', s: 0.72, view: 'camera'},
  {k: 'full', label: '全展开', s: 1},
];

export const SPEC = {
  back: ['Ceramic Shield 背板', '铝金属一体成型机身 · 外壳 85% 再生铝'],
  mag: ['MagSafe 无线充电 最高 25 W', 'Qi2 25 W · 磁吸对位阵列'],
  battery: ['4,056 mAh · 15.855 Wh', '实体 SIM 版 (iFixit) · 电感应去胶'],
  camera: ['主摄 48 MP · 24 mm · ƒ/1.48–4.0', '6 片叶片 + 驱动环 · 13 mm 超广角 · 100 mm 长焦'],
  haptic: ['Taptic Engine · 立体声扬声器', '4 个录音室级麦克风'],
  board: ['A20 Pro · 6 核 CPU · 7 核 GPU', '双 16 核神经网络引擎 · C2 基带 · N1'],
  display: ['6.3″ OLED · 2622 × 1206 · 460 ppi', '120 Hz ProMotion · 18 MP Center Stage'],
  none: ['71.9 × 150.0 × 8.75 mm · 211 g', 'IP68 (6 m / 30 min) · USB-C 10 Gb/s'],
};

const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};

// the iris: a straight-edged hexagon of inradius d. Pupil area goes as 1/N², so the light lost is 2·log2(N/Nmin) stops.
export const aperture = (N) => {
  const n0 = D.lens.stops[0];
  const k = n0 / N;
  return {N, d: D.lens.R * k, k, ev: -2 * Math.log2(N / n0), area: k * k};
};

// every part's z and every readout, from s and the iris stop alone
export const poseAt = (s, N = D.lens.stops[0]) => {
  const k = {};
  const z = {};
  let moving = null;
  let done = null;
  let front = D.t / 2;
  let backZ = -D.t / 2;
  for (const p of PARTS) {
    const e = smoother((s - p.win[0]) / (p.win[1] - p.win[0]));
    k[p.k] = e;
    z[p.k] = p.dir * p.travel * e;
    if (e > 0 && e < 1) moving = p;
    else if (e >= 1 && (!done || p.win[1] > done.win[1])) done = p; // the most recently finished, not the last in the list
    front = Math.max(front, ZC[p.k] + z[p.k] + p.f);
    backZ = Math.min(backZ, ZC[p.k] + z[p.k] - p.b);
  }
  const active = moving || done;
  const span = front - backZ;
  return {
    s,
    k,
    z,
    active: active ? active.k : null,
    moving: !!moving,
    front,
    back: backZ,
    span,
    // the upper board layer lifts to show the NAND in the sandwich once the board is out
    split: smoother((s - 0.66) / 0.2),
    iris: aperture(N),
  };
};

// the step whose s is nearest below, for the step buttons' lit state
export const stepAt = (s) => STEPS.filter((x) => x.s <= s + 2.5e-3).pop() || STEPS[0];
