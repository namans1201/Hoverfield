/*
 * RippleField: a single-colour ring of particles that ripples around the pointer.
 * Plain Canvas 2D, no dependencies.
 *
 *   const field = new RippleField(canvas, { ink: '#1c2c80' });
 *
 * Each frame a particle asks one question, "how close am I to the ring?", and
 * the answer (0 to 1) drives its size, length, opacity and displacement.
 * Particles are then sorted into a few opacity levels and each level is stroked
 * as one path, so a frame costs LEVELS draw calls however many particles exist.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const LEVELS = 14;
  const MAX_PIXELS = 9e6;      // backing-store ceiling for very large screens
  const PULSE_LIFE = 1.8;      // seconds a click ripple stays alive

  const DEFAULTS = {
    ink: '#1c2c80',
    spacing: 27,               // average gap between particles, CSS px
    radius: 0.30,              // ring radius, share of the canvas' shorter side
    minRadius: 120,
    maxRadius: 300,
    speck: 1.3,                // dot width away from the ring, and its opacity
    speckAlpha: 0.36,
    stroke: 3.3,               // dash width at the height of the ring
    follow: 4.6,               // spring stiffness: higher catches the pointer sooner
    restX: 0.5,                // where the ring idles, share of the canvas
    restY: 0.5,
    restSpread: 1.35,          // the ring opens up when nobody is steering it
    // Strength of each ingredient, 0 to 1. The page fades these in one by one.
    ring: 1,
    dash: 1,
    ripple: 1,
  };

  // Repeatable pseudo-random value for a grid cell, so resizing the window
  // reveals more field instead of reshuffling the one on screen.
  function hash(x, y, salt) {
    const s = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  const mix = (a, b, t) => a + (b - a) * t;

  class RippleField {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opt = { ...DEFAULTS, ...options };
      this.level = { ring: this.opt.ring, dash: this.opt.dash, ripple: this.opt.ripple };
      this.goal = { ...this.level };

      this.time = 0;
      this.last = 0;
      this.frame = 0;
      this.onScreen = false;
      this.entrance = 0;       // 0 to 1 over the first second or so
      this.presence = 0;       // 0 idle, 1 steered by a pointer
      this.pointer = null;     // viewport coordinates, or null
      this.centre = null;
      this.speed = { x: 0, y: 0 };
      this.pulses = [];
      this.buckets = Array.from({ length: LEVELS }, () => []);

      this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.tick = this.tick.bind(this);
      this.listen();
      this.resize();
    }

    listen() {
      const steer = (e) => {
        this.pointer = { x: e.clientX, y: e.clientY };
      };
      const release = () => { this.pointer = null; };

      window.addEventListener('pointermove', steer, { passive: true });
      window.addEventListener('pointerdown', (e) => {
        steer(e);
        this.pulse(e.clientX, e.clientY);
      }, { passive: true });
      // A finger that lifts, or turns into a scroll, stops steering.
      window.addEventListener('pointerup', (e) => {
        if (e.pointerType !== 'mouse') release();
      }, { passive: true });
      window.addEventListener('pointercancel', release, { passive: true });
      document.documentElement.addEventListener('pointerleave', release);

      document.addEventListener('visibilitychange', () => this.sync());
      this.motion.addEventListener('change', () => this.sync());
      new ResizeObserver(() => this.resize()).observe(this.canvas);
      new IntersectionObserver(([entry]) => {
        this.onScreen = entry.isIntersecting;
        this.sync();
      }).observe(this.canvas);
    }

    /** Fade one or more ingredients to a new strength. */
    set(levels) {
      Object.assign(this.goal, levels);
      if (this.motion.matches) this.still();
    }

    setInk(ink) {
      if (ink) this.opt.ink = ink;
      if (!this.frame) this.still();
    }

    /** Send a wavefront out from a point given in viewport coordinates. */
    pulse(clientX, clientY) {
      if (!this.frame) return;
      const box = this.canvas.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      if (x < 0 || y < 0 || x > box.width || y > box.height) return;
      this.pulses.push({ x, y, born: this.time });
      if (this.pulses.length > 4) this.pulses.shift();
    }

    resize() {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(MAX_PIXELS / (w * h)));
      if (w === this.w && h === this.h && dpr === this.dpr) return;
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.radius = Math.max(
        this.opt.minRadius,
        Math.min(this.opt.maxRadius, Math.min(w, h) * this.opt.radius),
      );
      this.scatter();
      this.centre ??= { x: w * this.opt.restX, y: h * this.opt.restY };
      if (!this.frame) this.still();
    }

    /** Lay particles on a staggered grid, then knock each one off its spot. */
    scatter() {
      const gap = this.opt.spacing;
      const row = gap * 0.866;
      this.particles = [];
      for (let j = -1; j * row < this.h + gap; j++) {
        for (let i = -1; i * gap < this.w + gap; i++) {
          const a = hash(i, j, 1);
          const b = hash(i, j, 2);
          this.particles.push({
            x: (i + (j & 1) * 0.5 + (a - 0.5) * 0.95) * gap,
            y: (j + (b - 0.5) * 0.95) * row,
            size: 0.55 + hash(i, j, 3) * 0.75,
            phase: hash(i, j, 4) * TAU,
          });
        }
      }
    }

    sync() {
      const run = this.onScreen && !document.hidden && !this.motion.matches;
      if (run && !this.frame) {
        this.last = performance.now();
        this.frame = requestAnimationFrame(this.tick);
      } else if (!run && this.frame) {
        cancelAnimationFrame(this.frame);
        this.frame = 0;
      }
      if (this.motion.matches) this.still();
    }

    /** One composed frame, for reduced motion and for repaints while paused. */
    still() {
      if (!this.particles) return;
      if (this.motion.matches) {
        Object.assign(this.level, this.goal);
        this.entrance = 1;
        this.presence = 0;
        this.pulses.length = 0;
        this.centre = { x: this.w * this.opt.restX, y: this.h * this.opt.restY };
      }
      this.draw();
    }

    tick(now) {
      this.frame = requestAnimationFrame(this.tick);
      // Clamp long gaps so nothing jumps after a stall.
      const dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      this.time += dt;
      this.step(dt);
      this.draw();
    }

    step(dt) {
      const { opt, time: t } = this;
      this.entrance = Math.min(1, this.entrance + dt / 1.4);

      // The pointer steers only while it is on, or just beside, this canvas.
      let steered = false;
      let tx = this.w * (opt.restX + 0.05 * Math.sin(t * 0.31));
      let ty = this.h * (opt.restY + 0.05 * Math.sin(t * 0.43 + 1));
      if (this.pointer) {
        const box = this.canvas.getBoundingClientRect();
        const px = this.pointer.x - box.left;
        const py = this.pointer.y - box.top;
        if (px > -60 && py > -60 && px < this.w + 60 && py < this.h + 60) {
          steered = true;
          tx = px;
          ty = py;
        }
      }
      this.presence = mix(this.presence, steered ? 1 : 0, 1 - Math.exp(-dt * 2.6));

      // Critically damped spring, solved exactly, so it eases the same way at
      // 60 or 120 frames a second and never overshoots.
      const k = steered ? opt.follow : 1.6;
      const decay = Math.exp(-k * dt);
      for (const [axis, target] of [['x', tx], ['y', ty]]) {
        const gap = this.centre[axis] - target;
        const push = (this.speed[axis] + k * gap) * dt;
        this.speed[axis] = (this.speed[axis] - k * push) * decay;
        this.centre[axis] = target + (gap + push) * decay;
      }

      const fade = 1 - Math.exp(-dt * 4);
      for (const key in this.level) {
        this.level[key] = mix(this.level[key], this.goal[key], fade);
      }
      this.pulses = this.pulses.filter((p) => t - p.born < PULSE_LIFE);
    }

    draw() {
      const { ctx, dpr, time: t, buckets, pulses, level } = this;
      const { x: cx, y: cy } = this.centre;
      const open = 1 - (1 - this.entrance) ** 3;

      const breath = 1 + 0.07 * Math.sin(t * 0.9);
      const R = this.radius * mix(this.opt.restSpread, 1, this.presence) * breath * mix(0.55, 1, open);
      const inner = R * 0.30;  // the ring stops quickly on the inside
      const outer = R * 0.62;  // and thins out slowly on the outside
      const wave = TAU / 92;

      for (const b of buckets) b.length = 0;

      for (const p of this.particles) {
        // Idle drift: every particle floats a little, all the time.
        let x = p.x + Math.sin(t * 0.55 + p.phase) * 3.2;
        let y = p.y + Math.cos(t * 0.47 + p.phase * 1.7) * 3.2;

        const dx = x - cx;
        const dy = y - cy;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        let ux = dx / d;
        let uy = dy / d;

        let near = 0;
        let push = 0;
        if (d < R * 3) {
          const a = Math.atan2(dy, dx);
          // Low, mismatched frequencies keep the ring from reading as a circle.
          const edge = R * (1
            + 0.09 * Math.sin(2 * a + t * 0.35)
            + 0.07 * Math.sin(3 * a - t * 0.50 + 1.3));
          const off = d - edge;
          const band = Math.exp(-((off / (off < 0 ? inner : outer)) ** 2));
          const patch = 0.72 + 0.28 * Math.sin(2 * a - t * 0.28 + 0.8) * Math.sin(3 * a + t * 0.21);
          const swell = Math.sin(d * wave - t * 2.3);

          near = band * patch * level.ring;
          push = near * (10 + 11 * swell * level.ripple);
          near *= 1 + 0.38 * swell * level.ripple;
        }

        // Click ripples: a front that travels outwards and dies away.
        for (const w of pulses) {
          const age = t - w.born;
          const wx = x - w.x;
          const wy = y - w.y;
          const wd = Math.sqrt(wx * wx + wy * wy) || 1;
          const off = (wd - age * 520) / 46;
          if (off > -3 && off < 3) {
            const hit = Math.exp(-off * off) * (1 - age / PULSE_LIFE) ** 1.5 * level.ripple;
            x += (wx / wd) * hit * 16;
            y += (wy / wd) * hit * 16;
            if (hit * 0.9 > near) {
              near = hit * 0.9;
              ux = wx / wd;
              uy = wy / wd;
            }
          }
        }

        near = Math.min(1, near * open);
        x += ux * push * open;
        y += uy * push * open;

        // Dashes point away from the centre, each a few degrees off true.
        const lean = Math.sin(p.phase * 3 + t * 0.4) * 0.35;
        const half = near * p.size * 3.1 * level.dash;
        const hx = (ux - uy * lean) * half;
        const hy = (uy + ux * lean) * half;
        buckets[Math.min(LEVELS - 1, (near * LEVELS) | 0)].push(x - hx, y - hy, x + hx + 0.01, y + hy);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.strokeStyle = this.opt.ink;
      ctx.lineCap = 'round';
      const { speck, speckAlpha, stroke } = this.opt;
      for (let i = 0; i < LEVELS; i++) {
        const b = buckets[i];
        if (!b.length) continue;
        const s = i / (LEVELS - 1);
        ctx.globalAlpha = mix(speckAlpha, 0.95, s) * open;
        ctx.lineWidth = mix(speck, stroke, s);
        ctx.beginPath();
        for (let n = 0; n < b.length; n += 4) {
          ctx.moveTo(b[n], b[n + 1]);
          ctx.lineTo(b[n + 2], b[n + 3]);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  window.RippleField = RippleField;
})();
