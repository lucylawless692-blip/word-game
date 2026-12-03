// Canvas drawing for WORDSMITH'S FORGE: a dark forge, glowing tiles, one
// heat bar that tells you the whole game at a glance.

import { LETTER_VALUES, MIN_LEN, ROUNDS, grade, trayWord } from './forge.js';

export const W = 1200;
export const H = 750;

const TILE = 104;         // rack tile size
const RACK_Y = 560;
export function rackX(i) { return 78 + i * 116; }
export function rackRect(i) { return { x: rackX(i), y: RACK_Y, w: TILE, h: TILE }; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function background(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241108');
  g.addColorStop(0.6, '#180b05');
  g.addColorStop(1, '#0d0502');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Forge glow at the bottom.
  const glow = ctx.createRadialGradient(W / 2, H + 120, 60, W / 2, H + 120, 640);
  const heat = s.screen === 'play' ? s.heat : 0.7;
  glow.addColorStop(0, `rgba(255,110,30,${0.25 + 0.35 * heat})`);
  glow.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Rising embers, placed by a fixed pattern so screenshots are stable.
  ctx.fillStyle = 'rgba(255,170,60,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W;
    const y = H - ((i * 97 + Math.floor(s.now * 14) * (1 + (i % 3))) % (H + 40)) + 20;
    ctx.fillRect(x, y, 3, 3);
  }
}

function tileFace(ctx, tile, x, y, size, opts = {}) {
  const hot = !tile.slag;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.35;
  const g = ctx.createLinearGradient(x, y, x, y + size);
  if (tile.slag) { g.addColorStop(0, '#4a4440'); g.addColorStop(1, '#2b2724'); }
  else if (tile.ember) { g.addColorStop(0, '#ffb03a'); g.addColorStop(1, '#e05e12'); }
  else { g.addColorStop(0, '#8a4b21'); g.addColorStop(1, '#5d2c10'); }
  rr(ctx, x, y, size, size, 14);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = tile.slag ? '#17130f' : tile.ember ? '#ffe9a8' : '#c97e35';
  ctx.stroke();
  if (tile.slag) {
    // Cracks.
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + size * 0.2, y + size * 0.15);
    ctx.lineTo(x + size * 0.45, y + size * 0.5);
    ctx.lineTo(x + size * 0.3, y + size * 0.85);
    ctx.moveTo(x + size * 0.45, y + size * 0.5);
    ctx.lineTo(x + size * 0.75, y + size * 0.7);
    ctx.stroke();
  }
  ctx.fillStyle = tile.slag ? '#8d857c' : '#fff3d6';
  ctx.font = `bold ${Math.round(size * 0.52)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.letter, x + size / 2, y + size / 2 + 2);
  if (!tile.slag) {
    ctx.font = `bold ${Math.round(size * 0.2)}px Georgia, serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,243,214,0.85)';
    ctx.fillText(String(LETTER_VALUES[tile.letter]), x + size - 9, y + size - 13);
  }
  if (tile.ember && !tile.slag) {
    ctx.font = `${Math.round(size * 0.26)}px serif`;
    ctx.textAlign = 'left';
    ctx.fillText('🔥', x + 4, y + 17);
  }
  if (tile.slag) {
    ctx.font = `bold ${Math.round(size * 0.16)}px Georgia, serif`;
    ctx.fillStyle = '#6e675f';
    ctx.textAlign = 'center';
    ctx.fillText('SLAG', x + size / 2, y + size - 13);
  }
  ctx.restore();
  void hot;
}

function heatBar(ctx, s) {
  const x = 78, y = 96, w = W - 156, h = 30;
  rr(ctx, x, y, w, h, 15);
  ctx.fillStyle = '#221007';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7a4416';
  ctx.stroke();
  const fill = Math.max(0, s.heat) * (w - 6);
  if (fill > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ffcf4d');
    g.addColorStop(0.7, '#ff7d1e');
    g.addColorStop(1, '#e83a0c');
    rr(ctx, x + 3, y + 3, fill, h - 6, 12);
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s.heat > 0.25 ? 'THE FORGE IS HOT' : 'THE FORGE IS COOLING!', x + 2, y - 10);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(s.heat * 42)}s`, x + w, y - 10);
}

function header(ctx, s) {
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`ROUND ${s.round + 1} OF ${ROUNDS}`, 78, 52);
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${s.score}`, W - 78, 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb35c';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`forge a word of ${MIN_LEN[s.round]}+ letters`, W / 2, 52);
}

function tray(ctx, s) {
  const word = trayWord(s);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('ON THE ANVIL:', 78, 190);
  const tiles = s.tray.map((id) => s.rack.find((t) => t.id === id));
  const size = 84;
  const totalW = Math.max(tiles.length, 5) * (size + 10) - 10;
  let x = W / 2 - totalW / 2;
  if (!tiles.length && !s.popups.length) {
    ctx.fillStyle = 'rgba(255,217,160,0.4)';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('click tiles or type letters to build a word…', W / 2, 262);
  }
  for (const tile of tiles) {
    tileFace(ctx, tile, x, 208, size);
    x += size + 10;
  }
  if (tiles.length) {
    const { points, ember } = s.scorePreview || { points: 0, ember: false };
    ctx.fillStyle = ember ? '#ffcf4d' : '#ffe9bd';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(word.length >= MIN_LEN[s.round] ? `worth ${points}${ember ? ' — EMBER DOUBLES IT!' : ''}` : `${MIN_LEN[s.round] - word.length} more letter${MIN_LEN[s.round] - word.length > 1 ? 's' : ''} needed`, W / 2, 330);
  }
  // The last words forged this round.
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = 'rgba(255,233,189,0.75)';
  ctx.textAlign = 'center';
  const recent = s.roundWords.slice(-3).map((f) => `${f.word} +${f.points}`).join('    ·    ');
  if (recent) ctx.fillText(recent, W / 2, 372);
  if (s.message && s.now < s.messageUntil) {
    ctx.fillStyle = '#ff8d6b';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(s.message, W / 2, 412);
  }
}

