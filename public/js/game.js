// Game engine: loop, falling objects, collisions, difficulty and drawing.
// All sizes are relative to the screen so the game plays the same on phone and desktop.

export const RULES = Object.freeze({
  lives: 3,
  levelSeconds: 15,        // level up every 15 s
  goldChance: 0.05,        // ~5% of objects are golden fruit
  bombChanceStart: 0.10,   // bomb chance at level 1
  bombChanceStep: 0.02,    // + per level
  bombChanceMax: 0.20,
  speedStep: 1.10,         // fall speed x1.1 per level
  speedMaxFactor: 2.6,     // speed cap (relative to level 1)
  spawnStart: 1.0,         // seconds between objects at level 1
  spawnStep: 0.9,          // interval x0.9 per level
  spawnMin: 0.38,
  fruitPoints: 1,
  goldPoints: 5,
});

const FIELD_MAX_WIDTH = 1000;
const FRUIT_KINDS = ['apple', 'orange', 'lime', 'grapes'];
const COLORS = {
  apple: '#ef4444',
  orange: '#fb923c',
  lime: '#84cc16',
  grapes: '#a78bfa',
  leaf: '#34d399',
  stem: '#8b5e3c',
  gold: '#fbbf24',
  bomb: '#262b40',
  accent: '#7c8cff',
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rand = (min, max) => min + Math.random() * (max - min);

/* ------------------------------------------------------------------ */
/* Drawing helpers (also used for the legend icons on the start page) */
/* ------------------------------------------------------------------ */

function highlight(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.17, -0.7, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, r, angle = -0.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.leaf;
  ctx.beginPath();
  ctx.ellipse(r * 0.28, 0, r * 0.3, r * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y, r) {
  ctx.strokeStyle = COLORS.stem;
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + r * 0.05, y - r * 0.25, x + r * 0.15, y - r * 0.4);
  ctx.stroke();
}

function drawApple(ctx, x, y, r) {
  ctx.fillStyle = COLORS.apple;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.7);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.15, x + r * 1.2, y - r * 0.4, x + r * 0.95, y + r * 0.25);
  ctx.bezierCurveTo(x + r * 0.75, y + r * 0.95, x + r * 0.25, y + r * 1.05, x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 0.25, y + r * 1.05, x - r * 0.75, y + r * 0.95, x - r * 0.95, y + r * 0.25);
  ctx.bezierCurveTo(x - r * 1.2, y - r * 0.4, x - r * 0.6, y - r * 1.15, x, y - r * 0.7);
  ctx.fill();
  highlight(ctx, x, y, r);
  stem(ctx, x, y - r * 0.65, r);
  leaf(ctx, x + r * 0.1, y - r * 0.85, r);
}

function drawOrange(ctx, x, y, r) {
  ctx.fillStyle = COLORS.orange;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  highlight(ctx, x, y, r);
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.9, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  leaf(ctx, x, y - r * 0.92, r * 0.9, -0.3);
}

function drawLime(ctx, x, y, r) {
  ctx.fillStyle = COLORS.lime;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.0, r * 0.8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.9, y - r * 0.33, r * 0.14, r * 0.1, -0.35, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.9, y + r * 0.33, r * 0.14, r * 0.1, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.65, r * 0.48, -0.35, 0, Math.PI * 2);
  ctx.fill();
  highlight(ctx, x, y, r);
}

function drawGrapes(ctx, x, y, r) {
  const g = r * 0.36;
  const rows = [[-1, 0, 1], [-0.5, 0.5], [0]];
  ctx.fillStyle = COLORS.grapes;
  let yy = y - r * 0.45;
  for (const row of rows) {
    for (const k of row) {
      ctx.beginPath();
      ctx.arc(x + k * g * 1.9, yy, g, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(x + k * g * 1.9 - g * 0.35, yy - g * 0.35, g * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.grapes;
    }
    yy += g * 1.65;
  }
  stem(ctx, x, y - r * 0.75, r);
  leaf(ctx, x + r * 0.05, y - r * 0.85, r, -0.2);
}

function drawGold(ctx, x, y, r, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 6);
  // Halo
  const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * (1.9 + pulse * 0.3));
  halo.addColorStop(0, 'rgba(251,191,36,0.45)');
  halo.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.3, 0, Math.PI * 2);
  ctx.fill();
  // Body
  const body = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  body.addColorStop(0, '#fff1b8');
  body.addColorStop(0.45, COLORS.gold);
  body.addColorStop(1, '#d97706');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.stroke();
  // Sparkle
  ctx.save();
  ctx.translate(x + r * 0.25, y - r * 0.2);
  ctx.rotate(t * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const s = r * (0.35 + pulse * 0.12);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? s : s * 0.3;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  stem(ctx, x, y - r * 0.95, r);
}

