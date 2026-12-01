// The iPhone 18 Pro as a page you drive: one input, the explode stroke s. PLAY sweeps it, the timeline scrubs it, the
// step buttons are presets of it; six views, three display toggles, the iris dial, an orbit you drag and a zoom on the
// wheel. Left alone it plays the tour with the operator's cursor, looped; any click, drag, wheel or key hands control
// over, 25 s of quiet hands it back.
import {warmComposer} from 'teardown-kit/warm.js';
import {createConsole, DISPLAY, VIEWS} from './console.js';
import {CAM} from './phone.js';
import {D, PARTS, STEPS, ZC, poseAt} from './kin.js';
import {createPhoneStage} from './stage.js';

const W = 1600;
const H = 900;
const IDLE = 25;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

const CSS = () => `
html,body{background:#f3f3f1;overflow:hidden}
#app{position:absolute!important;inset:auto!important;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
#gl{touch-action:none;cursor:grab}
#gl.drag{cursor:grabbing}
.bt{pointer-events:auto;cursor:pointer}
.bt:hover{filter:brightness(.96)}
.hit{position:absolute;pointer-events:auto;cursor:ew-resize}
`;

// ------------------------------------------------------------ the tour: what the operator presses, and when
export const SCRIPT = [
  {t: 0, view: 'hero', disp: 'labels'},
  {t: 2.6, step: 'display'},
  {t: 5.8, step: 'battery'},
  {t: 8.4, disp: 'xray'},
  {t: 11.2, step: 'board'},
  {t: 14.2, disp: 'xray', view: 'side'},
  {t: 17.2, step: 'camera'},
  {t: 19.4, ap: 1},
  {t: 20.9, ap: 2},
  {t: 22.4, ap: 3},
  {t: 23.9, ap: 0},
  {t: 25.4, view: 'hero', step: 'full'},
  {t: 28.2, disp: 'orbit'},
];
export const DURATION = 32;
// the state the tour is in at time t: every toggle up to t applied in order
const tourState = (t) => {
  const out = {s: 0, view: 'hero', disp: Object.fromEntries(DISPLAY.map((k) => [k, 0])), ap: 0};
  for (const e of SCRIPT) {
    if (e.t > t) break;
    if (e.step) {
      const st = STEPS.find((x) => x.k === e.step);
      out.s = st.s;
      if (st.view) out.view = st.view;
    }
    if (e.view) out.view = e.view;
    if (e.disp) out.disp[e.disp] ^= 1;
    if (e.ap != null) out.ap = e.ap;
  }
  return out;
};
const VIEW_FN = {
  // the hero turns as the phone opens: 48° on the closed phone, 66° so every layer clears the next when it is out
  hero: (p) => ({tx: 0, ty: 0, tz: (p.front + p.back) / 2, az: 48 + 18 * smoother(p.s), el: 7, d: 560}),
  front: (p) => ({tx: 0, ty: 0, tz: (p.front + p.back) / 2, az: 0, el: 3, d: 560}),
  back: (p) => ({tx: 0, ty: 0, tz: (p.front + p.back) / 2, az: 180, el: 5, d: 560}),
  side: (p) => ({tx: 0, ty: 0, tz: (p.front + p.back) / 2, az: 90, el: 3, d: 500}),
  plan: (p) => ({tx: 0, ty: 0, tz: (p.front + p.back) / 2, az: 90, el: 80, d: 420}),
  // the main lens, from behind and a little to the left, at the module's place for the current stroke
  camera: (p) => ({tx: CAM.x - 4, ty: CAM.y + 2, tz: ZC.camera + p.z.camera - 3.2, az: 206, el: 9, d: 100}),
};

