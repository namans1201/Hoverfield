// Page behaviour: themes, the menu, and wiring the particle field (ripple.js)
// to the three places it appears.

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/* Fields ------------------------------------------------------------------ */

// The panels are dark in both themes, so ask each canvas which scheme it sits in.
const paletteFor = (el) => RippleField.palettes[
  getComputedStyle(el).colorScheme === 'dark' ? 'dark' : 'light'];

const fields = [
  [$('hero-field'), { restY: 0.52, avoid: document.querySelectorAll('.lockup, h1') }],
  [$('stage-field'), { spacing: 24, radius: 0.27, minRadius: 84, restSpread: 1.1, speck: 2, speckAlpha: 0.5, stroke: 4.6, ring: 0, dash: 0, ripple: 0, color: 0 }],
  [$('run-field'), { radius: 0.36, restSpread: 1.5, avoid: document.querySelectorAll('#run-title') }],
].map(([canvas, options]) => new RippleField(canvas, { ...options, palette: paletteFor(canvas) }));

const stage = fields[1];

/* Theme ------------------------------------------------------------------- */

const themeButton = $('theme');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const isDark = () => (root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light')) === 'dark';

function paintTheme() {
  themeButton.setAttribute('aria-pressed', String(isDark()));
  for (const field of fields) field.setPalette(paletteFor(field.canvas));
}

themeButton.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* private mode */ }
  paintTheme();
});
systemDark.addEventListener('change', paintTheme);
paintTheme();
// Safari can run this file before style.css has arrived, so check again.
window.addEventListener('load', paintTheme);

/* Menu (small screens) ---------------------------------------------------- */

const menuButton = $('menu');
const nav = $('nav');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

menuButton.addEventListener('click', () => {
  setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
});
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.bar')) setMenu(false);
});

/* Statement: words darken as they are scrolled past ------------------------ */

const statement = $('statement');
const text = statement.textContent.trim();
const words = text.split(/\s+/).map((word) => {
  const span = document.createElement('span');
  span.textContent = word;
  return span;
});
statement.replaceChildren(...words.flatMap((span) => [span, ' ']));

/* Steps: the one nearest the reading line drives the panel ----------------- */

const steps = [...document.querySelectorAll('.steps li')];
const code = $('stage-code');
let current = null;

function showStep(step) {
  if (step === current) return;
  current?.classList.remove('current');
  step.classList.add('current');
  current = step;
  code.textContent = step.dataset.code;
  const { ring, dash, ripple, color } = step.dataset;
  stage.set({ ring: +ring, dash: +dash, ripple: +ripple, color: +color });
}

/* Scroll ------------------------------------------------------------------ */

let queued = false;
function onScroll() {
  queued = false;
  const view = window.innerHeight;
  document.body.classList.toggle('scrolled', window.scrollY > 8);

  const box = statement.getBoundingClientRect();
  const progress = calm.matches ? 1 : (view * 0.88 - box.top) / (view * 0.38 + box.height);
  words.forEach((span, i) => {
    span.classList.toggle('lit', progress * words.length > i);
  });

  // On narrow screens the panel covers the top half, so read lower down.
  const line = view * (window.innerWidth < 900 ? 0.72 : 0.5);
  let best = steps[0];
  for (const step of steps) {
    if (step.getBoundingClientRect().top < line) best = step;
  }
  showStep(best);
}
function queueScroll() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(onScroll);
  }
}
window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);
window.addEventListener('load', queueScroll);
calm.addEventListener('change', queueScroll);
onScroll();

/* Copy -------------------------------------------------------------------- */

const copyButton = $('copy');
const copyLabel = copyButton.textContent;
let copyTimer;

copyButton.addEventListener('click', async () => {
  let message = 'Copied';
  try {
    await navigator.clipboard.writeText($('clone').textContent);
  } catch {
    // Clipboard blocked: select the commands so a keyboard copy still works.
    getSelection().selectAllChildren($('clone'));
    message = 'Selected, press copy';
  }
  copyButton.textContent = message;
  $('copied').textContent = message;
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copyButton.textContent = copyLabel;
    $('copied').textContent = '';
  }, 2200);
});
