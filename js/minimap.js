import {
  DEFAULT_LANDMARKS,
  DEFAULT_ROADS,
  worldToGrid,
} from './config.js';

function getFootprintStyle(lm) {
  const n = (lm.nameAr || '').toLowerCase();
  if (n.includes('المكتبة') || n.includes('مكتبة')) {
    return { fill: '#f59e0b', stroke: '#fde68a' }; // amber
  }
  if (n.includes('البوابة') || n.includes('بوابة') || lm.kind === 'gate') {
    return { fill: '#38bdf8', stroke: '#bae6fd' }; // sky
  }
  if (n.includes('الساحة') || n.includes('ساحة') || lm.kind === 'courtyard') {
    return { fill: 'rgba(34, 197, 94, 0.35)', stroke: '#4ade80' }; // green plaza
  }
  if (n.includes('الاداري') || n.includes('الإدارة') || n.includes('نيابة') || n.includes('إداري') || lm.kind === 'admin') {
    return { fill: '#6366f1', stroke: '#c7d2fe' }; // indigo
  }
  if (n.includes('مخابر') || n.includes('مخبر') || n.includes('الاعلام الالي') || lm.kind === 'labs') {
    return { fill: '#06b6d4', stroke: '#a5f3fc' }; // cyan
  }
  if (n.includes('مدرج') || n.includes('amphi') || lm.kind === 'amphi') {
    return { fill: '#ec4899', stroke: '#fbcfe8' }; // rose
  }
  return { fill: '#64748b', stroke: '#cbd5e1' }; // slate classrooms
}

function shortLabel(nameAr) {
  return (nameAr || '')
    .replace('كلية العلوم - ', '')
    .replace('المجمع البيداغوجي_', 'مجمع ')
    .replace('نيابة رئاسة الجامعة المكلفة بالبحث العلمي', 'نيابة البحث')
    .replace('معهد العلوم وتقنيات النشاطات البدنية', 'معهد الرياضة')
    .replace('وحدة البحث في النباتات الطبية', 'النباتات الطبية')
    .replace('مجمع مخابر قسم هندسة ميكانيكية', 'مخابر الميكانيك')
    .replace('كلية الرياضيات و الاعلام الالي', 'الرياضيات والإعلام الآلي');
}

export class CampusRadarMiniMap {
  constructor(canvasEl, wrapperEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.wrapper = wrapperEl;
    this.expanded = false;
    this.targetLandmark = null;
    this.pulseTime = 0;

    // Pre-render static campus vector map (1:1 campus u,v space) to offscreen canvas
    // Campus bounds: u in [-125, 135] (260u), v in [-115, 115] (230v)
    this.pxPerUnit = 3; // 3px per campus unit -> 840x840 crisp offscreen buffer
    this.offSize = 840;
    this.offOrigin = this.offSize / 2;

    this.mapCanvas = document.createElement('canvas');
    this.mapCanvas.width = this.offSize;
    this.mapCanvas.height = this.offSize;
    this._renderStaticCampus();

    this.wrapper.addEventListener('click', (e) => {
      e.stopPropagation();
      this.expanded = !this.expanded;
      this.wrapper.classList.toggle('expanded', this.expanded);
    });
  }

  setTarget(landmark) {
    this.targetLandmark = landmark || null;
    this.arrivedTimer = 0;
  }

