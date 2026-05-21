import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ---------- Scene ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb6dcff);
scene.fog = new THREE.Fog(0xb6dcff, 22, 70);

const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  0.1,
  200,
);
const CAMERA_Y = 1.7;
const CAMERA_Z = 11.5;
camera.position.set(0, CAMERA_Y, CAMERA_Z);
camera.lookAt(0, CAMERA_Y, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

// ---------- Lights ----------
scene.add(new THREE.AmbientLight(0xffffff, 0.55));

const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.4);
keyLight.position.set(6, 9, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 30;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);
scene.add(keyLight.target);

const fillLight = new THREE.DirectionalLight(0xb0d4ff, 0.45);
fillLight.position.set(-5, 4, -3);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.3);
rimLight.position.set(0, 5, -8);
scene.add(rimLight);

// ---------- Ground (long strip) ----------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(2000, 60),
  new THREE.MeshStandardMaterial({ color: 0xcde0a4, roughness: 0.95 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, 0, 0);
ground.receiveShadow = true;
scene.add(ground);

// ---------- Scenery (props + parallax hills) ----------
const props = []; // [{ mesh, baseX }]
const PROP_SPAN = 600;
const PROP_STEP = 6;

function makeBush(x, z) {
  const g = new THREE.SphereGeometry(0.45, 16, 12);
  const m = new THREE.MeshStandardMaterial({ color: 0x6fae5b, roughness: 0.95 });
  const b = new THREE.Mesh(g, m);
  b.position.set(x, 0.32, z);
  b.scale.set(1 + Math.random() * 0.4, 0.7 + Math.random() * 0.4, 1 + Math.random() * 0.4);
  b.castShadow = true;
  b.receiveShadow = true;
  scene.add(b);
  return b;
}

function makeFlower(x, z) {
  const g = new THREE.SphereGeometry(0.09, 8, 6);
  const colors = [0xff8fa3, 0xffd166, 0xf07cf0, 0xfff3a0];
  const m = new THREE.MeshStandardMaterial({
    color: colors[Math.floor(Math.random() * colors.length)],
    roughness: 0.7,
  });
  const f = new THREE.Mesh(g, m);
  f.position.set(x, 0.16, z);
  f.scale.set(1.2, 1.6, 1.2);
  scene.add(f);
  return f;
}

for (let x = -PROP_SPAN; x <= PROP_SPAN; x += PROP_STEP) {
  // bushes flanking the path (front and back rows)
  if (Math.random() < 0.7) {
    props.push({ mesh: makeBush(x + (Math.random() - 0.5) * 2, -2.2 - Math.random() * 1.0), baseX: x, parallax: 1 });
  }
  if (Math.random() < 0.5) {
    props.push({ mesh: makeBush(x + (Math.random() - 0.5) * 2, 1.6 + Math.random() * 0.6), baseX: x, parallax: 1 });
  }
  if (Math.random() < 0.6) {
    props.push({ mesh: makeFlower(x + (Math.random() - 0.5) * 4, 0.4 + Math.random() * 0.6), baseX: x, parallax: 1 });
  }
}

// Distant hills (parallax: slower scroll)
const hillsGroup = new THREE.Group();
scene.add(hillsGroup);
const HILL_SPAN = 600;
for (let x = -HILL_SPAN; x <= HILL_SPAN; x += 9) {
  const r = 2 + Math.random() * 2.4;
  const g = new THREE.SphereGeometry(r, 20, 12);
  const m = new THREE.MeshStandardMaterial({ color: 0x9ec7a1, roughness: 1.0 });
  const h = new THREE.Mesh(g, m);
  h.scale.set(1.5 + Math.random() * 0.7, 0.5 + Math.random() * 0.3, 1);
  h.position.set(x + (Math.random() - 0.5) * 4, 0, -16 - Math.random() * 6);
  hillsGroup.add(h);
}

// Clouds (parallax: even slower)
const cloudsGroup = new THREE.Group();
scene.add(cloudsGroup);
for (let x = -HILL_SPAN; x <= HILL_SPAN; x += 14) {
  const g = new THREE.SphereGeometry(1.2 + Math.random() * 0.6, 14, 10);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, emissive: 0xffffff, emissiveIntensity: 0.08 });
  const c = new THREE.Mesh(g, m);
  c.scale.set(1.6 + Math.random(), 0.6, 1);
  c.position.set(x, 7 + Math.random() * 2.5, -22 - Math.random() * 6);
  cloudsGroup.add(c);
}

// ---------- Load bugdroid ----------
const loader = new GLTFLoader();

// 各部位的關節（旋轉中心）座標 - 已從 Blender Z-up 換算成 three.js Y-up
const JOINTS = {
  LegLeft:  new THREE.Vector3(-0.42, 0.725, 0),
  LegRight: new THREE.Vector3( 0.42, 0.725, 0),
  ArmLeft:  new THREE.Vector3(-1.30, 2.05,  0),
  ArmRight: new THREE.Vector3( 1.30, 2.05,  0),
};

