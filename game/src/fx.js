// Visual effects: a particle canvas over the table, floating damage
// numbers, screen shake on heavy blows, and suit-coloured resonance
// bursts. All timing is frame-based; nothing here touches game state.

export class ParticleField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.ambient = [];
    this.frame = 0;
    // Slow drifting motes so the deep-sea table always feels alive.
    for (let i = 0; i < 46; i += 1) {
      this.ambient.push({
        x: (i * 173) % 1280,
        y: (i * 97) % 480,
        r: 1 + (i % 3),
        drift: 0.12 + (i % 5) * 0.05,
        hue: [200, 24, 130, 270][i % 4],
      });
    }
  }

  burst(x, y, colour, count = 22, speed = 3.2) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (i % 7) * 0.13;
      const v = speed * (0.4 + ((i * 37) % 10) / 14);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 0.8,
        life: 34 + (i % 18),
        maxLife: 52,
        colour,
        r: 1.6 + (i % 4),
      });
    }
  }

  ring(x, y, colour) {
    for (let i = 0; i < 40; i += 1) {
      const angle = (i / 40) * Math.PI * 2;
      this.particles.push({
        x: x + Math.cos(angle) * 14,
        y: y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * 2.6,
        vy: Math.sin(angle) * 2.6,
        life: 30, maxLife: 30, colour, r: 2.4,
      });
    }
  }

  step() {
    this.frame += 1;
    const { ctx } = this;
    ctx.clearRect(0, 0, 1280, 480);
    for (const mote of this.ambient) {
      mote.y -= mote.drift;
      mote.x += Math.sin((this.frame + mote.y) / 40) * 0.18;
      if (mote.y < -4) mote.y = 484;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${mote.hue}, 85%, 72%, 0.28)`;
      ctx.fill();
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy;
      p.vy += 0.055;
      p.vx *= 0.965;
      p.life -= 1;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * alpha + 0.4, 0, Math.PI * 2);
      ctx.fillStyle = p.colour;
      ctx.globalAlpha = alpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

// Floating combat text anchored over a table zone.
export function floatText(layer, x, y, text, className) {
  const el = document.createElement('div');
  el.className = `float-num ${className || ''}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

export function shakeStage(stage, strength = 6) {
  stage.classList.remove('shake');
  stage.style.setProperty('--shake', `${strength}px`);
  void stage.offsetWidth; // restart the CSS animation
  stage.classList.add('shake');
  setTimeout(() => stage.classList.remove('shake'), 380);
}

export function flashElement(el, className = 'flash-hit') {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  setTimeout(() => el.classList.remove(className), 450);
}
