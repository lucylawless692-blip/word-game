// WORDSMITH'S FORGE — wires the forge to the canvas: mouse and keyboard in,
// one animation loop, and deterministic ?shot= scenes for the screenshots.

import { newGame, startRound, chooseTile, unchooseLast, clearTray, strike, tick, scoreWord, trayWord } from './forge.js';
import { draw, rackRect } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '20261203');

let s = newGame(seed);

function announce() {
  if (!status) return;
  status.textContent =
    s.screen === 'title' ? "Wordsmith's Forge. Press Enter or click to play."
    : s.screen === 'results' ? `Game over. ${s.score} points. Press Enter to play again.`
    : `Round ${s.round + 1}. Score ${s.score}. Word so far: ${trayWord(s) || 'none'}.`;
}

function refreshPreview() {
  s.scorePreview = s.tray.length ? scoreWord(s, trayWord(s)) : null;
}

function doStrike() {
  const before = s.score;
  const word = trayWord(s);
  const result = strike(s);
  if (result === 'forged') {
    const gained = s.score - before;
    const ember = s.forged[s.forged.length - 1].ember;
    s.popups.push({ text: `${word} +${gained}${ember ? ' 🔥×2' : ''}`, x: 600, y: 300, born: s.now, big: gained >= 60 });
    sfx.forge(gained >= 60);
  } else if (result === 'short') {
    s.message = 'TOO SHORT FOR THIS FORGE';
    s.messageUntil = s.now + 1.2;
    sfx.bad();
  } else if (result === 'notaword') {
    s.message = 'THE FORGE KNOWS NO SUCH WORD';
    s.messageUntil = s.now + 1.2;
    sfx.bad();
  }
  refreshPreview();
  announce();
}

function advance() {
  if (s.screen === 'title') { startRound(s, 0); sfx.forge(false); }
  else if (s.screen === 'roundEnd') { startRound(s, s.round + 1); sfx.forge(false); }
  else if (s.screen === 'results') { const keep = s.rng; s = newGame(seed + 7); s.rng = keep; startRound(s, 0); }
  refreshPreview();
  announce();
}

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
  if (s.screen !== 'play') { advance(); return; }
  for (let i = 0; i < s.rack.length; i++) {
    const r = rackRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      if (chooseTile(s, s.rack[i])) sfx.place(); else sfx.bad();
      refreshPreview();
      announce();
      return;
    }
  }
});

window.addEventListener('keydown', (ev) => {
  if (s.screen !== 'play') {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); advance(); }
    return;
  }
  if (ev.key === 'Enter') { ev.preventDefault(); doStrike(); return; }
  if (ev.key === 'Backspace') { ev.preventDefault(); unchooseLast(s); sfx.pick(); refreshPreview(); return; }
  if (ev.key === 'Escape') { clearTray(s); refreshPreview(); return; }
  if (/^[a-zA-Z]$/.test(ev.key)) {
    const letter = ev.key.toUpperCase();
    const tile = s.rack.find((t) => !t.used && !t.slag && t.letter === letter);
    if (tile && chooseTile(s, tile)) { sfx.place(); refreshPreview(); announce(); }
    else sfx.bad();
  }
});

// --- Deterministic screenshot scenes -------------------------------------
function buildShot(name) {
  s = newGame(seed);
  if (name === 'title') return;
  startRound(s, name === 'results' ? 4 : 1);
  if (name === 'play' || name === 'score') {
    // Build the word FORGE on the anvil from whatever rack we were dealt:
    // swap letters so the scene always reads the same.
    const want = ['F', 'O', 'R', 'G', 'E'];
    want.forEach((letter, i) => { s.rack[i].letter = letter; s.rack[i].slag = false; s.rack[i].ember = i === 2; });
    s.rack[7].slag = true; // one tile already lost to slag
    s.heat = 0.62;
    s.now = 16;
    s.score = 145;
    s.roundWords = [{ word: 'FLAME', points: 80, ember: true }, { word: 'HOT', points: 18, ember: false }];
    if (name === 'play') {
      for (let i = 0; i < 5; i++) chooseTile(s, s.rack[i]);
    } else {
      s.popups.push({ text: 'FORGE +120 🔥×2', x: 600, y: 300, born: s.now, big: true });
      s.forged = [...s.roundWords, { word: 'FORGE', points: 120, ember: true }];
    }
    refreshPreview();
    return;
  }
  if (name === 'results') {
    s.screen = 'results';
    s.score = 742;
    s.slagCount = 6;
    s.forged = [
      { word: 'QUENCHED', points: 276, ember: true },
      { word: 'FORGE', points: 120, ember: true },
      { word: 'FLAME', points: 80, ember: true },
      { word: 'QUENCH', points: 96, ember: false },
      { word: 'ANVIL', points: 55, ember: false },
      { word: 'EMBER', points: 48, ember: false },
      { word: 'HOT', points: 18, ember: false },
    ];
    s.bestWord = s.forged[0];
  }
}

if (shot) {
  buildShot(shot);
  draw(ctx, s);
  document.title = `WORDSMITH'S FORGE — ${shot}`;
} else {
  let last = performance.now();
  const frame = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    for (const ev of tick(s, dt)) {
      if (ev === 'slag') sfx.slag();
      if (ev === 'roundend') sfx.roundEnd();
      if (ev === 'gameover') sfx.gameOver();
    }
    s.popups = s.popups.filter((p) => s.now - p.born < 1.5);
    draw(ctx, s);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  announce();
}
