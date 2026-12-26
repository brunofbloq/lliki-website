# lliki — landing page

Static, dependency-free landing page for [lliki](https://github.com/brunofbloq/lliki).
Cyberpunk / minimal / ASCII, with a palette sampled from the "Lori aesthetic" neon reference.

```
index.html
assets/css/style.css
assets/js/main.js
assets/favicon.svg
```

## Interactive pieces

| Element | Idle | On hover (or when scrolled into view on touch) |
| --- | --- | --- |
| Hero background | faint ASCII field with a scan wave | characters heat up cyan/magenta around the cursor |
| ASCII logo | periodic RGB glitch | characters scramble under the cursor |
| `agent://memory` | "context lost" noise | recovery run: scratchpad → task → git → sources |
| Terminal | idle prompt | types a full `lliki` session |
| `lliki init` tree | collapsed `wiki/` | expands line by line with a decode effect |
| `lliki-graph` | slow rotating 3D ASCII graph | speeds up, follows the mouse, shows labels |
| Changelog | latest release open, older ones collapsed | click to expand; read live from lliki's `CHANGELOG.md` |
| Flows / command cards | dim | animated data arrows / description decode |

`prefers-reduced-motion` turns animations off.

## Run locally

```bash
python3 -m http.server 8000
```

## Deploy on GitHub Pages

Live at **https://brunofbloq.github.io/lliki-website/**.

Pages serves the `main` branch from the repository root (Settings → Pages → *Deploy from a branch*).
There is no build step: every push to `main` is published as is.
