import * as THREE from 'three';
import { CAMPUS_BOUNDS, gridToWorld, worldToGrid } from './config.js';

export class StudentCharacter {
  constructor(scene, initialPos = { x: 0, z: 63 }, initialYaw = Math.PI) {
    this.group = new THREE.Group();
    this.group.position.set(initialPos.x, 0, initialPos.z);
    this.group.rotation.y = initialYaw;
    scene.add(this.group);

    this.radius = 0.55;
    this.walkSpeed = 7.5;
    this.runSpeed = 14.0;
    this.animTime = 0;
    this.idleTime = 0;
    this.prevSwingSign = 1;
    this.currentYaw = initialYaw;
    this.onStep = null;

    // Teleportation state
    this.teleportState = null;

    this._buildMesh();
  }

  _buildMesh() {
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const jacketMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const shoeMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const bagMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    // Ground contact shadow
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.07;
    this.group.add(contactShadow);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), jacketMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    this.bodyPivot.add(torso);

    // Backpack (on -Z back side since character faces +Z locally)
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.2), bagMat);
    backpack.position.set(0, 1.14, -0.24);
    backpack.castShadow = true;
    this.bodyPivot.add(backpack);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
    head.position.y = 1.72;
    head.castShadow = true;
    this.bodyPivot.add(head);

    // Hair cap
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.45), hairMat);
    hair.position.set(0, 1.9, -0.02);
    hair.castShadow = true;
    this.bodyPivot.add(hair);

    // Left Arm
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.42, 1.42, 0);
    const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), jacketMat);
    lArmMesh.position.y = -0.26;
    lArmMesh.castShadow = true;
    this.leftArm.add(lArmMesh);
    this.bodyPivot.add(this.leftArm);

    // Right Arm
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.42, 1.42, 0);
    const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), jacketMat);
    rArmMesh.position.y = -0.26;
    rArmMesh.castShadow = true;
    this.rightArm.add(rArmMesh);
    this.bodyPivot.add(this.rightArm);

    // Left Leg
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.16, 0.76, 0);
    const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.24), pantsMat);
    lLegMesh.position.y = -0.33;
    lLegMesh.castShadow = true;
    const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.3), shoeMat);
    lShoe.position.set(0, -0.7, 0.03);
    lShoe.castShadow = true;
    this.leftLeg.add(lLegMesh, lShoe);
    this.bodyPivot.add(this.leftLeg);

    // Right Leg
    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.16, 0.76, 0);
    const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.24), pantsMat);
    rLegMesh.position.y = -0.33;
    rLegMesh.castShadow = true;
    const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.12, 0.3), shoeMat);
    rShoe.position.set(0, -0.7, 0.03);
    rShoe.castShadow = true;
    this.rightLeg.add(rLegMesh, rShoe);
    this.bodyPivot.add(this.rightLeg);
  }

  teleportTo(x, z, yaw) {
    this.teleportState = {
      startX: this.group.position.x,
      startZ: this.group.position.z,
      targetX: x,
      targetZ: z,
      targetYaw: yaw,
      progress: 0,
      duration: 0.55,
    };
  }

  update(dt, input, cameraYaw, colliders, surfaceZones = []) {
    // Handle smooth teleport glide
    if (this.teleportState) {
      if (input.forward !== 0 || input.right !== 0) {
        this.teleportState = null;
      } else {
        const ts = this.teleportState;
        ts.progress += dt / ts.duration;
        const t = Math.min(ts.progress, 1);
        const ease = 1 - Math.pow(1 - t, 3);

        this.group.position.x = THREE.MathUtils.lerp(ts.startX, ts.targetX, ease);
        this.group.position.z = THREE.MathUtils.lerp(ts.startZ, ts.targetZ, ease);
        this.currentYaw = lerpAngle(this.currentYaw, ts.targetYaw, 0.2);
        this.group.rotation.y = this.currentYaw;

        this._animateLimbs(dt, true, true, surfaceZones);
        if (t >= 1) {
          this.teleportState = null;
        }
        return;
      }
    }

    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    let moveX = fwdX * input.forward + rightX * input.right;
    let moveZ = fwdZ * input.forward + rightZ * input.right;

    const len = Math.hypot(moveX, moveZ);
    const isMoving = len > 0.01;

    if (isMoving) {
      const analogMag = Math.min(1, len);
      moveX /= len;
      moveZ /= len;

      const speed = (input.run ? this.runSpeed : this.walkSpeed) * analogMag;
      const nextX = this.group.position.x + moveX * speed * dt;
      const nextZ = this.group.position.z + moveZ * speed * dt;

      if (!this._collides(nextX, this.group.position.z, colliders)) {
        this.group.position.x = nextX;
      }
      if (!this._collides(this.group.position.x, nextZ, colliders)) {
        this.group.position.z = nextZ;
      }

      const uv = worldToGrid(this.group.position.x, this.group.position.z);
      const clampedU = THREE.MathUtils.clamp(uv.u, CAMPUS_BOUNDS.minU, CAMPUS_BOUNDS.maxU);
      const clampedV = THREE.MathUtils.clamp(uv.v, CAMPUS_BOUNDS.minV, CAMPUS_BOUNDS.maxV);
      if (clampedU !== uv.u || clampedV !== uv.v) {
        const wPos = gridToWorld(clampedU, clampedV);
        this.group.position.x = wPos.x;
        this.group.position.z = wPos.z;
      }

      const targetYaw = Math.atan2(moveX, moveZ);
      this.currentYaw = lerpAngle(this.currentYaw, targetYaw, Math.min(1, dt * 12));
      this.group.rotation.y = this.currentYaw;
    }

    this._animateLimbs(dt, isMoving, input.run, surfaceZones);
  }

  _getSurface(surfaceZones) {
    const { u, v } = worldToGrid(this.group.position.x, this.group.position.z);
    for (let i = 0; i < surfaceZones.length; i++) {
      const z = surfaceZones[i];
      if (u >= z.minU && u <= z.maxU && v >= z.minV && v <= z.maxV) {
        return 'pavement';
      }
    }
    return 'grass';
  }

  _collides(x, z, colliders) {
    const { u, v } = worldToGrid(x, z);
    const r = this.radius;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (u + r > c.minU && u - r < c.maxU && v + r > c.minV && v - r < c.maxV) {
        return true;
      }
    }
    return false;
  }

  _animateLimbs(dt, isMoving, isRunning, surfaceZones) {
    if (isMoving) {
      const freq = isRunning ? 13 : 8.5;
      const amp = isRunning ? 0.85 : 0.55;
      this.animTime += dt * freq;

      const s = Math.sin(this.animTime);
      const sign = s >= 0 ? 1 : -1;
      if (sign !== this.prevSwingSign) {
        this.prevSwingSign = sign;
        if (this.onStep) this.onStep(this._getSurface(surfaceZones), isRunning);
      }

      const swing = s * amp;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
      this.leftArm.rotation.x = -swing * 0.8;
      this.rightArm.rotation.x = swing * 0.8;
      this.bodyPivot.position.y = Math.abs(Math.cos(this.animTime)) * (isRunning ? 0.08 : 0.04);
    } else {
      this.idleTime += dt;
      const damp = Math.min(1, dt * 10);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, damp);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, damp);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0, damp);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, 0, damp);
      // Subtle idle breathing
      this.bodyPivot.position.y = Math.sin(this.idleTime * 2.2) * 0.016;
    }
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
