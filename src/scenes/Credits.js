import Phaser from 'phaser';
import { W, H, P, css, text, button, checker, wipe, reveal } from '../util.js';
import { sfx } from '../audio.js';

// Every third-party asset bundled with the game. `lines` are [label, url] pairs; a url makes the line clickable.
const LEFT = [
  { head: 'ARTE', lines: [['Pico-8 Platformer', 'https://kenney.nl/assets/pico-8-platformer']], by: 'Kenney · kenney.nl · CC0' },
  { head: 'SONS', lines: [['Interface Sounds', 'https://kenney.nl/assets/interface-sounds']], by: 'Kenney · kenney.nl · CC0' },
  { head: 'MÚSICA', lines: [['Retro Game Music Pack', 'https://opengameart.org/content/5-chiptunes-action']], by: 'Juhani Junkala · CC0' },
];
const RIGHT = [
  {
    head: 'FONTES',
    lines: [
      ['Press Start 2P · CodeMan38', 'https://fonts.google.com/specimen/Press+Start+2P'],
      ['Lora · Cyreal', 'https://fonts.google.com/specimen/Lora'],
      ['Work Sans · Wei Huang', 'https://fonts.google.com/specimen/Work+Sans'],
      ['Space Mono · Colophon', 'https://fonts.google.com/specimen/Space+Mono'],
    ],
    by: 'Google Fonts · SIL OFL 1.1',
  },
  {
    head: 'MOTOR',
    lines: [
      ['Phaser 3', 'https://phaser.io'],
      ['Vite', 'https://vite.dev'],
    ],
    by: 'Licença MIT',
  },
];

export class Credits extends Phaser.Scene {
  constructor() {
    super('Credits');
  }

  create() {
    this.leaving = false;
    this.add.rectangle(0, 0, W, H, P.navy).setOrigin(0);
    this.bg = checker(this);
    text(this, W / 2, 50, 'CRÉDITOS', 24, css(P.yellow)).setStroke('#000', 8);

    let i = 0;
    const column = (x, blocks) => {
      let y = 112;
      for (const b of blocks) {
        const parts = [text(this, x, y, b.head, 12, css(P.orange))];
        y += 26;
        for (const [label, url] of b.lines) {
          parts.push(this.link(x, y, label, url));
          y += 24;
        }
        parts.push(text(this, x, y, b.by, 10, css(P.lgray)));
        y += 46;
        // Blocks fade up one after another, like the cards in Practice.
        parts.forEach((t) => {
          const ty = t.y;
          t.setAlpha(0).y += 20;
          this.tweens.add({ targets: t, alpha: 1, y: ty, duration: 250, delay: 120 + i * 60, ease: 'Back.Out' });
        });
        i++;
      }
    };
    column(W / 2 - 230, LEFT);
    column(W / 2 + 230, RIGHT);

    text(this, W / 2, 430, 'Clica num crédito para abrir o site · Obrigado!', 10, css(P.lav));

    button(this, W / 2, H - 44, 'VOLTAR', { w: 220, h: 48, size: 14, fill: P.lav, color: css(P.white), sound: 'back' }, () =>
      this.go('Title'),
    );
    this.input.keyboard?.on('keydown-ESC', () => this.go('Title'));
    reveal(this);
  }

  // Text that highlights on hover and opens `url` in a new tab.
  link(x, y, label, url) {
    const t = text(this, x, y, label, 12, css(P.white));
    t.setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setColor(css(P.pink)));
    t.on('pointerout', () => t.setColor(css(P.white)));
    t.on('pointerup', () => {
      sfx(this, 'click');
      window.open(url, '_blank', 'noopener');
    });
    return t;
  }

  go(key) {
    if (this.leaving) return;
    this.leaving = true;
    wipe(this, () => this.scene.start(key), { out: false });
  }

  update(_, dt) {
    this.bg.tilePositionX += dt * 0.03;
    this.bg.tilePositionY += dt * 0.03;
  }
}
