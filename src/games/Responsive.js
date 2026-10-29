import Phaser from 'phaser';
import { W, P, css, text, burst } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const SX = 370; // left edge of the phone screen, where the site is anchored
const SY = 108;
const SH = 330;
const SCREEN_W = 220;
const PX = 375 / SCREEN_W; // shown widths are scaled so the phone reads as 375px

// Web responsivo: drag the site's edge until it fits the phone screen.
export class Responsive extends Micro {
  static meta = { key: 'responsive', uc: 'Web Design Responsivo', command: 'RESPONSIVO!', input: 'drag', duration: 5500 };

  constructor() {
    super('responsive');
  }

  create() {
    this.backdrop(P.peach);
    this.add.rectangle(W / 2 + 8, 283, 268, 446, P.black, 0.3);
    this.add.rectangle(W / 2, 275, 268, 446, P.navy).setStrokeStyle(4, P.black);
    this.add.rectangle(W / 2, 80, 70, 10, P.black);
    this.add.rectangle(SX, SY - 10, SCREEN_W, SH + 20, P.lgray).setOrigin(0);

    this.g = this.add.graphics();
    this.handle = this.add.rectangle(0, SY + SH / 2, 26, 96, P.pink).setStrokeStyle(4, P.navy);
    this.handle.setInteractive({ draggable: true, useHandCursor: true });
    this.grip = this.add.graphics();
    this.label = text(this, W / 2, 26, '', 14, css(P.navy));
    text(this, 140, 270, '@media\n(max-width:\n375px)', 12, css(P.plum));

    this.tol = Math.max(12, 40 - this.level * 5);
    this.w = Phaser.Math.Between(480, 540);
    this.redraw();

    this.input.on('dragstart', () => !this.done && sfx(this, 'pick'));
    this.input.on('drag', (_p, _obj, x) => {
      if (this.done) return;
      const before = this.cols();
      this.w = Phaser.Math.Clamp(x - SX, 90, 560);
      // Click whenever the layout reflows to a different number of columns.
      if (this.cols() !== before) {
        sfx(this, 'stretch');
        this.cameras.main.shake(70, 0.004);
      }
      this.redraw();
    });
    this.input.on('dragend', () => {
      if (this.done) return;
      if (!this.fits()) return sfx(this, 'drop');
      sfx(this, 'snap');
      this.w = SCREEN_W;
      this.redraw();
      burst(this, SX + SCREEN_W / 2, SY + SH / 2, P.lime);
      this.win();
    });
  }

  cols() {
    return this.w > 440 ? 3 : this.w > 260 ? 2 : 1;
  }

  fits() {
    return this.w <= SCREEN_W + 4 && this.w >= SCREEN_W - this.tol;
  }

  redraw() {
    const { g, w } = this;
    g.clear();
    g.fillStyle(P.white).fillRect(SX, SY, w, SH);
    g.fillStyle(P.orange).fillRect(SX + 8, SY + 8, w - 16, 32);
    g.fillStyle(P.blue).fillRect(SX + 8, SY + 50, w - 16, 70);

    // Reflow the cards into fewer columns as the viewport narrows.
    const cols = this.cols();
    const pad = 8;
    const cw = (w - pad * (cols + 1)) / cols;
    const ch = 44;
    for (let i = 0; i < 6; i++) {
      const x = SX + pad + (i % cols) * (cw + pad);
      const y = SY + 130 + Math.floor(i / cols) * (ch + pad);
      if (y + ch > SY + SH - pad) break;
      g.fillStyle(P.lgray).fillRect(x, y, cw, ch);
      g.fillStyle(P.lav).fillRect(x + 6, y + 8, Math.min(cw - 12, 80), 8);
    }

    const ok = this.fits();
    g.lineStyle(3, ok ? P.lime : P.navy).strokeRect(SX, SY, w, SH);
    if (SX + w > SX + SCREEN_W + 4) {
      g.fillStyle(P.red, 0.35).fillRect(SX + SCREEN_W, SY, w - SCREEN_W, SH);
    }

    this.handle.x = SX + w;
    this.grip.clear().lineStyle(3, P.navy);
    for (let i = -1; i <= 1; i++) this.grip.lineBetween(this.handle.x - 6, SY + SH / 2 + i * 14, this.handle.x + 6, SY + SH / 2 + i * 14);

    this.label
      .setText(`largura: ${Math.round(w * PX)}px`)
      .setColor(css(ok ? P.green : w > SCREEN_W ? P.red : P.navy));
  }
}
