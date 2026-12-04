import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Smoke } from './smoke.js';
import { stripeTexture, noiseTexture } from './textures.js';

const BG = new THREE.Color('#020305');
const COLD = new THREE.Color('#D1E6FF');
const RED = new THREE.Color('#D62929');

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const range = (p, a, b) => clamp01((p - a) / (b - a));

/* ------------------------------------------------------------------ */
/* Guion de cámara: cada clave define cámara, mirada y foco principal. */
/* El carro mira hacia +Z; los exostos están atrás (-Z).               */
/* ------------------------------------------------------------------ */
const KEYS = [
  { p: 0.0, cam: [4.6, 0.95, 6.4], look: [0.2, 0.62, 0.2], key: [-2.6, 6.5, 3.5], fov: 32 },
  { p: 0.12, cam: [3.9, 0.85, 5.4], look: [0.1, 0.6, 0.3], key: [-2.6, 6.5, 3.5], fov: 32 },
  { p: 0.26, cam: [7.0, 1.35, 0.6], look: [0, 0.62, 0], key: [1.5, 6.5, -3.5], fov: 30 },
  { p: 0.38, cam: [4.6, 1.75, -5.6], look: [0, 0.6, -0.3], key: [4.5, 6.5, 2.0], fov: 32 },
  { p: 0.48, cam: [-2.2, 1.05, -6.8], look: [0, 0.6, -0.6], key: [3.5, 6.5, -1.0], fov: 32 },
  { p: 0.58, cam: [-1.9, 0.5, -4.6], look: [-0.45, 0.38, -2.5], key: [2.5, 6.0, -4.0], fov: 30 },
  { p: 0.68, cam: [-1.6, 0.42, -4.3], look: [-0.4, 0.38, -2.5], key: [2.5, 6.0, -4.0], fov: 29 },
  { p: 0.76, cam: [-6.2, 0.75, -3.2], look: [0, 0.6, 0.8], key: [-1.0, 6.5, 2.5], fov: 34 },
  { p: 0.9, cam: [-6.0, 0.8, -1.0], look: [0.4, 0.6, 6.0], key: [-1.0, 6.5, 6.0], fov: 36 },
  { p: 1.0, cam: [-5.8, 0.85, 0.0], look: [0.4, 0.6, 7.0], key: [-1.0, 6.5, 8.0], fov: 36 },
];

// Desplazamiento lateral del encuadre para dejar espacio al texto (fracción del ancho)
const SHIFT = [[0, 0.2], [0.12, 0.2], [0.2, 0.13], [0.29, 0.13], [0.36, -0.13], [0.44, -0.13], [0.5, 0.12], [0.56, 0.12], [0.62, -0.08], [0.72, -0.08], [0.8, 0], [1, 0]];
function sampleShift(p) {
  for (let i = 0; i < SHIFT.length - 1; i++) {
    const [p0, v0] = SHIFT[i], [p1, v1] = SHIFT[i + 1];
    if (p <= p1) return v0 + (v1 - v0) * smooth(range(p, p0, p1));
  }
  return 0;
}

function sampleKeys(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = smooth(range(p, a.p, b.p));
  const lerp3 = (u, v) => u.map((x, k) => x + (v[k] - x) * t);
  return { cam: lerp3(a.cam, b.cam), look: lerp3(a.look, b.look), key: lerp3(a.key, b.key), fov: a.fov + (b.fov - a.fov) * t };
}

/* Mapa de entorno: negro con unas pocas tiras blancas finas (solo reflejos). */
function makeEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x000000);
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(6) });
  const softMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 0.85, 1).multiplyScalar(1.4) });
  const redMat = new THREE.MeshBasicMaterial({ color: RED.clone().multiplyScalar(2.5) });
  const add = (mat, w, h, d, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.y = ry; env.add(m);
  };
  // tiras cenitales largas
  add(stripMat, 0.12, 0.05, 16, -1.6, 6, 0);
  add(stripMat, 0.12, 0.05, 16, 1.6, 6, 0);
  add(softMat, 0.5, 0.05, 10, 0, 6.5, 0);
  // tiras laterales verticales
  add(stripMat, 0.08, 4, 0.08, 7, 2.5, 3);
  add(stripMat, 0.08, 4, 0.08, 7, 2.5, -3);
  add(softMat, 0.08, 2.5, 0.08, -7, 2, 1);
  add(stripMat, 12, 0.06, 0.06, 0, 1.4, 8);
  add(redMat, 8, 0.35, 0.1, 0, 0.6, -8);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.015);
  pmrem.dispose();
  return rt.texture;
}