function rack(ctx, s) {
  s.rack.forEach((tile, i) => {
    const { x, y, w, h } = rackRect(i);
    tileFace(ctx, tile, x, y, w, { dim: tile.used });
    // Cooling ring: how close an idle tile is to slag.
    if (!tile.slag && !tile.used && s.screen === 'play') {
      const age = Math.min(1, (s.now - tile.born) / 17);
      if (age > 0.45) {
        ctx.strokeStyle = `rgba(150,150,160,${age * 0.8})`;
        ctx.lineWidth = 4;
        rr(ctx, x + 3, y + 3, w - 6, h - 6, 12);
        ctx.stroke();
      }
    }
    void h;
  });
  ctx.fillStyle = 'rgba(255,217,160,0.65)';
  ctx.font = '19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ENTER strike the word · BACKSPACE take a letter back · idle tiles cool into SLAG', W / 2, 706);
}

function popups(ctx, s) {
  for (const p of s.popups) {
    const age = s.now - p.born;
    if (age < 0 || age > 1.4) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age / 1.4;
    ctx.fillStyle = p.big ? '#ffcf4d' : '#ffe9bd';
    ctx.font = `bold ${p.big ? 54 : 36}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(p.text, p.x, p.y - age * 56);
    ctx.restore();
  }
}

function titleScreen(ctx, s) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText("WORDSMITH'S", W / 2, 168);
  ctx.fillText('FORGE', W / 2, 258);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '26px Georgia, serif';
  ctx.fillText('You are the smith. Your anvil takes words, not iron.', W / 2, 330);
  const lines = [
    'Build a word from the nine hot tiles and strike it before the heat dies.',
    'Longer words are worth far more. A 🔥 ember tile doubles the whole word.',
    'Dawdle, and idle tiles cool into useless SLAG. Forging blasts slag away.',
    `Five rounds — and each round, the shortest word the forge accepts grows.`,
  ];
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#ffcf9e';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 396 + i * 34));
  // A sample rack under the words.
  const demo = ['F', 'O', 'R', 'G', 'E'];
  demo.forEach((letter, i) => {
    tileFace(ctx, { letter, ember: i === 2, slag: false }, W / 2 - 290 + i * 116, 560, 104);
  });
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('CLICK OR PRESS ENTER TO LIGHT THE FORGE', W / 2, 716);
  void s;
}

function roundEndScreen(ctx, s) {
  shade(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(`ROUND ${s.round + 1} BANKED`, W / 2, 250);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '28px Georgia, serif';
  ctx.fillText(`Score so far: ${s.score}`, W / 2, 320);
  const words = s.roundWords.map((f) => `${f.word} +${f.points}`).join('   ·   ') || 'no words forged';
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#ffcf9e';
  ctx.fillText(words, W / 2, 372);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(`CLICK FOR ROUND ${s.round + 2} — words of ${MIN_LEN[s.round + 1]}+ letters`, W / 2, 470);
}

function resultsScreen(ctx, s) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THE FORGE COOLS', W / 2, 130);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(`${s.score} POINTS`, W / 2, 205);
  ctx.font = '30px Georgia, serif';
  ctx.fillStyle = '#ffb35c';
  ctx.fillText(grade(s), W / 2, 258);
  ctx.font = '23px Georgia, serif';
  ctx.fillStyle = '#ffcf9e';
  const best = s.bestWord ? `Finest work: ${s.bestWord.word} for ${s.bestWord.points}` : 'No words were forged.';
  ctx.fillText(best, W / 2, 316);
  ctx.fillText(`${s.forged.length} words forged · ${s.slagCount} tiles lost to slag`, W / 2, 352);
  const list = s.forged.slice().sort((a, b) => b.points - a.points).slice(0, 6);
  ctx.font = '24px Georgia, serif';
  ctx.fillStyle = '#ffe9bd';
  list.forEach((f, i) => {
    ctx.fillText(`${f.word}${f.ember ? ' 🔥' : ''}  +${f.points}`, W / 2, 410 + i * 36);
  });
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('CLICK OR PRESS ENTER TO FORGE AGAIN', W / 2, 690);
}

function shade(ctx) {
  ctx.fillStyle = 'rgba(10,4,1,0.72)';
  ctx.fillRect(0, 0, W, H);
}

export function draw(ctx, s) {
  background(ctx, s);
  if (s.screen === 'title') { titleScreen(ctx, s); return; }
  if (s.screen === 'results') { resultsScreen(ctx, s); return; }
  header(ctx, s);
  heatBar(ctx, s);
  tray(ctx, s);
  rack(ctx, s);
  popups(ctx, s);
  if (s.screen === 'roundEnd') roundEndScreen(ctx, s);
}
