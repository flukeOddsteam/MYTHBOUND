## What changed

- Made Wasan Village the playable home page, with tile collision, a camera that follows the trainer, keyboard and touch walking, and a layered Kitsune follower.
- Added three houses, three Thai-speaking NPCs, signs, a healing shrine, wind, and an animated pond with six pixel layers. The northern guard blocks the Route 1 exit.
- Kept the Art Lab at `/artlab.html` and retained the GitHub Pages deployment path.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL shown by Vite. On a phone, use the D-pad, **A** to interact, and **B** to close dialogue. On desktop, use arrows or WASD, **Z** to interact, and **X** to close. Face an NPC, sign, door, or the shrine to interact.

The production build was checked at 390 px in portrait and landscape. Touch targets are at least 44 px. The overworld audit at `/?audit=1` reported zero fractional blits and partial alpha over 90 frames. The Art Lab audit reported the same over 3,240 frames.

## Screenshots and phone walkthrough

- [Village at 1×](https://github.com/flukeOddsteam/MYTHBOUND/blob/step2-overworld/docs/screenshots/village-1x.png)
- [Village at 3×](https://github.com/flukeOddsteam/MYTHBOUND/blob/step2-overworld/docs/screenshots/village-3x.png)
- [390 px landscape](https://github.com/flukeOddsteam/MYTHBOUND/blob/step2-overworld/docs/screenshots/village-phone-landscape.png)

![Touch movement and Thai dialogue at 390 px](https://raw.githubusercontent.com/flukeOddsteam/MYTHBOUND/step2-overworld/docs/screenshots/village-phone.gif)
