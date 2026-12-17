## What changed

- Added the three Kitsune painted forms, aligned parts, flat masks and motion manifests.
- Added a shared OKLab palette converter, battle and follower atlases, integer pixel animation and a review page.
- Kept the code drawn sprite studio at `/legacy.html` and added PR CI.
- Added a GitHub Pages workflow for pushes to `main`, base-aware asset and navigation URLs, and a phone layout with 44 px touch targets and integer canvas zoom.

## Phone preview

The first deployment runs after this workflow reaches `main`. [Kitsune pilot on GitHub Pages](https://flukeoddsteam.github.io/MYTHBOUND/)

## Run

```sh
npm ci
npm run dev
```

Open the Vite URL. Switch to EN for English. The review page supports pause, wind, evolution and the code fallback. Add `?audit=1` to sample the pixel renderer.

```sh
npm run typecheck
npm run lint
npm run build
```

The local pixel audit sampled 540 frames with zero fractional blits, partial alpha pixels, off-palette pixels or empty frames.

## Screenshots

![Kitsune review at 1× and 4×](https://raw.githubusercontent.com/flukeOddsteam/MYTHBOUND/kitsune-pixel-pilot/docs/screenshots/kitsune-review.png)

![Kitsune comparison at 1× and 3×](https://raw.githubusercontent.com/flukeOddsteam/MYTHBOUND/kitsune-pixel-pilot/docs/screenshots/kitsune-3x.png)
