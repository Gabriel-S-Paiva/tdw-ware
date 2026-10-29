import Phaser from 'phaser';
import { W, P, css, text, segText, shake, burst, pop, keyBadge } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const COLORS = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff, 0x00ffff, 0x000000, 0xffffff, 0xff8800, 0x8800ff, 0x808080];

const CHANNEL = [0x00, 0x88, 0xff];

// Colours one channel away from `c`, so the swatches look alike.
const near = (c) => {
  const out = new Set();
  for (const shift of [16, 8, 0]) {
    for (const v of CHANNEL) out.add((c & ~(0xff << shift)) | (v << shift));
  }
  out.delete(c);
  return [...out];
};

const toRgb = (c) => `rgb(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255})`;
const toHex = (c) => '#' + c.toString(16).padStart(6, '0').toUpperCase();

// Design gráfico: click the swatch that matches the CSS colour value.
export class Hex extends Micro {
  static meta = { key: 'hex', uc: 'Design Gráfico', command: 'ACERTA NA COR!', input: 'click', duration: 4500 };

  constructor() {
    super('hex');
  }

  create() {
    this.backdrop(P.navy);
    const n = 3 + Math.min(2, Math.floor(this.level / 2));
    const target = Phaser.Utils.Array.GetRandom(COLORS);
    // From level 3 the wrong swatches are near-misses instead of obviously different colours.
    const pool = this.level >= 3 ? near(target) : COLORS.filter((c) => c !== target);
    const picks = [target, ...Phaser.Utils.Array.Shuffle(pool).slice(0, n - 1)];
    const useRgb = this.level >= 1 && Math.random() < 0.5;

    this.add.rectangle(W / 2, 120, 720, 110, P.ink).setStrokeStyle(4, P.dgray);
    segText(this, W / 2, 120, [
      ['color: ', P.blue],
      [useRgb ? toRgb(target) : toHex(target), P.yellow],
      [';', P.white],
    ], 26, 'center');

    const size = 130;
    const swatches = Phaser.Utils.Array.Shuffle(picks).map((c, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * 170;
      const y = 340;
      this.add.rectangle(x + 8, y + 8, size, size, P.black, 0.5);
      keyBadge(this, x, 448, i + 1);
      const sw = this.add.rectangle(x, y, size, size, c).setStrokeStyle(6, P.white);
      sw.setInteractive({ useHandCursor: true });
      sw.on('pointerover', () => sw.setScale(1.06));
      sw.on('pointerout', () => sw.setScale(1));
      sw.on('pointerdown', () => {
        if (this.done) return;
        sfx(this, 'tap');
        if (c === target) {
          sw.setStrokeStyle(8, P.lime);
          pop(this, sw, 0.2);
          burst(this, x, y, P.lime);
          this.win();
        } else {
          sw.setStrokeStyle(8, P.red);
          text(this, x, y, 'X', 64, css(P.red)).setStroke('#000', 10);
          // Show which one it was.
          swatches.find((o) => o.fillColor === target)?.setStrokeStyle(8, P.lime);
          shake(this, sw);
          this.lose();
        }
      });
      return sw;
    });
    this.numberKeys(swatches, (sw) => sw.emit('pointerdown'));
  }
}
