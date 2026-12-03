// WORDSMITH'S FORGE — the rules of the forge, with no drawing in here.
//
// You are the smith. Nine letter tiles sit in the rack, still hot. Build a
// word from them and strike it (Enter) before the heat bar empties: longer
// words are worth far more than short ones. Tiles marked with an ember
// double the whole word. But the fire is impatient — a tile left sitting
// too long cools into slag, dead weight in the rack. Forging a word blasts
// one piece of slag out of the rack, and stokes the heat a little.
// Five rounds; each round the shortest word the forge will accept grows.

import { DICTIONARY, isWord } from './words.js';
import { makeRng, pick } from './rng.js';

export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// A weighted letter bag, roughly English frequency, vowels kept plentiful so
// a rack of nine almost always holds a word.
const BAG = 'EEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const RACK_SIZE = 9;
export const ROUNDS = 5;
export const MIN_LEN = [3, 3, 4, 4, 5];       // shortest accepted word, per round
export const ROUND_HEAT = 42;                 // seconds of heat per round
export const SLAG_AFTER = 17;                  // seconds before an idle tile cools to slag
const EMBER_CHANCE = 0.16;

let nextTileId = 1;

function drawTile(rng, now) {
  return {
    id: nextTileId++,
    letter: BAG[pick(rng, BAG.length)],
    ember: rng() < EMBER_CHANCE,
    born: now,
    slag: false,
    used: false,
  };
}

/** Can any accepted word be built from these letters? Keeps racks fair. */
export function rackHasWord(letters, minLen) {
  const counts = {};
  for (const ch of letters) counts[ch] = (counts[ch] || 0) + 1;
  for (const word of DICTIONARY) {
    if (word.length < minLen || word.length > letters.length) continue;
    const need = {};
    let ok = true;
    for (const ch of word) {
      need[ch] = (need[ch] || 0) + 1;
      if (need[ch] > (counts[ch] || 0)) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

function freshRack(rng, now, minLen) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const rack = Array.from({ length: RACK_SIZE }, () => drawTile(rng, now));
    if (rackHasWord(rack.map((t) => t.letter), minLen)) return rack;
  }
  // Extremely defensive fallback: a rack built around a known word.
  const words = [...DICTIONARY].filter((w) => w.length >= minLen && w.length <= 6);
  const base = words[pick(rng, words.length)];
  const rack = [...base].map((letter) => ({ ...drawTile(rng, now), letter }));
  while (rack.length < RACK_SIZE) rack.push(drawTile(rng, now));
  return rack;
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const s = {
    rng,
    screen: 'title',           // title | play | roundEnd | results
    round: 0,
    score: 0,
    rack: [],
    tray: [],                  // tile ids, in the order chosen
    heat: 1,                   // 0..1
    now: 0,                    // seconds since this round's rack dropped
    forged: [],                // {word, points, ember} across the whole game
    roundWords: [],
    popups: [],                // {text, x, y, born, big}
    shake: 0,
    message: '',
    messageUntil: 0,
    bestWord: null,
    slagCount: 0,
  };
  return s;
}

export function startRound(s, round) {
  s.round = round;
  s.rack = freshRack(s.rng, 0, MIN_LEN[round]);
  s.tray = [];
  s.heat = 1;
  s.now = 0;
  s.roundWords = [];
  s.screen = 'play';
}

export function trayWord(s) {
  return s.tray.map((id) => s.rack.find((t) => t.id === id).letter).join('');
}

export function chooseTile(s, tile) {
  if (s.screen !== 'play' || tile.used || tile.slag) return false;
  tile.used = true;
  s.tray.push(tile.id);
  return true;
}

export function unchooseLast(s) {
  const id = s.tray.pop();
  if (id === undefined) return;
  const tile = s.rack.find((t) => t.id === id);
  if (tile) tile.used = false;
}

export function clearTray(s) {
  for (const id of s.tray) {
    const tile = s.rack.find((t) => t.id === id);
    if (tile) tile.used = false;
  }
  s.tray = [];
}

/** Score a tray word: letter values summed, scaled by length, doubled by an ember. */
export function scoreWord(s, word) {
  const tiles = s.tray.map((id) => s.rack.find((t) => t.id === id));
  const base = tiles.reduce((sum, t) => sum + LETTER_VALUES[t.letter], 0);
  const ember = tiles.some((t) => t.ember);
  let points = base * (word.length - 2);
  if (ember) points *= 2;
  return { points, ember };
}

/**
 * Strike the tray word. Returns 'forged' | 'short' | 'notaword' | 'empty'.
 * On a forge: used tiles are replaced by fresh hot ones, one slag tile is
 * blasted out, and the heat is stoked.
 */
export function strike(s) {
  const word = trayWord(s);
  if (!word) return 'empty';
  if (word.length < MIN_LEN[s.round]) return 'short';
  if (!isWord(word)) return 'notaword';
  const { points, ember } = scoreWord(s, word);
  s.score += points;
  const entry = { word, points, ember };
  s.forged.push(entry);
  s.roundWords.push(entry);
  if (!s.bestWord || points > s.bestWord.points) s.bestWord = entry;
  // Replace the spent tiles with fresh ones.
  for (const id of s.tray) {
    const i = s.rack.findIndex((t) => t.id === id);
    s.rack[i] = drawTile(s.rng, s.now);
  }
  s.tray = [];
  // The blast clears one piece of slag, if any.
  const slagTile = s.rack.find((t) => t.slag);
  if (slagTile) {
    const i = s.rack.indexOf(slagTile);
    s.rack[i] = drawTile(s.rng, s.now);
  }
  // Guarantee the new rack still holds a word; if not, swap one tile at a time.
  let guard = 0;
  while (!rackHasWord(s.rack.filter((t) => !t.slag).map((t) => t.letter), MIN_LEN[s.round]) && guard++ < 9) {
    const i = pick(s.rng, s.rack.length);
    if (!s.rack[i].slag) s.rack[i] = drawTile(s.rng, s.now);
  }
  s.heat = Math.min(1, s.heat + 0.05);
  return 'forged';
}

/** Advance time; cools tiles to slag and drains the heat. Returns events. */
export function tick(s, dt) {
  const events = [];
  if (s.screen !== 'play') return events;
  s.now += dt;
  s.heat -= dt / ROUND_HEAT;
  for (const tile of s.rack) {
    if (!tile.slag && !tile.used && s.now - tile.born > SLAG_AFTER) {
      tile.slag = true;
      s.slagCount++;
      events.push('slag');
    }
  }
  if (s.heat <= 0) {
    s.heat = 0;
    s.screen = s.round + 1 >= ROUNDS ? 'results' : 'roundEnd';
    events.push(s.screen === 'results' ? 'gameover' : 'roundend');
  }
  return events;
}

/** Grade the finished game, for the results screen. */
export function grade(s) {
  if (s.score >= 900) return 'Master Smith of the Wordforge';
  if (s.score >= 600) return 'Journeyman of the Forge';
  if (s.score >= 350) return 'Apprentice, hands warming';
  if (s.score >= 150) return 'Bellows Boy';
  return 'Keeper of Cold Ashes';
}
