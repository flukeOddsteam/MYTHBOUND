# MYTHBOUND

An original folklore creature RPG in development. Explore Wasan Village with Kitsune, or visit the Art Lab to preview all six Mythlings.

## Open on your phone

The site updates after each successful deployment from `main`. [Play MYTHBOUND on GitHub Pages](https://flukeoddsteam.github.io/MYTHBOUND/)

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open the Vite URL for Wasan Village. Use the touch D-pad and A/B buttons, or walk with the arrows or WASD, interact with Z, and close dialogue with X. Face an NPC, sign, door, or the shrine to interact. The northern guard blocks the Route 1 exit.

Use the Art Lab link or open `/artlab.html` to see all six Mythlings. Thai is the default; use **EN** for English. Use the Mythling selector to compare all three stages of each creature in painted, native pixel, enlarged pixel, and animated views. Pause, adjust wind, preview evolution, or enable the code drawn fallback. The original six species code studio remains at `/legacy.html`.

## Art pipeline

`art/source/kitsune/{1,2,3}/` contains aligned 1024 px PNG parts, `full.png`, a flat color `mask.png` and `parts.json`. The original generated paintings are in `art/source/kitsune/reference/`. The nine tail form includes a ninth tail arranged from a painted tail; the preparation script records this edit. Generation prompts and provenance are in [the art notes](docs/kitsune-art.md).

```sh
npm run pixelize
npm run pixelize -- --size=64
npm run pixelize -- --input=mask
npm run build
```

The converter defaults to 96 px battle atlases and also exports 32 px follower atlases. It uses area sampling, one 32-color OKLab palette across all six Mythlings and stages, hard alpha, isolated pixel cleanup and 1 px selective outlines. The final form has shaded rear tails and darker overlap seams. A post-process stamps hand-drawn facial details and three 3×5 foxfire flames. Atlas metadata carries layer order, pivots and motion parameters. Lower layers extend under upper layers to reduce gaps during motion. Generated atlases live in `public/sprites/` and are committed for review.

The runtime draws nearest neighbor pixels with integer destinations. Blink uses the closed eye alternate; wind drives sway and hang, with separate bob, flap, flicker and orbit recipes. Evolution reveals new parts in 4×4 Bayer steps.

The five additional creatures follow the same source layout. Their traced parts, source sheet prompts and animation notes are documented in [the Mythling art notes](docs/mythlings-art.md).

## Review and checks

- Village screenshots at [1×](docs/screenshots/village-1x.png) and [3×](docs/screenshots/village-3x.png), plus a [390px touch walkthrough](docs/screenshots/village-phone.gif).
- `/?audit=1` reports integer drawing and follower alpha checks for the village.

- `/artlab.html?lang=en&capture=1` freezes the review at a reproducible phase.
- `/artlab.html?lang=en&capture=1&zoom=3` shows a 3× comparison.
- `/artlab.html?lang=en&capture=1&audit=1` samples 3,240 animated battle and follower frames across all six Mythlings and reports fractional blits, partial alpha, off-palette pixels and empty frames.
- Sheets with native and 4× sprites are in [docs/screenshots](docs/screenshots). Navigate directly to a creature with `/artlab.html?mythling=naga`, for example.

```sh
npm run typecheck
npm run lint
npm run build
```

CI runs installation, type checking, lint and build on pull requests. Feature branches are reviewed before merging.
