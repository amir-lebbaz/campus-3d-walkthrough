import * as THREE from 'three';
import {
  DEFAULT_LANDMARKS,
  DEFAULT_ROADS,
  GRID_ANGLE,
  gridToWorld,
  worldToGrid,
} from './config.js';
import { buildCampus } from './campus.js';
import { StudentCharacter } from './character.js';
import { CampusAudio } from './audio.js';
import { CampusRadarMiniMap } from './minimap.js';

// =========================================================
// 1. SCENE, CAMERA & 60-FPS RENDERER
// =========================================================
const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe0f2fe);
scene.fog = new THREE.FogExp2(0xdbeafe, 0.0021);

const BASE_FOV = 52;
const SPRINT_FOV = 57;

const camera = new THREE.PerspectiveCamera(
  BASE_FOV,
  window.innerWidth / window.innerHeight,
  0.5,
  560
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

// =========================================================
// 2. SUNLIT CAMPUS LIGHTING
// =========================================================
const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x8d6e63, 0.88);
hemiLight.position.set(0, 80, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
sunLight.position.set(75, 115, 70);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 340;
const d = 140;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// =========================================================
// 3. CAMPUS, AUDIO, MINI-MAP & DEEP LINKS (?focus= / ?nextClass=)
// =========================================================
const {
  colliders,
  surfaceZones,
  updateEnvironment,
  updateGuidedPath,
  setNextClassBeacon,
} = buildCampus(scene, DEFAULT_LANDMARKS, DEFAULT_ROADS);

const audio = new CampusAudio();
const muteBtn = document.getElementById('mute-btn');
muteBtn.textContent = audio.isMuted() ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

const unlockAudioOnce = () => audio.unlock();
window.addEventListener('pointerdown', unlockAudioOnce, { once: true });
window.addEventListener('touchstart', unlockAudioOnce, { once: true });
window.addEventListener('keydown', unlockAudioOnce, { once: true });

const miniMap = new CampusRadarMiniMap(
  document.getElementById('minimap-canvas'),
  document.getElementById('minimap-wrap')
);

const params = new URLSearchParams(window.location.search);
const isLiveMode = params.get('live') === '1';
const focusParam = (params.get('focus') || '').trim().toLowerCase();
const nextClassParam = (params.get('nextClass') || '').trim().toLowerCase();
const nextTimeParam = (params.get('nextTime') || '').trim();

function findLandmark(query) {
  if (!query) return -1;
  return DEFAULT_LANDMARKS.findIndex(
    (l) =>
      l.id.toLowerCase() === query ||
      l.nameAr.toLowerCase().includes(query) ||
      l.nameEn.toLowerCase().includes(query)
  );
}

let startIndex = 0;
if (focusParam) {
  const idx = findLandmark(focusParam);
  if (idx !== -1) startIndex = idx;
}

const nextClassIndex = findLandmark(nextClassParam);
const nextClassLandmark = nextClassIndex !== -1 ? DEFAULT_LANDMARKS[nextClassIndex] : null;

const startLoc = DEFAULT_LANDMARKS[startIndex] || {
  u: 0,
  v: 84,
  teleportOffset: { du: 0, dv: 0 },
  yaw: GRID_ANGLE + Math.PI,
};
const startWorld = gridToWorld(
  startLoc.u + (startLoc.teleportOffset?.du || 0),
  startLoc.v + (startLoc.teleportOffset?.dv || 0)
);
const character = new StudentCharacter(scene, startWorld, startLoc.yaw);
character.onStep = (surface, isRunning) => audio.playFootstep(surface, isRunning);

// Guided Path & Next-Class Beacon
const teleportButtons = [];
const guideButtons = [];
let guidedTarget = null;
let guidedIsNextClass = false;

function activateGuide(lm, isNextClass = false) {
  guidedTarget = lm;
  guidedIsNextClass = isNextClass;
  miniMap.setTarget(lm);
  guideButtons.forEach((btn, idx) => {
    btn.classList.toggle('active', DEFAULT_LANDMARKS[idx].id === lm.id);
  });
}

if (nextClassLandmark) {
  setNextClassBeacon(nextClassLandmark);
  activateGuide(nextClassLandmark, true);
}

// =========================================================
// 4. CINEMATIC FLYOVER INTRO & EXPONENTIAL CAMERA PHYSICS
// =========================================================
const introOverlay = document.getElementById('intro-overlay');
const startTourBtn = document.getElementById('start-tour-btn');
const skipIntro = Boolean(focusParam || nextClassParam);
let introMode = !skipIntro;
let introAngle = GRID_ANGLE - 0.6;
const flyoverCenter = gridToWorld(22, 16);

// Conditional ?live=1 Multiplayer Setup (strictly isolated)
let multiplayer = null;
const liveNameWrap = document.getElementById('live-name-wrap');
const playerNameInput = document.getElementById('player-name-input');
const liveBadge = document.getElementById('live-badge');

async function startLiveMultiplayer() {
  if (!isLiveMode || multiplayer) return;
  try {
    let chosenName = (playerNameInput?.value || '').trim();
    if (!chosenName) {
      chosenName = `طالب #${Math.floor(10 + Math.random() * 90)}`;
    }
    try {
      localStorage.setItem('pole2_player_name', chosenName);
    } catch {
      // ignore
    }
    const { LiveCampusMultiplayer } = await import('./multiplayer.js');
    multiplayer = new LiveCampusMultiplayer(scene, (count) => {
      if (liveBadge) liveBadge.textContent = `🟢 ${count} متصل الآن في القطب 2`;
    });
    await multiplayer.connect(chosenName, character.group.position, character.currentYaw);
  } catch {
    // silent fallback to solo mode
  }
}

if (isLiveMode) {
  if (liveNameWrap) liveNameWrap.hidden = false;
  if (liveBadge) liveBadge.hidden = false;
  if (startTourBtn) {
    const span = startTourBtn.querySelector('span');
    if (span) span.textContent = 'دخول العالم الحي ▶';
  }
  try {
    const savedName = localStorage.getItem('pole2_player_name');
    if (savedName && playerNameInput) playerNameInput.value = savedName;
  } catch {
    // ignore
  }
  if (skipIntro) startLiveMultiplayer();
}

if (skipIntro) {
  introOverlay.classList.add('fade-out');
}

startTourBtn.addEventListener('click', () => {
  audio.unlock();
  introMode = false;
  introOverlay.classList.add('fade-out');
  if (isLiveMode) startLiveMultiplayer();
});

const camState = {
  yaw: startLoc.yaw + Math.PI,
  pitch: 0.44,
  distance: 15.5,
  targetYaw: startLoc.yaw + Math.PI,
  targetPitch: 0.44,
  targetDistance: 15.5,
  lookAt: new THREE.Vector3(startWorld.x, 1.6, startWorld.z),
  fov: BASE_FOV,
};

const keys = new Set();
window.addEventListener('keydown', (e) => keys.add(e.code));
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

let isMouseDragging = false;
let prevMouseX = 0;
let prevMouseY = 0;

container.addEventListener('pointerdown', (e) => {
  if (introMode || e.pointerType === 'touch') return;
  isMouseDragging = true;
  prevMouseX = e.clientX;
  prevMouseY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!isMouseDragging || e.pointerType === 'touch') return;
  const dx = e.clientX - prevMouseX;
  const dy = e.clientY - prevMouseY;
  prevMouseX = e.clientX;
  prevMouseY = e.clientY;

  camState.targetYaw -= dx * 0.0065;
  camState.targetPitch = THREE.MathUtils.clamp(
    camState.targetPitch + dy * 0.005,
    0.15,
    1.25
  );
});

