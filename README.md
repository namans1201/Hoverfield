# Hoverfield 4: Ripple ring

The original ripple. A wide ring of single-colour dots pulses behind the headline
and drifts slowly towards your cursor.

![Rings of small indigo dots spreading out behind a large headline](docs/screenshot.png)

Use Chrome or Edge. The effect relies on the CSS Paint API, so Safari and Firefox
show the page without the dots. [Version 6](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) is the same
idea rebuilt to work everywhere.

## Run it

```bash
git clone -b 4-ripple-ring https://github.com/namans1201/Hoverfield.git
cd Hoverfield
python3 -m http.server 5500
```

Open http://localhost:5500. You need an internet connection, because the effect
and the fonts load from a CDN.

## How it works

`app.js` loads a small paint program and passes it the cursor position. The browser
then draws the dots as the page's background, and `style.css` sets the ring's size,
thickness, colour and speed.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | The page and the ring's settings |
| `app.js` | Loads the effect and follows the cursor |
| `paint-worklet.js` | An early attempt at drawing the ring. Not used |
| `sim.html`, `sim.js` | A separate experiment with about 65,000 particles |
| `main.js`, `chunk.js`, `antigravity*`, `home.html` | Saved from the original site for study. The demo doesn't use them, and they belong to Google |

## All seven versions

Each version lives on its own branch, numbered in the order it was developed.

| Version | What it does | Built with |
| --- | --- | --- |
| [1-particle-field](https://github.com/namans1201/Hoverfield/tree/1-particle-field) | The first version: dashes drift across the whole screen | Plain JavaScript, Three.js |
| [2-cursor-cloud](https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud) | A blank page until you move, then a cloud follows the cursor | Plain JavaScript, Three.js |
| [3-confetti-react](https://github.com/namans1201/Hoverfield/tree/3-confetti-react) | Colourful confetti that scatters and springs back | React, TypeScript, Canvas |
| **4-ripple-ring** (this one) | The original single-colour ripple, for Chrome and Edge | Plain JavaScript, CSS Paint |
| [5-particle-field-optimized](https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized) | Version 1 again, with cleaner code and no unused files | Plain JavaScript, Three.js |
| [6-ripple-ring-refined](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) | The ripple ring rebuilt from scratch, on a finished page | Plain JavaScript, Canvas |
| [7-ripple-ring-color](https://github.com/namans1201/Hoverfield/tree/7-ripple-ring-color) | The refined ripple ring in full colour | Plain JavaScript, WebGL |

## Credit

The ring is drawn by
[css-houdini-ringparticles](https://github.com/bramus/css-houdini-ringparticles) by
Bramus, under the MIT License, and loaded from a CDN.

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google. The page is a mock-up, so
its Download button does nothing.
