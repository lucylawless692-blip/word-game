# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lucylawless692-blip/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lucylawless692-blip/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Wordsmith's Forge** — a word game with a blacksmith's twist. You are the smith, and your anvil takes words, not iron: nine letter tiles drop into the forge still hot, and you build the longest word you can from them and strike it before the heat bar empties. Longer words are worth far more than short ones, a 🔥 ember tile doubles the whole word, and any tile left sitting too long cools into useless slag that clogs the rack — forging a word blasts one piece of slag away. Five rounds, and each round the shortest word the forge will accept grows, so the endgame belongs to the long finds. Keyboard and mouse, a hand-built dictionary of everyday words, synthesized hammer-and-bell sounds, and not a single network request: the whole game is plain files in `game/`.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies the game and its screenshots to `out/` and writes the entry's `dossier.json`. To play, open `game/index.html` in a desktop browser (serve the folder with any static file server, e.g. `python3 -m http.server -d game`).

## How to play

- **Build** a word by clicking tiles, or by typing letters. **Enter** strikes the word; **Backspace** takes a letter back; **Esc** clears the anvil.
- **Scoring:** letter values (shown on each tile) are summed, multiplied by (word length − 2), and doubled if the word uses an ember 🔥 tile.
- **Heat:** the bar at the top is the round's clock — 42 seconds. Forging stokes it slightly; when it empties, the round ends.
- **Slag:** a tile idle for 17 seconds cools into slag and cannot be used. Forging a word blasts one slag tile out of the rack.
- **Rounds:** five. The shortest accepted word is 3, 3, 4, 4, then 5 letters.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2xe6n3ve&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