window.addEventListener('pointerup', (e) => {
  if (e.pointerType !== 'touch') isMouseDragging = false;
});

container.addEventListener(
  'wheel',
  (e) => {
    if (introMode) return;
    e.preventDefault();
    camState.targetDistance = THREE.MathUtils.clamp(
      camState.targetDistance + e.deltaY * 0.014,
      7,
      65
    );
  },
  { passive: false }
);

// Multi-Touch: Left Thumb Virtual Joystick + Right Thumb Camera Orbit
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
const joyState = {
  touchId: null,
  forward: 0,
  right: 0,
  run: false,
  maxRadius: 42,
};

function updateJoystickFromTouch(touch) {
  const rect = joystickBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = touch.clientX - cx;
  let dy = touch.clientY - cy;
  const dist = Math.hypot(dx, dy);

  if (dist > joyState.maxRadius) {
    dx = (dx / dist) * joyState.maxRadius;
    dy = (dy / dist) * joyState.maxRadius;
  }

  joystickKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

  const ratio = Math.min(1, dist / joyState.maxRadius);
  joyState.right = dx / joyState.maxRadius;
  joyState.forward = -dy / joyState.maxRadius;
  joyState.run = ratio > 0.75;
}

function resetJoystick() {
  joyState.touchId = null;
  joyState.forward = 0;
  joyState.right = 0;
  joyState.run = false;
  joystickKnob.style.transform = 'translate3d(0, 0, 0)';
}

