// The studio: a pale grey sweep with a faint 10 mm grid that fades out, a soft VSM shadow, GTAO kept off the ground,
// and an aluminium-friendly environment. frame(state, cam) poses the phone and draws one frame.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {buildPhone} from './phone.js';

const V3 = THREE.Vector3;
export const COL = {bg: '#f3f3f1', ground: '#e9e9e6', line: '#d3d3cf', shadow: '#2b3138'};

const GROUND_VERT = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GROUND_FRAG = /* glsl */ `uniform vec3 uG; uniform vec3 uL; uniform vec3 uBg; varying vec3 vW;
  float grid(vec2 p, float step_){ vec2 q = abs(fract(p / step_) - 0.5); float e = min(q.x, q.y) * step_; return 1.0 - smoothstep(0.0, 0.12, e); }
  void main(){
    float d = length(vW.xz);
    float n = fract(sin(dot(floor(vW.xz * 2.0), vec2(12.9898, 78.233))) * 43758.5453);
    vec3 col = uG * (0.992 + 0.016 * n);
    float g = max(grid(vW.xz, 50.0) * 0.55, grid(vW.xz, 10.0) * 0.22) * (1.0 - smoothstep(90.0, 240.0, d));
    col = mix(col, uL, g);
    gl_FragColor = vec4(mix(col, uBg, smoothstep(150.0, 520.0, d)), 1.0);
  }`;

export function createPhoneStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COL.bg);
  scene.fog = new THREE.Fog(COL.bg, 900, 1800);
  const camera = new THREE.PerspectiveCamera(24, 16 / 9, 5, 4000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 8}));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.72;
  gtao.updateGtaoMaterial({radius: 1.6, distanceExponent: 1.2, thickness: 2.0, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false});
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16});
  class Toggle extends Pass {
    constructor(fn) {
      super();
      this.needsSwap = false;
      this.fn = fn;
    }
    render() {
      this.fn();
    }
  }

  {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#dfe1e3');
    const box = (w, h, pos, k) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(1, 0.99, 0.97).multiplyScalar(k), side: THREE.DoubleSide}));
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(14, 14, new V3(0, 16, 3), 2.6);
    box(4, 16, new V3(-14, 5, 7), 3.2);
    box(4, 16, new V3(14, 5, -5), 2.2);
    box(20, 3, new V3(0, 3, 16), 1.6);
    box(20, 3, new V3(0, 3, -16), 1.4);
    const g = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial({color: '#cfd1d3', side: THREE.DoubleSide}));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -4;
    env.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.02).texture;
    scene.environmentIntensity = 0.9;
    pm.dispose();
  }

  const SUN_DIR = new V3(-0.42, 0.86, 0.3).normalize();
  const sun = new THREE.DirectionalLight('#fff8ef', 2.1);
  sun.castShadow = true;
  const EXT = 150;
  Object.assign(sun.shadow.camera, {left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 1, far: 900});
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = 14;
  sun.shadow.blurSamples = 24;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9cbcd', 0.7));
  // a fill from behind, so the back glass and the camera module are not lit only by the environment
  const fill = new THREE.DirectionalLight('#f4f6ff', 1.1);
  fill.position.set(40, 90, -300);
  scene.add(fill, fill.target);

  const groundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: {uG: {value: new THREE.Color(COL.ground)}, uL: {value: new THREE.Color(COL.line)}, uBg: {value: new THREE.Color(COL.bg)}},
    toneMapped: false,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -75.2;
  scene.add(ground);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 2400),
    new THREE.ShadowMaterial({color: COL.shadow, opacity: 0.26, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8}),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -75.1;
  shade.receiveShadow = true;
  scene.add(shade);

  const phone = buildPhone();
  scene.add(phone.root);

  const groundVis = (v) => () => {
    ground.visible = v;
    shade.visible = v;
  };
  composer.addPass(new Toggle(groundVis(false)));
  composer.addPass(gtao);
  composer.addPass(new Toggle(groundVis(true)));
  composer.addPass(new OutputPass());

  const size = {w: 1600, h: 900};
  // the viewport between the header and the bottom panel; the camera's centre is shifted into it
  const CENTRE_Y = 431;
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const tmp = new V3();
  const right = new V3().crossVectors(new V3(0, 1, 0), SUN_DIR).normalize();
  const upL = new V3().crossVectors(SUN_DIR, right);
  let texel = (2 * EXT) / sun.shadow.mapSize.x;

  // st: {pose, xray}; cam: {tx, ty, tz, az, el (radians), d} in millimetres
  const frame = (st, cam) => {
    phone.update(st.pose, st);
    const az = cam.az;
    const el = cam.el;
    camera.position.set(cam.tx + cam.d * Math.cos(el) * Math.sin(az), cam.ty + cam.d * Math.sin(el), cam.tz + cam.d * Math.cos(el) * Math.cos(az));
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.setViewOffset(size.w, size.h, 0, size.h / 2 - CENTRE_Y, size.w, size.h);
    camera.updateMatrixWorld();
    // snap the shadow map to its own texels so the shadow does not crawl as the camera moves
    tmp.set(cam.tx, -37, cam.tz);
    const rr = Math.round(tmp.dot(right) / texel) * texel;
    const uu = Math.round(tmp.dot(upL) / texel) * texel;
    sun.target.position.copy(right).multiplyScalar(rr).addScaledVector(upL, uu).addScaledVector(SUN_DIR, tmp.dot(SUN_DIR));
    sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 500);
    sun.target.updateMatrixWorld();
    composer.render();
  };
  const pv = new V3();
  const project = (x, y, z) => {
    pv.set(x, y, z).project(camera);
    if (pv.z > 1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };
  const setQuality = ({samples, ao, shadow}) => {
    if (samples !== undefined)
      for (const t of [composer.renderTarget1, composer.renderTarget2]) {
        t.samples = samples;
        t.dispose();
      }
    if (ao !== undefined) gtao.enabled = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      texel = (2 * EXT) / shadow;
    }
  };
  return {renderer, scene, camera, phone, composer, gtao, sun, resize, frame, project, size, setQuality};
}
