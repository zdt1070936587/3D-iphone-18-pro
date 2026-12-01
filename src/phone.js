// The iPhone 18 Pro built from code, in millimetres: a rounded slab per part, the unibody ring, the camera module with a
// six-blade iris, the double-layer board, the MagSafe array. update(pose) places every part from poseAt(s).
import * as THREE from 'three';
import {D, PARTS, ZC} from './kin.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);

const rrect = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const circle = (r) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI * 2, false);
  return s;
};
const ringShape = (ro, ri) => {
  const s = circle(ro);
  s.holes.push(circle(ri));
  return s;
};
// a slab centred on z, optionally with a soft edge (the outline grows by the bevel)
const slab = (w, h, r, d, bevel = 0) => {
  const core = Math.max(0.01, d - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(rrect(w, h, r), {depth: core, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 18});
  g.translate(0, 0, -core / 2);
  return g;
};
// UVs of a shape geometry run in millimetres; map them to 0..1 over the w x h face
const remap = (g, w, h) => {
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  uv.needsUpdate = true;
  return g;
};
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export const CAM = {x: -20, y: 54, w: 32, h: 36};

export function buildPhone() {
  const root = new THREE.Group();
  const T = D.t / 2;
  const wall = 2.4;
  const innerW = D.w - 2 * wall;
  const innerH = D.h - 2 * wall;

  const texScreen = canvasTex(512, 1072, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0b2a6b');
    grad.addColorStop(0.5, '#1d5bd6');
    grad.addColorStop(1, '#8fd0ff');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.beginPath();
    g.ellipse(300, 760, 260, 150, -0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.font = '700 30px Inter, system-ui, sans-serif';
    g.fillText('9月12日 星期六', w / 2, 150);
    g.font = '300 150px Inter, system-ui, sans-serif';
    g.fillText('9:41', w / 2, 300);
    g.font = '600 22px Inter, system-ui, sans-serif';
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillText('A20 PRO  ·  2622 × 1206  ·  460 PPI', w / 2, 1000);
  });
  const texBatt = canvasTex(256, 330, (g, w, h) => {
    g.fillStyle = '#17181a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9ccd0';
    g.font = '700 30px Inter, system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText('iPhone', 20, 54);
    g.font = '600 22px "JetBrains Mono", monospace';
    g.fillText('4,056 mAh', 20, 96);
    g.fillText('15.855 Wh', 20, 128);
    g.fillStyle = '#7c8086';
    g.font = '500 15px "JetBrains Mono", monospace';
    g.fillText('Li-ion  3.89 V', 20, 164);
    g.fillText('100% 再生钴', 20, 190);
    g.fillText('电感应去胶', 20, 216);
    g.strokeStyle = '#5b5f64';
    g.lineWidth = 2;
    g.strokeRect(20, 250, 110, 50);
    g.font = '600 16px "JetBrains Mono", monospace';
    g.fillStyle = '#9a9ea3';
    g.fillText('⏚', 140, 285);
    g.fillText('CE  ⚠', 30, 282);
  });

  const M = {
    alu: std({color: '#cdd0d3', metalness: 0.85, roughness: 0.42, envMapIntensity: 0.55}),
    aluDark: std({color: '#8e9297', metalness: 0.8, roughness: 0.5}),
    back: phys({color: '#141518', metalness: 0.1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.7}),
    glass: phys({color: '#f2f5f8', metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.32, envMapIntensity: 0.6, depthWrite: false}),
    oled: std({color: '#0c0d10', metalness: 0.2, roughness: 0.35}),
    screen: std({color: '#000000', emissive: new THREE.Color('#ffffff'), emissiveMap: texScreen, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0}),
    pill: std({color: '#050506', roughness: 0.3}),
    pcb: std({color: '#18231d', roughness: 0.6}),
    chip: std({color: '#2a2c30', metalness: 0.6, roughness: 0.42}),
    chipTop: std({color: '#c8cbd0', metalness: 0.9, roughness: 0.32}),
    batt: std({color: '#1c1d20', roughness: 0.55}),
    label: std({color: '#ffffff', map: texBatt, roughness: 0.6}),
    copper: std({color: '#c9783a', metalness: 1, roughness: 0.32}),
    magnet: std({color: '#3b3d41', metalness: 0.7, roughness: 0.5}),
    vc: std({color: '#b5b8bc', metalness: 0.9, roughness: 0.34}),
    lens: phys({color: '#0b1630', metalness: 0.6, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4}),
    blade: std({color: '#1d1e21', metalness: 0.65, roughness: 0.45, side: THREE.DoubleSide}),
    taptic: std({color: '#9b9ea3', metalness: 0.85, roughness: 0.4}),
    plastic: std({color: '#1f2123', roughness: 0.7}),
    dark: std({color: '#0e0f11', roughness: 0.6}),
    flash: std({color: '#fff4dc', emissive: new THREE.Color('#ffe9c4'), emissiveIntensity: 0.35, roughness: 0.3}),
  };

  const parts = {};
  for (const p of PARTS) {
    const g = new THREE.Group();
    root.add(g);
    parts[p.k] = g;
  }
  const add = (parent, geo, mat, p = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(p.x || 0, p.y || 0, p.z || 0);
    if (p.rx) m.rotation.x = p.rx;
    if (p.ry) m.rotation.y = p.ry;
    if (p.rz) m.rotation.z = p.rz;
    m.castShadow = p.cast !== false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // ------------------------------------------------------------ frame: the unibody ring, its lips, the buttons, the port
  const frame = new THREE.Group();
  root.add(frame);
  {
    const s = rrect(D.w, D.h, D.r);
    s.holes.push(rrect(innerW, innerH, D.r - wall));
    const g = new THREE.ExtrudeGeometry(s, {depth: D.t - 0.5, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 3, curveSegments: 24});
    g.translate(0, 0, -(D.t - 0.5) / 2);
    add(frame, g, M.alu);
    // front and back lips that carry the glass
    for (const z of [T - 0.7, -(T - 0.7)]) {
      const lip = rrect(innerW, innerH, D.r - wall);
      lip.holes.push(rrect(innerW - 3.2, innerH - 3.2, D.r - wall - 1.6));
      const lg = new THREE.ExtrudeGeometry(lip, {depth: 0.35, bevelEnabled: false, curveSegments: 24});
      lg.translate(0, 0, -0.175);
      add(frame, lg, M.aluDark, {z});
    }
    // ribs across the cavity
    for (const y of [-46, 33.5]) add(frame, slab(innerW, 1.2, 0.3, 0.5), M.aluDark, {y, z: 0});
    // left: action, volume up, volume down; right: power, camera control
    const btn = (sign, y, h, out, depth) =>
      add(frame, new THREE.BoxGeometry(out, h, depth), M.alu, {x: sign * (D.w / 2 + out / 2 - 0.05), y, z: 0.3});
    btn(-1, 50, 9, 0.7, 2.8);
    btn(-1, 32, 15, 0.7, 2.8);
    btn(-1, 13, 15, 0.7, 2.8);
    btn(1, 26, 27, 0.7, 2.8);
    btn(1, -14, 13, 0.3, 7.5);
    // USB-C and the speaker drills on the bottom edge
    add(frame, slab(8.6, 2.7, 1.3, 2.4), M.dark, {y: -D.h / 2 + 0.2, z: 0});
    for (let i = 0; i < 6; i++) {
      add(frame, new THREE.CylinderGeometry(0.7, 0.7, 2.4, 12), M.dark, {x: 12 + i * 3.2, y: -D.h / 2 + 0.2, z: 0});
      add(frame, new THREE.CylinderGeometry(0.7, 0.7, 2.4, 12), M.dark, {x: -12 - i * 3.2, y: -D.h / 2 + 0.2, z: 0});
    }
    // the vapour chamber: a stainless outline behind the board (the chips show through its window)
    const vc = rrect(36, 39, 3);
    vc.holes.push(rrect(30, 33, 2));
    const vg = new THREE.ExtrudeGeometry(vc, {depth: 0.35, bevelEnabled: false, curveSegments: 12});
    vg.translate(0, 0, -0.175);
    add(frame, vg, M.vc, {x: 16, y: 52.5, z: 0});
  }

  // ------------------------------------------------------------ back glass with the camera plateau and the logo
  {
    const g = parts.back;
    g.position.z = ZC.back;
    add(g, slab(D.w - 0.5, D.h - 0.5, D.r - 0.25, 0.5, 0.15), M.back);
    add(g, slab(CAM.w + 2, CAM.h + 2, 5, 1.7, 0.2), M.back, {x: CAM.x, y: CAM.y, z: -1.1});
    add(g, new THREE.CircleGeometry(7, 40), M.alu, {y: 10, z: -0.27, ry: Math.PI, cast: false});
  }

  // ------------------------------------------------------------ MagSafe: the copper pancake and the magnet ring
  {
    const g = parts.mag;
    g.position.z = ZC.mag;
    const coil = new THREE.ExtrudeGeometry(ringShape(27, 20), {depth: 0.45, bevelEnabled: false, curveSegments: 72});
    coil.translate(0, 0, -0.225);
    add(g, coil, M.copper, {y: -4});
    // the winding: dark hairlines across the pancake
    for (let i = 0; i < 4; i++) {
      const w = new THREE.ExtrudeGeometry(ringShape(21.5 + i * 1.6, 21.3 + i * 1.6), {depth: 0.47, bevelEnabled: false, curveSegments: 72});
      w.translate(0, 0, -0.235);
      add(g, w, M.dark, {y: -4, cast: false});
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      add(g, new THREE.BoxGeometry(6.2, 2.4, 0.45), M.magnet, {x: Math.cos(a) * 30.4, y: -4 + Math.sin(a) * 30.4, rz: a + Math.PI / 2});
    }
    add(g, new THREE.BoxGeometry(9, 2.4, 0.45), M.magnet, {y: -4 - 33.2});
  }

  // ------------------------------------------------------------ battery
  {
    const g = parts.battery;
    g.position.z = ZC.battery;
    add(g, slab(62, 80, 6, 4.1, 0.2), M.batt, {y: -8});
    add(g, new THREE.PlaneGeometry(40, 52), M.label, {y: -8, z: -2.07, ry: Math.PI, cast: false});
    add(g, new THREE.PlaneGeometry(40, 52), M.label, {y: -8, z: 2.07, cast: false});
    // the flex that carries the cell's connector up to the board
    add(g, new THREE.BoxGeometry(12, 9, 0.3), M.dark, {x: 12, y: 36.5, z: 1.6, cast: false});
  }

  // ------------------------------------------------------------ camera module: three lenses, the iris, LiDAR, flash
  const irisUniforms = {uD: {value: D.lens.R}};
  {
    const g = parts.camera;
    g.position.z = ZC.camera;
    const body = new THREE.Group();
    body.position.set(CAM.x, CAM.y, 0);
    g.add(body);
    add(body, slab(CAM.w, CAM.h, 4, 5.6, 0.3), M.aluDark);
    const lens = (x, y, glass) => {
      const b = new THREE.ExtrudeGeometry(ringShape(5.0, 4.2), {depth: 2.6, bevelEnabled: false, curveSegments: 48});
      b.translate(0, 0, -2.6);
      add(body, b, M.alu, {x, y, z: -2.7});
      if (glass) add(body, new THREE.CircleGeometry(4.2, 48), M.lens, {x, y, z: -2.95, ry: Math.PI});
    };
    lens(7.5, 9, true);
    lens(7.5, -4, true);
    // the main lens: the 24 mm with the variable aperture. Six straight-edged blades, each a chord at distance d.
    const main = new THREE.Group();
    main.position.set(-7.5, 3, -3.0);
    body.add(main);
    const b = new THREE.ExtrudeGeometry(ringShape(5.0, 4.2), {depth: 2.6, bevelEnabled: false, curveSegments: 48});
    b.translate(0, 0, -2.6);
    add(main, b, M.alu, {z: -0.0});
    // the iris as a shader on the lens face: six flat edges, each at distance uD from the axis, bound the opening.
    // Outside them the blades, shaded by sector with a lighter seam where each blade tucks under the next.
    const irisMat = new THREE.ShaderMaterial({
      uniforms: {uD: irisUniforms.uD},
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uD; varying vec2 vP;
        void main(){
          float m = -1e3;
          for (int i = 0; i < 6; i++) { float a = 1.0471976 * float(i); m = max(m, dot(vP, vec2(cos(a), sin(a)))); }
          float r = length(vP) / 4.2;
          float ang = atan(vP.y, vP.x);
          float a6 = (ang + 3.14159265) / 1.0471976;
          float f = fract(a6);
          float seam = smoothstep(0.012, 0.05, min(f, 1.0 - f));
          float sector = mod(floor(a6), 2.0);
          vec3 blade = vec3(0.11, 0.115, 0.13) * (0.8 + 0.25 * sector) * (0.7 + 0.6 * r);
          blade += vec3(0.10, 0.105, 0.12) * (1.0 - seam);
          vec2 h = vP - vec2(-1.3, 1.5);
          vec3 glass = mix(vec3(0.015, 0.02, 0.04), vec3(0.07, 0.1, 0.17), r * r) + vec3(0.3, 0.34, 0.42) * exp(-dot(h, h) / 1.1);
          gl_FragColor = vec4(mix(blade, glass, step(m, uD)), 1.0);
        }`,
    });
    add(main, new THREE.CircleGeometry(4.2, 64), irisMat, {z: -2.45, ry: Math.PI, cast: false});
    // LiDAR and the flash
    add(body, new THREE.CircleGeometry(3.0, 36), M.dark, {x: -7.5, y: -9, z: -2.82, ry: Math.PI, cast: false});
    add(body, new THREE.CircleGeometry(1.5, 24), M.flash, {x: -12, y: 12.5, z: -2.82, ry: Math.PI, cast: false});
  }

  // ------------------------------------------------------------ haptics: the Taptic engine and the speaker
  {
    const g = parts.haptic;
    g.position.z = ZC.haptic;
    add(g, slab(20, 11, 2, 3.2, 0.2), M.taptic, {x: -21, y: -61});
    add(g, slab(22, 9, 1.5, 3.2, 0.2), M.plastic, {x: 17, y: -61});
    for (let i = 0; i < 7; i++) add(g, new THREE.BoxGeometry(1.2, 6, 0.3), M.dark, {x: 9 + i * 2.6, y: -61, z: -1.6, cast: false});
  }

  // ------------------------------------------------------------ the logic board: two PCB layers with the NAND in between
  let upperBoard = null;
  {
    const g = parts.board;
    g.position.z = ZC.board;
    const shape = (w, h, r) => slab(w, h, r, 0.35);
    const lower = new THREE.Group();
    g.add(lower);
    add(lower, shape(38, 39, 3), M.pcb, {x: 15, y: 52.5, z: -0.5});
    add(lower, shape(12, 22, 2), M.pcb, {x: 28, y: 21, z: -0.5});
    upperBoard = new THREE.Group();
    g.add(upperBoard);
    add(upperBoard, shape(38, 39, 3), M.pcb, {x: 15, y: 52.5, z: 0.5});
    add(upperBoard, shape(12, 22, 2), M.pcb, {x: 28, y: 21, z: 0.5});
    // components on the upper layer's face toward the display; they ride up with it when the board splits
    const chip = (x, y, w, h, top) => {
      add(upperBoard, new THREE.BoxGeometry(w, h, 0.6), M.chip, {x, y, z: 1.0});
      if (top) add(upperBoard, new THREE.BoxGeometry(w - 1, h - 1, 0.1), M.chipTop, {x, y, z: 1.35, cast: false});
    };
    chip(3, 52, 10, 10, true); // A20 Pro
    chip(16, 62, 6, 6, false); // C2
    chip(16, 48, 5, 5, false); // N1
    chip(26, 64, 3, 3, false);
    chip(27, 55, 3, 3, false);
    chip(26, 45, 3, 3, false);
    // the NAND sits in the sandwich
    add(g, new THREE.BoxGeometry(7, 5, 0.45), M.chipTop, {x: 5, y: 40, z: 0});
    add(g, new THREE.BoxGeometry(7, 5, 0.45), M.chipTop, {x: 14, y: 40, z: 0});
  }

  // ------------------------------------------------------------ the display assembly: glass, OLED, the sensor bar
  {
    const g = parts.display;
    g.position.z = ZC.display;
    add(g, slab(D.w - 0.6, D.h - 0.6, D.r - 0.3, 0.55, 0.15), M.glass, {z: 0.3, cast: false});
    add(g, slab(D.w - 1.4, D.h - 1.4, D.r - 0.7, 0.65), M.oled, {z: -0.3});
    const sw = D.w - 5;
    const sh = D.h - 5;
    add(g, remap(new THREE.ShapeGeometry(rrect(sw, sh, D.r - 2.5), 24), sw, sh), M.screen, {z: 0.04, cast: false});
    add(g, slab(12.6, 3.8, 1.9, 0.12), M.pill, {y: D.h / 2 - 7.6, z: 0.1, cast: false});
    add(g, slab(26, 5, 1.5, 0.6), M.dark, {y: 68, z: -1.0});
    add(g, new THREE.CircleGeometry(1.6, 24), M.lens, {x: -6, y: 68, z: -1.32, ry: Math.PI, cast: false});
  }

  // ------------------------------------------------------------ x-ray: what turns clear, and to what opacity
  const xr = [
    [M.back, 0.1],
    [M.glass, 0.06],
    [M.screen, 0.22],
    [M.oled, 0.22],
    [M.pill, 0.1],
  ];
  const baseOpacity = xr.map(([m]) => m.opacity);

  // pose from poseAt(s); st: {xray 0..1, hideBack 0..1 (the camera view looks through the back glass)}
  const update = (pose, st = {}) => {
    for (const p of PARTS) parts[p.k].position.z = ZC[p.k] + pose.z[p.k];
    const x = st.xray || 0;
    xr.forEach(([m, o], i) => {
      let op = baseOpacity[i] + (o - baseOpacity[i]) * x;
      if (m === M.back) op *= 1 - 0.94 * (st.hideBack || 0);
      // the shader is baked with OPAQUE while transparent is false (alpha forced to 1): recompile on each flip
      const tr = op < 0.999;
      if (tr !== m.transparent) {
        m.transparent = tr;
        m.needsUpdate = true;
      }
      m.opacity = op;
      m.depthWrite = op > 0.6;
    });
    upperBoard.position.z = 4.2 * pose.split;
    irisUniforms.uD.value = pose.iris.d;
  };

  // points the labels and the camera views aim at, in root space, for the current pose
  const anchors = (pose) => ({
    display: [0, 40, ZC.display + pose.z.display + 0.2],
    board: [15, 52, ZC.board + pose.z.board + 0.6],
    nand: [9, 40, ZC.board + pose.z.board],
    camera: [CAM.x, CAM.y, ZC.camera + pose.z.camera - 2.8],
    iris: [CAM.x - 7.5, CAM.y + 3, ZC.camera + pose.z.camera - 3.4],
    battery: [0, -8, ZC.battery + pose.z.battery - 2.1],
    mag: [0, -4, ZC.mag + pose.z.mag - 0.3],
    haptic: [-21, -61, ZC.haptic + pose.z.haptic - 1.6],
    speaker: [17, -61, ZC.haptic + pose.z.haptic - 1.6],
    back: [0, -30, ZC.back + pose.z.back - 0.3],
    frame: [D.w / 2, 20, 0],
  });

  return {root, parts, frame, irisUniforms, anchors, update, mats: M};
}