let bugdroidRoot = null;
const pivots = {};

loader.load(
  `${import.meta.env.BASE_URL}models/bugdroid.glb`,
  (gltf) => {
    bugdroidRoot = gltf.scene;
    scene.add(bugdroidRoot);

    bugdroidRoot.traverse((node) => {
      if (!node.isMesh) return;
      if (node.name === 'Ground') {
        // 隱藏 GLB 內建的小地面，我們用自己的長地面
        node.visible = false;
      } else {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    for (const [name, jointPos] of Object.entries(JOINTS)) {
      const mesh = bugdroidRoot.getObjectByName(name);
      if (!mesh) {
        console.warn(`找不到 mesh: ${name}`);
        continue;
      }
      pivots[name] = makePivot(mesh, jointPos);
    }

    // 預設先讓他面向 +X（畫面右）；之後 animate loop 會接管旋轉
    bugdroidRoot.rotation.y = displayedFacingRotation;

    document.getElementById('loading')?.classList.add('hidden');
  },
  (xhr) => {
    if (xhr.lengthComputable) {
      const pct = Math.round((xhr.loaded / xhr.total) * 100);
      const el = document.getElementById('loading');
      if (el) el.textContent = `載入 Bugdroid 中… ${pct}%`;
    }
  },
  (err) => {
    console.error('GLB 載入失敗:', err);
    const el = document.getElementById('loading');
    if (el) el.textContent = '載入失敗，請檢查 console';
  },
);

function makePivot(mesh, jointPos) {
  const parent = mesh.parent;
  const meshWorldPos = new THREE.Vector3();
  mesh.getWorldPosition(meshWorldPos);

  const pivot = new THREE.Group();
  pivot.name = `${mesh.name}_pivot`;
  pivot.position.copy(jointPos);
  parent.add(pivot);

  parent.remove(mesh);
  pivot.add(mesh);
  mesh.position.copy(meshWorldPos.sub(jointPos));

  return pivot;
}

// ---------- State ----------
const state = {
  x: 0,
  facing: 0,            // 0 = forward (initial), 1 = right, -1 = left
  walkInput: 0,         // -1, 0, +1 — combined desired direction
  walkPhase: 0,
  gyroEnabled: false,
  gyroInput: 0,
  pointerInput: 0,
  keyInput: 0,
};

const SPEED = 2.6;
const TURN_SPEED = 11;       // rad/s — visual turn rate when facing flips (180° in ~0.29s)
const GYRO_DEADZONE = 6;     // degrees
const GYRO_MAX = 22;         // degrees beyond which input saturates

// Initial 0 = forward (CW 90° from the +π/2 "facing right" pose).
// Walking flips state.facing to ±1 → target rotation ±π/2.
let displayedFacingRotation = 0;
const PARAMS = {
  cadence: 4.6,
  legSwing: 0.65,
  armSwing: 0.55,
  bobAmount: 0.07,
  swayAmount: 0.04,
};

function recomputeInput() {
  // Priority: gyro > pointer > keyboard. Any nonzero source wins, with gyro taking precedence.
  if (state.gyroEnabled && state.gyroInput !== 0) state.walkInput = state.gyroInput;
  else if (state.pointerInput !== 0) state.walkInput = state.pointerInput;
  else state.walkInput = state.keyInput;

  if (hintLeft && hintRight) {
    hintLeft.classList.toggle('active', state.walkInput === -1);
    hintRight.classList.toggle('active', state.walkInput === 1);
  }
}

// ---------- Input: pointer (mouse + touch) ----------
const hintLeft = document.getElementById('hint-left');
const hintRight = document.getElementById('hint-right');

let pointerDown = false;

function applyPointer(clientX) {
  const half = window.innerWidth / 2;
  state.pointerInput = clientX < half ? -1 : 1;
  recomputeInput();
}

function clearPointer() {
  pointerDown = false;
  state.pointerInput = 0;
  recomputeInput();
}

window.addEventListener('pointerdown', (e) => {
  // Ignore taps on UI controls
  if (e.target && e.target.closest && e.target.closest('#gyro-btn, #fs-btn')) return;
  pointerDown = true;
  applyPointer(e.clientX);
});
window.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  applyPointer(e.clientX);
});
window.addEventListener('pointerup', clearPointer);
window.addEventListener('pointercancel', clearPointer);
window.addEventListener('pointerleave', clearPointer);

// ---------- Input: keyboard ----------
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    state.keyInput = -1;
    recomputeInput();
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    state.keyInput = 1;
    recomputeInput();
  }
});
window.addEventListener('keyup', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'a', 'A', 'd', 'D'].includes(e.key)) {
    state.keyInput = 0;
    recomputeInput();
  }
});