joystickBase.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    if (joyState.touchId !== null) return;
    const t = e.changedTouches[0];
    joyState.touchId = t.identifier;
    updateJoystickFromTouch(t);
  },
  { passive: false }
);

joystickBase.addEventListener(
  'touchmove',
  (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyState.touchId) {
        updateJoystickFromTouch(t);
      }
    }
  },
  { passive: false }
);

const handleJoyEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyState.touchId) {
      resetJoystick();
    }
  }
};
joystickBase.addEventListener('touchend', handleJoyEnd);
joystickBase.addEventListener('touchcancel', handleJoyEnd);

const touchOrbit = { id: null, x: 0, y: 0 };

container.addEventListener(
  'touchstart',
  (e) => {
    if (introMode) return;
    for (const t of e.changedTouches) {
      if (t.identifier !== joyState.touchId && touchOrbit.id === null) {
        touchOrbit.id = t.identifier;
        touchOrbit.x = t.clientX;
        touchOrbit.y = t.clientY;
      }
    }
  },
  { passive: true }
);

window.addEventListener(
  'touchmove',
  (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touchOrbit.id) {
        const dx = t.clientX - touchOrbit.x;
        const dy = t.clientY - touchOrbit.y;
        touchOrbit.x = t.clientX;
        touchOrbit.y = t.clientY;
        camState.targetYaw -= dx * 0.0065;
        camState.targetPitch = THREE.MathUtils.clamp(
          camState.targetPitch + dy * 0.005,
          0.15,
          1.25
        );
      } else if (t.identifier === joyState.touchId) {
        updateJoystickFromTouch(t);
      }
    }
  },
  { passive: true }
);

const handleOrbitTouchEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchOrbit.id) {
      touchOrbit.id = null;
    }
    if (t.identifier === joyState.touchId) {
      resetJoystick();
    }
  }
};
window.addEventListener('touchend', handleOrbitTouchEnd);
window.addEventListener('touchcancel', handleOrbitTouchEnd);

// =========================================================
// 5. FLOATING LABELS, COMPACT FAST TELEPORT & GUIDE PATH
// =========================================================
const labelsLayer = document.getElementById('labels-layer');
const teleportToggle = document.getElementById('teleport-toggle');
const teleportDrawer = document.getElementById('teleport-drawer');
const teleportList = document.getElementById('teleport-list');

teleportToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = teleportDrawer.hidden;
  teleportDrawer.hidden = !isOpen;
  teleportToggle.setAttribute('aria-expanded', String(isOpen));
});

document.addEventListener('click', (e) => {
  if (!teleportDrawer.hidden && !e.target.closest('.hud-teleport')) {
    teleportDrawer.hidden = true;
    teleportToggle.setAttribute('aria-expanded', 'false');
  }
});

const labelItems = DEFAULT_LANDMARKS.map((lm, idx) => {
  const el = document.createElement('div');
  const isNext = nextClassLandmark && nextClassLandmark.id === lm.id;
  el.className = 'building-label' + (isNext ? ' next-class' : '');
  if (isNext) {
    const timeSuffix = nextTimeParam ? ` • ${nextTimeParam}` : '';
    el.innerHTML = `<span class="next-class-tag">حصتك القادمة${timeSuffix}</span><span>${lm.nameAr}</span>`;
  } else {
    el.textContent = lm.nameAr;
  }
  labelsLayer.appendChild(el);
  const wPos = gridToWorld(lm.u, lm.v);

  const row = document.createElement('div');
  row.className = 'teleport-row';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'teleport-btn' + (idx === startIndex ? ' active' : '');
  btn.innerHTML = `<span class="teleport-dot"></span><span>${lm.nameAr}</span>`;
  btn.addEventListener('click', () => {
    const dest = gridToWorld(
      lm.u + (lm.teleportOffset?.du || 0),
      lm.v + (lm.teleportOffset?.dv || 12)
    );
    character.teleportTo(dest.x, dest.z, lm.yaw);
    camState.targetYaw = lm.yaw + Math.PI;
    miniMap.setTarget(lm);
    teleportButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    if (window.innerWidth < 900) {
      teleportDrawer.hidden = true;
      teleportToggle.setAttribute('aria-expanded', 'false');
    }
  });

  const gBtn = document.createElement('button');
  gBtn.type = 'button';
  gBtn.className = 'guide-btn' + (isNext ? ' active' : '');
  gBtn.textContent = 'مسار';
  gBtn.title = 'إظهار مسار التوجيه إلى المبنى';
  gBtn.addEventListener('click', () => {
    activateGuide(lm, false);
    if (window.innerWidth < 900) {
      teleportDrawer.hidden = true;
      teleportToggle.setAttribute('aria-expanded', 'false');
    }
  });

  row.append(btn, gBtn);
  teleportList.appendChild(row);
  teleportButtons.push(btn);
  guideButtons.push(gBtn);

  return {
    el,
    isNext,
    worldPos: new THREE.Vector3(wPos.x, lm.h + 2.2, wPos.z),
  };
});