// the labels: parts of the phone, in the phone's frame
const LABELS = [
  {k: 'display', name: '显示屏总成', sub: '2622 × 1206 · 460 PPI'},
  {k: 'board', name: '双层主板', sub: 'A20 PRO · C2 · N1'},
  {k: 'nand', name: 'NAND 闪存', sub: '埋在主板夹层 · IFIXIT', when: (p) => p.split > 0.35},
  {k: 'camera', name: '相机模组', sub: '48 MP · 24 / 13 / 100 MM'},
  {k: 'iris', name: '可变光圈', sub: '6 叶片 · ƒ/1.48–4.0'},
  {k: 'battery', name: '电池', sub: '4,056 MAH · 15.855 WH'},
  {k: 'mag', name: 'MAGSAFE', sub: '25 W · 磁吸阵列'},
  {k: 'haptic', name: 'TAPTIC ENGINE', sub: ''},
  {k: 'speaker', name: '扬声器', sub: ''},
  {k: 'back', name: '超瓷晶背板', sub: ''},
  {k: 'frame', name: '铝金属中框', sub: 'UNIBODY'},
];
export function makeLabels(st) {
  return (pose, o, view) => {
    if (o < 0.02) return [];
    const A = st.phone.anchors(pose);
    const near = view === 'camera' ? ['camera', 'iris'] : null;
    const pts = LABELS.filter((l) => (!near || near.includes(l.k)) && (!l.when || l.when(pose)))
      .map((l) => ({l, at: st.project(...A[l.k])}))
      .filter((x) => x.at && x.at[0] > 320 && x.at[0] < 1300 && x.at[1] > 132 && x.at[1] < 745);
    const L = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const R = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 150;
      for (const c of col) {
        y = Math.max(y, Math.min(700, c.at[1] - 10));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o, chip: !!near, hot: c.l.k === pose.active || (c.l.k === 'nand' && pose.split > 0.35)});
        y += near ? 52 : 34;
      }
    };
    if (near) {
      // the close-up fills the centre: keep the two labels on the pale strip between the STACK panel and the module
      stack(pts.sort((a, b) => a.at[1] - b.at[1]), 318, 150);
    } else {
      stack(L, 340, 170);
      stack(R, 1110, 170);
    }
    return out;
  };
}

