# Gate self-check — The Midnight Museum

- `game/index.html` + `game/src/{scenes,audio,main}.js`: static, no network,
  no external fonts/images/audio; keyboard + mouse + touch.
- Two near-identical pictures side by side in every screenshot; green rings
  with check badges on 3 found differences, 4 still unfound, big counter
  pill reading "3 of 7 found · 4 remain".
- 4 galleries × 7 differences; each scene drawn by one function with
  `alt(i)` branches so only the 7 intended details differ.
- `screenshots/`: 4 JPEGs, 1280×800, each ≤ 256 KiB, real headless-Chromium
  renders of `?shot=` modes (see `shots.json`).
- `main.ts` copies `game/` + `screenshots/` to `$MAKEFUN_OUTPUT_DIR` or
  `/output` and writes `dossier.json` via `buildDossier` from
  `vendor/makefun-game.ts` (kit copy, unchanged).
- `LICENSE` starts with "MIT License".
- Verified locally: `MAKEFUN_OUTPUT_DIR=/tmp/mm-out node main.ts`, diff-data
  consistency check (7 diffs/gallery, in-bounds coordinates), screenshot
  sizes, and a visual read of all four screenshots.
