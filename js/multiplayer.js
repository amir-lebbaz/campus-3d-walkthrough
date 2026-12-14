import * as THREE from 'three';

const SUPABASE_URL = 'https://mtuhuzmyhbemdfsbyhpf.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im10dWh1em15aGJlbWRmc2J5aHBmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5MjIxNDAsImV4cCI6MjA5MjQ5ODE0MH0.Pip_Y_FfjJvnOHxnAMNUlHMBLkGefVxH2dVMsXaIQ08';

const AVATAR_COLORS = [
  0x10b981, // emerald
  0xf59e0b, // amber
  0xec4899, // pink
  0x8b5cf6, // violet
  0xef4444, // red
  0x06b6d4, // cyan
];

function createNameTagSprite(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // Dark glass pill background
  const r = 36;
  ctx.fillStyle = 'rgba(12, 18, 30, 0.84)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 14, 360, 68, r);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px Cairo, Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 192, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.7, 0.68, 1);
  sprite.position.y = 2.55;
  return { sprite, tex, mat };
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class LiveCampusMultiplayer {
  constructor(scene, onCountChange) {
    this.scene = scene;
    this.onCountChange = onCountChange;
    this.id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : 'p-' + Math.random().toString(36).slice(2, 10);
    this.color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    this.name = 'طالب';

    this.channel = null;
    this.connected = false;
    this.remotes = new Map();
    this.lastSendTime = 0;
    this.lastState = null;

    // Shared geometries & materials for remote avatars (60 FPS budget)
    this.shared = {
      skinMat: new THREE.MeshLambertMaterial({ color: 0xf1c27d }),
      hairMat: new THREE.MeshLambertMaterial({ color: 0x1e293b }),
      pantsMat: new THREE.MeshLambertMaterial({ color: 0x334155 }),
      shoeMat: new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
      bagMat: new THREE.MeshLambertMaterial({ color: 0x0f172a }),
      shadowGeo: new THREE.CircleGeometry(0.46, 16),
      shadowMat: new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
      torsoGeo: new THREE.BoxGeometry(0.62, 0.72, 0.34),
      bagGeo: new THREE.BoxGeometry(0.46, 0.52, 0.2),
      headGeo: new THREE.BoxGeometry(0.42, 0.42, 0.42),
      hairGeo: new THREE.BoxGeometry(0.45, 0.16, 0.45),
      armGeo: new THREE.BoxGeometry(0.18, 0.62, 0.18),
      legGeo: new THREE.BoxGeometry(0.22, 0.66, 0.24),
      shoeGeo: new THREE.BoxGeometry(0.23, 0.12, 0.3),
    };
  }

  async connect(playerName, initialPos, initialYaw) {
    this.name = playerName || 'طالب';
    try {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        realtime: { params: { eventsPerSecond: 15 } },
      });

      this.channel = supabase.channel('pole2-live-campus', {
        config: {
          presence: { key: this.id },
          broadcast: { self: false },
        },
      });

      this.channel.on('presence', { event: 'sync' }, () => {
        try {
          const state = this.channel.presenceState();
          const keys = Object.keys(state);
          if (this.onCountChange) this.onCountChange(keys.length);

          // Ensure avatars exist for all present remote peers
          const activeIds = new Set();
          for (const key of keys) {
            if (key === this.id) continue;
            activeIds.add(key);
            const meta = state[key]?.[0];
            if (meta && !this.remotes.has(key)) {
              this._spawnRemote(key, meta.name || 'طالب', meta.color || AVATAR_COLORS[0], initialPos);
            }
          }

          // Clean up any departed peers
          for (const id of this.remotes.keys()) {
            if (!activeIds.has(id)) {
              this._removeRemote(id);
            }
          }
        } catch {
          // silent fallback
        }
      });

      this.channel.on('presence', { event: 'leave' }, ({ key }) => {
        if (key && key !== this.id) {
          this._removeRemote(key);
        }
      });

      this.channel.on('broadcast', { event: 'move' }, ({ payload }) => {
        if (!payload || payload.id === this.id) return;
        let rem = this.remotes.get(payload.id);
        if (!rem) {
          rem = this._spawnRemote(
            payload.id,
            payload.name || 'طالب',
            payload.color || AVATAR_COLORS[0],
            { x: payload.x, z: payload.z }
          );
        }
        rem.targetX = payload.x;
        rem.targetZ = payload.z;
        rem.targetYaw = payload.yaw;
        rem.isMoving = Boolean(payload.isMoving);
        rem.isRunning = Boolean(payload.isRunning);
      });

      this.channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          this.connected = true;
          try {
            await this.channel.track({
              id: this.id,
              name: this.name,
              color: this.color,
            });
            if (initialPos) {
              this.broadcastState(initialPos.x, initialPos.z, initialYaw, false, false, performance.now(), true);
            }
          } catch {
            // silent fallback
          }
        }
      });

      window.addEventListener('beforeunload', () => this.disconnect());
    } catch {
      // Silent fallback to 60 FPS solo mode if offline/blocked
      this.connected = false;
    }
  }

  disconnect() {
    try {
      if (this.channel) {
        this.channel.untrack();
        this.channel.unsubscribe();
      }
    } catch {
      // ignore
    }
  }

  _spawnRemote(id, name, colorHex, pos = { x: 0, z: 0 }) {
    const group = new THREE.Group();
    group.position.set(pos.x || 0, 0, pos.z || 0);
    this.scene.add(group);

    const bodyPivot = new THREE.Group();
    group.add(bodyPivot);

    const contactShadow = new THREE.Mesh(this.shared.shadowGeo, this.shared.shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.07;
    group.add(contactShadow);

    const jacketMat = new THREE.MeshLambertMaterial({ color: colorHex });

    const torso = new THREE.Mesh(this.shared.torsoGeo, jacketMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const backpack = new THREE.Mesh(this.shared.bagGeo, this.shared.bagMat);
    backpack.position.set(0, 1.14, -0.24);
    backpack.castShadow = true;
    bodyPivot.add(backpack);

    const head = new THREE.Mesh(this.shared.headGeo, this.shared.skinMat);
    head.position.y = 1.72;
    head.castShadow = true;
    bodyPivot.add(head);

    const hair = new THREE.Mesh(this.shared.hairGeo, this.shared.hairMat);
    hair.position.set(0, 1.9, -0.02);
    hair.castShadow = true;
    bodyPivot.add(hair);

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.42, 1.42, 0);
    const lArmMesh = new THREE.Mesh(this.shared.armGeo, jacketMat);
    lArmMesh.position.y = -0.26;
    lArmMesh.castShadow = true;
    leftArm.add(lArmMesh);
    bodyPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.42, 1.42, 0);
    const rArmMesh = new THREE.Mesh(this.shared.armGeo, jacketMat);
    rArmMesh.position.y = -0.26;
    rArmMesh.castShadow = true;
    rightArm.add(rArmMesh);
    bodyPivot.add(rightArm);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.16, 0.76, 0);
    const lLegMesh = new THREE.Mesh(this.shared.legGeo, this.shared.pantsMat);
    lLegMesh.position.y = -0.33;
    lLegMesh.castShadow = true;
    const lShoe = new THREE.Mesh(this.shared.shoeGeo, this.shared.shoeMat);
    lShoe.position.set(0, -0.7, 0.03);
    leftLeg.add(lLegMesh, lShoe);
    bodyPivot.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.16, 0.76, 0);
    const rLegMesh = new THREE.Mesh(this.shared.legGeo, this.shared.pantsMat);
    rLegMesh.position.y = -0.33;
    rLegMesh.castShadow = true;
    const rShoe = new THREE.Mesh(this.shared.shoeGeo, this.shared.shoeMat);
    rShoe.position.set(0, -0.7, 0.03);
    rightLeg.add(rLegMesh, rShoe);
    bodyPivot.add(rightLeg);

    const { sprite, tex, mat } = createNameTagSprite(name);
    group.add(sprite);

    const rem = {
      id,
      name,
      group,
      bodyPivot,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      jacketMat,
      tagTex: tex,
      tagMat: mat,
      targetX: pos.x || 0,
      targetZ: pos.z || 0,
      targetYaw: 0,
      isMoving: false,
      isRunning: false,
      animTime: 0,
      idleTime: 0,
    };
    this.remotes.set(id, rem);
    return rem;
  }

  _removeRemote(id) {
    const rem = this.remotes.get(id);
    if (!rem) return;
    this.scene.remove(rem.group);
    rem.jacketMat.dispose();
    rem.tagTex.dispose();
    rem.tagMat.dispose();
    this.remotes.delete(id);
  }

  broadcastState(x, z, yaw, isMoving, isRunning, nowMs, force = false) {
    if (!this.connected || !this.channel) return;
    const interval = isMoving ? 100 : 2000;
    if (!force && nowMs - this.lastSendTime < interval) return;
    this.lastSendTime = nowMs;

    try {
      this.channel.send({
        type: 'broadcast',
        event: 'move',
        payload: {
          id: this.id,
          name: this.name,
          color: this.color,
          x: Number(x.toFixed(2)),
          z: Number(z.toFixed(2)),
          yaw: Number(yaw.toFixed(3)),
          isMoving,
          isRunning,
        },
      });
    } catch {
      // silent fallback
    }
  }

  update(dt) {
    const alpha = 1 - Math.exp(-12 * dt);
    this.remotes.forEach((rem) => {
      rem.group.position.x = THREE.MathUtils.lerp(rem.group.position.x, rem.targetX, alpha);
      rem.group.position.z = THREE.MathUtils.lerp(rem.group.position.z, rem.targetZ, alpha);
      rem.group.rotation.y = lerpAngle(rem.group.rotation.y, rem.targetYaw, alpha);

      if (rem.isMoving) {
        const freq = rem.isRunning ? 13 : 8.5;
        const amp = rem.isRunning ? 0.85 : 0.55;
        rem.animTime += dt * freq;
        const swing = Math.sin(rem.animTime) * amp;
        rem.leftLeg.rotation.x = swing;
        rem.rightLeg.rotation.x = -swing;
        rem.leftArm.rotation.x = -swing * 0.8;
        rem.rightArm.rotation.x = swing * 0.8;
        rem.bodyPivot.position.y = Math.abs(Math.cos(rem.animTime)) * (rem.isRunning ? 0.08 : 0.04);
      } else {
        rem.idleTime += dt;
        const damp = Math.min(1, dt * 10);
        rem.leftLeg.rotation.x = THREE.MathUtils.lerp(rem.leftLeg.rotation.x, 0, damp);
        rem.rightLeg.rotation.x = THREE.MathUtils.lerp(rem.rightLeg.rotation.x, 0, damp);
        rem.leftArm.rotation.x = THREE.MathUtils.lerp(rem.leftArm.rotation.x, 0, damp);
        rem.rightArm.rotation.x = THREE.MathUtils.lerp(rem.rightArm.rotation.x, 0, damp);
        rem.bodyPivot.position.y = Math.sin(rem.idleTime * 2.2) * 0.016;
      }
    });
  }
}
