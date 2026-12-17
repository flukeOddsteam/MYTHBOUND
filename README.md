# MYTHBOUND

An original folklore creature RPG in development. The first reviewable feature is the Kitsune painted pixel art pilot; the game systems are future milestones.

## Open on your phone

The first deployment runs after this workflow reaches `main`. [Kitsune pilot on GitHub Pages](https://flukeoddsteam.github.io/MYTHBOUND/)

## Run locally

Use Node.js 24 or newer.

```sh
npm ci
npm run dev
```

Open the Vite URL. Thai is the default; use **EN** for English. The review compares the painted source, native 1× pixels, 4× pixels and animated layers for the one, three and nine tail forms. Pause, adjust wind, preview evolution, or enable the code drawn fallback. The original six species code studio remains at `/legacy.html`.

## Art pipeline

`art/source/kitsune/{1,2,3}/` contains aligned 1024 px PNG parts, `full.png`, a flat color `mask.png` and `parts.json`. The original generated paintings are in `art/source/kitsune/reference/`. The nine tail form includes a ninth tail arranged from a painted tail; the preparation script records this edit. Generation prompts and provenance are in [the art notes](docs/kitsune-art.md).

```sh
npm run pixelize
npm run pixelize -- --size=64
npm run pixelize -- --input=mask
npm run build
```

The converter defaults to 96 px battle atlases and also exports 32 px follower atlases. It uses area sampling, a single 24 color OKLab k-means palette across all stages, hard alpha, isolated pixel cleanup and 1 px selective outlines. The final form has shaded rear tails and darker overlap seams. A post-process stamps hand-drawn facial details and three 3×5 foxfire flames. Atlas metadata carries layer order, pivots and motion parameters. Lower layers extend under upper layers to reduce gaps during motion. Generated atlases live in `public/sprites/` and are committed for review.

The runtime draws nearest neighbor pixels with integer destinations. Blink uses the closed eye alternate; wind drives sway and hang, with separate bob, flap, flicker and orbit recipes. Evolution reveals new parts in 4×4 Bayer steps.

## Review and checks

- `/?lang=en&capture=1` freezes the review at a reproducible phase.
- `/?lang=en&capture=1&zoom=3` shows a 3× comparison.
- `/?lang=en&capture=1&audit=1` samples 540 animated battle and follower frames and reports fractional blits, partial alpha, off-palette pixels and empty frames.
- Screenshots: [review](docs/screenshots/kitsune-review.png) and [3× comparison](docs/screenshots/kitsune-3x.png).

```sh
npm run typecheck
npm run lint
npm run build
```

CI runs installation, type checking, lint and build on pull requests. Feature branches are reviewed before merging.