function drawBomb(ctx, x, y, r, t) {
  // Warning ring
  ctx.strokeStyle = 'rgba(248,113,113,0.35)';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.08, r * 1.12, 0, Math.PI * 2);
  ctx.stroke();
  // Body
  ctx.fillStyle = COLORS.bomb;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.08, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.stroke();
  highlight(ctx, x, y + r * 0.08, r * 0.9);
  // Cap
  ctx.fillStyle = '#4b5270';
  ctx.fillRect(x - r * 0.22, y - r * 0.98, r * 0.44, r * 0.26);
  // Fuse
  ctx.strokeStyle = '#c9a77c';
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.98);
  ctx.quadraticCurveTo(x + r * 0.1, y - r * 1.35, x + r * 0.45, y - r * 1.3);
  ctx.stroke();
  // Spark
  const blink = 0.6 + 0.4 * Math.sin(t * 22);
  const sx = x + r * 0.48;
  const sy = y - r * 1.32;
  const spark = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.45);
  spark.addColorStop(0, `rgba(255,240,200,${blink})`);
  spark.addColorStop(0.4, `rgba(251,146,60,${blink * 0.9})`);
  spark.addColorStop(1, 'rgba(239,68,68,0)');
  ctx.fillStyle = spark;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

/** Draws one object centered at (x, y) with radius r. */
export function drawItem(ctx, type, kind, x, y, r, t = 0) {
  if (type === 'gold') return drawGold(ctx, x, y, r, t);
  if (type === 'bomb') return drawBomb(ctx, x, y, r, t);
  if (kind === 'orange') return drawOrange(ctx, x, y, r);
  if (kind === 'lime') return drawLime(ctx, x, y, r);
  if (kind === 'grapes') return drawGrapes(ctx, x, y, r);
  return drawApple(ctx, x, y, r);
}

function drawBasket(ctx, x, y, w, h) {
  const top = y;
  const bottom = y + h;
  const inset = w * 0.12;
  // Body (trapezoid)
  const grad = ctx.createLinearGradient(0, top, 0, bottom);
  grad.addColorStop(0, '#8e9bff');
  grad.addColorStop(1, '#5563d6');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, top);
  ctx.lineTo(x + w / 2, top);
  ctx.lineTo(x + w / 2 - inset, bottom - 6);
  ctx.quadraticCurveTo(x + w / 2 - inset, bottom, x + w / 2 - inset - 6, bottom);
  ctx.lineTo(x - w / 2 + inset + 6, bottom);
  ctx.quadraticCurveTo(x - w / 2 + inset, bottom, x - w / 2 + inset, bottom - 6);
  ctx.closePath();
  ctx.fill();
  // Weave lines
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(14,17,32,0.22)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    const yy = top + (h * i) / 3;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.lineTo(x + w / 2, yy);
    ctx.stroke();
  }
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * (w / 7), top);
    ctx.lineTo(x + i * (w / 7) * 0.8, bottom);
    ctx.stroke();
  }
  ctx.restore();
  // Rim
  const rimH = Math.max(6, h * 0.2);
  ctx.fillStyle = '#c3caff';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x - w / 2 - 4, top - rimH / 2, w + 8, rimH, rimH / 2);
  else ctx.rect(x - w / 2 - 4, top - rimH / 2, w + 8, rimH); // older browsers
  ctx.fill();
}