export function runLive() {
  const style = document.createElement('style');
  style.textContent = CSS();
  document.head.appendChild(style);
  const app = document.getElementById('app');
  const canvas = document.createElement('canvas');
  canvas.id = 'gl';
  app.appendChild(canvas);
  const st = createPhoneStage({canvas});
  const ui = createConsole(app);
  const labels = makeLabels(st);

  // ------------------------------------------------------------ quality tiers
  const TIERS = [
    {samples: 8, ao: true, shadow: 4096, pr: 2},
    {samples: 4, ao: false, shadow: 2048, pr: 1.5},
    {samples: 2, ao: false, shadow: 1024, pr: 1},
  ];
  const light = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
  let tier = light ? 2 : 0;
  let scale = 1;
  const fit = () => {
    scale = Math.min(innerWidth / W, innerHeight / H);
    app.style.transform = `translate(${(innerWidth - W * scale) / 2}px, ${(innerHeight - H * scale) / 2}px) scale(${scale})`;
    st.resize(W, H, clamp((devicePixelRatio || 1) * scale, 0.75, TIERS[tier].pr));
  };
  const applyTier = () => {
    const {pr, ...q} = TIERS[tier];
    st.setQuality(q);
    fit();
  };
  applyTier();
  addEventListener('resize', fit);
  const toStage = (cx, cy) => {
    const r = app.getBoundingClientRect();
    return [(cx - r.left) / scale, (cy - r.top) / scale];
  };
  const tourChip = document.createElement('div');
  tourChip.className = 'tourchip';
  ui.root.appendChild(tourChip);

  // ------------------------------------------------------------ state
  let T = 0;
  let s = 0;
  let tgtS = 0;
  let ap = 0;
  let tgtAp = 0;
  let view = 'hero';
  let viewAt0 = 0;
  const disp = Object.fromEntries(DISPLAY.map((k) => [k, {on: 0, t: -9}]));
  const off = {az: 0, el: 0, k: 1};
  const cam = {...VIEW_FN.hero(poseAt(0))};
  let ring = {t: -9, x: 0, y: 0};
  let hb = 0;
  const eased = (k, dur = 0.7) => {
    const d = disp[k];
    const x = ss(d.t, d.t + dur, T);
    return d.on ? x : 1 - x;
  };
  const pulse = (k) => (ring = {t: T, x: ui.spots[k][0], y: ui.spots[k][1]});

  // ------------------------------------------------------------ the tour
  const AP = {on: true, t0: 0, loop: 0};
  let lastInput = 0;
  const startTour = () => {
    AP.on = true;
    AP.t0 = T;
    AP.loop = 0;
    const t0 = tourState(0);
    for (const k of DISPLAY) {
      if (disp[k].on !== t0.disp[k]) {
        disp[k].on = t0.disp[k];
        disp[k].t = T;
      }
    }
    Object.assign(off, {az: 0, el: 0, k: 1});
  };
  const takeOver = () => {
    lastInput = T;
    if (!AP.on) return;
    AP.on = false;
    const cyc = (T - AP.t0) % DURATION;
    const ts = tourState(cyc);
    view = ts.view;
    viewAt0 = T - 0.001;
  };
  tourChip.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    lastInput = T;
    if (AP.on) takeOver();
    else startTour();
  });
  addEventListener('pointerdown', (e) => {
    if (e.target !== tourChip) takeOver();
  });
  // the tour's toggles land in the same state the visitor drives, so a takeover keeps them
  const syncDisplay = (ts) => {
    for (const k of DISPLAY) {
      if (disp[k].on !== ts.disp[k]) {
        disp[k].on = ts.disp[k];
        disp[k].t = T;
      }
    }
  };
  const setView = (v) => {
    view = v;
    viewAt0 = T;
    Object.assign(off, {az: 0, el: 0, k: 1});
  };

  // the operator's pointer: waypoint pairs around every press, rests in between
  const EV = SCRIPT.filter((e) => e.t > 0).flatMap((e) => {
    const out = [];
    const key = e.step || e.disp || e.view || (e.ap != null ? 'f' + e.ap : null);
    if (key && ui.spots[key]) out.push({t: e.t, spot: ui.spots[key]});
    return out;
  });
  const REST = [[760, 470], [900, 520], [820, 400]];
  const WP = [[0, 860, 500]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.5, ...e.spot], [e.t + 0.2, ...e.spot]);
    WP.push([e.t + 1.6, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);
  const tourCursor = (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const k = ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = Math.sin(Math.PI * k) * Math.min(24, len * 0.07);
    let press = false;
    let r = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.07 && t < e.t + 0.09) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        r = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0), y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0), press, ring: r, ringX: rx, ringY: ry};
  };

  // ------------------------------------------------------------ controls
  for (const stp of STEPS)
    ui.btn[stp.k].addEventListener('click', () => {
      takeOver();
      pulse(stp.k);
      tgtS = stp.s;
      if (stp.view) setView(stp.view);
    });
  for (const v of VIEWS)
    ui.btn[v].addEventListener('click', () => {
      takeOver();
      pulse(v);
      setView(v);
    });
  for (const k of DISPLAY)
    ui.btn[k].addEventListener('click', () => {
      takeOver();
      pulse(k);
      disp[k].on = disp[k].on ? 0 : 1;
      disp[k].t = T;
    });
  ui.btn.play.addEventListener('click', () => {
    takeOver();
    pulse('play');
    tgtS = s < 0.5 ? 1 : 0;
  });
  D.lens.stops.forEach((_, i) =>
    ui.btn['f' + i].addEventListener('click', () => {
      takeOver();
      pulse('f' + i);
      tgtAp = i;
    }),
  );
  const sliderHit = (x0, w, y, apply) => {
    const d = document.createElement('div');
    d.className = 'hit';
    Object.assign(d.style, {left: `${x0 - 8}px`, top: `${y - 11}px`, width: `${w + 16}px`, height: '22px'});
    const move = (e) => {
      const [x] = toStage(e.clientX, e.clientY);
      apply(clamp((x - x0) / w, 0, 1));
      lastInput = T;
    };
    d.addEventListener('pointerdown', (e) => {
      takeOver();
      d.setPointerCapture(e.pointerId);
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
      move(e);
    });
    ui.root.appendChild(d);
  };
  sliderHit(ui.TL.x, ui.TL.w, 822, (k) => {
    s = tgtS = k;
  });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const v = {1: 'hero', 2: 'front', 3: 'back', 4: 'side', 5: 'plan', 6: 'camera'}[key];
    if (v) ui.btn[v].click();
    else if (key === ' ') ui.btn.play.click();
    else if (key === 'x') ui.btn.xray.click();
    else if (key === 'l') ui.btn.labels.click();
    else if (key === 'o') ui.btn.orbit.click();
    else if (key === 'a') ui.btn['f' + ((D.lens.stops.findIndex((_, i) => i === Math.round(tgtAp)) + 1) % D.lens.stops.length)].click();
    else if (key === ']') ui.btn[STEPS[Math.min(STEPS.length - 1, STEPS.findIndex((x) => x.s >= tgtS - 1e-6))].k].click();
    else if (key === '[') ui.btn[STEPS[Math.max(0, STEPS.findIndex((x) => x.s >= tgtS - 1e-6) - 1)].k].click();
    else return;
    e.preventDefault();
  });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    off.az += ((e.clientX - drag.x) / scale) * 0.3;
    off.el = clamp(off.el + ((e.clientY - drag.y) / scale) * 0.2, -70, 80);
    drag = {x: e.clientX, y: e.clientY};
    lastInput = T;
  });
  const endDrag = () => {
    drag = null;
    canvas.classList.remove('drag');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      takeOver();
      off.k = clamp(off.k * Math.exp(e.deltaY * 0.0012), 0.35, 2.6);
    },
    {passive: false},
  );

  // ------------------------------------------------------------ the frame
  startTour();
  let last = performance.now();
  const perf = {n: 0, sum: 0, slow: 0, age: 0};
  let frameNo = 0;
  const frame = (now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    if (tier < TIERS.length - 1) {
      perf.age += dt;
      if (perf.age > 0.6) {
        perf.sum += dt;
        perf.n++;
        if (perf.sum >= 0.5 && perf.n >= 6) {
          perf.slow = perf.sum / perf.n > 0.022 ? perf.slow + 1 : 0;
          perf.sum = 0;
          perf.n = 0;
          if (perf.slow >= (perf.age < 6 ? 1 : 2)) {
            tier++;
            applyTier();
            Object.assign(perf, {age: 0, slow: 0});
          }
        }
      }
    }

    let cursor;
    if (AP.on) {
      const c = T - AP.t0;
      const loop = Math.floor(c / DURATION);
      const cyc = c - loop * DURATION;
      if (loop > AP.loop) AP.loop = loop;
      const ts = tourState(cyc);
      tgtS = ts.s;
      tgtAp = ts.ap;
      syncDisplay(ts);
      if (view !== ts.view) {
        view = ts.view;
        viewAt0 = T;
      }
      cursor = tourCursor(cyc);
    } else {
      if (T - lastInput > IDLE) startTour();
      cursor = {x: -99, y: -99, press: false, ring: Math.max(0, 1 - (T - ring.t) / 0.55), ringX: ring.x, ringY: ring.y};
    }
    // the stroke eases toward its target; so does the iris, in stops
    const ks = 1 - Math.exp(-dt / (AP.on ? 0.4 : 0.3));
    s += (tgtS - s) * ks;
    if (Math.abs(tgtS - s) < 0.0005) s = tgtS;
    ap += (tgtAp - ap) * (1 - Math.exp(-dt / 0.22));
    // interpolate the iris in stops between the two neighbouring f-numbers
    const stops = D.lens.stops;
    const i0 = Math.floor(ap);
    const i1 = Math.min(stops.length - 1, i0 + 1);
    const evN = -2 * Math.log2(stops[i0] / stops[0]);
    const evN1 = -2 * Math.log2(stops[i1] / stops[0]);
    const Nnow = stops[0] * Math.pow(2, -(evN + (evN1 - evN) * (ap - i0)) / 2);
    const pose = poseAt(s, Nnow);

    const k = 1 - Math.exp(-dt / (AP.on ? 0.2 : 0.45));
    const tgt = VIEW_FN[view](pose);
    tgt.az += off.az + (disp.orbit.on ? 11 * (T - disp.orbit.t) : 0);
    tgt.el = clamp(tgt.el + off.el, -80, 88);
    tgt.d *= off.k;
    cam.az += wrap(tgt.az - cam.az) * k;
    for (const key of ['tx', 'ty', 'tz', 'el', 'd']) cam[key] += (tgt[key] - cam[key]) * k;

    const xray = eased('xray');
    // the camera view looks through the back glass at the lens
    hb += ((view === 'camera' ? 1 : 0) - hb) * (1 - Math.exp(-dt / 0.3));
    st.frame({pose, xray, hideBack: hb}, {...cam, az: cam.az * D2R, el: cam.el * D2R});
    const display = Object.fromEntries(DISPLAY.map((x) => [x, disp[x].on]));
    const playing = Math.abs(tgtS - s) > 0.002 || Math.abs(tgtAp - ap) > 0.01;
    ui.update({
      pose,
      view,
      display,
      ap: Math.round(ap),
      playing,
      callouts: labels(pose, eased('labels', 0.5), view),
      cursor,
    });
    const on = AP.on;
    if (tourChip.classList.contains('on') !== on || !tourChip.firstChild) {
      tourChip.classList.toggle('on', on);
      tourChip.innerHTML = on ? '<i></i>AUTO TOUR · 点击接管' : '▶ 继续巡览';
    }
    if (!window.SIM_SHOWN) {
      window.SIM_SHOWN = true;
      dispatchEvent(new Event('simframe'));
    }
    frameNo++;
    requestAnimationFrame(frame);
  };
  // every shader compiles at once off the main thread before the first frame (kit/warm.js)
  warmComposer(st.renderer, st.composer, st.scene, st.camera).then(() => requestAnimationFrame(frame));

  // for the review loop: jump to a state and settle the camera on the next frames
  window.LIVE = {
    st,
    ui,
    get T() {
      return T;
    },
    get tier() {
      return tier;
    },
    freeze({s: fs = 0, view: v = 'hero', labels = 1, xray = 0, orbit = 0, ap: fa = 0} = {}) {
      takeOver();
      AP.on = false;
      s = tgtS = fs;
      ap = tgtAp = fa;
      setView(v);
      for (const [kk, on] of Object.entries({labels, xray, orbit})) {
        disp[kk].on = on ? 1 : 0;
        disp[kk].t = T - 9;
      }
      const p = poseAt(s, D.lens.stops[fa]);
      Object.assign(cam, VIEW_FN[v](p));
      hb = v === 'camera' ? 1 : 0;
    },
    get frameNo() {
      return frameNo;
    },
  };
}
