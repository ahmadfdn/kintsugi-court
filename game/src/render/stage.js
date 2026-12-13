// High-DPI Canvas 2D battle stage: painted backdrops, spotlight halos, sprites, Crack veins, Gild barrier, and VFX.

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export function getHeroAnchor() {
  return { x: 205, y: 326 };
}

export function getEnemyAnchors(count) {
  if (count <= 1) return [{ x: 960, y: 344 }];
  if (count === 2) return [{ x: 806, y: 334 }, { x: 1082, y: 322 }];
  return [{ x: 644, y: 332 }, { x: 896, y: 318 }, { x: 1126, y: 334 }];
}

export class StageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = new Map();
    this.particles = [];
    this.slashes = [];
    this.popups = [];
    this.motes = [];
    this.time = 0;
    this.shake = 0;
    this.heroRecoil = 0;
    this.enemyRecoils = [0, 0, 0];
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    for (let i = 0; i < 32; i += 1) {
      this.motes.push({
        x: (i * 197) % STAGE_WIDTH,
        y: (i * 113) % 460,
        r: 1.5 + (i % 3) * 0.9,
        speed: 8 + (i % 5) * 4,
        phase: i * 0.9,
      });
    }
  }

  async preloadAssets(assetPaths) {
    await Promise.all(
      Object.entries(assetPaths).map(
        ([key, src]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => { this.images.set(key, img); resolve(); };
            img.onerror = () => resolve();
            img.src = src;
          })
      )
    );
  }

  triggerFx(fxEvents, enemyCount) {
    const hero = getHeroAnchor();
    const anchors = getEnemyAnchors(enemyCount);

    for (const evt of fxEvents) {
      if (evt.kind === 'enemy_hit' || evt.kind === 'shatter') {
        const anchor = anchors[evt.enemyIndex] || anchors[0];
        this.heroRecoil = -18;
        this.enemyRecoils[evt.enemyIndex] = 16;
        const isShatter = evt.kind === 'shatter';
        if (isShatter && !this.reducedMotion) this.shake = 10;

        this.slashes.push({
          x: anchor.x,
          y: anchor.y - 72,
          angle: isShatter ? -0.35 : -0.55 + Math.random() * 0.3,
          life: isShatter ? 0.65 : 0.42,
          maxLife: isShatter ? 0.65 : 0.42,
          color: isShatter ? '#f5cf63' : '#e4563a',
          width: isShatter ? 185 : 135,
        });

        const burstCount = isShatter ? 26 : 12;
        for (let i = 0; i < burstCount; i += 1) {
          const ang = (Math.PI * 2 * i) / burstCount + Math.random() * 0.3;
          const spd = (isShatter ? 180 : 110) + Math.random() * 140;
          this.particles.push({
            x: anchor.x,
            y: anchor.y - 70,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 45,
            size: isShatter ? 4.5 + Math.random() * 4 : 3 + Math.random() * 2.5,
            life: isShatter ? 0.85 : 0.55,
            maxLife: isShatter ? 0.85 : 0.55,
            color: i % 2 === 0 ? '#f5cf63' : '#d84a32',
          });
        }

        this.popups.push({
          x: anchor.x - (isShatter ? 80 : 12),
          y: anchor.y - (isShatter ? 132 : 118),
          text: evt.label,
          color: isShatter ? '#ffe07d' : '#fff5e4',
          stroke: isShatter ? '#7a2514' : '#17284a',
          scale: isShatter ? 1.28 : 1.05,
          life: 1.1,
          maxLife: 1.1,
        });
      } else if (evt.kind === 'enemy_crack') {
        const anchor = anchors[evt.enemyIndex] || anchors[0];
        this.popups.push({
          x: anchor.x + 26, y: anchor.y - 108, text: evt.label,
          color: '#f7c952', stroke: '#17284a', scale: 0.96, life: 0.95, maxLife: 0.95,
        });
      } else if (evt.kind === 'player_block' || evt.kind === 'player_status' || evt.kind === 'player_heal') {
        this.popups.push({
          x: hero.x + 85, y: hero.y - 122, text: evt.label,
          color: evt.color || '#7de0ff', stroke: '#13203d', scale: 1.0, life: 0.95, maxLife: 0.95,
        });
      } else if (evt.kind === 'player_hit') {
        if (!this.reducedMotion) this.shake = 7;
        this.heroRecoil = 14;
        this.popups.push({
          x: hero.x, y: hero.y - 135, text: evt.label,
          color: '#ff8a73', stroke: '#40110c', scale: 1.15, life: 1.0, maxLife: 1.0,
        });
      }
    }
  }

  seedShowcaseFx(enemyIndex = 0, enemyCount = 3) {
    const hero = getHeroAnchor();
    const anchor = getEnemyAnchors(enemyCount)[enemyIndex];
    this.slashes = [
      {
        x: anchor.x,
        y: anchor.y - 78,
        angle: -0.4,
        life: 0.45,
        maxLife: 0.65,
        color: '#ffe07d',
        width: enemyCount === 1 ? 235 : 195,
      },
    ];
    this.particles = [];
    for (let i = 0; i < 24; i += 1) {
      const ang = (Math.PI * 2 * i) / 24;
      const dist = 22 + (i % 4) * 20;
      this.particles.push({
        x: anchor.x + Math.cos(ang) * dist,
        y: anchor.y - 76 + Math.sin(ang) * dist * 0.78,
        vx: 0,
        vy: 0,
        size: 3.5 + (i % 3) * 1.6,
        life: 0.6,
        maxLife: 0.85,
        color: i % 3 === 0 ? '#e4563a' : '#ffe07d',
      });
    }
    this.popups = [
      {
        x: enemyCount === 1 ? 660 : 475,
        y: 184,
        text: enemyCount === 1 ? 'SHATTER -20!' : 'SHATTER -18!',
        color: '#ffe285',
        stroke: '#5e1a0d',
        scale: 1.32,
        life: 0.95,
        maxLife: 1.1,
      },
      {
        x: hero.x + 126,
        y: hero.y - 118,
        text: enemyCount === 1 ? '+12 GILD' : '+8 GILD',
        color: '#ffe07d',
        stroke: '#162547',
        scale: 1.08,
        life: 0.95,
        maxLife: 1.1,
      },
    ];
  }

  step(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 28);
    this.heroRecoil *= Math.pow(0.02, dt);
    for (let i = 0; i < this.enemyRecoils.length; i += 1) {
      this.enemyRecoils[i] *= Math.pow(0.02, dt);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      if (!this.reducedMotion) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (!this.reducedMotion) pop.y -= 28 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  drawBackdrop(key) {
    const ctx = this.ctx;
    const img = this.images.get(key);
    if (img) {
      ctx.drawImage(img, 0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
      grad.addColorStop(0, '#1f3056');
      grad.addColorStop(1, '#0e172c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    }

    // Subtle warm sky-light rays from upper center
    const lantern = ctx.createRadialGradient(640, 120, 40, 640, 220, 560);
    lantern.addColorStop(0, 'rgba(255, 224, 140, 0.14)');
    lantern.addColorStop(1, 'rgba(12, 22, 46, 0)');
    ctx.fillStyle = lantern;
    ctx.fillRect(0, 0, STAGE_WIDTH, 480);

    // Rich lower cobalt gradient behind hand tray for stark card contrast
    const trayShade = ctx.createLinearGradient(0, 390, 0, STAGE_HEIGHT);
    trayShade.addColorStop(0, 'rgba(10, 18, 38, 0)');
    trayShade.addColorStop(0.45, 'rgba(10, 18, 38, 0.65)');
    trayShade.addColorStop(1, 'rgba(8, 14, 30, 0.94)');
    ctx.fillStyle = trayShade;
    ctx.fillRect(0, 390, STAGE_WIDTH, STAGE_HEIGHT - 390);

    for (const m of this.motes) {
      const x = (m.x + this.time * m.speed * 0.4) % STAGE_WIDTH;
      const y = m.y + Math.sin(this.time * 1.1 + m.phase) * 7;
      const alpha = 0.28 + 0.22 * Math.sin(this.time * 1.8 + m.phase);
      ctx.fillStyle = `rgba(255, 218, 118, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSpotlightHalo(x, y, radius, color) {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(x, y - radius * 0.48, radius * 0.12, x, y - radius * 0.48, radius * 0.92);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - radius * 0.48, radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlinth(x, y, radiusX, accent) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 14, 30, 0.56)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, radiusX * 1.04, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, radiusX * 0.92, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawCrackVeins(x, y, stacks, size) {
    if (stacks <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    const glow = Math.min(1, 0.5 + stacks * 0.12);
    ctx.strokeStyle = `rgba(255, 218, 102, ${glow.toFixed(2)})`;
    ctx.shadowColor = '#ffb72b';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.4;
    const branches = Math.min(5, stacks);
    for (let i = 0; i < branches; i += 1) {
      const ox = (i - 2) * 14;
      const oy = -size * 0.52 + (i % 2) * 18;
      ctx.beginPath();
      ctx.moveTo(x + ox - 8, y + oy - 16);
      ctx.lineTo(x + ox + 5, y + oy);
      ctx.lineTo(x + ox - 4, y + oy + 14);
      ctx.lineTo(x + ox + 10, y + oy + 26);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawStandee(spriteKey, x, y, drawSize, { bobOffset = 0, tint = null } = {}) {
    const ctx = this.ctx;
    const img = this.images.get(spriteKey);
    const bob = this.reducedMotion ? 0 : Math.sin(this.time * 2.4 + bobOffset) * 3.2;

    ctx.save();
    if (tint) ctx.filter = tint;
    if (img) {
      ctx.drawImage(img, x - drawSize / 2, y - drawSize + 14 + bob, drawSize, drawSize);
    } else {
      ctx.fillStyle = '#e8dfd0';
      ctx.beginPath();
      ctx.arc(x, y - drawSize * 0.45 + bob, drawSize * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawGildShield(x, y, block, gild) {
    if (block <= 0 && gild <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = gild > 0 ? 'rgba(255, 224, 125, 0.85)' : 'rgba(122, 203, 255, 0.72)';
    ctx.lineWidth = 2.8;
    ctx.shadowColor = gild > 0 ? '#e5b84b' : '#57b8ff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    const r = 86;
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = x + Math.cos(a) * r;
      const py = y - 84 + Math.sin(a) * (r * 1.08);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  drawAimArc(from, to) {
    if (!from || !to) return;
    const ctx = this.ctx;
    ctx.save();
    const cx = (from.x + to.x) * 0.5;
    const cy = Math.min(from.y, to.y) - 125;

    ctx.strokeStyle = 'rgba(255, 218, 102, 0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.shadowColor = '#f5b832';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(cx, cy, to.x, to.y);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(to.x, to.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderCombat(combat, { showTargetArc = false } = {}) {
    const ctx = this.ctx;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const targetW = Math.round(STAGE_WIDTH * dpr);
    const targetH = Math.round(STAGE_HEIGHT * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    if (this.shake > 0.2 && !this.reducedMotion) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    const bgKey = combat && combat.isBoss ? 'arena-boss' : 'arena-kiln';
    this.drawBackdrop(bgKey);

    if (combat) {
      const hero = getHeroAnchor();
      this.drawSpotlightHalo(hero.x, hero.y, 170, 'rgba(255, 224, 140, 0.22)');
      this.drawPlinth(hero.x, hero.y, 74, 'rgba(232, 189, 86, 0.72)');
      this.drawStandee('hero-mender', hero.x + this.heroRecoil, hero.y, 178, { bobOffset: 0 });
      this.drawGildShield(hero.x, hero.y, combat.playerBlock, combat.playerGild);

      const anchors = getEnemyAnchors(combat.enemies.length);
      const baseSize = combat.enemies.length >= 3 ? 156 : 168;
      for (let i = 0; i < combat.enemies.length; i += 1) {
        const enemy = combat.enemies[i];
        if (enemy.hp <= 0) continue;
        const pos = anchors[i];
        const isSelected = i === combat.selectedTargetIndex;
        const size = Math.round(baseSize * enemy.scale);
        this.drawSpotlightHalo(
          pos.x, pos.y, size * 0.95,
          enemy.isBoss ? 'rgba(255, 196, 86, 0.30)' : isSelected ? 'rgba(255, 214, 120, 0.22)' : 'rgba(110, 165, 255, 0.14)'
        );
        this.drawPlinth(
          pos.x, pos.y, enemy.isBoss ? 102 : 70,
          isSelected ? 'rgba(255, 214, 102, 0.95)' : 'rgba(130, 165, 224, 0.48)'
        );
        this.drawStandee(enemy.sprite, pos.x + (this.enemyRecoils[i] || 0), pos.y, size, {
          bobOffset: i * 1.4 + 0.7,
          tint: enemy.tint,
        });
        this.drawCrackVeins(pos.x, pos.y, enemy.crack, size);
      }

      if (showTargetArc) {
        const target = anchors[combat.selectedTargetIndex] || anchors[0];
        if (target) this.drawAimArc({ x: 350, y: 492 }, { x: target.x, y: target.y - 74 });
      }
    }

    for (const s of this.slashes) {
      const p = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = p;
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 7 * p + 2;
      ctx.beginPath();
      ctx.moveTo(-s.width * 0.5, 16);
      ctx.quadraticCurveTo(0, -28, s.width * 0.5, -10);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pop of this.popups) {
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(24 * pop.scale)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = pop.stroke;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  renderTitleBackdrop(isBossScene = false) {
    const ctx = this.ctx;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const targetW = Math.round(STAGE_WIDTH * dpr);
    const targetH = Math.round(STAGE_HEIGHT * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    this.drawBackdrop(isBossScene ? 'arena-boss' : 'arena-kiln');
    this.drawSpotlightHalo(220, 500, 190, 'rgba(255, 224, 140, 0.22)');
    this.drawPlinth(220, 500, 90, 'rgba(232, 189, 86, 0.72)');
    this.drawStandee('hero-mender', 220, 500, 232, { bobOffset: 0 });
    if (!isBossScene) {
      this.drawSpotlightHalo(1040, 492, 220, 'rgba(255, 190, 92, 0.25)');
      this.drawPlinth(1040, 492, 110, 'rgba(216, 74, 50, 0.72)');
      this.drawStandee('boss-sovereign', 1040, 492, 265, { bobOffset: 1.5 });
    }
    ctx.restore();
  }
}