  _renderStaticCampus() {
    const ctx = this.mapCanvas.getContext('2d');
    const s = this.pxPerUnit;
    const ox = this.offOrigin;
    const oy = this.offOrigin;

    ctx.clearRect(0, 0, this.offSize, this.offSize);

    // Subtle campus perimeter outline (u: -114..126, v: -106..104)
    ctx.save();
    ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(ox - 114 * s, oy - 106 * s, 240 * s, 210 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Roads & Walkways
    for (const r of DEFAULT_ROADS) {
      ctx.save();
      ctx.translate(ox + r.u * s, oy + r.v * s);
      ctx.rotate((-(r.rot || 0) * Math.PI) / 180);
      const rw = r.length * s;
      const rh = r.width * s;
      ctx.fillStyle = r.type === 'walkway' ? 'rgba(203, 213, 225, 0.45)' : 'rgba(71, 85, 105, 0.85)';
      ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
      if (r.type !== 'walkway') {
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(-rw / 2, 0);
        ctx.lineTo(rw / 2, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Building footprints
    for (const lm of DEFAULT_LANDMARKS) {
      const style = getFootprintStyle(lm);
      ctx.save();
      ctx.translate(ox + lm.u * s, oy + lm.v * s);
      ctx.rotate((-(lm.rot || 0) * Math.PI) / 180);
      const bw = lm.w * s;
      const bd = lm.d * s;
      ctx.fillStyle = style.fill;
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-bw / 2, -bd / 2, bw, bd);
      ctx.strokeRect(-bw / 2, -bd / 2, bw, bd);
      ctx.restore();
    }
  }

  update(playerX, playerZ, cameraYaw, dt = 0.016) {
    this.pulseTime += dt;
    const size = this.canvas.width;
    const half = size / 2;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, size, size);

    // Dark translucent radar backdrop
    ctx.fillStyle = 'rgba(10, 16, 28, 0.88)';
    ctx.fillRect(0, 0, size, size);

    // Exact 1:1 campus (u, v) coordinates of player
    const { u: playerU, v: playerV } = worldToGrid(playerX, playerZ);

    // Clear target ring ~1.8s after player arrives at destination
    if (this.targetLandmark) {
      const distUV = Math.hypot(playerU - this.targetLandmark.u, playerV - this.targetLandmark.v);
      const threshold = Math.max(this.targetLandmark.w, this.targetLandmark.d) * 0.65 + 8;
      if (distUV < threshold) {
        this.arrivedTimer = (this.arrivedTimer || 0) + dt;
        if (this.arrivedTimer > 1.8) {
          this.targetLandmark = null;
          this.arrivedTimer = 0;
        }
      }
    }

    const viewUnits = this.expanded ? 195 : 115;
    const scale = size / viewUnits;

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 1, 0, Math.PI * 2);
    ctx.clip();

    // Subtle radar range rings
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    [0.33, 0.66].forEach((r) => {
      ctx.beginPath();
      ctx.arc(half, half, half * r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Draw pre-rendered 1:1 campus vector map centered on (playerU, playerV)
    const drawScale = scale / this.pxPerUnit;
    const srcX = this.offOrigin + playerU * this.pxPerUnit;
    const srcY = this.offOrigin + playerV * this.pxPerUnit;

    ctx.save();
    ctx.translate(half, half);
    ctx.scale(drawScale, drawScale);
    ctx.drawImage(this.mapCanvas, -srcX, -srcY);
    ctx.restore();

    // Draw short readable labels on key landmarks (when expanded, or nearby)
    ctx.font = this.expanded ? 'bold 9px Cairo, sans-serif' : 'bold 8px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lm of DEFAULT_LANDMARKS) {
      const isGeneric = lm.nameAr === 'ساحة جديدة' || lm.nameAr === 'قاعات تدريس' || lm.nameAr === 'مخبر جديد';
      if (isGeneric && (!this.targetLandmark || this.targetLandmark.id !== lm.id)) continue;

      const lx = half + (lm.u - playerU) * scale;
      const ly = half + (lm.v - playerV) * scale;
      if (lx < -20 || lx > size + 20 || ly < -20 || ly > size + 20) continue;

      const txt = shortLabel(lm.nameAr);
      ctx.fillStyle = 'rgba(10, 16, 28, 0.72)';
      const tw = ctx.measureText(txt).width + 6;
      ctx.fillRect(lx - tw / 2, ly - 6, tw, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(txt, lx, ly);
    }

    // Pulsing target ring for Fast Teleport destination
    if (this.targetLandmark) {
      const tx = half + (this.targetLandmark.u - playerU) * scale;
      const ty = half + (this.targetLandmark.v - playerV) * scale;
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 5);
      const baseR = (Math.max(this.targetLandmark.w, this.targetLandmark.d) * 0.55) * scale;
      const ringR = baseR + pulse * 6;

      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.95 - pulse * 0.45).toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(8, ringR), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Camera forward direction in (u, v) space for 1:1 FOV cone & player arrow
    const fwdWorldX = -Math.sin(cameraYaw);
    const fwdWorldZ = -Math.cos(cameraYaw);
    const { u: fwdU, v: fwdV } = worldToGrid(fwdWorldX, fwdWorldZ);
    const arrowAngle = Math.atan2(fwdU, -fwdV);

    // Soft FOV cone
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(arrowAngle);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 42, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
    ctx.closePath();
    ctx.fill();

    // Crisp directional player arrow
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(6, 6.5);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
