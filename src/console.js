// The console, laid out at 1600 x 900: the badge and title, the device's numbers with the one hand check, the thickness
// budget with the moving layer lit, the subsystem in hand, the steps, views and display toggles, the explode stroke,
// the iris dial, and labels with leaders into the phone. update(s) redraws every live part from poseAt(s).
import {D, PARTS, SPEC, STEPS, STACK, diagIn, diagPx, stepAt} from './kin.js';

export const C = {ink: '#1d1f22', mute: '#8a8d92', faint: '#e1e1dd', line: '#e4e4e0', panel: 'rgba(253,253,252,.95)', or: '#0a6cff', dim: '#5c6066'};
export const VIEWS = ['hero', 'front', 'back', 'side', 'plan', 'camera'];
export const VIEW_LABEL = {hero: 'HERO', front: 'FRONT', back: 'BACK', side: 'SIDE', plan: 'PLAN', camera: 'CAMERA'};
export const DISPLAY = ['labels', 'xray', 'orbit'];
export const DISPLAY_LABEL = {labels: 'LABELS', xray: 'X-RAY', orbit: 'ORBIT'};
const PART_STACK = {display: ['glass', 'oled'], board: ['gap'], camera: ['gap'], battery: ['battery'], mag: ['mag'], haptic: ['gap'], back: ['back']};
const CSS = `
#app{font-family:Inter,'PingFang SC','Microsoft YaHei',system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.mo{font-family:'JetBrains Mono',ui-monospace,monospace}
.cp{position:absolute;background:${C.panel};border:1px solid ${C.line};border-radius:6px;box-shadow:0 2px 10px rgba(40,50,60,.06)}
.ph{position:absolute;display:flex;align-items:center;gap:9px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1.8px}
.ph i{display:block;width:3px;height:13px;background:${C.or}}
.pn{position:absolute;font:500 9.5px 'JetBrains Mono',monospace;color:${C.mute};letter-spacing:1px}
.sm{font:500 9px 'JetBrains Mono',monospace;letter-spacing:1.6px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.bt{position:absolute;height:22px;padding:0 10px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fffdf9;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1.1px;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1.1px;color:${C.ink}}
.call b i{display:block;width:6px;height:6px;background:${C.mute}}
.call.hot b i{background:${C.or}}
.call span{display:block;font:500 7.8px 'JetBrains Mono',monospace;letter-spacing:1.1px;color:${C.mute};margin-top:2px}
.call.chip{background:rgba(243,243,241,.92);padding:5px 8px 6px;border-radius:4px;white-space:normal;width:134px;box-shadow:0 1px 4px rgba(40,50,60,.08)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tourchip{position:absolute;left:800px;top:116px;transform:translateX(-50%);display:flex;align-items:center;gap:7px;height:22px;padding:0 11px;border:1px solid ${C.faint};border-radius:4px;background:rgba(253,253,252,.95);color:${C.ink};font:700 9px 'JetBrains Mono',monospace;letter-spacing:1.3px;white-space:nowrap;cursor:pointer;pointer-events:auto}
.tourchip i{display:block;width:6px;height:6px;border-radius:50%;background:${C.or}}
.tourchip.on i{animation:blink 1.2s steps(2) infinite}
@keyframes blink{50%{opacity:.15}}
.turn{position:fixed;left:0;right:0;bottom:18px;text-align:center;font:600 12px/1.4 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.mute};text-transform:uppercase;display:none}
@media (orientation:portrait) and (max-width:820px){.turn{display:block}}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };
  const panel = (x, y, w, h, title, n) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 14}px;top:${y + 13}px"><i></i>${title}</div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 14}px;top:${y + 15}px">${n}</div>`);
  };

  // ------------------------------------------------------------ header
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:67px;top:25px" width="26" height="40"><rect x="1" y="1" width="24" height="38" rx="6" fill="none" stroke="#fff" stroke-width="2"/><rect x="9" y="5" width="8" height="2.2" rx="1.1" fill="#fff"/><circle cx="13" cy="33" r="1.8" fill="#fff"/></svg>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:22px;letter-spacing:2.4px">APPLE · 2026 · MODEL A3472</div>`);
  add(`<div style="position:absolute;left:181px;top:37px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">iPhone 18 Pro <span style="color:${C.or};font-weight:400">/</span> 分层拆解</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:77px;font-size:11.2px;letter-spacing:2.2px;color:#6d6357">TEARDOWN · 毫米级程序化模型 · 单一输入 s</div>`);
  add(`<div class="sm" style="position:absolute;left:850px;top:49px;letter-spacing:2.6px;font-size:9.6px">ALUMINIUM UNIBODY · CERAMIC SHIELD 2 · A20 PRO</div>`);
  add(`<div style="position:absolute;left:1418px;top:32px;color:${C.or};font-size:42px;font-weight:700;letter-spacing:-1.2px;line-height:1">'26</div>`);
  add(`<div style="position:absolute;left:1500px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1516px;top:34px;line-height:14px;letter-spacing:2.2px">OPEN<br>IT<br>UP</div>`);

  // ------------------------------------------------------------ 01 the device
  panel(28, 126, 282, 236, 'DEVICE · 整机', '01');
  add(`<div style="position:absolute;left:42px;top:160px;font-size:44px;font-weight:700;letter-spacing:-1.4px;line-height:1">8.75<span style="font-size:15px;font-weight:600;letter-spacing:0;margin-left:6px;color:${C.dim}">mm 厚</span></div>`);
  [['71.9', '宽 MM'], ['150.0', '高 MM'], ['211', '重 G']].forEach(([v, n], i) => {
    const x = 42 + i * 86;
    if (i) add(`<div style="position:absolute;left:${x - 10}px;top:218px;width:1px;height:36px;background:${C.line}"></div>`);
    add(`<div style="position:absolute;left:${x}px;top:218px;font-size:19px;font-weight:700">${v}</div>`);
    add(`<div class="sm" style="position:absolute;left:${x}px;top:243px">${n}</div>`);
  });
  add(`<div style="position:absolute;left:42px;top:270px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="mo" style="position:absolute;left:42px;top:281px;width:254px;font-size:9.6px;line-height:1.8;color:${C.dim}">6.3″ OLED · 2622 × 1206 · 460 ppi<br>120 Hz ProMotion · 3000 nit 峰值<br>A20 Pro · C2 基带 · MagSafe 25 W</div>`);
  const check = add(`<div class="mo" style="position:absolute;left:42px;top:336px;width:254px;font-size:9px;letter-spacing:.2px;color:${C.or}"></div>`);
  check.textContent = `√(2622² + 1206²) = ${diagPx.toFixed(0)} px ÷ 460 = ${diagIn.toFixed(2)} in`;

  // ------------------------------------------------------------ 02 the thickness budget
  panel(28, 376, 282, 246, 'STACK · 厚度预算', '02');
  const segs = STACK.map(() => add(`<div style="position:absolute;top:424px;height:14px"></div>`));
  add(`<div class="sm" style="position:absolute;left:42px;top:406px">ASSEMBLED · ${D.t.toFixed(2)} MM</div>`);
  const rows = STACK.map((x, i) => {
    const y = 452 + i * 21;
    add(`<div style="position:absolute;left:42px;top:${y + 6}px;width:8px;height:8px;background:${C.mute}"></div>`);
    const nm = add(`<div style="position:absolute;left:58px;top:${y}px;font-size:11px;font-weight:500"></div>`);
    nm.textContent = x.name;
    add(`<div class="sm" style="position:absolute;left:200px;top:${y + 2}px;color:${C.mute}">${x.short}</div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y}px;font-size:10.5px;font-weight:600"></div>`);
    return {nm, v, i};
  });
  add(`<div style="position:absolute;left:42px;top:582px;width:254px;height:1px;background:${C.line}"></div>`);
  add(`<div class="sm" style="position:absolute;left:42px;top:594px">EXPLODED SPAN<br>展开跨度</div>`);
  const span = add(`<div style="position:absolute;right:${1600 - 296}px;top:587px;font-size:30px;font-weight:700;letter-spacing:-1px;line-height:1"></div>`);

  // ------------------------------------------------------------ 03 the subsystem in hand
  panel(1313, 126, 258, 172, 'SUBSYSTEM · 当前部件', '03');
  const ssChip = add(`<div style="position:absolute;left:1327px;top:166px;width:12px;height:22px;border-radius:2px;background:${C.mute}"></div>`);
  const ssName = add(`<div style="position:absolute;left:1351px;top:164px;font-size:15px;font-weight:600"></div>`);
  const ssEn = add(`<div class="sm" style="position:absolute;left:1351px;top:183px"></div>`);
  add(`<div style="position:absolute;left:1327px;top:204px;width:230px;height:1px;background:${C.line}"></div>`);
  const ssL1 = add(`<div class="mo" style="position:absolute;left:1327px;top:214px;width:232px;font-size:10.2px;line-height:1.6;font-weight:600;color:${C.ink}"></div>`);
  const ssL2 = add(`<div style="position:absolute;left:1327px;top:248px;width:232px;font-size:10.4px;line-height:1.6;color:${C.dim}"></div>`);
  const ssMove = add(`<div class="mo" style="position:absolute;left:1327px;top:280px;width:232px;font-size:9.4px;letter-spacing:.6px;color:${C.or}"></div>`);

  // ------------------------------------------------------------ 04 steps, 05 views, 06 display
  const btn = {};
  const onBtn = (k, on) => {
    btn[k].style.background = on ? C.or : '#fffdf9';
    btn[k].style.color = on ? '#fff' : C.ink;
    btn[k].style.borderColor = on ? C.or : C.faint;
  };
  panel(1313, 312, 258, 112, 'STEP · 拆解步骤', '04');
  STEPS.forEach((s, i) => {
    const x = 1327 + (i % 3) * 78;
    const y = 349 + Math.floor(i / 3) * 32;
    btn[s.k] = add(`<div class="bt" style="left:${x}px;top:${y}px;width:72px;height:24px">${s.label}</div>`);
  });
  panel(1313, 438, 258, 110, 'VIEWS · 视角', '05');
  VIEWS.forEach((v, i) => {
    const x = 1327 + (i % 3) * 78;
    const y = 475 + Math.floor(i / 3) * 32;
    btn[v] = add(`<div class="bt" style="left:${x}px;top:${y}px;width:72px;height:24px">${VIEW_LABEL[v]}</div>`);
  });
  panel(1313, 562, 258, 84, 'DISPLAY · 显示', '06');
  DISPLAY.forEach((k, i) => {
    btn[k] = add(`<div class="bt" style="left:${1327 + i * 78}px;top:599px;width:72px;height:24px">${DISPLAY_LABEL[k]}</div>`);
  });

  // ------------------------------------------------------------ 07 the explode stroke, the one input
  panel(430, 752, 740, 108, 'EXPLODE · 展开行程 S', '07');
  btn.play = add(`<div class="bt" style="left:445px;top:784px;width:44px;height:44px;border-radius:50%;border:none;background:${C.or};color:#fff;font-size:15px"></div>`);
  const exFrom = add(`<div class="sm" style="position:absolute;left:506px;top:780px">S = 0 · 整机</div>`);
  const exPhase = add(`<div class="mo" style="position:absolute;left:506px;width:504px;top:780px;text-align:center;font-size:9.6px;font-weight:700;letter-spacing:1.6px;color:${C.or}"></div>`);
  const exTo = add(`<div class="sm" style="position:absolute;right:${1600 - 1010}px;top:780px">S = 1 · 全展开</div>`);
  const TL = {x: 508, w: 504};
  add(`<div style="position:absolute;left:${TL.x}px;top:822px;width:${TL.w}px;height:3px;background:#ececE8;border-radius:2px"></div>`);
  for (const p of PARTS) add(`<div style="position:absolute;left:${(TL.x + p.win[0] * TL.w).toFixed(1)}px;top:818px;width:1px;height:11px;background:${C.line}"></div>`);
  const tlFill = add(`<div style="position:absolute;left:${TL.x}px;top:822px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const tlKnob = add(`<div style="position:absolute;top:816px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const tlTime = add(`<div class="mo" style="position:absolute;left:506px;top:834px;font-size:9.6px;color:${C.mute};letter-spacing:1px"></div>`);

  // ------------------------------------------------------------ 08 the iris
  panel(1186, 752, 385, 108, 'IRIS · 主摄可变光圈', '08');
  const stops = D.lens.stops;
  stops.forEach((n, i) => {
    btn['f' + i] = add(`<div class="bt" style="left:${1200 + i * 66}px;top:786px;width:60px;height:23px">ƒ/${n}</div>`);
  });
  const irisEv = add(`<div style="position:absolute;left:1200px;top:813px;font-size:21px;font-weight:700;letter-spacing:-.6px;line-height:1"></div>`);
  const irisSub = add(`<div class="mo" style="position:absolute;left:1200px;top:838px;font-size:9.2px;letter-spacing:.4px;color:${C.mute}"></div>`);
  const hex = add(`<svg style="position:absolute;left:1468px;top:766px" width="90" height="84"></svg>`);

  add(`<div class="sm" style="position:absolute;left:27px;top:882px;letter-spacing:2.2px">TEARDOWN STUDY &nbsp;·&nbsp; PROCEDURAL MODEL &nbsp;·&nbsp; ONE INPUT, SEVEN PARTS</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:882px;letter-spacing:2.2px">APPLE SPEC 2026 + IFIXIT TEARDOWN</div>`);

  // ------------------------------------------------------------ labels, the pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };
  const PART_K = Object.fromEntries(PARTS.map((p) => [p.k, p]));

  return {
    spots,
    btn,
    root: ui,
    TL,
    update(s) {
      const pose = s.pose;
      const act = pose.active;
      // the thickness budget: one bar that always adds to 8.75, the moving layer lit
      {
        let x = 42;
        const hot = act ? PART_STACK[act] : [];
        STACK.forEach((st, i) => {
          const w = (st.th / D.t) * 254;
          segs[i].style.left = `${x.toFixed(2)}px`;
          segs[i].style.width = `${w.toFixed(2)}px`;
          segs[i].style.background = hot.includes(st.k) ? C.or : st.k === 'gap' ? '#dcdcd8' : '#b9bcc1';
          rows[i].nm.style.color = hot.includes(st.k) ? C.or : C.ink;
          rows[i].nm.style.fontWeight = hot.includes(st.k) ? '700' : '500';
          rows[i].v.textContent = `${st.th.toFixed(2)}`;
          x += w;
        });
        span.textContent = `${pose.span.toFixed(1)} mm`;
      }
      // the subsystem in hand
      {
        const spec = SPEC[act || 'none'];
        const p = act ? PART_K[act] : null;
        ssChip.style.background = act ? (pose.moving ? C.or : C.dim) : C.mute;
        ssName.textContent = p ? p.name : 'iPhone 18 Pro';
        ssEn.textContent = p ? p.en : 'ASSEMBLED';
        ssL1.textContent = spec[0];
        ssL2.textContent = spec[1];
        ssMove.textContent = p ? `${p.dir > 0 ? '+' : '−'}Z · 已滑出 ${(Math.abs(pose.z[act])).toFixed(1)} / ${p.travel} mm · 窗口 ${p.win[0].toFixed(2)}–${p.win[1].toFixed(2)}` : '';
      }
      // buttons
      const step = stepAt(pose.s);
      for (const st of STEPS) onBtn(st.k, step.k === st.k);
      for (const v of VIEWS) onBtn(v, s.view === v);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      stops.forEach((n, i) => onBtn('f' + i, s.ap === i));
      // the stroke
      btn.play.innerHTML = s.playing ? '❚❚' : '▶';
      exPhase.textContent = act ? (pose.moving ? `正在取出 · ${PART_K[act].name}` : pose.s > 0.995 ? '全部取出' : `已取出 · ${PART_K[act].name}`) : '';
      const kx = TL.x + pose.s * TL.w;
      tlFill.style.width = `${(pose.s * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${kx.toFixed(1)}px`;
      tlTime.textContent = `S = ${pose.s.toFixed(3)}   ·   前 ${pose.front.toFixed(1)} / 后 ${pose.back.toFixed(1)} mm   ·   主板夹层 ${Math.round(pose.split * 100)}%`;
      // the iris
      {
        const a = pose.iris;
        irisEv.textContent = `${a.ev === 0 ? '±0.00' : a.ev.toFixed(2)} EV`;
        const R = 36;
        const d = (a.d / D.lens.R) * R;
        const outer = Array.from({length: 6}, (_, i) => `${(45 + R * Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6)).toFixed(1)},${(42 + R * Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6)).toFixed(1)}`).join(' ');
        const inner = Array.from({length: 6}, (_, i) => `${(45 + d * Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6)).toFixed(1)},${(42 + d * Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6)).toFixed(1)}`).join(' ');
        hex.innerHTML = `<polygon points="${outer}" fill="#dfe1e4" stroke="${C.mute}" stroke-width=".8"/><polygon points="${inner}" fill="${C.or}" opacity="${(0.35 + 0.65 * a.area).toFixed(2)}"/><text x="45" y="80" text-anchor="middle" font-size="7.6" letter-spacing="1" fill="${C.mute}" font-family="JetBrains Mono">${(a.d).toFixed(2)} MM</text>`;
        irisSub.textContent = `进光面积 ${(a.area * 100).toFixed(0)}% · 六片叶片 · 内切半径 ${a.d.toFixed(2)} mm`;
      }
      // labels: a square, the name, the note, a thin leader to the part
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 6).toFixed(1)}" fill="none" stroke="${c.hot ? C.or : C.mute}" stroke-width="${c.hot ? 1.2 : 0.9}" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="${c.hot ? 3 : 2.4}" fill="${c.hot ? C.or : C.mute}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call${c.hot ? ' hot' : ''}${c.chip ? ' chip' : ''}" style="left:${lx.toFixed(1)}px;top:${(ly - 5).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