/* ------------------------------------------------------------------ */
/* Game                                                               */
/* ------------------------------------------------------------------ */

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./input.js').Input} input
   * @param {{
   *   onScore?: (score: number) => void,
   *   onLives?: (lives: number) => void,
   *   onLevel?: (level: number) => void,
   *   onGameOver?: (result: { score: number, reason: 'bomb' | 'lives', level: number }) => void,
   *   sound?: (name: string) => void,
   * }} hooks
   */
  constructor(canvas, input, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.hooks = hooks;
    this.running = false;
    this.paused = false;
    this.raf = 0;
    this.width = 0;
    this.height = 0;
    this.#reset();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  #reset() {
    this.score = 0;
    this.lives = RULES.lives;
    this.level = 1;
    this.elapsed = 0;
    this.spawnTimer = 0.6;
    this.items = [];
    this.particles = [];
    this.popups = [];
    this.flash = 0;     // red flash after a miss
    this.shake = 0;
    this.ending = null; // { reason, timer } while the final animation plays
    this.time = 0;
    this.basket = { x: 0, w: 0, h: 0, y: 0 };
  }

  /* ---------- Layout ---------- */

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const old = { fieldX: this.fieldX, fieldW: this.fieldW, height: this.height };

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    this.fieldW = Math.min(w, FIELD_MAX_WIDTH);
    this.fieldX = (w - this.fieldW) / 2;
    this.radius = clamp(Math.min(this.fieldW, h) * 0.04, 16, 30);

    const b = this.basket;
    b.w = clamp(this.fieldW * 0.2, 84, 150);
    b.h = b.w * 0.42;
    b.y = h - Math.max(20, h * 0.05) - b.h;

    if (old.fieldW && old.height) {
      const sx = this.fieldW / old.fieldW;
      const sy = h / old.height;
      const mapX = (x) => this.fieldX + (x - old.fieldX) * sx;
      b.x = mapX(b.x);
      for (const it of this.items) {
        it.x = mapX(it.x);
        it.y *= sy;
        it.vy *= sy;
        it.r = this.radius;
      }
    } else {
      b.x = w / 2;
    }
    this.#clampBasket();
    if (!this.running || this.paused) this.#draw();
  }

  #clampBasket() {
    const b = this.basket;
    b.x = clamp(b.x, this.fieldX + b.w / 2, this.fieldX + this.fieldW - b.w / 2);
  }

  /* ---------- Lifecycle ---------- */

  start() {
    cancelAnimationFrame(this.raf);
    this.#reset();
    this.resize();
    this.basket.x = this.width / 2;
    this.input.reset();
    this.input.enabled = true;
    this.running = true;
    this.paused = false;
    this.last = null;
    this.hooks.onScore?.(this.score);
    this.hooks.onLives?.(this.lives);
    this.hooks.onLevel?.(this.level);
    this.raf = requestAnimationFrame((ts) => this.#loop(ts));
  }

  pause() {
    if (!this.running || this.paused || this.ending) return false;
    this.paused = true;
    this.input.releaseKeys();
    cancelAnimationFrame(this.raf);
    this.#draw();
    return true;
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this.last = null;
    this.raf = requestAnimationFrame((ts) => this.#loop(ts));
  }

  stop() {
    this.running = false;
    this.paused = false;
    this.input.enabled = false;
    cancelAnimationFrame(this.raf);
  }

  /* ---------- Loop ---------- */

  #loop(ts) {
    if (!this.running || this.paused) return;
    const dt = this.last == null ? 0 : Math.min((ts - this.last) / 1000, 0.05);
    this.last = ts;
    this.#update(dt);
    this.#draw();
    if (this.running && !this.paused) this.raf = requestAnimationFrame((t) => this.#loop(t));
  }

  /** Difficulty values for the current level. */
  difficulty(level = this.level) {
    const n = level - 1;
    return {
      speedFactor: Math.min(RULES.speedStep ** n, RULES.speedMaxFactor),
      spawnInterval: Math.max(RULES.spawnMin, RULES.spawnStart * RULES.spawnStep ** n),
      bombChance: Math.min(RULES.bombChanceMax, RULES.bombChanceStart + RULES.bombChanceStep * n),
    };
  }

  #update(dt) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt * 2.5);
    this.shake = Math.max(0, this.shake - dt * 3);
    this.#updateEffects(dt);

    if (this.ending) {
      this.ending.timer -= dt;
      if (this.ending.timer <= 0) {
        const { reason } = this.ending;
        this.stop();
        this.hooks.onGameOver?.({ score: this.score, reason, level: this.level });
      }
      return;
    }

    // Level / difficulty
    this.elapsed += dt;
    const level = 1 + Math.floor(this.elapsed / RULES.levelSeconds);
    if (level !== this.level) {
      this.level = level;
      this.hooks.onLevel?.(level);
      this.hooks.sound?.('level');
    }
    const diff = this.difficulty();

    // Basket movement
    const b = this.basket;
    const dir = this.input.dir;
    if (dir !== 0) {
      b.x += dir * Math.max(520, this.fieldW * 1.15) * dt;
    } else if (this.input.pointerX != null) {
      b.x += (this.input.pointerX - b.x) * Math.min(1, dt * 22);
    }
    this.#clampBasket();

    // Spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.#spawn(diff);
      this.spawnTimer = diff.spawnInterval * rand(0.75, 1.25);
    }

    // Falling + collisions
    const left = b.x - b.w / 2;
    const right = b.x + b.w / 2;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.y += it.vy * dt;
      it.rot += it.spin * dt;

      const inX = it.x >= left - it.r * 0.3 && it.x <= right + it.r * 0.3;
      const inY = it.y + it.r * 0.6 >= b.y && it.y - it.r <= b.y + b.h * 0.5;
      if (inX && inY) {
        this.items.splice(i, 1);
        this.#onCatch(it);
        if (this.ending) return;
        continue;
      }
      if (it.y - it.r > this.height) {
        this.items.splice(i, 1);
        this.#onMiss(it);
        if (this.ending) return;
      }
    }
  }

  #spawn(diff) {
    const r = this.radius;
    const roll = Math.random();
    let type = 'fruit';
    if (roll < diff.bombChance) type = 'bomb';
    else if (roll < diff.bombChance + RULES.goldChance) type = 'gold';

    // Avoid spawning right on top of a recent object.
    let x = 0;
    for (let tries = 0; tries < 6; tries++) {
      x = rand(this.fieldX + r * 1.5, this.fieldX + this.fieldW - r * 1.5);
      const crowded = this.items.some((o) => o.y < r * 4 && Math.abs(o.x - x) < r * 2.5);
      if (!crowded) break;
    }
    const base = this.height * 0.3 * diff.speedFactor;
    this.items.push({
      type,
      kind: FRUIT_KINDS[Math.floor(Math.random() * FRUIT_KINDS.length)],
      x,
      y: -r * 1.6,
      r,
      vy: base * rand(0.88, 1.12) * (type === 'gold' ? 1.08 : 1),
      rot: rand(-0.3, 0.3),
      spin: rand(-1, 1),
    });
  }

  #onCatch(it) {
    if (it.type === 'bomb') {
      this.hooks.sound?.('bomb');
      this.#burst(it.x, it.y, ['#fb923c', '#f87171', '#fde68a', '#9ca3af'], 46, 2.2);
      this.flash = 1;
      this.shake = 1;
      this.items = [];
      this.ending = { reason: 'bomb', timer: 0.9 };
      return;
    }
    const gold = it.type === 'gold';
    const points = gold ? RULES.goldPoints : RULES.fruitPoints;
    this.score += points;
    this.hooks.onScore?.(this.score);
    this.hooks.sound?.(gold ? 'gold' : 'catch');
    this.#burst(it.x, this.basket.y, gold ? ['#fde68a', '#fbbf24'] : [COLORS[it.kind] ?? '#fff'], gold ? 22 : 10, gold ? 1.3 : 0.9);
    this.popups.push({ x: it.x, y: this.basket.y - it.r, text: `+${points}`, life: 0.9, gold });
  }

  #onMiss(it) {
    if (it.type === 'bomb') return; // dodging a bomb costs nothing
    this.lives -= 1;
    this.hooks.onLives?.(this.lives);
    this.hooks.sound?.('miss');
    this.flash = 0.7;
    this.shake = 0.5;
    this.#burst(it.x, this.height - 4, ['#f87171'], 8, 0.7);
    if (this.lives <= 0) {
      this.items = [];
      this.ending = { reason: 'lives', timer: 0.6 };
    }
  }

  /* ---------- Effects ---------- */

  #burst(x, y, colors, count, power) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const speed = rand(60, 260) * power;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 80 * power,
        life: rand(0.4, 0.8),
        max: 0.8,
        size: rand(2, 5) * Math.min(power, 1.6),
        color: colors[i % colors.length],
      });
    }
  }

  #updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 50 * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  /* ---------- Rendering ---------- */

  #draw() {
    const { ctx, width: w, height: h } = this;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.direction = 'ltr'; // canvas would inherit RTL from the page and flip "+1"

    if (this.shake > 0) {
      const m = this.shake * 6;
      ctx.translate(rand(-m, m), rand(-m, m));
    }

    // Playfield edges on wide screens + floor line
    if (this.fieldX > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, 0, this.fieldX, h);
      ctx.fillRect(this.fieldX + this.fieldW, 0, this.fieldX + 1, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.moveTo(this.fieldX + 0.5, 0); ctx.lineTo(this.fieldX + 0.5, h);
      ctx.moveTo(this.fieldX + this.fieldW - 0.5, 0); ctx.lineTo(this.fieldX + this.fieldW - 0.5, h);
      ctx.stroke();
    }
    const floor = ctx.createLinearGradient(0, h - 40, 0, h);
    floor.addColorStop(0, 'rgba(124,140,255,0)');
    floor.addColorStop(1, 'rgba(124,140,255,0.10)');
    ctx.fillStyle = floor;
    ctx.fillRect(this.fieldX, h - 40, this.fieldW, 40);

    // Objects
    for (const it of this.items) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.type === 'bomb' ? it.rot * 0.3 : it.rot);
      drawItem(ctx, it.type, it.kind, 0, 0, it.r, this.time);
      ctx.restore();
    }

    // Basket
    if (this.running || this.paused) {
      const b = this.basket;
      drawBasket(ctx, b.x, b.y, b.w, b.h);
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Score popups
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      ctx.globalAlpha = clamp(p.life / 0.9, 0, 1);
      ctx.fillStyle = p.gold ? COLORS.gold : '#ffffff';
      ctx.font = `700 ${p.gold ? 26 : 20}px Rubik, system-ui, sans-serif`;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Red flash after a miss / bomb
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(248,113,113,${this.flash * 0.22})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
}