const projVec = new THREE.Vector3();
function updateLabels() {
  const w = window.innerWidth;
  const h = window.innerHeight;

  for (let i = 0; i < labelItems.length; i++) {
    const item = labelItems[i];
    projVec.copy(item.worldPos).project(camera);
    if (projVec.z > 1) {
      item.el.style.opacity = '0';
      continue;
    }
    const x = (projVec.x * 0.5 + 0.5) * w;
    const y = (-projVec.y * 0.5 + 0.5) * h;
    const dist = camera.position.distanceTo(item.worldPos);
    const maxDist = item.isNext ? 260 : 120;
    const opacity = dist > maxDist ? 0 : dist > maxDist - 30 ? 1 - (dist - (maxDist - 30)) / 30 : 1;

    item.el.style.opacity = opacity.toFixed(2);
    item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }
}

// =========================================================
// 6. PROXIMITY BUILDING CARD
// =========================================================
const proximityCard = document.getElementById('proximity-card');
const proxTitle = document.getElementById('prox-title');
const proxDesc = document.getElementById('prox-desc');

function getFacilitySummary(lm) {
  const n = (lm.nameAr || '').toLowerCase();
  if (n.includes('المكتبة') || n.includes('مكتبة')) return 'قاعات المطالعة والمراجع العلمية';
  if (n.includes('البوابة') || lm.kind === 'gate') return 'المدخل الرئيسي للقطب الجامعي رقم 2';
  if (n.includes('الساحة') || lm.kind === 'courtyard') return 'فضاء استراحة ومساحات خضراء';
  if (n.includes('الاداري') || n.includes('الإدارة') || n.includes('نيابة') || lm.kind === 'admin') {
    return 'المصالح الإدارية وشؤون الطلبة';
  }
  if (n.includes('مخابر') || n.includes('مخبر') || lm.kind === 'labs') {
    return 'مخابر الأعمال التطبيقية والبحث';
  }
  if (n.includes('مدرج') || n.includes('amphi') || lm.kind === 'amphi') {
    return 'مدرج المحاضرات والندوات';
  }
  return 'قاعات التدريس والأعمال الموجهة';
}

function updateProximityAndGuide(playerX, playerZ) {
  const { u: pu, v: pv } = worldToGrid(playerX, playerZ);

  // Check arrival on guided path (< 8 units)
  if (guidedTarget) {
    const gDist = Math.hypot(pu - guidedTarget.u, pv - guidedTarget.v);
    const arriveR = Math.max(guidedTarget.w, guidedTarget.d) * 0.45 + 8;
    if (gDist <= arriveR) {
      guidedTarget = null;
      guideButtons.forEach((b) => b.classList.remove('active'));
    }
  }
  updateGuidedPath(
    playerX,
    playerZ,
    guidedTarget ? guidedTarget.u : 0,
    guidedTarget ? guidedTarget.v : 0,
    Boolean(guidedTarget),
    guidedIsNextClass
  );

  // Nearest landmark within 16 units
  let nearest = null;
  let bestDist = Infinity;
  for (let i = 0; i < DEFAULT_LANDMARKS.length; i++) {
    const lm = DEFAULT_LANDMARKS[i];
    const half = Math.max(lm.w, lm.d) * 0.5;
    const dCenter = Math.hypot(pu - lm.u, pv - lm.v) - half;
    if (dCenter < 12 && dCenter < bestDist) {
      bestDist = dCenter;
      nearest = lm;
    }
  }

  if (nearest && !introMode) {
    proxTitle.textContent = nearest.nameAr;
    proxDesc.textContent = getFacilitySummary(nearest);
    proximityCard.classList.add('visible');
  } else {
    proximityCard.classList.remove('visible');
  }
}

