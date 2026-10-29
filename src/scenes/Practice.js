import Phaser from 'phaser';
import { W, H, P, INPUT, css, text, button, checker, wipe, reveal } from '../util.js';
import { GAMES } from '../games/index.js';

export class Practice extends Phaser.Scene {
  constructor() {
    super('Practice');
  }

  create() {
    this.leaving = false;
    this.add.rectangle(0, 0, W, H, P.navy).setOrigin(0);
    checker(this);
    text(this, W / 2, 50, 'TREINAR UMA UC', 24, css(P.yellow)).setStroke('#000', 8);

    const cols = 3;
    GAMES.forEach((G, i) => {
      const x = W / 2 + ((i % cols) - 1) * 300;
      const y = 140 + Math.floor(i / cols) * 120;
      const b = button(this, x, y, '', { w: 270, h: 96, fill: P.white, sound: 'start' }, () =>
        this.go('Hub', { only: G.meta.key }),
      );
      b.add(text(this, 0, -26, G.meta.uc, 10, css(P.plum)));
      b.add(text(this, 0, 2, G.meta.practiceLabel ?? G.meta.command, 14, css(P.navy)));
      b.add(text(this, 0, 30, INPUT[G.meta.input] ?? '', 8, css(P.lav)));
      // Cards slide in one after another.
      b.setAlpha(0);
      b.y += 30;
      this.tweens.add({ targets: b, alpha: 1, y, duration: 250, delay: 120 + i * 40, ease: 'Back.Out' });
    });

    button(this, W / 2, H - 44, 'VOLTAR', { w: 220, h: 48, size: 14, fill: P.lav, color: css(P.white), sound: 'back' }, () =>
      this.go('Title'),
    );
    reveal(this);
  }

  go(key, data) {
    if (this.leaving) return;
    this.leaving = true;
    wipe(this, () => this.scene.start(key, data), { out: false });
  }
}