// ---------- Input: gyroscope (mobile) ----------
function handleOrient(e) {
  // gamma is the side-to-side tilt in degrees (-90..90).
  // Treat portrait-only; for simplicity we don't compensate for landscape rotation
  // because the dominant tilt axis stays gamma on most devices.
  const g = e.gamma;
  if (g == null || Number.isNaN(g)) return;
  if (g < -GYRO_DEADZONE) state.gyroInput = -1;
  else if (g > GYRO_DEADZONE) state.gyroInput = 1;
  else state.gyroInput = 0;
  recomputeInput();
}

async function enableGyro() {
  try {
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== 'granted') return false;
    }
    window.addEventListener('deviceorientation', handleOrient);
    state.gyroEnabled = true;
    return true;
  } catch (err) {
    console.error('gyro enable failed:', err);
    return false;
  }
}

// ---------- Fullscreen toggle ----------
const fsBtn = document.getElementById('fs-btn');
if (fsBtn) {
  fsBtn.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn('fullscreen toggle failed:', err);
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fsBtn.textContent = document.fullscreenElement ? '⛶︎' : '⛶';
    fsBtn.setAttribute(
      'aria-label',
      document.fullscreenElement ? '離開全螢幕' : '進入全螢幕',
    );
  });
}

const gyroBtn = document.getElementById('gyro-btn');
const isTouch =
  'ontouchstart' in window ||
  (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
if (gyroBtn && isTouch) {
  gyroBtn.style.display = 'block';
  gyroBtn.addEventListener('click', async (ev) => {
    ev.stopPropagation();
    const ok = await enableGyro();
    if (ok) {
      gyroBtn.textContent = '陀螺儀已啟用';
      gyroBtn.style.background = '#7da32a';
      setTimeout(() => { gyroBtn.style.display = 'none'; }, 1200);
    } else {
      gyroBtn.textContent = '陀螺儀無法啟用';
      gyroBtn.style.background = '#aa6655';
    }
  });
}

// ---------- Animate ----------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (state.walkInput !== 0) {
    state.x += state.walkInput * SPEED * dt;
    state.facing = state.walkInput;
    state.walkPhase += dt * PARAMS.cadence;
  }

  if (bugdroidRoot) {
    bugdroidRoot.position.x = state.x;

    // Smooth turn-around: lerp rotation.y toward the target facing at fixed angular speed.
    // facing=0 idles at 0 (initial forward pose); facing=±1 targets ±π/2. Linear lerp on the
    // value naturally takes the through-0 path when switching sides, so the bugdroid turns
    // by briefly passing the forward pose rather than rotating through his back.
    const targetRot =
      state.facing === 1 ? Math.PI / 2 :
      state.facing === -1 ? -Math.PI / 2 :
      0;
    const diff = targetRot - displayedFacingRotation;
    if (diff !== 0) {
      const step = Math.sign(diff) * Math.min(Math.abs(diff), TURN_SPEED * dt);
      displayedFacingRotation += step;
    }
    bugdroidRoot.rotation.y = displayedFacingRotation;

    const s = Math.sin(state.walkPhase);
    if (state.walkInput !== 0) {
      if (pivots.LegLeft)  pivots.LegLeft.rotation.x  =  s * PARAMS.legSwing;
      if (pivots.LegRight) pivots.LegRight.rotation.x = -s * PARAMS.legSwing;
      if (pivots.ArmLeft)  pivots.ArmLeft.rotation.x  = -s * PARAMS.armSwing;
      if (pivots.ArmRight) pivots.ArmRight.rotation.x =  s * PARAMS.armSwing;
      bugdroidRoot.position.y = Math.abs(Math.cos(state.walkPhase)) * PARAMS.bobAmount;
      bugdroidRoot.rotation.z = s * PARAMS.swayAmount;
    } else {
      // Idle: ease limbs back to neutral
      const decay = 1 - Math.min(dt * 8, 1);
      if (pivots.LegLeft)  pivots.LegLeft.rotation.x  *= decay;
      if (pivots.LegRight) pivots.LegRight.rotation.x *= decay;
      if (pivots.ArmLeft)  pivots.ArmLeft.rotation.x  *= decay;
      if (pivots.ArmRight) pivots.ArmRight.rotation.x *= decay;
      bugdroidRoot.position.y *= decay;
      bugdroidRoot.rotation.z *= decay;
    }
  }

  // Camera follows bugdroid in X only
  camera.position.x = state.x;
  camera.lookAt(state.x, CAMERA_Y, 0);

  // Key light follows so shadow always covers the character
  keyLight.position.x = state.x + 6;
  keyLight.target.position.set(state.x, 0, 0);
  keyLight.target.updateMatrixWorld();

  // Parallax: distant hills + clouds drift slower than the world
  hillsGroup.position.x = state.x * 0.55;
  cloudsGroup.position.x = state.x * 0.25;

  renderer.render(scene, camera);
}
animate();

// ---------- Resize ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
