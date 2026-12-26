# lliki — landing page

Static, dependency-free landing page for [lliki](https://github.com/brunofbloq/lliki).
Cyberpunk / minimal / ASCII, with a palette sampled from the "Lori aesthetic" neon reference.

```
index.html
assets/logos/
assets/css/style.css
assets/js/main.js
assets/favicon.svg
assets/og-image.png
```

## Interactive pieces

| Element | Idle | On hover (or when scrolled into view on touch) |
| --- | --- | --- |
| Hero background | faint ASCII field with a scan wave | characters heat up cyan/magenta around the cursor |
| ASCII logo | periodic RGB glitch | characters scramble under the cursor |
| `agent://memory` | "context lost" noise | loops the use-case demos of lliki's demo cheat sheet (2 → 3 → 4 → 5 → 6 → 1 → 7) and lights up the matching bullet |
| Use-case bullets | play buttons | click or tap plays that use case in `agent://memory` |
| Terminal | idle prompt | types a full `lliki` session |
| `lliki init` tree | collapsed `wiki/` | expands line by line with a decode effect |
| `lliki-graph` | slow rotating 3D ASCII graph | speeds up, follows the mouse, shows labels |
| Changelog | latest two releases, older ones behind a button | click to expand; read live from lliki's `CHANGELOG.md` |
| Flows / command cards | dim | animated data arrows / description decode |
| "Works with" logos | agents and tools scroll in opposite directions, addons stay still | the row pauses, the logo lights up |

`prefers-reduced-motion` turns animations off.

## Logos

Agent and Obsidian logos come from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT, see `assets/logos/LICENSE-lobe-icons.txt`);
the CocoIndex logo comes from the lliki repository, and the lliki-graph logo from its own repository, cropped and without the background square. The [SimpleMem](https://github.com/aiming-lab/SimpleMem) and [MeMo](https://github.com/arunv3rma/MeMo) logos come from their repositories, cropped and resized. Trademarks belong to their owners.

## Run locally

```bash
python3 -m http.server 8000
```

## Deploy on GitHub Pages

Live at **https://brunofbloq.github.io/lliki-website/**.

Pages serves the `main` branch from the repository root (Settings → Pages → *Deploy from a branch*).
There is no build step: every push to `main` is published as is.

Browsers keep files from Pages for 10 minutes. After editing `style.css` or `main.js`, run this and commit `index.html` with them,
so visitors never get a new page with an old stylesheet or script. A check on every pull request fails if it was forgotten:

```bash
tools/version-assets.sh
```
