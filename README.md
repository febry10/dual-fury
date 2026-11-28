# DUAL FURY — Two-Player Fighting

A complete original 2D two-player fighting game that runs offline in a desktop
browser from static files. Two fighters share one keyboard on one screen: an
ember brawler against a frost duelist, best of 3 rounds, with health bars, a
round timer, and a K.O. that ends the round.

## The fighters

- **KAEL — Ember Brawler.** Hits harder up close; his Ember Burst fireball is
  slower but heavy. A furnace-forged brawler who answers every blow hotter.
- **SERA — Frost Duelist.** Faster on her feet with a long-range Frost Lance.
  A duelist of the frozen pass — quick, precise, always one step ahead.

## Controls (one keyboard, two players)

| | Player 1 | Player 2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / crouch | S (hold) | ↓ (hold) |
| Jab | F | K |
| Heavy | G | L |
| Projectile | H | . (period) |
| Low sweep | S + F | ↓ + K |
| Jump kick | F or G in the air | K or L in the air |
| Rising uppercut | W held + G | ↑ held + L |
| Dash | Double-tap A or D | Double-tap ← or → |

Mouse: click the buttons on the title, character-select and match-end screens.
`Enter` starts, `C` toggles VS CPU, `P` pauses, `M` mutes, `Esc` goes back.

## The match

- **Moves with real ranges:** jab (fast, short), heavy (slow, long, big
  knockback), low sweep (beats standing block, crouch-block stops it), jump
  kick, rising uppercut (launcher), and a travelling projectile.
- **Feel:** hitstop freeze frames, screen shake, hit sparks, block sparks,
  knockback, hitstun and blockstun, KO slow-mo with a burst of embers.
- **Depth:** blocking chips damage, sweeps must be crouch-blocked, projectiles
  can be jumped over or blocked, and the timer can end a round on health.
- **Modes:** 2 players on one keyboard, or VS CPU (a simple AI that
  approaches, blocks, jumps in and throws projectiles).
- **Stages:** Cinder Colosseum, Frostfall Bridge and Lantern Garden.
- **Sound:** all effects are synthesised with WebAudio — no audio files.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests: `game/index.html` plus its ES modules
under `game/src/`.

## Source layout

| File | Job |
|---|---|
| `game/index.html` | The page and canvas |
| `game/style.css` | Page styling |
| `game/src/main.js` | Game loop, screens, screenshot modes |
| `game/src/fighters.js` | The two fighters: looks and stats |
| `game/src/moves.js` | Every attack: range, frames, damage |
| `game/src/combat.js` | Movement, hits, blocking, rounds |
| `game/src/stage.js` | The three arenas and their palettes |
| `game/src/render.js` | Fighters, HUD, banners, projectiles |
| `game/src/particles.js` | Sparks, dust, embers, KO bursts |
| `game/src/audio.js` | Synthesised WebAudio sounds |
| `game/src/input.js` | One keyboard, two players |
| `game/src/ai.js` | The CPU opponent |
| `game/src/ui.js` | Title, select, pause and match-end screens |
| `main.ts` | Hands the game in: writes `/output` + `dossier.json` |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game in a browser
(`?shot=clash`, `?shot=range`, `?shot=ko`, `?shot=select` pose each moment).

## License

MIT — see `LICENSE`.
