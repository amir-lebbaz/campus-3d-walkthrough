import * as THREE from 'three';
import { GRID_ANGLE, PALETTE, getLandmarkBounds, worldToGrid } from './config.js';

function addBox(parent, w, h, d, u, y, v, material, { castShadow = true, receiveShadow = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(u, y, v);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function makeAOTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 64);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoiseTexture(baseHex, speckleHex, size = 512, repeat = 1, count = 2400) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = speckleHex;
  for (let i = 0; i < count; i++) {
    ctx.fillRect((i * 197) % size, (i * 313) % size, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function makeTileTexture(baseHex, lineHex, size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 2;
  for (let i = 0; i <= size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

function makeSignTexture(text, bg = '#0f172a', fg = '#f8fafc', w = 512, h = 128, font = 'bold 42px Cairo, sans-serif') {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = fg;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAlgerianFlagTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#006233';
  ctx.fillRect(0, 0, 128, 160);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(128, 0, 128, 160);
  // Red crescent & star
  ctx.fillStyle = '#d21034';
  ctx.beginPath();
  ctx.arc(128, 80, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(138, 80, 27, 0, Math.PI * 2);
  ctx.fill();
  // Small star
  ctx.fillStyle = '#d21034';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const a2 = a1 + Math.PI / 5;
    ctx.lineTo(142 + Math.cos(a1) * 12, 80 + Math.sin(a1) * 12);
    ctx.lineTo(142 + Math.cos(a2) * 5, 80 + Math.sin(a2) * 5);
  }
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addSkyDome(scene) {
  const geo = new THREE.SphereGeometry(460, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2563eb) },
      horizonColor: { value: new THREE.Color(0xe0f2fe) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = clamp(pow(max(h, 0.0), 0.55), 0.0, 1.0);
        gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(geo, mat));
}

function addMountainRing(scene) {
  const ridgeGroup = new THREE.Group();
  scene.add(ridgeGroup);

  const innerMat = new THREE.MeshLambertMaterial({ color: 0xc89b72, flatShading: true });
  const outerMat = new THREE.MeshLambertMaterial({ color: 0x9b8273, flatShading: true });
  const peakGeo = new THREE.ConeGeometry(1, 1, 5);

  const innerCount = 26;
  const innerInst = new THREE.InstancedMesh(peakGeo, innerMat, innerCount);
  const outerCount = 28;
  const outerInst = new THREE.InstancedMesh(peakGeo, outerMat, outerCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < innerCount; i++) {
    const angle = (i / innerCount) * Math.PI * 2 + (i % 2) * 0.08;
    const radius = 215 + ((i * 19) % 25);
    const h = 22 + ((i * 13) % 18);
    const w = 34 + ((i * 11) % 20);
    dummy.position.set(Math.cos(angle) * radius, h * 0.42, Math.sin(angle) * radius);
    dummy.scale.set(w, h, w * 0.85);
    dummy.rotation.y = angle + i * 0.7;
    dummy.updateMatrix();
    innerInst.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < outerCount; i++) {
    const angle = (i / outerCount) * Math.PI * 2 + 0.12;
    const radius = 275 + ((i * 23) % 35);
    const h = 38 + ((i * 17) % 28);
    const w = 48 + ((i * 13) % 26);
    dummy.position.set(Math.cos(angle) * radius, h * 0.45, Math.sin(angle) * radius);
    dummy.scale.set(w, h, w * 0.9);
    dummy.rotation.y = angle + i * 1.1;
    dummy.updateMatrix();
    outerInst.setMatrixAt(i, dummy.matrix);
  }

  ridgeGroup.add(innerInst, outerInst);
}

function resolveStyle(lm) {
  const n = (lm.nameAr || '').toLowerCase();
  if (n.includes('المكتبة') || n.includes('مكتبة')) return 'library';
  if (n.includes('البوابة') || n.includes('بوابة') || lm.kind === 'gate') return 'gate';
  if (n.includes('الساحة') || n.includes('ساحة') || lm.kind === 'courtyard') return 'courtyard';
  if (n.includes('الاداري') || n.includes('الإدارة') || n.includes('نيابة') || n.includes('إداري') || lm.kind === 'admin') return 'admin';
  if (n.includes('مخابر') || n.includes('مخبر') || n.includes('الاعلام الالي') || lm.kind === 'labs') return 'labs';
  if (n.includes('مدرج') || n.includes('amphi') || lm.kind === 'amphi') return 'amphi';
  return 'classrooms';
}

export function buildCampus(scene, landmarks, roads) {
  addSkyDome(scene);
  addMountainRing(scene);

  const colliders = [];
  const surfaceZones = []; // paved road/walkway/courtyard zones for footstep sound
  const wavingFlags = [];
  const aoSpecs = []; // fake AO contact-shadow decals under buildings, trees, benches

  // Drifting clouds
  const cloudGroup = new THREE.Group();
  scene.add(cloudGroup);
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const clouds = [];
  for (let i = 0; i < 12; i++) {
    const c = new THREE.Group();
    const puffs = 3 + (i % 2);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.scale.set(6 + ((i + p) % 3) * 2.5, 3.2 + (p % 2) * 1.1, 4.5 + ((i * p) % 3) * 1.5);
      m.position.set((p - 1) * 5.2, (p % 2) * 1.2, ((p * 3) % 3) - 1);
      c.add(m);
    }
    c.position.set(-220 + ((i * 67) % 440), 68 + (i % 4) * 8, -190 + ((i * 89) % 380));
    cloudGroup.add(c);
    clouds.push({ mesh: c, speed: 1.4 + (i % 4) * 0.45 });
  }

  // 512x512 Procedural Canvas Textures
  const sandTex = makeNoiseTexture('#d9b99b', '#c9a684', 512, 32);
  const grassTex = makeNoiseTexture('#5c9e3e', '#4d8a32', 512, 12);
  const asphaltTex = makeNoiseTexture('#3b4454', '#2d3543', 512, 6);
  const pavingTex = makeTileTexture('#d1d8e0', '#b8c2cc', 512);
  const wallTex = makeNoiseTexture('#f5ebe0', '#eadbc8', 512, 2);
  const gateSignMat = new THREE.MeshBasicMaterial({
    map: makeSignTexture('جامعة عمار ثليجي - قطب 2 تيكنو', '#0f172a', '#f8fafc', 512, 96, 'bold 30px Cairo, sans-serif'),
  });
  const flagMat = new THREE.MeshLambertMaterial({ map: makeAlgerianFlagTexture(), side: THREE.DoubleSide });

  const amphiSignMats = {};
  const getAmphiSignMat = (letter) => {
    if (!amphiSignMats[letter]) {
      amphiSignMats[letter] = new THREE.MeshBasicMaterial({
        map: makeSignTexture(letter, '#1e3a8a', '#ffffff', 128, 128, 'bold 74px Inter, sans-serif'),
      });
    }
    return amphiSignMats[letter];
  };

  // Outer desert valley terrain
  const desertGround = new THREE.Mesh(
    new THREE.PlaneGeometry(660, 660),
    new THREE.MeshLambertMaterial({ map: sandTex })
  );
  desertGround.rotation.x = -Math.PI / 2;
  desertGround.receiveShadow = true;
  scene.add(desertGround);

  // Rotated Campus Grid Root (~42 deg)
  const gridGroup = new THREE.Group();
  gridGroup.rotation.y = GRID_ANGLE;
  scene.add(gridGroup);

  const mat = {
    grass: new THREE.MeshLambertMaterial({ map: grassTex }),
    asphalt: new THREE.MeshLambertMaterial({
      map: asphaltTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    pavement: new THREE.MeshLambertMaterial({
      map: pavingTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    curb: new THREE.MeshLambertMaterial({ color: PALETTE.curb }),
    laneLine: new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
    pavementDark: new THREE.MeshLambertMaterial({ color: 0x94a3b8 }),
    plaza: new THREE.MeshLambertMaterial({ map: pavingTex }),
    cream: new THREE.MeshLambertMaterial({ map: wallTex }),
    sand: new THREE.MeshLambertMaterial({ color: PALETTE.wallSand }),
    terracottaWall: new THREE.MeshLambertMaterial({ color: PALETTE.wallTerracotta }),
    white: new THREE.MeshLambertMaterial({ color: PALETTE.wallWhite }),
    blue: new THREE.MeshLambertMaterial({ color: PALETTE.accentBlue }),
    teal: new THREE.MeshLambertMaterial({ color: PALETTE.accentTeal }),
    terracotta: new THREE.MeshLambertMaterial({ color: PALETTE.accentTerracotta }),
    roof: new THREE.MeshLambertMaterial({ color: PALETTE.roofSlate }),
    glass: new THREE.MeshStandardMaterial({ color: PALETTE.glass, roughness: 0.18, metalness: 0.45 }),
    warmGlass: new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.25, metalness: 0.2 }),
    wood: new THREE.MeshLambertMaterial({ color: PALETTE.wood }),
    trunk: new THREE.MeshLambertMaterial({ color: PALETTE.trunk }),
    leaf1: new THREE.MeshLambertMaterial({ color: PALETTE.leaf1, flatShading: true }),
    palmLeaf: new THREE.MeshLambertMaterial({ color: PALETTE.palmLeaf, flatShading: true }),
    flower: new THREE.MeshLambertMaterial({ color: 0xe11d48, flatShading: true }),
    metal: new THREE.MeshStandardMaterial({ color: PALETTE.metal, roughness: 0.45, metalness: 0.65 }),
    water: new THREE.MeshStandardMaterial({ color: PALETTE.water, roughness: 0.12, metalness: 0.25 }),
    trackRed: new THREE.MeshLambertMaterial({ color: PALETTE.trackRed }),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  };

  // =========================================================
  // 1. CAMPUS BASE, HIGHWAY & PERIMETER WALLS
  // =========================================================
  addBox(gridGroup, 246, 0.04, 214, 5, 0.01, -2, mat.sand, { castShadow: false });
  addBox(gridGroup, 280, 0.05, 12, 5, 0.015, 114, mat.asphalt, { castShadow: false });
  addBox(gridGroup, 280, 0.06, 1.0, 5, 0.02, 114, mat.laneLine, { castShadow: false });

  // Perimeter Walls
  addBox(gridGroup, 102, 2.8, 1.2, -60, 1.4, 104, mat.terracottaWall);
  addBox(gridGroup, 112, 2.8, 1.2, 65, 1.4, 104, mat.terracottaWall);
  addBox(gridGroup, 238, 2.8, 1.2, 5, 1.4, -106, mat.terracottaWall);
  addBox(gridGroup, 1.2, 2.8, 210, -114, 1.4, -1, mat.terracottaWall);
  addBox(gridGroup, 1.2, 2.8, 210, 126, 1.4, -1, mat.terracottaWall);

  // Outer Stadium & Parking
  addBox(gridGroup, 62, 0.12, 36, -18, 0.06, -134, mat.trackRed, { castShadow: false });
  addBox(gridGroup, 46, 0.15, 24, -18, 0.075, -134, mat.grass, { castShadow: false });
  addBox(gridGroup, 0.4, 0.16, 24, -18, 0.08, -134, mat.white, { castShadow: false });
  addBox(gridGroup, 64, 0.11, 36, 66, 0.055, -134, mat.pavementDark, { castShadow: false });

  // =========================================================
  // 2. ZERO-FLICKER ROADS & WALKWAYS
  // =========================================================
  roads.forEach((road, idx) => {
    const group = new THREE.Group();
    const yPos = 0.025 + idx * 0.002;
    const order = idx + 1;
    group.position.set(road.u, yPos, road.v);
    group.rotation.y = ((road.rot || 0) * Math.PI) / 180;
    gridGroup.add(group);

    const rMat = road.type === 'walkway' ? mat.pavement : mat.asphalt;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(road.length, 0.06, road.width), rMat);
    mesh.receiveShadow = true;
    mesh.renderOrder = order;
    group.add(mesh);

    const curbW = 0.32;
    const curbGeo = new THREE.BoxGeometry(road.length, 0.12, curbW);
    const c1 = new THREE.Mesh(curbGeo, mat.curb);
    c1.position.set(0, 0.04, road.width / 2 - curbW / 2);
    c1.receiveShadow = true;
    c1.renderOrder = order;
    const c2 = new THREE.Mesh(curbGeo, mat.curb);
    c2.position.set(0, 0.04, -road.width / 2 + curbW / 2);
    c2.receiveShadow = true;
    c2.renderOrder = order;
    group.add(c1, c2);

    if (road.type !== 'walkway' && road.length >= 10) {
      const dashLen = 2.4;
      const gap = 2.6;
      const count = Math.floor((road.length - 2) / (dashLen + gap));
      const startX = -((count - 1) * (dashLen + gap)) / 2;
      const dashGeo = new THREE.BoxGeometry(dashLen, 0.02, 0.22);
      for (let i = 0; i < count; i++) {
        const dash = new THREE.Mesh(dashGeo, mat.laneLine);
        dash.position.set(startX + i * (dashLen + gap), 0.045, 0);
        dash.renderOrder = order + 1;
        group.add(dash);
      }
    }

    // Register paved surface bounds for footstep audio
    const rad = ((road.rot || 0) * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const hu = (road.length * c + road.width * s) / 2;
    const hv = (road.length * s + road.width * c) / 2;
    surfaceZones.push({ minU: road.u - hu, maxU: road.u + hu, minV: road.v - hv, maxV: road.v + hv });
  });

  // =========================================================
  // 3. NAME-DRIVEN ARCHITECTURAL BUILDINGS
  // =========================================================
  function addWindowFloors(group, w, d, h, windowMat = mat.glass) {
    const floors = Math.max(1, Math.floor((h - 1.2) / 3.1));
    const floorStep = (h - 1.4) / floors;
    const winH = Math.min(1.45, floorStep * 0.5);
    for (let f = 0; f < floors; f++) {
      const wy = 1.6 + f * floorStep;
      addBox(group, w * 0.82, winH, 0.16, 0, wy, d / 2 + 0.04, windowMat, { castShadow: false });
      addBox(group, w * 0.82, winH, 0.16, 0, wy, -d / 2 - 0.04, windowMat, { castShadow: false });
    }
  }

  landmarks.forEach((lm) => {
    const group = new THREE.Group();
    group.position.set(lm.u, 0, lm.v);
    group.rotation.y = ((lm.rot || 0) * Math.PI) / 180;
    gridGroup.add(group);

    const style = resolveStyle(lm);
    const { w, d, h } = lm;

    if (style === 'gate') {
      const pillarW = Math.max(1.8, w * 0.13);
      const pillarD = Math.max(2.0, d * 0.55);
      const span = w * 0.36;
      addBox(group, pillarW, h * 0.9, pillarD, -span, h * 0.45, 0, mat.cream);
      addBox(group, pillarW, h * 0.9, pillarD, span, h * 0.45, 0, mat.cream);
      addBox(group, pillarW + 0.25, 0.9, pillarD + 0.25, -span, h * 0.72, 0, mat.blue, { castShadow: false });
      addBox(group, pillarW + 0.25, 0.9, pillarD + 0.25, span, h * 0.72, 0, mat.blue, { castShadow: false });
      addBox(group, w * 0.96, 1.4, d * 0.75, 0, h * 0.92, 0, mat.roof);
      addBox(group, w * 0.62, 0.7, d * 0.8, 0, h * 1.04, 0, mat.blue);
      // Security booth
      addBox(group, 2.8, 2.6, 2.4, -span - 2.6, 1.3, -1.2, mat.sand);
      // Overhead bilingual sign
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.68, 1.35), gateSignMat);
      sign.position.set(0, h * 0.92, -d * 0.39);
      sign.rotation.y = Math.PI;
      const signFront = sign.clone();
      signFront.position.z = d * 0.39;
      signFront.rotation.y = 0;
      group.add(sign, signFront);

      colliders.push(
        { minU: lm.u - span - 1.5, maxU: lm.u - span + 1.5, minV: lm.v - 2, maxV: lm.v + 2 },
        { minU: lm.u + span - 1.5, maxU: lm.u + span + 1.5, minV: lm.v - 2, maxV: lm.v + 2 }
      );
      return;
    }

    if (style === 'courtyard') {
      addBox(group, w, 0.12, d, 0, 0.06, 0, mat.plaza, { castShadow: false });
      surfaceZones.push(getLandmarkBounds(lm));
      const qw = w * 0.3;
      const qd = d * 0.3;
      const ox = w * 0.29;
      const oz = d * 0.29;
      [[-ox, -oz], [ox, -oz], [-ox, oz], [ox, oz]].forEach(([qu, qv]) => {
        addBox(group, qw, 0.16, qd, qu, 0.08, qv, mat.grass, { castShadow: false });
        // Flower bed accent
        addBox(group, qw * 0.45, 0.24, qd * 0.45, qu, 0.14, qv, mat.flower, { castShadow: false });
      });
      // Wooden pergolas on two sides
      [-ox, ox].forEach((px) => {
        addBox(group, 0.25, 2.6, 0.25, px - 1.2, 1.3, 0, mat.wood);
        addBox(group, 0.25, 2.6, 0.25, px + 1.2, 1.3, 0, mat.wood);
        addBox(group, 3.0, 0.18, 2.6, px, 2.65, 0, mat.wood);
      });
      const rBase = Math.min(w, d) * 0.13;
      const med = new THREE.Mesh(new THREE.CylinderGeometry(rBase * 1.2, rBase * 1.25, 0.2, 8), mat.pavementDark);
      med.position.set(0, 0.1, 0);
      med.receiveShadow = true;
      group.add(med);

      const fountain = new THREE.Mesh(new THREE.CylinderGeometry(rBase * 0.65, rBase * 0.72, 0.65, 8), mat.cream);
      fountain.position.set(0, 0.32, 0);
      fountain.castShadow = true;
      group.add(fountain);

      const water = new THREE.Mesh(new THREE.CylinderGeometry(rBase * 0.54, rBase * 0.54, 0.7, 8), mat.water);
      water.position.set(0, 0.35, 0);
      group.add(water);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.6, h, 6), mat.blue);
      spire.position.set(0, h / 2 + 0.4, 0);
      spire.castShadow = true;
      group.add(spire);

      const r = Math.min(w, d) * 0.1;
      colliders.push({ minU: lm.u - r, maxU: lm.u + r, minV: lm.v - r, maxV: lm.v + r });
      return;
    }

    if (style === 'library') {
      const bodyH = h * 0.72;
      addBox(group, w, bodyH, d * 0.76, 0, bodyH / 2, -d * 0.1, mat.white);
      addBox(group, w + 0.5, 0.45, d * 0.78, 0, bodyH + 0.22, -d * 0.1, mat.roof);
      // Clerestory roof skylight
      addBox(group, w * 0.64, h * 0.26, d * 0.52, 0, bodyH + h * 0.14, -d * 0.1, mat.sand);
      addBox(group, w * 0.38, h * 0.14, d * 0.32, 0, h * 0.96, -d * 0.1, mat.warmGlass);
      addWindowFloors(group, w, d * 0.76, bodyH, mat.warmGlass);
      // Colonnade portico entrance
      const porticoR = Math.min(w * 0.18, d * 0.36);
      const portico = new THREE.Mesh(
        new THREE.CylinderGeometry(porticoR, porticoR, bodyH * 0.85, 16, 1, false, -Math.PI / 2, Math.PI),
        mat.cream
      );
      portico.position.set(0, bodyH * 0.425, d * 0.16);
      portico.castShadow = true;
      group.add(portico);
    } else if (style === 'admin') {
      const bodyH = h * 0.82;
      addBox(group, w, bodyH, d, 0, bodyH / 2, 0, mat.cream);
      addBox(group, w + 0.6, 0.5, d + 0.6, 0, bodyH + 0.25, 0, mat.roof);
      addBox(group, w * 0.58, h * 0.22, d * 0.64, 0, bodyH + h * 0.12, 0, mat.white);
      addWindowFloors(group, w, d, bodyH);
      addBox(group, w * 0.34, 0.4, 2.2, 0, 3.2, d / 2 + 1.0, mat.blue);
      // Twin gently waving Algerian flags
      [-w * 0.36, w * 0.36].forEach((fx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, h * 0.95, 6), mat.metal);
        pole.position.set(fx, h * 0.475, d / 2 + 1.4);
        pole.castShadow = true;
        group.add(pole);

        const flagPivot = new THREE.Group();
        flagPivot.position.set(fx, h * 0.88, d / 2 + 1.4);
        const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), flagMat);
        flagMesh.position.x = 1.0;
        flagPivot.add(flagMesh);
        group.add(flagPivot);
        wavingFlags.push({ mesh: flagPivot, phase: fx });
      });
    } else if (style === 'amphi') {
      const bodyH = h * 0.72;
      addBox(group, w * 0.92, bodyH, d * 0.72, 0, bodyH / 2, d * 0.08, mat.cream);
      // Sloped auditorium roofline
      const archR = d * 0.4;
      const archRoof = new THREE.Mesh(
        new THREE.CylinderGeometry(archR, archR, w * 0.96, 14, 1, false, 0, Math.PI),
        mat.roof
      );
      archRoof.rotation.z = Math.PI / 2;
      archRoof.position.set(0, bodyH, d * 0.08);
      archRoof.castShadow = true;
      group.add(archRoof);
      const dBack = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.4, bodyH, 12), mat.terracottaWall);
      dBack.position.set(0, bodyH / 2, -d * 0.12);
      dBack.castShadow = true;
      group.add(dBack);
      // Recessed double entrance doors + canopy + pilasters
      addBox(group, w * 0.56, 0.35, 1.4, 0, bodyH * 0.62, d * 0.48, mat.blue);
      addBox(group, w * 0.44, bodyH * 0.56, 0.25, 0, bodyH * 0.28, d * 0.44, mat.glass, { castShadow: false });
      addBox(group, 0.4, bodyH, 0.4, -w * 0.36, bodyH / 2, d * 0.44, mat.white);
      addBox(group, 0.4, bodyH, 0.4, w * 0.36, bodyH / 2, d * 0.44, mat.white);

      // Extract letter A-G if present for facade signage
      const match = (lm.nameAr || '').match(/[A-G]/i);
      if (match) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), getAmphiSignMat(match[0].toUpperCase()));
        sign.position.set(0, bodyH * 0.84, d * 0.46);
        group.add(sign);
      }
    } else if (style === 'labs') {
      // CS & Engineering Labs: modern glass bands, sun louvers, rooftop AC units
      addBox(group, w, h, d * 0.38, 0, h / 2, -d * 0.29, mat.white);
      addBox(group, w + 0.5, 0.55, d * 0.42, 0, h + 0.27, -d * 0.29, mat.blue);
      addBox(group, w * 0.24, h * 0.9, d * 0.6, -w * 0.35, (h * 0.9) / 2, d * 0.18, mat.cream);
      addBox(group, w * 0.24, h * 0.9, d * 0.6, w * 0.35, (h * 0.9) / 2, d * 0.18, mat.cream);
      addBox(group, w * 0.92, h * 0.9, d * 0.32, 0, (h * 0.9) / 2, d * 0.32, mat.white);
      addWindowFloors(group, w, d * 0.38, h);
      // Vertical sun louvers
      for (let lu = -w * 0.35; lu <= w * 0.35; lu += w * 0.175) {
        addBox(group, 0.25, h * 0.85, 0.45, lu, h * 0.45, -d * 0.49, mat.teal);
      }
      // Rooftop AC units
      addBox(group, w * 0.08, 1.0, d * 0.1, -w * 0.22, h + 0.75, -d * 0.29, mat.metal);
      addBox(group, w * 0.08, 1.0, d * 0.1, w * 0.22, h + 0.75, -d * 0.29, mat.metal);
    } else {
      // Classrooms: multi-story wing with shaded exterior gallery corridors, rhythmic windows, parapets
      addBox(group, w, h, d * 0.4, 0, h / 2, -d * 0.28, mat.cream);
      addBox(group, w + 0.5, 0.5, d * 0.44, 0, h + 0.25, -d * 0.28, mat.roof);
      // Shaded gallery overhang
      addBox(group, w * 0.96, 0.3, 1.8, 0, 3.1, -d * 0.04, mat.roof);
      const wingW = w * 0.24;
      const wingD = d * 0.58;
      [-w * 0.34, 0, w * 0.34].forEach((wx, idx) => {
        addBox(group, wingW, h * 0.96, wingD, wx, (h * 0.96) / 2, d * 0.18, idx === 1 ? mat.cream : mat.terracottaWall);
        addBox(group, wingW + 0.3, 0.4, wingD + 0.3, wx, h * 0.96 + 0.2, d * 0.18, mat.roof);
      });
      addWindowFloors(group, w, d * 0.4, h);
    }

    colliders.push(getLandmarkBounds(lm));
    aoSpecs.push({ u: lm.u, v: lm.v, w: lm.w * 1.24, d: lm.d * 1.24, rot: ((lm.rot || 0) * Math.PI) / 180 });
  });

  // =========================================================
  // 4. INSTANCED TREES, PALMS, BENCHES & LAMPPOSTS (60 FPS)
  // =========================================================
  const pineCoords = [
    [-24, 72], [-8, 72], [-38, 56], [6, 56],
    [-38, 14], [6, 14], [18, 52], [46, 52],
    [18, -14], [46, -14], [74, -14], [102, -14],
    [18, -36], [60, -38], [88, -38],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.2, 6);
  const foliageGeo = new THREE.ConeGeometry(1.6, 3.6, 7);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, mat.trunk, pineCoords.length);
  const foliageInst = new THREE.InstancedMesh(foliageGeo, mat.leaf1, pineCoords.length);
  trunkInst.castShadow = true;
  foliageInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const pineBase = [];
  pineCoords.forEach(([tu, tv], i) => {
    const s = 0.85 + ((i * 29) % 10) * 0.03;
    dummy.position.set(tu, 1.1 * s, tv);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tu, 3.3 * s, tv);
    dummy.updateMatrix();
    foliageInst.setMatrixAt(i, dummy.matrix);
    pineBase.push({ u: tu, v: tv, s, rot: i * 0.9 });
    aoSpecs.push({ u: tu, v: tv, w: 3.4 * s, d: 3.4 * s, rot: 0 });

    colliders.push({ minU: tu - 0.6, maxU: tu + 0.6, minV: tv - 0.6, maxV: tv + 0.6 });
  });
  gridGroup.add(trunkInst, foliageInst);

  // Desert Palm Trees
  const palmCoords = [
    [-12, 92], [12, 92], [-12, 80], [12, 80],
    [-26, 44], [12, 44], [58, 10], [82, 10],
    [-48, -18], [-48, 18], [104, 48], [104, -48],
  ];
  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 5.4, 6);
  const palmCrownGeo = new THREE.ConeGeometry(2.3, 1.6, 6);
  const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, mat.trunk, palmCoords.length);
  const palmCrownInst = new THREE.InstancedMesh(palmCrownGeo, mat.palmLeaf, palmCoords.length);
  palmTrunkInst.castShadow = true;
  palmCrownInst.castShadow = true;

  const palmBase = [];
  palmCoords.forEach(([pu, pv], i) => {
    dummy.position.set(pu, 2.7, pv);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(pu, 5.6, pv);
    dummy.rotation.set(Math.PI, i * 1.1, 0);
    dummy.updateMatrix();
    palmCrownInst.setMatrixAt(i, dummy.matrix);
    palmBase.push({ u: pu, v: pv, rot: i * 1.1 });
    aoSpecs.push({ u: pu, v: pv, w: 3.6, d: 3.6, rot: 0 });

    colliders.push({ minU: pu - 0.55, maxU: pu + 0.55, minV: pv - 0.55, maxV: pv + 0.55 });
  });
  gridGroup.add(palmTrunkInst, palmCrownInst);

  // Benches
  const benchCoords = [
    [42, 44, 0], [56, 44, 0], [49, 36, Math.PI / 2],
    [-10, 82, Math.PI / 2], [10, 82, -Math.PI / 2],
    [22, 10, 0], [58, 10, 0],
  ];
  const benchGeo = new THREE.BoxGeometry(2.2, 0.45, 0.7);
  const benchInst = new THREE.InstancedMesh(benchGeo, mat.wood, benchCoords.length);
  benchInst.castShadow = true;
  benchInst.receiveShadow = true;
  benchCoords.forEach(([bu, bv, rot], i) => {
    dummy.position.set(bu, 0.35, bv);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchInst.setMatrixAt(i, dummy.matrix);
    aoSpecs.push({ u: bu, v: bv, w: 2.8, d: 1.4, rot });
  });
  gridGroup.add(benchInst);

  // Single-Draw-Call Fake AO Contact-Shadow Decals
  const aoGeo = new THREE.PlaneGeometry(1, 1);
  const aoMat = new THREE.MeshBasicMaterial({
    map: makeAOTexture(),
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const aoInst = new THREE.InstancedMesh(aoGeo, aoMat, aoSpecs.length);
  aoSpecs.forEach((a, i) => {
    dummy.position.set(a.u, 0.055, a.v);
    dummy.rotation.set(-Math.PI / 2, 0, a.rot);
    dummy.scale.set(a.w, a.d, 1);
    dummy.updateMatrix();
    aoInst.setMatrixAt(i, dummy.matrix);
  });
  gridGroup.add(aoInst);

  // Lampposts
  const lampCoords = [
    [-5.5, 86], [5.5, 86], [-21.5, 38], [-10.5, 38],
    [16, -4], [46, -4], [74, -4], [100, -4],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.12, 4.4, 6);
  const headGeo = new THREE.BoxGeometry(0.45, 0.25, 0.45);
  const poleInst = new THREE.InstancedMesh(poleGeo, mat.metal, lampCoords.length);
  const headInst = new THREE.InstancedMesh(headGeo, mat.lampGlow, lampCoords.length);
  poleInst.castShadow = true;

  lampCoords.forEach(([lu, lv], i) => {
    dummy.position.set(lu, 2.2, lv);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lu, 4.5, lv);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);
  });
  gridGroup.add(poleInst, headInst);

  // =========================================================
  // 5. AMBIENT WALKING NPC STUDENTS (3 Shared-Geo Agents)
  // =========================================================
  const npcShared = {
    headGeo: new THREE.BoxGeometry(0.38, 0.38, 0.38),
    torsoGeo: new THREE.BoxGeometry(0.54, 0.66, 0.3),
    limbGeo: new THREE.BoxGeometry(0.18, 0.6, 0.18),
    skinMat: new THREE.MeshLambertMaterial({ color: 0xf1c27d }),
    pantsMat: new THREE.MeshLambertMaterial({ color: 0x334155 }),
    shirts: [
      new THREE.MeshLambertMaterial({ color: 0x0ea5e9 }),
      new THREE.MeshLambertMaterial({ color: 0x10b981 }),
      new THREE.MeshLambertMaterial({ color: 0xf59e0b }),
    ],
  };

  const npcRoutes = [
    [[-2, 78], [16, 78], [16, 20], [-2, 20]],
    [[16, 13], [80, 13], [80, -14], [16, -14]],
    [[-55, 10], [-1, 10], [-1, -44], [-55, -44]],
  ];

  const npcs = npcRoutes.map((route, idx) => {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(npcShared.torsoGeo, npcShared.shirts[idx]);
    torso.position.y = 1.08;
    torso.castShadow = true;
    const head = new THREE.Mesh(npcShared.headGeo, npcShared.skinMat);
    head.position.y = 1.65;
    head.castShadow = true;
    const lLeg = new THREE.Mesh(npcShared.limbGeo, npcShared.pantsMat);
    lLeg.position.set(-0.14, 0.45, 0);
    const rLeg = new THREE.Mesh(npcShared.limbGeo, npcShared.pantsMat);
    rLeg.position.set(0.14, 0.45, 0);
    g.add(torso, head, lLeg, rLeg);
    g.position.set(route[0][0], 0, route[0][1]);
    gridGroup.add(g);
    return { group: g, lLeg, rLeg, route, wpIdx: 1, speed: 3.4 + idx * 0.35, phase: idx * 1.7 };
  });

  // =========================================================
  // 6. GUIDED GLOWING PATH & NEXT-CLASS GOLDEN BEACON
  // =========================================================
  const PATH_DOTS = 20;
  const pathGeo = new THREE.ConeGeometry(0.48, 0.9, 3);
  pathGeo.rotateX(Math.PI / 2);
  pathGeo.scale(1, 0.16, 1);
  const pathMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
  });
  const pathInst = new THREE.InstancedMesh(pathGeo, pathMat, PATH_DOTS);
  pathInst.visible = false;
  gridGroup.add(pathInst);

  const beaconGroup = new THREE.Group();
  beaconGroup.visible = false;
  gridGroup.add(beaconGroup);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  let beaconMesh = null;

  function setNextClassBeacon(lm) {
    if (beaconMesh) {
      beaconGroup.remove(beaconMesh);
      beaconMesh.geometry.dispose();
      beaconMesh = null;
    }
    if (!lm) {
      beaconGroup.visible = false;
      return;
    }
    const r = Math.max(lm.w, lm.d) * 0.65 + 2;
    beaconMesh = new THREE.Mesh(new THREE.RingGeometry(r, r + 1.4, 32), beaconMat);
    beaconMesh.rotation.x = -Math.PI / 2;
    beaconGroup.position.set(lm.u, 0.2, lm.v);
    beaconGroup.add(beaconMesh);
    beaconGroup.visible = true;
  }

  let pathTime = 0;
  function updateGuidedPath(playerX, playerZ, targetU, targetV, active, isNextClass = false) {
    pathInst.visible = active;
    if (!active) return;
    pathMat.color.setHex(isNextClass ? 0xfbbf24 : 0x38bdf8);

    const { u: pu, v: pv } = worldToGrid(playerX, playerZ);
    const du = targetU - pu;
    const dv = targetV - pv;
    const dist = Math.hypot(du, dv);
    const yaw = Math.atan2(du, dv);

    for (let i = 0; i < PATH_DOTS; i++) {
      const frac = ((i / PATH_DOTS) + (pathTime * 0.35)) % 1;
      const dAlong = frac * dist;
      if (dAlong < 2.2 || dAlong > dist - 2.0) {
        dummy.scale.set(0, 0, 0);
      } else {
        const s = 0.75 + 0.35 * Math.sin(frac * Math.PI);
        dummy.position.set(pu + (du / dist) * dAlong, 0.16, pv + (dv / dist) * dAlong);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(s, 1, s);
      }
      dummy.updateMatrix();
      pathInst.setMatrixAt(i, dummy.matrix);
    }
    pathInst.instanceMatrix.needsUpdate = true;
  }

  let elapsed = 0;
  function updateEnvironment(dt) {
    elapsed += dt;
    pathTime += dt;

    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      cl.mesh.position.x += cl.speed * dt;
      if (cl.mesh.position.x > 250) cl.mesh.position.x = -250;
    }
    for (let i = 0; i < wavingFlags.length; i++) {
      const f = wavingFlags[i];
      f.mesh.rotation.y = Math.sin(elapsed * 3.2 + f.phase) * 0.22;
    }
    // Subtle wind sway on pines & palms
    for (let i = 0; i < pineBase.length; i++) {
      const p = pineBase[i];
      dummy.position.set(p.u, 3.3 * p.s, p.v);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.rotation.set(Math.sin(elapsed * 1.4 + i) * 0.035, p.rot, Math.cos(elapsed * 1.1 + i) * 0.035);
      dummy.updateMatrix();
      foliageInst.setMatrixAt(i, dummy.matrix);
    }
    foliageInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < palmBase.length; i++) {
      const p = palmBase[i];
      dummy.position.set(p.u, 5.6, p.v);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(Math.PI + Math.sin(elapsed * 1.7 + i) * 0.05, p.rot, Math.cos(elapsed * 1.3 + i) * 0.04);
      dummy.updateMatrix();
      palmCrownInst.setMatrixAt(i, dummy.matrix);
    }
    palmCrownInst.instanceMatrix.needsUpdate = true;

    // Animated water shimmer
    mat.water.emissive.setHSL(0.55, 0.75, 0.08 + Math.sin(elapsed * 2.6) * 0.04);

    // Pulsing Unexus Next-Class golden beacon
    if (beaconGroup.visible && beaconMesh) {
      const p = 1 + Math.sin(elapsed * 4.0) * 0.06;
      beaconMesh.scale.set(p, p, 1);
      beaconMat.opacity = 0.55 + 0.35 * Math.sin(elapsed * 4.0);
    }

    // Update 3 ambient NPC students
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      const wp = npc.route[npc.wpIdx];
      const dx = wp[0] - npc.group.position.x;
      const dz = wp[1] - npc.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.6) {
        npc.wpIdx = (npc.wpIdx + 1) % npc.route.length;
      } else {
        const vx = (dx / d) * npc.speed * dt;
        const vz = (dz / d) * npc.speed * dt;
        npc.group.position.x += vx;
        npc.group.position.z += vz;
        npc.group.rotation.y = Math.atan2(dx, dz);
        const swing = Math.sin(elapsed * 6.5 + npc.phase) * 0.45;
        npc.lLeg.rotation.x = swing;
        npc.rLeg.rotation.x = -swing;
      }
    }
  }

  return {
    colliders,
    surfaceZones,
    updateEnvironment,
    updateGuidedPath,
    setNextClassBeacon,
  };
}
