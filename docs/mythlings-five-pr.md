## What changed

- Added three painted stages each for Phaya Nak, Garuda, Kappa, Phoenix / Bennu, and Qilin. This includes aligned source PNGs, flat masks, layer manifests, motion pivots, and the original reference sheets.
- Extended the shared OKLab palette to 32 colors. The compiler exports 96×96 battle and 32×32 follower atlases with selective outlines, orphan cleanup, eye stamps, and blink poses.
- Added a touch-friendly selector for all six Mythlings with direct links via `?mythling=<id>`. Verified both pages under the GitHub Pages base at 390 px.

## Run

```sh
npm ci
npm run dev
```

Open the Vite URL for the Art Lab. Switch to English with **EN**. Select a Mythling or add `?mythling=naga`. Add `?audit=1` to check all 36 atlases. Lint and build passed. The browser audit checked 3,240 frames with zero fractional blits, partial alpha, off-palette pixels, or empty frames.

The public Art Lab gets this update on the next successful main deployment. [GitHub Pages](https://flukeoddsteam.github.io/MYTHBOUND/)

## Screenshots

Each sheet shows all three stages at native 1× and enlarged 4×, with the painting and layered preview beside them.

- [Kitsune](https://github.com/flukeOddsteam/MYTHBOUND/blob/mythlings-five/docs/screenshots/kitsune-sheet.png)
- [Phaya Nak](https://github.com/flukeOddsteam/MYTHBOUND/blob/mythlings-five/docs/screenshots/naga-sheet.png)
- [Garuda](https://github.com/flukeOddsteam/MYTHBOUND/blob/mythlings-five/docs/screenshots/garuda-sheet.png)
- [Kappa](https://github.com/flukeOddsteam/MYTHBOUND/blob/mythlings-five/docs/screenshots/kappa-sheet.png)
- [Phoenix / Bennu](https://github.com/flukeOddsteam/MYTHBOUND/blob/mythlings-five/docs/screenshots/bennu-sheet.png)
- [Qilin](https://github.com/flukeOddsteam/MYTHBOUND/blob/mythlings-five/docs/screenshots/qilin-sheet.png)