/* Cono de luz falso, aditivo y cortado en franjas. */
function makeBeam({ length, radius, color, stripes = 0, opacity = 0.2 }) {
  const geo = new THREE.CylinderGeometry(0.02, radius, length, 48, 1, true);
  geo.translate(0, -length / 2, 0);
  geo.rotateX(-Math.PI / 2); // eje del cono a lo largo de -Z... luego lookAt
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: color.clone() },
      uOpacity: { value: opacity },
      uLen: { value: length },
      uStripes: { value: stripes },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying float vLen; varying vec3 vN; varying vec3 vView; varying vec3 vLocal;
      void main(){
        vLocal = position;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        vView = normalize(-mv.xyz);
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; uniform float uLen; uniform float uStripes; uniform float uTime;
      varying vec3 vN; varying vec3 vView; varying vec3 vLocal;
      void main(){
        float d = clamp(vLocal.z / uLen, 0.0, 1.0);          // 0 en la fuente, 1 al final
        float edge = pow(abs(dot(vN, vView)), 1.6);            // más denso hacia el centro
        float fall = pow(1.0 - d, 1.8);
        float a = edge * fall;
        if (uStripes > 0.0) {
          float s = smoothstep(0.15, 0.55, sin(vLocal.x * uStripes + uTime * 0.2) * 0.5 + 0.5);
          a *= mix(0.15, 1.0, s);
        }
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
        gl_FragColor = vec4(uColor * a * uOpacity + (n - 0.5) * 0.004, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}

const FinishShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.022 }, uVig: { value: 1.15 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uGrain; uniform float uVig; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c = (c - 0.5) * 1.08 + 0.5;                       // contraste
      vec2 q = vUv - 0.5;
      float v = 1.0 - smoothstep(0.25, 0.85, length(q * vec2(1.0, 0.85)) * uVig);
      c *= v;
      float g = h(vUv * 1000.0 + fract(uTime) * 100.0) - 0.5;
      c += g * uGrain;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

export async function createScene(canvas, { mobile = false, reduced = false, onProgress } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  // Calidad adaptable: 2 alta, 1 media, 0 baja. Baja sola si los FPS caen.
  // Resolución adaptable: solo cambia la escala de píxeles (no recompila nada).
  const DPR = mobile ? [0.85, 1, 1.25] : [0.9, 1, 1.25];
  let tier = DPR.length - 1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR[tier]));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = BG;
  scene.fog = new THREE.FogExp2(BG, mobile ? 0.05 : 0.045);
  scene.environment = makeEnvironment(renderer);
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);

  /* ---------- Luces ---------- */
  const key = new THREE.SpotLight(COLD, 520, 30, THREE.MathUtils.degToRad(19), 0.35, 1.6);
  key.map = stripeTexture();
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  renderer.shadowMap.autoUpdate = false; // solo se recalcula cuando algo se mueve
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 20;
  scene.add(key, key.target);

  const rim = new THREE.SpotLight(RED, 140, 18, THREE.MathUtils.degToRad(32), 0.8, 1.5);
  rim.position.set(-1.2, 0.45, -6.5);
  rim.target.position.set(0.4, 0.5, 0);
  scene.add(rim, rim.target);

  const fill = new THREE.HemisphereLight(0x223040, 0x000000, 0.06);
  scene.add(fill);

  const smokeLight = new THREE.PointLight(RED, 0, 4, 2);
  scene.add(smokeLight);

  /* ---------- Piso de asfalto mojado ---------- */
  const groundSize = 80;
  const noise = noiseTexture(512, 6);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.repeat.set(10, 10);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x07080a,
    roughness: 0.32,
    metalness: 0.2,
    roughnessMap: noise,
    envMapIntensity: 0.6,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- Haz visible del foco, cortado en franjas ---------- */
  const keyBeam = makeBeam({ length: 9, radius: 2.6, color: COLD, stripes: 9, opacity: mobile ? 0.05 : 0.065 });
  scene.add(keyBeam);

  /* ---------- Carro ---------- */
  const draco = new DRACOLoader().setDecoderPath('/draco/');
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.loadAsync('/models/sedan.glb', (e) => {
    if (onProgress && e.total) onProgress(e.loaded / e.total);
  });
  const car = gltf.scene.getObjectByName('Car') || gltf.scene;
  scene.add(gltf.scene);

  const mats = {};
  gltf.scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => { mats[m.name] = m; });
    }
  });
  if (mats.Paint) {
    mats.Paint.envMapIntensity = 1.4;
    if ('clearcoatRoughness' in mats.Paint) mats.Paint.clearcoatRoughness = Math.max(mats.Paint.clearcoatRoughness, 0.07);
  }
  if (mats.Chrome) mats.Chrome.envMapIntensity = 1.6;
  const head = mats.HeadlightEmissive;
  const tail = mats.TaillightEmissive;
  if (head) head.emissive = COLD.clone();
  if (tail) tail.emissive = new THREE.Color('#ff1a12');

  const wheels = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].map((n) => car.getObjectByName(n)).filter(Boolean);
  let wheelRadius = 0.36;
  if (wheels[0]) {
    const b = new THREE.Box3().setFromObject(wheels[0]);
    wheelRadius = (b.max.y - b.min.y) / 2 || wheelRadius;
  }
  const smokeNodes = ['ExhaustSmoke_L', 'ExhaustSmoke_R'].map((n) => car.getObjectByName(n)).filter(Boolean);

  // Haces de los faros
  const headNode = car.getObjectByName('Headlights');
  const beams = [];
  if (headNode) {
    const hb = new THREE.Box3().setFromObject(headNode);
    const y = (hb.min.y + hb.max.y) / 2;
    const z = hb.max.z - 0.05;
    [hb.min.x + 0.2, hb.max.x - 0.2].forEach((x) => {
      const b = makeBeam({ length: 11, radius: 1.6, color: COLD, opacity: 0.0 });
      b.position.set(x, y, z);
      b.lookAt(x * 1.6, y - 0.35, z + 10);
      car.add(b);
      beams.push(b);
    });
  }

  /* ---------- Humo y niebla ---------- */
  const smoke = new Smoke({ count: mobile ? 40 : 80, texture: noiseTexture(128, 3, true) });
  scene.add(smoke.mesh);
  const fogLayer = new Smoke({ count: mobile ? 6 : 12, texture: smoke.texture, ground: true });
  scene.add(fogLayer.mesh);

  /* ---------- Posproceso ---------- */
  // Antialias real (MSAA) en el render intermedio: bordes limpios sin subir la resolución
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), mobile ? 0.35 : 0.42, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(FinishShader);
  composer.addPass(finish);

  /* ---------- Estado animable ---------- */
  const fx = {
    intro: reduced ? 1 : 0, // encendido inicial
    head: reduced ? 1 : 0,
  };

  let progress = 0;
  let target = 0;
  let carZ = 0;
  let wheelAngle = 0;
  const tmp = new THREE.Vector3();
  const lookV = new THREE.Vector3();

  const size = { w: 1, h: 1 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    size.w = w; size.h = h;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function update(dt, time) {
    progress = target; // el suavizado lo hace Lenis; sin segundo retraso
    const p = progress;
    const k = sampleKeys(p);

    // Retrato: alejar la cámara para que quepa el carro
    const aspect = camera.aspect;
    const far = aspect < 1.25 ? 1 + (1.25 - aspect) * 1.65 * (1 - 0.45 * range(p, 0.5, 0.58) * (1 - range(p, 0.7, 0.76))) : 1;
    lookV.set(...k.look);
    tmp.set(...k.cam).sub(lookV).multiplyScalar(far).add(lookV);

    // Aceleración y salida de cuadro
    const go = range(p, 0.74, 0.92);
    const newZ = Math.pow(go, 2.2) * 30;
    const dz = newZ - carZ;
    carZ = newZ;
    car.position.z = carZ;
    const idleSpin = p > 0.55 && p < 0.74 ? dt * 0.0 : 0;
    wheelAngle += dz / wheelRadius + idleSpin;
    wheels.forEach((w) => { w.rotation.x = wheelAngle; });

    // Vibración leve de cámara al arrancar
    const shake = Math.sin(Math.PI * range(p, 0.74, 0.86)) * 0.025;
    tmp.x += Math.sin(time * 37) * shake;
    tmp.y += Math.cos(time * 41) * shake;

    camera.position.copy(tmp);
    camera.fov = k.fov;
    const { w, h } = size;
    if (aspect >= 1.25) camera.setViewOffset(w, h, -sampleShift(p) * w, 0, w, h);
    else camera.setViewOffset(w, h, -w * 0.1 * (1 - range(p, 0.1, 0.2)), h * 0.14 * (1 - range(p, 0.8, 0.9)), w, h);
    camera.updateProjectionMatrix();
    camera.lookAt(lookV);

    // Foco principal: se mueve por toma y sigue al carro
    key.position.set(k.key[0], k.key[1], k.key[2] + carZ * 0.4);
    key.target.position.set(0, 0.4, carZ * 0.6);
    key.intensity = 520 * fx.intro;
    keyBeam.position.copy(key.position);
    keyBeam.lookAt(key.target.position);
    keyBeam.material.uniforms.uOpacity.value = (mobile ? 0.05 : 0.065) * fx.intro;
    keyBeam.material.uniforms.uTime.value = time;

    // Luz roja de contra: sube en el acercamiento al exosto
    const exhaustZone = range(p, 0.48, 0.58) * (1 - range(p, 0.74, 0.82));
    rim.intensity = (22 + 120 * exhaustZone + 40 * range(p, 0.2, 0.4)) * fx.intro;
    rim.position.z = -6.5 + carZ;
    rim.target.position.z = carZ;

    // Faros y luces traseras
    if (head) head.emissiveIntensity = 6 * fx.head;
    if (tail) tail.emissiveIntensity = (0.6 + 4 * exhaustZone + 4 * go) * fx.intro;
    beams.forEach((b) => { b.material.uniforms.uOpacity.value = 0.12 * fx.head; });

    // Humo de los exostos
    const smokeAmt = 0.08 + 0.9 * exhaustZone + 1.6 * Math.sin(Math.PI * range(p, 0.74, 0.84));
    smokeNodes.forEach((n) => {
      n.getWorldPosition(tmp);
      smoke.emit(tmp, smokeAmt * fx.intro, dt, go);
    });
    if (smokeNodes[0]) {
      smokeNodes[0].getWorldPosition(smokeLight.position);
      smokeLight.position.y += 0.3;
      smokeLight.position.z -= 0.6;
      smokeLight.intensity = 3 * exhaustZone * fx.intro;
    }
    smoke.update(dt, camera, 0.12 + 0.4 * exhaustZone);
    fogLayer.updateGround(dt, time, camera, carZ);

    finish.uniforms.uTime.value = time;
  }

  // Encendido inicial: el carro emerge de la oscuridad
  function intro(gsap) {
    if (reduced) return;
    const tl = gsap.timeline({ delay: 0.2 });
    tl.to(fx, { intro: 1, duration: 2.6, ease: 'power2.inOut' });
    tl.to(fx, { head: 0.3, duration: 0.06, repeat: 3, yoyo: true }, 0.9);
    tl.to(fx, { head: 1, duration: 0.5, ease: 'power3.out' }, 1.2);
  }

  let shadowP = -1;

  function applyTier(t) {
    tier = t;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR[tier]));
    resize();
  }

  // Mide el tiempo por cuadro y baja la calidad si no se sostienen ~45 FPS
  let acc = 0, frames = 0, warm = 0, cooldown = 0;
  function watchFps(dt) {
    warm += dt;
    if (warm < 1.2) return; // ignorar los primeros cuadros (compilación de shaders)
    acc += dt; frames++;
    cooldown -= dt;
    if (frames >= 45) {
      const avg = acc / frames;
      if (avg > 1 / 48 && tier > 0 && cooldown <= 0) { applyTier(tier - 1); cooldown = 2; }
      else if (avg < 1 / 58 && tier < DPR.length - 1 && cooldown <= -6) { applyTier(tier + 1); cooldown = 2; }
      acc = 0; frames = 0;
    }
  }

  let running = false;
  let last = performance.now();
  const clock = { t: 0 };
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock.t += dt;
    update(dt, clock.t);
    if (Math.abs(progress - shadowP) > 1e-5 || fx.intro < 1) { renderer.shadowMap.needsUpdate = true; shadowP = progress; }
    composer.render(dt);
    watchFps(dt);
    requestAnimationFrame(frame);
  }

  if (new URLSearchParams(location.search).has('debug')) {
    window.__dbg = { renderer, scene, composer, bloom, finish, smoke, fogLayer, keyBeam, beams, key, ground, applyTier, update, camera,
      bench(n = 30) { const t0 = performance.now(); for (let i = 0; i < n; i++) { const gl = renderer.getContext(); update(0.016, clock.t += 0.016); renderer.shadowMap.needsUpdate = true; composer.render(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return (performance.now() - t0) / n; } };
  }

  return {
    setProgress(p) { target = p; },
    start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); },
    stop() { running = false; },
    // Compila todos los shaders antes del primer cuadro para evitar tirones
    async warmup() {
      update(0.016, 0);
      if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
      renderer.shadowMap.needsUpdate = true;
      composer.render(0.016);
    },
    renderOnce() { update(0.016, clock.t); renderer.shadowMap.needsUpdate = true; composer.render(0.016); },
    get tier() { return tier; },
    intro,
    resize,
  };
}
