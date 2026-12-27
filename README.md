# Hoverfield

Particles that react to your cursor, built five different ways.

![Version 1: small coloured dashes drifting across a pale page, pushed outward around the cursor](docs/screenshot.png)

You are looking at **version 1**, where it started. Around 700 small dashes drift
across the page all the time. Move the mouse and a soft ring opens around it,
growing the dashes it touches and pushing them outward.

## All five versions

Each version lives on its own branch, numbered in the order it was developed.

| Version | What it does | Built with |
| --- | --- | --- |
| **1-particle-field** (this one) | The first version: dashes drift across the whole screen | Plain JavaScript, Three.js |
| [2-cursor-cloud](https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud) | A blank page until you move, then a cloud follows the cursor | Plain JavaScript, Three.js |
| [3-confetti-react](https://github.com/namans1201/Hoverfield/tree/3-confetti-react) | Colourful confetti that scatters and springs back | React, TypeScript, Canvas |
| [4-ripple-ring](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring) | A single-colour ring that ripples around the cursor | Plain JavaScript, Canvas |
| [5-particle-field-optimized](https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized) | Version 1 again, with cleaner code and no unused files | Plain JavaScript, Three.js |

Start with **5** if you want to read the code, **4** for the most finished page,
or **3** if you work in React.

## Run it

```bash
git clone -b 1-particle-field https://github.com/namans1201/Hoverfield.git
cd Hoverfield
python3 -m http.server 5500
```

Open http://localhost:5500. You need an internet connection the first time,
because Three.js and the fonts load from a CDN.

Type a word and press Enter to see it float full-screen above the particles. The
button in the top corner switches between light and dark.

![The word screen, showing "hoverfield" in large type above the particles](docs/word-screen.png)

## Files

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | The page |
| `app.js` | The particle effect |
| `sim.html`, `sim.js` | A separate experiment with about 65,000 particles |
| `main.js`, `chunk.js`, `antigravity*`, `home.html` | Saved from the original site for study. The demo doesn't use them, and they belong to Google |

## See the other versions

### [2-cursor-cloud](https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud)

A blank page until you move, then a cloud follows the cursor.

<a href="https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud"><img src="https://raw.githubusercontent.com/namans1201/Hoverfield/2-cursor-cloud/docs/screenshot.png" width="640" alt="2-cursor-cloud: a blank page until you move, then a cloud follows the cursor"></a>

### [3-confetti-react](https://github.com/namans1201/Hoverfield/tree/3-confetti-react)

Colourful confetti that scatters and springs back.

<a href="https://github.com/namans1201/Hoverfield/tree/3-confetti-react"><img src="https://raw.githubusercontent.com/namans1201/Hoverfield/3-confetti-react/docs/screenshot.png" width="640" alt="3-confetti-react: colourful confetti that scatters and springs back"></a>

### [4-ripple-ring](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring)

A single-colour ring that ripples around the cursor.

<a href="https://github.com/namans1201/Hoverfield/tree/4-ripple-ring"><img src="https://raw.githubusercontent.com/namans1201/Hoverfield/4-ripple-ring/docs/screenshot.png" width="640" alt="4-ripple-ring: a single-colour ring that ripples around the cursor"></a>

### [5-particle-field-optimized](https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized)

Version 1 again, with cleaner code and no unused files.

<a href="https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized"><img src="https://raw.githubusercontent.com/namans1201/Hoverfield/5-particle-field-optimized/docs/screenshot.png" width="640" alt="5-particle-field-optimized: version 1 again, with cleaner code and no unused files"></a>

## Credit

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google.
