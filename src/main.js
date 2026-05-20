import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ---------- Scene ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb6dcff);
scene.fog = new THREE.Fog(0xb6dcff, 14, 40);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  100,
);
camera.position.set(6.5, 3.8, 8.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 1.5, 0);
controls.minDistance = 4;
controls.maxDistance = 22;
controls.maxPolarAngle = Math.PI * 0.49;

// ---------- Lights ----------
scene.add(new THREE.AmbientLight(0xffffff, 0.55));

const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.4);
keyLight.position.set(6, 9, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -8;
keyLight.shadow.camera.right = 8;
keyLight.shadow.camera.top = 8;
keyLight.shadow.camera.bottom = -8;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 30;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xb0d4ff, 0.45);
fillLight.position.set(-5, 4, -3);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffffff, 0.3);
rimLight.position.set(0, 5, -8);
scene.add(rimLight);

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
        node.receiveShadow = true;
        node.castShadow = false;
      } else {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    // 為四肢建立 pivot Group (旋轉中心 = 關節)
    for (const [name, jointPos] of Object.entries(JOINTS)) {
      const mesh = bugdroidRoot.getObjectByName(name);
      if (!mesh) {
        console.warn(`找不到 mesh: ${name}`);
        continue;
      }
      pivots[name] = makePivot(mesh, jointPos);
    }

    document.getElementById('loading')?.classList.add('hidden');
    console.log('Bugdroid loaded:', bugdroidRoot);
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
    if (el) el.textContent = '載入失敗,請檢查 console';
  },
);

/**
 * 把指定 mesh 重新掛到一個位於 jointPos 的 Group 之下,
 * 並保留 mesh 在世界中的視覺位置不變。回傳該 pivot Group。
 */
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

// ---------- Walking animation ----------
const clock = new THREE.Clock();
const PARAMS = {
  cadence: 4.6,      // 步頻 (rad/s)
  legSwing: 0.65,    // 腿擺動幅度 (rad)
  armSwing: 0.55,    // 手臂擺動幅度 (rad)
  bobAmount: 0.07,   // 上下浮動 (m)
  swayAmount: 0.04,  // 左右搖擺 (rad)
};

function animate() {
  requestAnimationFrame(animate);
  controls.update();

  const t = clock.elapsedTime;

  if (bugdroidRoot) {
    const phase = t * PARAMS.cadence;
    const s = Math.sin(phase);

    if (pivots.LegLeft)  pivots.LegLeft.rotation.x  =  s * PARAMS.legSwing;
    if (pivots.LegRight) pivots.LegRight.rotation.x = -s * PARAMS.legSwing;
    if (pivots.ArmLeft)  pivots.ArmLeft.rotation.x  = -s * PARAMS.armSwing;
    if (pivots.ArmRight) pivots.ArmRight.rotation.x =  s * PARAMS.armSwing;

    // 每跨一步,身體微微下沉 → 用 |cos|
    bugdroidRoot.position.y = Math.abs(Math.cos(phase)) * PARAMS.bobAmount;
    // 身體跟著腳左右搖
    bugdroidRoot.rotation.z = s * PARAMS.swayAmount;
  }

  // 視角時鐘
  clock.getDelta();
  renderer.render(scene, camera);
}
animate();

// ---------- Resize ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
