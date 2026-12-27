/*
 * RippleField: a ring of particles that ripples around the pointer, in colour.
 * Plain JavaScript, no dependencies. Draws with WebGL 2, or Canvas 2D without it.
 *
 *   const field = new RippleField(canvas, { palette: RippleField.palettes.light });
 *
 * Three small parts and one that ties them together:
 *
 *   Water        a height map that clicks and pointer movement push on. It solves
 *                the wave equation, so ripples spread, cross and cancel by themselves.
 *   paintTable   turns a few OKLCH colours into one seamless gradient.
 *   GLPainter,   draw the same list of dashes. The simulation never knows which
 *   FlatPainter  of the two is in use.
 *   RippleField  works out, for every particle and every frame, where it is, how
 *                strongly it is lit, which way it points and what colour it takes.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const STRIDE = 8;            // numbers per dash: x, y, half x, half y, width, alpha, hue, vivid

  /*
   * Colours are [lightness, chroma, hue] in OKLCH. `stops` go once around a wheel
   * and the last one blends back into the first, so there is no seam. `quiet` is the
   * near-neutral tone particles keep while nothing is happening to them.
   */
  const PALETTES = {
    light: {
      quiet: [0.52, 0.022, 250],
      //      blue              green             yellow           orange           red              purple
      stops: [[0.62, 0.200, 258], [0.66, 0.190, 146], [0.80, 0.170, 84], [0.70, 0.195, 48], [0.61, 0.225, 25], [0.57, 0.210, 302]],
    },
    dark: {
      quiet: [0.74, 0.018, 250],
      stops: [[0.70, 0.165, 254], [0.77, 0.190, 148], [0.86, 0.165, 90], [0.77, 0.170, 55], [0.68, 0.200, 24], [0.70, 0.170, 304]],
    },
  };

  const DEFAULTS = {
    palette: PALETTES.light,
    spacing: 25,               // average gap between particles, CSS px
    radius: 0.30,              // ring radius, share of the canvas' shorter side
    minRadius: 120,
    maxRadius: 320,
    speck: 1.4,                // dot width away from the ring, and its opacity
    speckAlpha: 0.36,
    stroke: 4,                 // dash width at the height of the ring
    follow: 4.6,               // spring stiffness: higher catches the pointer sooner
    restX: 0.5,                // where the ring idles, share of the canvas
    restY: 0.5,
    restSpread: 1.35,          // the ring opens up when nobody is steering it
    flow: 0.03,                // turns of the palette per second
    wake: 1,                   // how hard a moving pointer pushes the water
    splash: 1,                 // how hard a click does
    avoid: [],                 // elements to stay faint behind, so text reads easily
    hush: 0.6,                 // how faint: 0 not at all, 1 invisible
    // Strength of each ingredient, 0 to 1. The page fades these in one by one.
    ring: 1,
    dash: 1,
    ripple: 1,
    color: 1,
  };

  // Repeatable pseudo-random value for a grid cell, so resizing the window
  // reveals more field instead of reshuffling the one on screen.
  function hash(x, y, salt) {
    const s = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };

  /* Water ----------------------------------------------------------------- */

  const CELL = 12;             // grid size, CSS px
  const STEP = 1 / 120;        // the simulation always advances in equal steps
  const EDGE = 10;             // cells past the canvas where waves are absorbed
  const WAVE_SPEED = 370;      // CSS px per second
  const SPREAD = (WAVE_SPEED * STEP / CELL) ** 2;

  class Water {
    resize(w, h) {
      this.cols = Math.ceil(w / CELL) + 2 * EDGE + 1;
      this.rows = Math.ceil(h / CELL) + 2 * EDGE + 1;
      const size = this.cols * this.rows;
      this.now = new Float32Array(size);
      this.was = new Float32Array(size);
      this.height = new Float32Array(size);
      this.keep = new Float32Array(size);
      for (let r = 0, i = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++, i++) {
          const rim = Math.min(c, r, this.cols - 1 - c, this.rows - 1 - r);
          const shore = 1 - Math.min(1, rim / EDGE);
          this.keep[i] = Math.exp(-STEP * (1.1 + 34 * shore * shore));
        }
      }
      this.calm = Infinity;    // seconds since anything touched the water
    }

    /** Advance the wave equation one step: each cell is pulled towards its neighbours. */
    step() {
      this.calm += STEP;
      const { now, was, keep, cols, rows } = this;
      for (let r = 1; r < rows - 1; r++) {
        for (let i = r * cols + 1, end = i + cols - 2; i < end; i++) {
          const sides = now[i - 1] + now[i + 1] + now[i - cols] + now[i + cols];
          const corners = now[i - cols - 1] + now[i - cols + 1] + now[i + cols - 1] + now[i + cols + 1];
          const pull = (4 * sides + corners - 20 * now[i]) / 6;
          was[i] = now[i] + (now[i] - was[i]) * keep[i] + SPREAD * pull;
        }
      }
      this.now = was;
      this.was = now;
    }

    /**
     * Push on the water around a point. `lift` raises a soft mound; `px, py`
     * tilts it, up ahead and down behind, which is what a moving object does.
     */
    push(x, y, width, lift, px = 0, py = 0) {
      this.calm = 0;
      const { now, cols, rows } = this;
      const cx = x / CELL + EDGE;
      const cy = y / CELL + EDGE;
      const s = width / CELL;
      const reach = s * 3;
      const r1 = Math.min(rows - 2, Math.floor(cy + reach));
      const c1 = Math.min(cols - 2, Math.floor(cx + reach));
      for (let r = Math.max(1, Math.ceil(cy - reach)); r <= r1; r++) {
        for (let c = Math.max(1, Math.ceil(cx - reach)); c <= c1; c++) {
          const dx = (c - cx) / s;
          const dy = (r - cy) / s;
          now[r * cols + c] += (lift + px * dx + py * dy) * Math.exp(-0.5 * (dx * dx + dy * dy));
        }
      }
    }

    /** Settle on the heights part way between two steps, so any frame rate looks even. */
    settle(part) {
      const { now, was, height } = this;
      for (let i = 0; i < height.length; i++) height[i] = was[i] + (now[i] - was[i]) * part;
    }
  }

  /* Colour ---------------------------------------------------------------- */

  const HUES = 256;            // steps around the loop
  const VIVID = 16;            // steps from the quiet tone to full colour

  function oklabToRgb(L, a, b) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ].map((v) => {
      const u = clamp(v);
      return Math.round(255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055));
    });
  }

  /** Every colour a dash can take: hue across, quiet to vivid down. RGBA bytes. */
  function paintTable({ stops, quiet }) {
    const table = new Uint8Array(HUES * VIVID * 4);
    const [qL, qC, qh] = quiet;
    const qa = qC * Math.cos(qh * TAU / 360);
    const qb = qC * Math.sin(qh * TAU / 360);
    for (let i = 0; i < HUES; i++) {
      const at = i / HUES * stops.length;
      const from = stops[Math.floor(at)];
      const to = stops[(Math.floor(at) + 1) % stops.length];
      const t = smooth(at % 1);           // lingers on each colour, so all of them read
      const L = mix(from[0], to[0], t);
      const C = mix(from[1], to[1], t);
      // Hue is an angle: always take the short way round.
      const h = (from[2] + (((to[2] - from[2]) % 360 + 540) % 360 - 180) * t) * TAU / 360;
      const a = C * Math.cos(h);
      const b = C * Math.sin(h);
      for (let j = 0; j < VIVID; j++) {
        const v = j / (VIVID - 1);
        const rgb = oklabToRgb(mix(qL, L, v), mix(qa, a, v), mix(qb, b, v));
        table.set([...rgb, 255], (j * HUES + i) * 4);
      }
    }
    return table;
  }

  /* Painters -------------------------------------------------------------- */

  const VERTEX = `#version 300 es
    layout(location = 0) in vec4 line;    // centre, half vector
    layout(location = 1) in vec4 look;    // width, alpha, hue, vivid
    uniform vec3 view;                    // CSS width, CSS height, pixel ratio
    out vec2 at;                          // position in px, along and across the dash
    flat out vec2 size;                   // half length, half width
    flat out vec3 tone;                   // alpha, hue, vivid
    void main() {
      float len = length(line.zw);
      vec2 along = len > 1e-4 ? line.zw / len : vec2(1.0, 0.0);
      size = vec2(len, look.x * 0.5);
      tone = look.yzw;
      vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
      at = corner * (vec2(len, 0.0) + size.y + 1.0 / view.z);
      vec2 p = line.xy + along * at.x + vec2(-along.y, along.x) * at.y;
      gl_Position = vec4(p.x / view.x * 2.0 - 1.0, 1.0 - p.y / view.y * 2.0, 0.0, 1.0);
    }`;

  const FRAGMENT = `#version 300 es
    precision highp float;
    in vec2 at;
    flat in vec2 size;
    flat in vec3 tone;
    uniform vec3 view;
    uniform sampler2D table;
    out vec4 color;
    void main() {
      // Distance to a line with round ends, softened over exactly one pixel.
      float d = length(vec2(max(abs(at.x) - size.x, 0.0), at.y)) - size.y;
      float a = clamp(0.5 - d * view.z, 0.0, 1.0) * tone.x;
      float row = (tone.z * ${VIVID - 1}.0 + 0.5) / ${VIVID}.0;
      color = vec4(texture(table, vec2(tone.y, row)).rgb * a, a);
    }`;

  class GLPainter {
    static maxPixels = 16e6;

    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext('webgl2', {
        antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true,
      });
      if (!this.gl) throw new Error('WebGL 2 is not available');
      this.build();
      // The browser may take the GPU away at any time, and hand it back later.
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.lost = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        this.lost = false;
        this.build();
        this.setTable(this.table);
        this.onrestore?.();
      });
    }

    /** Try the whole thing once on a scrap canvas, because a canvas can't change its mind. */
    static works() {
      if (GLPainter.verdict === undefined) {
        try {
          const { gl } = new GLPainter(document.createElement('canvas'));
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          GLPainter.verdict = true;
        } catch {
          GLPainter.verdict = false;
        }
      }
      return GLPainter.verdict;
    }

    build() {
      const { gl } = this;
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
        throw new Error(gl.getProgramInfoLog(program));
      }
      gl.useProgram(program);
      this.view = gl.getUniformLocation(program, 'view');

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      for (const slot of [0, 1]) {
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, STRIDE * 4, slot * 16);
        gl.vertexAttribDivisor(slot, 1);
      }

      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    setTable(table) {
      this.table = table;
      const { gl } = this;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, HUES, VIVID, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
    }

    draw(dashes, count, w, h, dpr) {
      if (this.lost) return;
      const { gl, canvas } = this;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(this.view, w, h, dpr);
      gl.bufferData(gl.ARRAY_BUFFER, dashes, gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
  }

  class FlatPainter {
    static maxPixels = 9e6;

    constructor(canvas) {
      this.ctx = canvas.getContext('2d');
    }

    setTable(table) {
      this.colors = Array.from({ length: HUES * VIVID }, (_, i) => (
        `rgb(${table[i * 4]} ${table[i * 4 + 1]} ${table[i * 4 + 2]})`));
    }

    draw(dashes, count, w, h, dpr) {
      const { ctx, colors } = this;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = 'round';
      for (let i = 0; i < count * STRIDE; i += STRIDE) {
        const x = dashes[i];
        const y = dashes[i + 1];
        const hx = dashes[i + 2];
        const hy = dashes[i + 3];
        const row = Math.round(dashes[i + 7] * (VIVID - 1));
        ctx.strokeStyle = colors[row * HUES + (dashes[i + 6] * HUES | 0) % HUES];
        ctx.globalAlpha = dashes[i + 5];
        ctx.lineWidth = dashes[i + 4];
        ctx.beginPath();
        ctx.moveTo(x - hx, y - hy);
        ctx.lineTo(x + hx + 0.01, y + hy);
        ctx.stroke();
      }
    }
  }

  /* The field ------------------------------------------------------------- */

  class RippleField {
    static palettes = PALETTES;

    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.opt = { ...DEFAULTS, ...options };
      const { ring, dash, ripple, color } = this.opt;
      this.level = { ring, dash, ripple, color };
      this.goal = { ...this.level };

      this.Painter = GLPainter.works() ? GLPainter : FlatPainter;
      this.painter = new this.Painter(canvas);
      this.painter.onrestore = () => this.still();
      this.painter.setTable(paintTable(this.opt.palette));
      this.water = new Water();

      this.time = 4;
      this.last = 0;
      this.ease = 1;           // how much of a change particles take on this frame
      this.owed = 0;           // time the water has yet to catch up on
      this.frame = 0;
      this.onScreen = false;
      this.entrance = 0;       // 0 to 1 over the first second or two
      this.presence = 0;       // 0 idle, 1 steered by a pointer
      this.pointer = null;     // viewport coordinates, or null
      this.centre = null;
      this.speed = { x: 0, y: 0 };
      this.finger = null;      // the smoothed pointer that drags on the water
      this.splashes = [];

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
      const sizes = new ResizeObserver(() => this.resize());
      for (const el of [this.canvas, ...this.opt.avoid]) sizes.observe(el);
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

    setPalette(palette) {
      if (!palette || palette === this.opt.palette) return;
      this.opt.palette = palette;
      this.painter.setTable(paintTable(palette));
      if (!this.frame) this.still();
    }

    /** Drop something in the water at a point given in viewport coordinates. */
    pulse(clientX, clientY) {
      if (!this.frame) return;
      const box = this.canvas.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      if (x < 0 || y < 0 || x > box.width || y > box.height) return;
      this.splashes.push({ x, y, age: 0 });
      if (this.splashes.length > 8) this.splashes.shift();
    }

    resize() {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      if (!w || !h) return;
      const limit = Math.sqrt(this.Painter.maxPixels / (w * h));
      const dpr = Math.min(window.devicePixelRatio || 1, 3, limit);
      if (w !== this.w || h !== this.h || dpr !== this.dpr) {
        this.w = w;
        this.h = h;
        this.dpr = dpr;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.radius = Math.max(
          this.opt.minRadius,
          Math.min(this.opt.maxRadius, Math.min(w, h) * this.opt.radius),
        );
        this.water.resize(w, h);
        this.centre ??= { x: w * this.opt.restX, y: h * this.opt.restY };
      }
      this.scatter();
      this.still();
    }

    /** Lay particles on a staggered grid, then knock each one off its spot. */
    scatter() {
      const gap = this.opt.spacing;
      const row = gap * 0.866;
      const home = this.canvas.getBoundingClientRect();
      const quiet = [...this.opt.avoid].map((el) => {
        const box = el.getBoundingClientRect();
        return {
          x: (box.left + box.right) / 2 - home.left,
          y: (box.top + box.bottom) / 2 - home.top,
          w: box.width / 2,
          h: box.height / 2,
        };
      });
      this.particles = [];
      for (let j = -2; j * row < this.h + 2 * gap; j++) {
        for (let i = -2; i * gap < this.w + 2 * gap; i++) {
          const x = (i + (j & 1) * 0.5 + (hash(i, j, 1) - 0.5) * 0.95) * gap;
          const y = (j + (hash(i, j, 2) - 0.5) * 0.95) * row;
          let hush = 0;
          for (const q of quiet) {
            const away = Math.hypot(
              Math.max(0, Math.abs(x - q.x) - q.w),
              Math.max(0, Math.abs(y - q.y) - q.h),
            );
            hush = Math.max(hush, smooth(1 - away / 80));
          }
          this.particles.push({
            x,
            y,
            size: 0.55 + hash(i, j, 3) * 0.75,
            phase: hash(i, j, 4) * TAU,
            // What the water is doing to it right now.
            crest: 0,
            lift: 0,
            slideX: 0,
            slideY: 0,
            even: 0,
            odd: 0,
            clear: 1 - hush * this.opt.hush,
          });
        }
      }
      this.dashes = new Float32Array(this.particles.length * STRIDE);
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
        this.splashes.length = 0;
        this.speed = { x: 0, y: 0 };
        this.water.calm = Infinity;
        this.centre = { x: this.w * this.opt.restX, y: this.h * this.opt.restY };
      }
      this.draw();
    }

    tick(now) {
      this.frame = requestAnimationFrame(this.tick);
      // Clamp long gaps so nothing jumps after a stall.
      const dt = Math.min(Math.max(now - this.last, 0) / 1000, 0.05);
      this.last = now;
      this.time += dt;
      this.step(dt);
      this.draw();
    }

    step(dt) {
      const { opt, time: t } = this;
      this.entrance = Math.min(1, this.entrance + dt / 1.8);

      // The pointer steers only while it is on, or just beside, this canvas.
      let target = null;
      if (this.pointer) {
        const box = this.canvas.getBoundingClientRect();
        const x = this.pointer.x - box.left;
        const y = this.pointer.y - box.top;
        if (x > -60 && y > -60 && x < this.w + 60 && y < this.h + 60) target = { x, y };
      }
      this.presence = mix(this.presence, target ? 1 : 0, 1 - Math.exp(-dt * 2.2));

      const rest = {
        x: this.w * (opt.restX + 0.05 * Math.sin(t * 0.31)),
        y: this.h * (opt.restY + 0.05 * Math.sin(t * 0.43 + 1)),
      };
      this.spring(this.centre, this.speed, target ?? rest, target ? opt.follow : 1.6, dt);

      for (this.owed += dt; this.owed >= STEP; this.owed -= STEP) this.stir(target);
      if (this.water.calm < 7) this.water.settle(this.owed / STEP);

      this.ease = 1 - Math.exp(-dt * 15);
      const fade = 1 - Math.exp(-dt * 4);
      for (const key in this.level) {
        this.level[key] = mix(this.level[key], this.goal[key], fade);
      }
    }

    // Critically damped spring, solved exactly, so it eases the same way at
    // 60 or 120 frames a second and never overshoots.
    spring(place, speed, target, k, dt) {
      const decay = Math.exp(-k * dt);
      for (const axis of ['x', 'y']) {
        const gap = place[axis] - target[axis];
        const push = (speed[axis] + k * gap) * dt;
        speed[axis] = (speed[axis] - k * push) * decay;
        place[axis] = target[axis] + (gap + push) * decay;
      }
    }

    /** One step of water: the pointer drags on it, clicks bob in it, waves travel. */
    stir(target) {
      const { water, opt } = this;

      if (!target) {
        this.finger = null;
      } else {
        this.finger ??= { place: { ...target }, speed: { x: 0, y: 0 } };
        const { place, speed } = this.finger;
        this.spring(place, speed, target, 16, STEP);
        const v = Math.hypot(speed.x, speed.y);
        if (v > 12) {
          // A pointer keeping pace with its own wave would pile it up: ease off there.
          const pace = 1 - 0.6 * Math.exp(-(((v - WAVE_SPEED) / 240) ** 2));
          const drag = 0.052 * pace * opt.wake / (700 + v);
          water.push(place.x, place.y, 34, 0, speed.x * drag, speed.y * drag);
        }
      }

      // A click is a short bob, eased in and out, so it leaves a few soft rings.
      for (const s of this.splashes) {
        s.age += STEP;
        const life = clamp(s.age / 1.1);
        const lift = Math.sin(s.age * TAU * 2.3) * Math.sin(life * Math.PI) ** 2;
        water.push(s.x, s.y, 46, lift * 0.042 * opt.splash);
      }
      this.splashes = this.splashes.filter((s) => s.age < 1.1);

      if (water.calm < 7) water.step();
    }

    draw() {
      const { time: t, level, opt, water, dashes, w, h } = this;
      const { x: cx, y: cy } = this.centre;
      const open = 1 - (1 - this.entrance) ** 3;

      const breath = 1 + 0.06 * Math.sin(t * 0.8);
      const R = this.radius * mix(opt.restSpread, 1, this.presence) * breath * mix(0.6, 1, open);
      const inner = R * 0.30;  // the ring stops quickly on the inside
      const outer = R * 0.62;  // and thins out slowly on the outside
      const reveal = open * (Math.hypot(w, h) * 0.75 + 260);

      // Moving, the ring trails behind the pointer: tighter ahead, longer behind.
      const v = Math.hypot(this.speed.x, this.speed.y);
      const sx = this.speed.x / (900 + v);
      const sy = this.speed.y / (900 + v);

      const wet = water.calm < 7 ? level.ripple : 0;
      const { height, cols } = water;
      const { ease } = this;
      const { speck, speckAlpha, stroke } = opt;

      let n = 0;
      for (const p of this.particles) {
        // Idle drift: every particle floats a little, all the time.
        let x = p.x + Math.sin(t * 0.55 + p.phase) * 3.2;
        let y = p.y + Math.cos(t * 0.47 + p.phase * 1.7) * 3.2;

        const dx = x - cx;
        const dy = y - cy;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const ux = dx / d;
        const uy = dy / d;
        const a = Math.atan2(dy, dx);

        // The ring. Low, mismatched frequencies keep it from reading as a circle.
        const behind = -(ux * sx + uy * sy);
        const tail = behind > 0 ? behind * behind : 0;
        const edge = R * (1 + 0.28 * behind
          + 0.09 * Math.sin(2 * a + t * 0.35)
          + 0.07 * Math.sin(3 * a - t * 0.50 + 1.3));
        const off = d - edge;
        const band = Math.exp(-((off / (off < 0 ? inner : outer * (1 + 2 * tail))) ** 2));
        const patch = 0.74 + 0.26 * Math.sin(2 * a - t * 0.28 + 0.8) * Math.sin(3 * a + t * 0.21);
        // Two trains of waves, a long one and a short one that slides through it.
        const swell = 0.62 * Math.sin(d * TAU / 118 - t * 1.9)
          + 0.38 * Math.sin(d * TAU / 67 - t * 2.7 + a);
        let ring = band * patch * level.ring;
        const push = ring * (10 + 13 * swell * level.ripple);
        ring *= 1 + 0.48 * swell * level.ripple;

        // The water under this particle: how high it is, which way it slopes, and
        // the grain of the slope (its direction with the sign taken out).
        if (wet > 0) {
          const gridX = x / CELL + EDGE;
          const gridY = y / CELL + EDGE;
          const c = gridX | 0;
          const r = gridY | 0;
          const fx = gridX - c;
          const fy = gridY - r;
          let up = 0;
          let gx = 0;
          let gy = 0;
          let xx = 1e-6;
          let xy = 0;
          let yy = 1e-6;
          for (let k = 0; k < 4; k++) {
            const i = (r + (k >> 1)) * cols + c + (k & 1);
            const part = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy);
            const slopeX = height[i + 1] - height[i - 1];
            const slopeY = height[i + cols] - height[i - cols];
            up += height[i] * part;
            gx += slopeX * part;
            gy += slopeY * part;
            xx += slopeX * slopeX * part;
            xy += slopeX * slopeY * part;
            yy += slopeY * slopeY * part;
          }
          // Only crests light up, and softly: twice the height is not twice as bright.
          const crest = up > 0 ? wet * up * up / (up * up + 0.045) : 0;
          const steep = wet * 34 / (1 + 2.4 * Math.sqrt(gx * gx + gy * gy));
          const grain = crest * crest / (xx + yy);
          // Particles have a little weight. They take a moment to answer the water,
          // which keeps even a very fast pointer from making them jump.
          p.crest += (crest - p.crest) * ease;
          p.lift += (wet * up / (1 + Math.abs(up)) - p.lift) * ease;
          p.slideX += (gx * steep - p.slideX) * ease;
          p.slideY += (gy * steep - p.slideY) * ease;
          p.even += (grain * (xx - yy) - p.even) * ease;
          p.odd += (grain * 2 * xy - p.odd) * ease;
        } else if (p.crest) {
          p.crest = p.lift = p.slideX = p.slideY = p.even = p.odd = 0;
        }
        const { crest, lift } = p;

        ring = clamp(ring * (1 + 0.9 * lift));
        const near = 1 - (1 - ring) * (1 - crest);

        // Which way to point: away from the ring's centre, or along the wave.
        // Averaging the two as axes rather than arrows means a dash can turn from
        // one to the other without ever flipping. Where they disagree it shortens.
        let ax = ux;
        let ay = uy;
        let agree = 1;
        if (crest > 0) {
          const pull = ring * ring + 1e-6;
          const even = pull * (ux * ux - uy * uy) + p.even;
          const odd = pull * 2 * ux * uy + p.odd;
          const angle = Math.atan2(odd, even) / 2;
          ax = Math.cos(angle);
          ay = Math.sin(angle);
          agree = Math.min(1, Math.sqrt(even * even + odd * odd) / (pull + crest * crest));
        }
        const lean = Math.sin(p.phase * 3 + t * 0.4) * 0.3;
        const half = near * p.size * 3.6 * level.dash * agree;

        // Colour runs once around the ring, drifts outwards, and bends on each wave.
        const hue = a / TAU + d / (R * 3.2) - t * opt.flow
          + 0.05 * swell * band * level.ripple + 0.2 * lift
          + 0.04 * Math.sin(x * 0.006 + t * 0.17) * Math.sin(y * 0.007 - t * 0.13);

        const shown = smooth((reveal - d) / 260);
        dashes[n] = x + (ux * push - p.slideX) * open;
        dashes[n + 1] = y + (uy * push - p.slideY) * open;
        dashes[n + 2] = (ax - ay * lean) * half;
        dashes[n + 3] = (ay + ax * lean) * half;
        dashes[n + 4] = mix(speck, stroke, near);
        dashes[n + 5] = mix(speckAlpha, 0.96, smooth(near * 1.25)) * shown * p.clear;
        dashes[n + 6] = hue - Math.floor(hue);
        dashes[n + 7] = smooth(near * 2.4) * level.color;
        n += STRIDE;
      }

      this.painter.draw(dashes, this.particles.length, w, h, this.dpr);
    }
  }

  window.RippleField = RippleField;
})();
