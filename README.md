# Hoverfield 2: Cursor cloud

The page stays empty until you move. Then a wide cloud of coloured dashes opens
around the cursor and flows outward.

![A wide oval cloud of coloured dashes around the cursor on an otherwise blank page](docs/screenshot.png)

## What changed from version 1

- No background particles: dashes appear only near the cursor
- The effect reaches much further, so it reads as a cloud and not a thin ring

## Run it

```bash
git clone -b 2-cursor-cloud https://github.com/namans1201/Hoverfield.git
cd Hoverfield
python3 -m http.server 5500
```

Open http://localhost:5500. You need an internet connection the first time,
because Three.js and the fonts load from a CDN.

Type a word and press Enter to see it float full-screen above the particles. The
button in the top corner switches between light and dark.

![The word screen in dark mode, showing "hoverfield" above a bright cloud of dashes](docs/word-screen.png)

## Files

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | The page |
| `app.js` | The particle effect. The `RING_` values set its reach and strength |
| `sim.html`, `sim.js` | A separate experiment with about 65,000 particles |
| `main.js`, `chunk.js`, `antigravity*`, `home.html` | Saved from the original site for study. The demo doesn't use them, and they belong to Google |

## All seven versions

Each version lives on its own branch, numbered in the order it was developed.

| Version | What it does | Built with |
| --- | --- | --- |
| [1-particle-field](https://github.com/namans1201/Hoverfield/tree/1-particle-field) | The first version: dashes drift across the whole screen | Plain JavaScript, Three.js |
| **2-cursor-cloud** (this one) | A blank page until you move, then a cloud follows the cursor | Plain JavaScript, Three.js |
| [3-confetti-react](https://github.com/namans1201/Hoverfield/tree/3-confetti-react) | Colourful confetti that scatters and springs back | React, TypeScript, Canvas |
| [4-ripple-ring](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring) | The original single-colour ripple, for Chrome and Edge | Plain JavaScript, CSS Paint |
| [5-particle-field-optimized](https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized) | Version 1 again, with cleaner code and no unused files | Plain JavaScript, Three.js |
| [6-ripple-ring-refined](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) | The ripple ring rebuilt from scratch, on a finished page | Plain JavaScript, Canvas |
| [7-ripple-ring-color](https://github.com/namans1201/Hoverfield/tree/7-ripple-ring-color) | The refined ripple ring in full colour | Plain JavaScript, WebGL |

## Credit

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google.
