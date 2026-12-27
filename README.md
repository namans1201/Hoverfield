# Hoverfield 3: Confetti

A React version with its own effect. 500 pieces of confetti in eight colours sit
behind a landing page, scatter when the cursor comes near, and spring back.

![Colourful confetti scattered behind a landing page headline, cleared around the cursor](docs/screenshot.png)

## Run it

```bash
git clone -b 3-confetti-react https://github.com/namans1201/Hoverfield.git
cd Hoverfield
npm install
npm run dev
```

Open http://localhost:8080.

## Change the feel

The whole effect is in `src/components/ConfettiParticles.tsx`. These values at the
top control it:

| Value | What it does |
| --- | --- |
| `COLORS` | The confetti colours |
| `MOUSE_RADIUS` | How close the cursor has to be |
| `PUSH_FORCE` | How hard pieces are thrown |
| `RETURN_SPEED` | How quickly they drift home |
| `FRICTION` | How soon they slow down |

## Files

| File | What it is |
| --- | --- |
| `src/components/ConfettiParticles.tsx` | The particle effect |
| `src/components/Navbar.tsx` | The navigation bar |
| `src/pages/Index.tsx` | The landing page |

The page is a mock-up, so its links and download buttons don't go anywhere.
Built with React, TypeScript, Vite and Tailwind CSS, starting from a Lovable
template.

## All seven versions

Each version lives on its own branch, numbered in the order it was developed.

| Version | What it does | Built with |
| --- | --- | --- |
| [1-particle-field](https://github.com/namans1201/Hoverfield/tree/1-particle-field) | The first version: dashes drift across the whole screen | Plain JavaScript, Three.js |
| [2-cursor-cloud](https://github.com/namans1201/Hoverfield/tree/2-cursor-cloud) | A blank page until you move, then a cloud follows the cursor | Plain JavaScript, Three.js |
| **3-confetti-react** (this one) | Colourful confetti that scatters and springs back | React, TypeScript, Canvas |
| [4-ripple-ring](https://github.com/namans1201/Hoverfield/tree/4-ripple-ring) | The original single-colour ripple, for Chrome and Edge | Plain JavaScript, CSS Paint |
| [5-particle-field-optimized](https://github.com/namans1201/Hoverfield/tree/5-particle-field-optimized) | Version 1 again, with cleaner code and no unused files | Plain JavaScript, Three.js |
| [6-ripple-ring-refined](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) | The ripple ring rebuilt from scratch, on a finished page | Plain JavaScript, Canvas |
| [7-ripple-ring-color](https://github.com/namans1201/Hoverfield/tree/7-ripple-ring-color) | The refined ripple ring in full colour | Plain JavaScript, WebGL |

## Credit

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google.
