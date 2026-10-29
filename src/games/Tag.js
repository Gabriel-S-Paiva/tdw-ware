import Phaser from 'phaser';
import { W, P, css, text, button, shake, burst, pop, keyBadge } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const TAGS = ['div', 'section', 'nav', 'header', 'footer', 'main', 'article', 'aside', 'ul', 'form', 'button', 'span'];

const typo = (t) => (t.length >= 3 ? t[0] + t[2] + t[1] + t.slice(3) : null);

// HTML: pick the correct closing tag.
export class Tag extends Micro {
  static meta = { key: 'tag', uc: 'Linguagens de Marcação', command: 'FECHA A TAG!', input: 'click', duration: 5000 };

  constructor() {
    super('tag');
  }

  create() {
    this.backdrop(P.navy);
    this.add.rectangle(W / 2, 170, 640, 230, P.ink).setStrokeStyle(4, P.dgray);
    const t = Phaser.Utils.Array.GetRandom(TAGS);
    const x0 = 200;
    text(this, x0, 100, `<${t} class="uc">`, 22, css(P.pink)).setOrigin(0, 0.5);
    text(this, x0 + 44, 165, 'Olá, FMAD!', 22, css(P.white)).setOrigin(0, 0.5);
    this.answer = text(this, x0, 230, '_', 22, css(P.yellow)).setOrigin(0, 0.5);
    this.tweens.add({ targets: this.answer, alpha: 0, yoyo: true, repeat: -1, duration: 250 });

    const correct = `</${t}>`;
    const other = Phaser.Utils.Array.GetRandom(TAGS.filter((o) => o !== t));
    const wrong = Phaser.Utils.Array.Shuffle(
      [`<${t}/>`, `<\\${t}>`, `<${t}>`, `</${other}>`, typo(t) && `</${typo(t)}>`].filter(Boolean),
    );
    const n = 3 + (this.level >= 2 ? 1 : 0);
    const opts = Phaser.Utils.Array.Shuffle([correct, ...wrong.slice(0, n - 1)]);

    const buttons = opts.map((o, i) => {
      const x = W / 2 + (i - (opts.length - 1) / 2) * 225;
      keyBadge(this, x, 462, i + 1);
      return button(this, x, 400, o, { w: 205, h: 72, size: 16, fill: P.white, color: css(P.navy), sound: 'tap' }, (b) => {
        if (this.done) return;
        if (o === correct) {
          this.tweens.killTweensOf(this.answer);
          this.answer.setAlpha(1).setText(correct).setColor(css(P.lime));
          b.rect.setFillStyle(P.lime);
          pop(this, b, 0.2);
          burst(this, b.x, b.y, P.lime);
          this.win();
        } else {
          b.rect.setFillStyle(P.red);
          buttons.forEach((other) => other !== b && other.setAlpha(0.4));
          shake(this, b);
          this.lose();
        }
      });
    });
    this.numberKeys(buttons, (b) => b.emit('pointerdown'));
  }
}
