(function (DB) {
  "use strict";

  class EffectsManager {
    constructor() {
      this.particles = [];
      this.sparks = [];
      this.popups = [];
      this.pickups = [];
      this.afterimages = [];
      this.lightning = [];
      this.shockwaves = [];
      this.scorchMarks = [];
      this.hitStopTimer = 0;
      this.shakeTime = 0;
      this.shakeStrength = 0;
      this.shakeEnabled = true;
      this.flashAlpha = 0;
      this.flashColor = "#ffffff";
      this.maxParticles = 110;
    }

    reset() {
      this.particles.length = 0;
      this.sparks.length = 0;
      this.popups.length = 0;
      this.pickups.length = 0;
      this.afterimages.length = 0;
      this.lightning.length = 0;
      this.shockwaves.length = 0;
      this.scorchMarks.length = 0;
      this.hitStopTimer = 0;
      this.shakeTime = 0;
      this.shakeStrength = 0;
      this.flashAlpha = 0;
    }

    addHitStop(duration = 0.05) {
      this.hitStopTimer = Math.max(this.hitStopTimer, duration);
    }

    addShake(strength, duration) {
      if (!this.shakeEnabled) return;
      this.shakeStrength = Math.max(this.shakeStrength, strength);
      this.shakeTime = Math.max(this.shakeTime, duration);
    }

    addFlash(color = "#ffffff", alpha = 0.55) {
      this.flashColor = color;
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    spawnSpark(x, y, frame = 3, scale = 1) {
      if (this.sparks.length > 24) this.sparks.shift();
      this.sparks.push({ x, y, frame, scale, life: 0.14, maxLife: 0.14 });
    }

    spawnBurst(x, y, color, count = 8, speed = 90) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = speed * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: Math.random() < 0.5 ? 2 : 3,
          color,
          life: 0.28 + Math.random() * 0.18,
          maxLife: 0.45,
          gravity: 220,
        });
      }
    }

    spawnDust(x, y, dir = 0) {
      for (let i = 0; i < 4; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        this.particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y - 2,
          vx: -dir * 35 + (Math.random() - 0.5) * 40,
          vy: -15 - Math.random() * 25,
          size: 3,
          color: "#d8c8b0",
          life: 0.22,
          maxLife: 0.22,
          gravity: 30,
        });
      }
    }

    spawnSkidDust(x, y, dir = 1) {
      for (let i = 0; i < 6; i++) {
        if (this.particles.length >= this.maxParticles) this.particles.shift();
        this.particles.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y - 2,
          vx: dir * (30 + Math.random() * 45),
          vy: -10 - Math.random() * 20,
          size: Math.random() < 0.5 ? 2 : 3,
          color: Math.random() < 0.5 ? "#c8b090" : "#e8d8c0",
          life: 0.24 + Math.random() * 0.12,
          maxLife: 0.36,
          gravity: 40,
        });
      }
    }

    spawnShockwave(x, y, maxR = 24, color = "#ffffff") {
      if (this.shockwaves.length > 12) this.shockwaves.shift();
      this.shockwaves.push({
        x,
        y,
        r: 4,
        maxR,
        color,
        life: 0.2,
        maxLife: 0.2,
      });
      this.spawnScorch(x, y + 6, Math.round(maxR * 0.7));
    }

    spawnScorch(x, y, width = 18) {
      if (this.scorchMarks.length > 16) this.scorchMarks.shift();
      this.scorchMarks.push({
        x,
        y,
        w: Math.max(8, Math.min(44, width)),
        life: 8.0,
        maxLife: 8.0,
      });
    }

    spawnAfterimage(x, y, sheet, frame, facing, isSSJ = false) {
      if (this.afterimages.length > 16) this.afterimages.shift();
      this.afterimages.push({
        x,
        y,
        sheet,
        frame,
        facing,
        isSSJ,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    spawnLightning(x, y) {
      if (this.lightning.length > 12) this.lightning.shift();
      const pts = [];
      let cx = x + (Math.random() - 0.5) * 20;
      let cy = y - 36 + (Math.random() - 0.5) * 16;
      pts.push({ x: cx, y: cy });
      for (let i = 0; i < 3; i++) {
        cx += (Math.random() - 0.5) * 14;
        cy += 8 + Math.random() * 8;
        pts.push({ x: cx, y: cy });
      }
      this.lightning.push({
        pts,
        color: Math.random() < 0.5 ? "#8cf4ff" : "#ffffff",
        life: 0.08,
      });
    }

    spawnPopup(x, y, text, color = "#ffd440") {
      if (this.popups.length > 18) this.popups.shift();
      this.popups.push({ x, y, text, color, vy: -32, life: 0.65, maxLife: 0.65 });
    }

    spawnPickup(x, y, kind = "ki") {
      this.pickups.push({
        x,
        y: y - 10,
        vy: -110,
        vx: (Math.random() - 0.5) * 45,
        kind,
        life: 12,
        bob: Math.random() * Math.PI * 2,
      });
    }

    update(dt, groundY) {
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) this.shakeStrength = 0;
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
      }

      // Afterimages fade
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const ai = this.afterimages[i];
        ai.life -= dt;
        if (ai.life <= 0) this.afterimages.splice(i, 1);
      }

      // Lightning arcs fade
      for (let i = this.lightning.length - 1; i >= 0; i--) {
        const lt = this.lightning[i];
        lt.life -= dt;
        if (lt.life <= 0) this.lightning.splice(i, 1);
      }

      // Shockwaves expand
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        const prog = 1 - sw.life / sw.maxLife;
        sw.r = 4 + prog * (sw.maxR - 4);
      }

      // Ground scorch marks slowly fade
      for (let i = this.scorchMarks.length - 1; i >= 0; i--) {
        this.scorchMarks[i].life -= dt;
        if (this.scorchMarks[i].life <= 0) this.scorchMarks.splice(i, 1);
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        this.sparks[i].life -= dt;
        if (this.sparks[i].life <= 0) this.sparks.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          this.popups.splice(i, 1);
          continue;
        }
        pop.y += pop.vy * dt;
      }

      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const orb = this.pickups[i];
        orb.life -= dt;
        if (orb.life <= 0) {
          this.pickups.splice(i, 1);
          continue;
        }
        orb.bob += dt * 5;
        if (!orb.anchored) {
          orb.vy += 420 * dt;
          orb.x += orb.vx * dt;
          orb.y += orb.vy * dt;
          let surfY = groundY;
          if (DB.Environment) {
            const ty = DB.Environment.getTerrainY(orb.x);
            surfY = ty !== null ? ty : groundY;
            for (const p of DB.Environment.platforms) {
              if (orb.x >= p.x && orb.x <= p.x + p.w && orb.y - 6 <= p.y && p.y < surfY) {
                surfY = p.y;
              }
            }
          }
          if (orb.y >= surfY - 8) {
            orb.y = surfY - 8;
            orb.vy = 0;
            orb.vx *= 0.8;
          }
        }
      }
    }

    getShakeOffset() {
      if (!this.shakeEnabled || this.shakeTime <= 0) return { x: 0, y: 0 };
      return {
        x: Math.round((Math.random() - 0.5) * 2 * this.shakeStrength),
        y: Math.round((Math.random() - 0.5) * 2 * this.shakeStrength),
      };
    }

    drawAura(ctx, x, y, gold, time) {
      const sheet = DB.Assets.effects;
      if (!sheet) return;
      const cell = gold ? 6 : 5;
      const bob = Math.sin(time * 24) * 2;
      ctx.save();
      ctx.globalAlpha = 0.76 + Math.sin(time * 30) * 0.15;
      ctx.drawImage(sheet, cell * 32, 0, 32, 32, Math.round(x - 24), Math.round(y - 50 + bob), 48, 52);
      // Secondary outer pulse
      ctx.globalAlpha = 0.32 + Math.cos(time * 18) * 0.12;
      ctx.drawImage(sheet, cell * 32, 0, 32, 32, Math.round(x - 27), Math.round(y - 54 + bob), 54, 58);
      ctx.restore();
    }

    render(ctx, camX, assets) {
      const sheet = assets.effects;

      // Afterimages (Zanzoken ghost trails)
      for (const ai of this.afterimages) {
        if (!ai.sheet) continue;
        const alpha = (ai.life / ai.maxLife) * 0.45;
        const sx = Math.round(ai.x - camX);
        const sy = Math.round(ai.y);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sx, sy);
        ctx.scale(ai.facing, 1);
        ctx.drawImage(ai.sheet, ai.frame * 64, 0, 64, 64, -32, -56, 64, 64);
        ctx.restore();
      }

      // Ground shockwaves
      for (const sw of this.shockwaves) {
        const sx = Math.round(sw.x - camX);
        const sy = Math.round(sw.y);
        const alpha = sw.life / sw.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, Math.round(sw.r), Math.round(sw.r * 0.35), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Ground scorch / impact cracks
      for (const sc of this.scorchMarks) {
        const sx = Math.round(sc.x - camX);
        const sy = Math.round(sc.y);
        const alpha = Math.min(0.45, (sc.life / sc.maxLife) * 0.6);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#180e0a";
        ctx.fillRect(sx - Math.round(sc.w / 2), sy - 1, sc.w, 3);
        ctx.fillRect(sx - Math.round(sc.w / 3), sy - 2, Math.round((sc.w * 2) / 3), 5);
        ctx.restore();
      }

      // Pickups (Ki, Senzu HP, and rare 4-Star Dragon Orb!)
      for (const orb of this.pickups) {
        if (orb.life < 2 && Math.floor(orb.life * 10) % 2 === 0) continue;
        const sx = Math.round(orb.x - camX);
        const sy = Math.round(orb.y + Math.sin(orb.bob) * 2);
        if (orb.kind === "dragon") {
          ctx.save();
          // Golden aura pulse
          ctx.fillStyle = "rgba(255, 224, 72, 0.35)";
          ctx.beginPath();
          ctx.arc(sx, sy, 10 + Math.sin(orb.bob * 1.5) * 1.5, 0, Math.PI * 2);
          ctx.fill();
          // Crisp Dragon Ball sphere
          ctx.fillStyle = "#180e14";
          ctx.fillRect(sx - 6, sy - 6, 12, 12);
          ctx.fillStyle = "#f28e10";
          ctx.fillRect(sx - 5, sy - 5, 10, 10);
          ctx.fillStyle = "#ffca2c";
          ctx.fillRect(sx - 4, sy - 4, 8, 8);
          ctx.fillStyle = "#fff8b8";
          ctx.fillRect(sx - 3, sy - 3, 2, 2);
          // 4 tiny crimson stars
          ctx.fillStyle = "#d82020";
          ctx.fillRect(sx - 2, sy - 1, 2, 2);
          ctx.fillRect(sx + 1, sy - 2, 2, 2);
          ctx.fillRect(sx - 1, sy + 2, 2, 2);
          ctx.fillRect(sx + 2, sy + 1, 2, 2);
          ctx.restore();
        } else if (sheet) {
          const cell = orb.kind === "hp" ? 8 : 7;
          ctx.drawImage(sheet, cell * 32, 0, 32, 32, sx - 12, sy - 12, 24, 24);
        }
      }

      // Sparks
      if (sheet) {
        for (const sp of this.sparks) {
          const sx = Math.round(sp.x - camX);
          const sy = Math.round(sp.y);
          const sz = Math.round(28 * sp.scale);
          ctx.drawImage(sheet, sp.frame * 32, 0, 32, 32, sx - sz / 2, sy - sz / 2, sz, sz);
        }
      }

      // Lightning arcs
      for (const lt of this.lightning) {
        ctx.save();
        ctx.strokeStyle = lt.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < lt.pts.length; i++) {
          const px = Math.round(lt.pts[i].x - camX);
          const py = Math.round(lt.pts[i].y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Pixel particles
      for (const p of this.particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
      }

      // Damage / Score popups
      ctx.font = "bold 9px 'Courier New', monospace";
      ctx.textAlign = "center";
      for (const pop of this.popups) {
        const sx = Math.round(pop.x - camX);
        const sy = Math.round(pop.y);
        ctx.fillStyle = "#000000";
        ctx.fillText(pop.text, sx + 1, sy + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, sx, sy);
      }
      ctx.textAlign = "left";
    }

    renderFlash(ctx, w, h) {
      if (this.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = this.flashAlpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
  }

  DB.Effects = new EffectsManager();
})(window.DB = window.DB || {});
