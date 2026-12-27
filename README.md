# Hoverfield 6: Ripple ring, refined

A single-colour ring of particles that follows your cursor and ripples as it
moves, on a page that recalls the original 2025 Antigravity launch site.

![A ring of small navy dashes around the cursor on a white page, with the headline "Move the pointer and it moves with you"](docs/screenshot.png)

This is [version 4](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring) rebuilt from scratch, so it works in every
modern browser. Move the mouse and the ring follows a moment behind. Click or tap to send a
stronger ripple outward. Leave it alone and it opens up and drifts by itself.

## Run it

```bash
git clone -b 6-ripple-ring-refined https://github.com/namans1201/Hoverfield.git
cd Hoverfield
python3 -m http.server 5500
```

Open http://localhost:5500. There is nothing to install.

## A closer look

The page follows your light or dark setting, and the button in the top corner
switches it.

![The same page in dark mode, with pale dashes on near-black](docs/dark.png)

Further down, a panel builds the effect in four steps as you scroll: scatter,
gather, turn and ripple.

![A dark panel showing the finished ring beside the "Ripple" step](docs/how-it-works.png)

## Use the effect yourself

Copy `ripple.js` and give it a canvas that has a size set in CSS:

```html
<canvas id="field"></canvas>
<script src="ripple.js"></script>
<script>
  new RippleField(document.getElementById('field'), { ink: '#1c2c80' });
</script>
```

| Option | What it changes |
| --- | --- |
| `ink` | The colour |
| `spacing` | The gap between particles |
| `radius` | The size of the ring |
| `follow` | How quickly the ring catches the cursor |
| `ripple` | How strong the ripple is, from 0 to 1 |

It pauses when it is off screen, and shows a still frame to people who ask for
reduced motion.

## Files

| File | What it is |
| --- | --- |
| `ripple.js` | The particle effect, with no dependencies |
| `index.html`, `style.css`, `app.js` | The page around it |
| `sim.html`, `sim.js` | A separate experiment with about 65,000 particles |
| `main.js`, `chunk.js`, `antigravity*`, `home.html` | Saved from the original site for study. This page doesn't use them, and they belong to Google |

## All seven versions

Each version lives on its own branch, numbered in the order it was developed.

| Version | What it does | Built with |
| --- | --- | --- |
| [1-particle-field](https://github.com/namans1201/Hoverfield/tree/1-particle-field) | The first version: dashes drift across the whole screen | Plain JavaScript, Three.js |
| [2-cursor-cloud](https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud) | A blank page until you move, then a cloud follows the cursor | Plain JavaScript, Three.js |
| [3-confetti-react](https://github.com/namans1201/Hoverfield/tree/3-confetti-react) | Colourful confetti that scatters and springs back | React, TypeScript, Canvas |
| [4-ripple-ring](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring) | The original single-colour ripple, for Chrome and Edge | Plain JavaScript, CSS Paint |
| [5-particle-field-optimized](https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized) | Version 1 again, with cleaner code and no unused files | Plain JavaScript, Three.js |
| **6-ripple-ring-refined** (this one) | The ripple ring rebuilt from scratch, on a finished page | Plain JavaScript, Canvas |
| [7-ripple-ring-color](https://github.com/namans1201/Hoverfield/tree/7-ripple-ring-color) | The refined ripple ring in full colour | Plain JavaScript, WebGL |

## Credit

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google.