// =========================================================
// 7. RETURN TO PLATFORM BUTTON (?returnUrl= + Unexus Fallback)
// =========================================================
const DEFAULT_PLATFORM_URL = 'https://unify-platform-iota.vercel.app';

function resolveReturnUrl() {
  const rawReturn = params.get('returnUrl');
  if (rawReturn) {
    try {
      let decoded = decodeURIComponent(rawReturn).trim();
      if (decoded && !/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(decoded)) {
        decoded = 'https://' + decoded;
      }
      const parsed = new URL(decoded);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      // invalid returnUrl, fall through
    }
  }

  if (document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (
        (refUrl.protocol === 'http:' || refUrl.protocol === 'https:') &&
        refUrl.origin !== window.location.origin
      ) {
        return refUrl.href;
      }
    } catch {
      // ignore invalid referrer
    }
  }

  return DEFAULT_PLATFORM_URL;
}

const returnBtn = document.getElementById('return-btn');
returnBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  window.location.assign(resolveReturnUrl());
});

// =========================================================
// 8. RESIZE & ANIMATION LOOP (Exponential Camera + Dynamic FOV)
// =========================================================
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let lastTime = performance.now();

function getMovementInput() {
  if (introMode) return { forward: 0, right: 0, run: false };
  let forward = joyState.forward;
  let right = joyState.right;
  if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;
  const run = joyState.run || keys.has('ShiftLeft') || keys.has('ShiftRight');
  return { forward, right, run };
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  updateEnvironment(dt);

  const input = getMovementInput();
  character.update(dt, input, camState.yaw, colliders, surfaceZones);

  const targetPos = character.group.position;

  if (introMode) {
    introAngle += dt * 0.14;
    const radius = 105;
    camera.position.set(
      flyoverCenter.x + Math.cos(introAngle) * radius,
      58,
      flyoverCenter.z + Math.sin(introAngle) * radius
    );
    camera.lookAt(flyoverCenter.x, 4, flyoverCenter.z);
  } else {
    // Frame-rate-independent exponential damping
    const orbitAlpha = 1 - Math.exp(-10 * dt);
    const followAlpha = 1 - Math.exp(-12 * dt);

    camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.targetYaw, orbitAlpha);
    camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.targetPitch, orbitAlpha);
    camState.distance = THREE.MathUtils.lerp(camState.distance, camState.targetDistance, orbitAlpha);

    const desiredLook = new THREE.Vector3(targetPos.x, 1.65, targetPos.z);
    camState.lookAt.lerp(desiredLook, followAlpha);

    const horizDist = camState.distance * Math.cos(camState.pitch);
    const vertDist = camState.distance * Math.sin(camState.pitch);

    const desiredCamPos = new THREE.Vector3(
      camState.lookAt.x + Math.sin(camState.yaw) * horizDist,
      camState.lookAt.y + vertDist,
      camState.lookAt.z + Math.cos(camState.yaw) * horizDist
    );
    camera.position.lerp(desiredCamPos, followAlpha);
    camera.lookAt(camState.lookAt);

    // Dynamic sprint FOV (+5 deg)
    const isMoving = Math.abs(input.forward) > 0.05 || Math.abs(input.right) > 0.05;
    const targetFov = input.run && isMoving ? SPRINT_FOV : BASE_FOV;
    if (Math.abs(camState.fov - targetFov) > 0.02) {
      camState.fov = THREE.MathUtils.lerp(camState.fov, targetFov, 1 - Math.exp(-7 * dt));
      camera.fov = camState.fov;
      camera.updateProjectionMatrix();
    }
  }

  updateProximityAndGuide(targetPos.x, targetPos.z);
  if (isLiveMode && multiplayer) {
    const isMoving =
      !introMode && (Math.abs(input.forward) > 0.01 || Math.abs(input.right) > 0.01);
    multiplayer.broadcastState(
      targetPos.x,
      targetPos.z,
      character.currentYaw,
      isMoving,
      Boolean(input.run),
      now
    );
    multiplayer.update(dt);
  }
  miniMap.update(targetPos.x, targetPos.z, camState.yaw, dt);
  updateLabels();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
