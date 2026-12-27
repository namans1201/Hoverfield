# Hoverfield 7: Ripple ring in colour

A ring of coloured particles that follows your cursor and ripples like water, on a
page that recalls the original 2025 Antigravity launch site.

![A ring of blue, green, yellow, orange, red and purple dashes around the cursor, with a second ripple spreading from a click](docs/screenshot.png)

This is [version 6](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) with colour and a new ripple. Move
the mouse and the ring follows, leaving a wake behind it. Click or tap to send out
a wave. Click twice and the waves cross and mix, as they would in a pond.

## Run it

```bash
git clone -b 7-ripple-ring-color https://github.com/namans1201/Hoverfield.git
cd Hoverfield
python3 -m http.server 5500
```

Open http://localhost:5500. There is nothing to install.

## A closer look

The page follows your light or dark setting, and the button in the top corner
switches it. Each theme has its own tuned colours.

![The same page in dark mode, with glowing dashes on near-black](docs/dark.png)

Further down, a panel builds the effect in five steps as you scroll: scatter,
gather, turn, ripple and colour.

![A dark panel showing the finished ring beside the "Colour" step](docs/how-it-works.png)

## Use the effect yourself

Copy `ripple.js` and give it a canvas that has a size set in CSS:

```html
<canvas id="field" style="width: 100%; height: 100vh"></canvas>
<script src="ripple.js"></script>
<script>
  new RippleField(document.getElementById('field'), {
    palette: RippleField.palettes.light,
  });
</script>
```

| Option | What it changes |
| --- | --- |
| `palette` | The colours. `light` and `dark` are built in |
| `spacing` | The gap between particles |
| `radius` | The size of the ring |
| `follow` | How quickly the ring catches the cursor |
| `wake` | How hard a moving cursor pushes the water |
| `splash` | How hard a click does |
| `avoid` | Elements to stay faint behind, so their text is easy to read |

It draws with WebGL 2, or plain Canvas where that is missing. It pauses when it is
off screen, and shows a still frame to people who ask for reduced motion.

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
| [6-ripple-ring-refined](https://github.com/namans1201/Hoverfield/tree/6-ripple-ring-refined) | The ripple ring rebuilt from scratch, on a finished page | Plain JavaScript, Canvas |
| **7-ripple-ring-color** (this one) | The refined ripple ring in full colour | Plain JavaScript, WebGL |

## Credit

An unofficial experiment inspired by the cursor effect on Google's Antigravity
launch site. Not affiliated with or endorsed by Google.
