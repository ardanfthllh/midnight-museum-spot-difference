# ☾ The Midnight Museum — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ardanfthllh/midnight-museum-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/ardanfthllh/midnight-museum-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard)

**Overnight, someone quietly swapped details in the exhibits.** The T. rex
lost its party hat. The whale's belly turned pink. The sun misplaced its
sunglasses. You are the night guard, dawn is coming, and every gallery hides
**7 swaps** between the original picture and its copy. Click a difference on
**either** picture — green rings mark it on both, the counter drops, and a
toast names exactly what the prankster changed. No menu, no loading: the
first gallery is on the wall and playable the instant the page opens.

![The Dinosaur Hall mid-hunt: three swaps ringed in green, four still hiding](screenshots/1-dinosaur-hall.jpg)

## How to play

- **Mouse / touch** — click a difference on either picture.
- **Arrow keys** move the magnifier (it hops between pictures at the edge),
  **Enter** picks. **Shift** moves it faster.
- **H** — light a hint lantern (3 per night, −8s): a golden glow circles a
  swap you haven't found.
- **P** pause · **R** restart the gallery · **M** mute.
- Wrong click: **−5 seconds** and your combo breaks. Clicking an
  already-found ring is forgiven.
- Combo scoring: consecutive finds pay **100 → 125 → 150 → … → 250**, plus a
  **+5 per second** time bonus when a gallery is restored.
- Each gallery gives you **90 seconds**; clear it for up to **★★★**, clear
  all four — Dinosaur Hall, Ocean Room, Space Wing, Garden Court — to foil
  the prankster before dawn.

## The four galleries

| Gallery | Watch out for |
|---|---|
| 🦖 Dinosaur Hall | a hatless T. rex, a clock that jumped, a vanishing egg |
| 🐙 Ocean Room | a pink-bellied whale, an opened treasure chest, a missing anchor |
| 🚀 Space Wing | a teal rocket nose, ringless planet, an alien who left the UFO |
| 🌻 Garden Court | golden apples, a duck in the fountain, an enormous sunflower |

Every scene is drawn twice from **one draw function** with seven numbered
`alt(i)` branches, so the original and the copy can never drift apart
anywhere except the seven intended differences.

## Run it

Static files, no build step, no network, no dependencies:

```sh
node serve.ts          # then open http://localhost:8123/
```

…or serve `game/` with any static file server, or just open
`game/index.html` in a desktop browser. Sounds are synthesized with
WebAudio; fonts are system fonts; all art is canvas code.

Screenshot modes (deterministic, mid-hunt with 3 swaps ringed):
`?shot=dino`, `?shot=ocean`, `?shot=space`, `?shot=garden`, `?shot=win`.

## Hand-in

```sh
node main.ts           # copies game/ + screenshots/ to /output
                       # (or $MAKEFUN_OUTPUT_DIR) and writes dossier.json
```

## Source map

- `game/index.html` — page shell, HUD, toast and overlay styling
- `game/src/scenes.js` — the four galleries and their 7 differences each
- `game/src/main.js` — game loop, input, HUD, combo/timer/hint rules
- `game/src/audio.js` — synthesized sound effects (no audio files)
- `main.ts` — make.fun hand-in program · `serve.ts` — local preview server
- `vendor/makefun-game.ts` — the kit library, copied unchanged

MIT licensed. Built for the make.fun
[best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
competition.
