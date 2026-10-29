import Phaser from 'phaser';
import { W, H, P, css, text, shake, burst, pop, keyBadge } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const FONTS = {
  serif: { family: 'Lora, Georgia, serif', command: 'SERIF!' },
  sans: { family: '"Work Sans", Arial, sans-serif', command: 'SANS SERIF!' },
  mono: { family: '"Space Mono", "Courier New", monospace', command: 'MONOSPACE!' },
};
const XS = [200, 480, 760];

// Tipografia: pick the card set in the requested type classification.
export class Type extends Micro {
  static meta = { key: 'type', uc: 'Tipografia', command: 'SERIF!', practiceLabel: 'QUE LETRA?', input: 'click', duration: 4500 };

  static prepare() {
    const variant = Phaser.Utils.Array.GetRandom(Object.keys(FONTS));
    return { variant, command: FONTS[variant].command };
  }

  constructor() {
    super('type');
  }

  create() {
    const variant = this.variant ?? 'serif';
    this.backdrop(P.white);
    // Baseline grid, like a layout tool.
    const g = this.add.graphics().lineStyle(1, P.lav, 0.3);
    for (let y = 24; y < H; y += 24) g.lineBetween(0, y, W, y);
    text(this, W / 2, 56, `Escolhe a ${FONTS[variant].command.replace('!', '').toLowerCase()}`, 14, css(P.navy));

    this.cards = Phaser.Utils.Array.Shuffle(Object.keys(FONTS)).map((key, i) => {
      const c = this.add.container(XS[i], 300);
      const rect = this.add.rectangle(0, 0, 230, 280, P.peach).setStrokeStyle(4, P.navy);
      const style = { fontFamily: FONTS[key].family, color: css(P.navy), fontStyle: key === 'mono' ? '700' : '600' };
      const big = this.add.text(0, -30, 'Aa', { ...style, fontSize: '110px' }).setOrigin(0.5);
      const small = this.add.text(0, 90, 'Tipo 123', { ...style, fontSize: '26px' }).setOrigin(0.5);
      c.add([this.add.rectangle(8, 8, 230, 280, P.black, 0.3), rect, big, small]);
      c.setSize(230, 280).setInteractive({ useHandCursor: true });
      c.on('pointerover', () => c.setScale(1.04));
      c.on('pointerout', () => c.setScale(1));
      c.on('pointerdown', () => {
        if (this.done) return;
        sfx(this, 'tap');
        if (key === variant) {
          rect.setFillStyle(P.lime);
          pop(this, c, 0.15);
          burst(this, c.x, c.y, P.lime);
          this.win();
        } else {
          rect.setFillStyle(P.red);
          this.cards.forEach((o) => o !== c && o.setAlpha(0.5));
          shake(this, c);
          this.lose();
        }
      });
      return c;
    });
    // Badges stay put under the slots; keys pick whichever card is in that slot right now.
    XS.forEach((x, i) => keyBadge(this, x, 472, i + 1));
    this.numberKeys(this.cards, (c) => c.emit('pointerdown'));

    if (this.level >= 2) {
      this.time.addEvent({ delay: 900 / this.speed, loop: true, callback: () => this.swap() });
    }
  }

  // Later levels shuffle the cards around while you decide.
  swap() {
    if (this.done) return;
    const [a, b] = Phaser.Utils.Array.Shuffle([...this.cards]);
    const ax = a.x;
    sfx(this, 'shuffle');
    this.tweens.add({ targets: a, x: b.x, duration: 250 / this.speed, ease: 'Sine.InOut' });
    this.tweens.add({ targets: b, x: ax, duration: 250 / this.speed, ease: 'Sine.InOut' });
  }
}
