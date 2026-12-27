# Hoverfield 5: Particle field, optimized

The same effect as version 1 with the code tidied up: one page, one script and one
stylesheet. This is the best version to read or build on.

![Small coloured dashes drifting across a pale page, pushed outward around the cursor](docs/screenshot.png)

## Run it

```bash
git clone -b 5-particle-field-optimized https://github.com/namans1201/Hoverfield.git
cd Hoverfield
python3 -m http.server 5500
```

Open http://localhost:5500. You need an internet connection the first time,
because Three.js and the fonts load from a CDN.

Type a word and press Enter to see it float full-screen above the particles. The
button in the top corner switches between light and dark.

![The word screen in dark mode, showing "hoverfield" above bright coloured dashes](docs/word-screen.png)

## How it works

1. About 700 particles start on a loose grid, each with its own home position.
2. Every frame, gentle noise makes them drift around that position.
3. A ring around the cursor pushes nearby particles outward and makes them grow.
4. The push fades by a fifth every frame, so they settle back once you move away.

`app.js` works out the positions, and Three.js draws them.

## What changed from version 1

- Unused pages, scripts and stylesheets are gone
- The particle code is shorter and commented step by step
- The effect itself looks the same

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page |
| `app.js` | The particle effect |
| `style.css` | Layout, type, and light and dark colours |

## All seven versions

Each version lives on its own branch, numbered in the order it was developed.

| Version | What it does | Built with |
| --- | --- | --- |
| [1-particle-field](https://github.com/namans1201/Hoverfield/tree/1-particle-field) | The first version: dashes drift across the whole screen | Plain JavaScript, Three.js |
| [2-cursor-cloud](https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud) | A blank page until you move, then a cloud follows the cursor | Plain JavaScript, Three.js |
| [3-confetti-react](https://github.com/namans1201/Hoverfield/tree/3-confetti-react) | Colourful confetti that scatters and springs back | React, TypeScript, Canvas |
| [4-ripple-ring](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring) | The original single-colour ripple, for Chrome and Edge | Plain JavaScript, CSS Paint |
| **5-particle-field-optimized** (this one) | Version 1 again, with cleaner code and no unused files | Plain JavaScript, Three.js |
| [6-ripple-ring-refined](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) | The ripple ring rebuilt from scratch, on a finished page | Plain JavaScript, Canvas |
| [7-ripple-ring-color](https://github.com/namans1201/Hoverfield/tree/7-ripple-ring-color) | The refined ripple ring in full colour | Plain JavaScript, WebGL |

## Credit

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google.
