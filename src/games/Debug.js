import Phaser from 'phaser';
import { P, F, css, text, segText, sprite, burst, pop } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const K = P.pink, T = P.white, S = P.yellow, N = P.blue, C = P.lav;
const CODE = [
  [['function ', K], ['render', N], ['(alunos) {', T]],
  [['  const ', K], ['lista = [];', T]],
  [['  for ', K], ['(let i = ', T], ['0', S], ['; i <= n; i++) {', T]],
  [['    lista.push(alunos[i].', T], ['nmoe', S], [');', T]],
  [['  }', T]],
  [['  if ', K], ['(lista.length = ', T], ['0', S], [') {', T]],
  [['    return ', K], ['undefinde', S], [';', T]],
  [['  }', T]],
  [['  console.', T], ['lgo', S], ['(lista); ', T], ['// ???', C]],
  [['}', T]],
];

// Programação: squash the bugs crawling over the code.
export class Debug extends Micro {
  static meta = { key: 'debug', uc: 'Programação', command: 'DEBUGA!', input: 'click', duration: 5500 };

  constructor() {
    super('debug');
  }

  create() {
    this.backdrop(P.navy);
    const ed = { x: 100, y: 64, w: 760, h: 420 };
    this.ed = ed;
    this.add.rectangle(ed.x, ed.y - 32, 180, 32, P.dgray).setOrigin(0);
    text(this, ed.x + 90, ed.y - 16, 'main.js', 12, css(P.white));
    this.add.rectangle(ed.x, ed.y, ed.w, ed.h, P.ink).setOrigin(0).setStrokeStyle(4, P.dgray);

    CODE.forEach((line, i) => {
      const y = ed.y + 30 + i * 38;
      text(this, ed.x + 34, y, String(i + 1), 12, css(P.dgray)).setOrigin(1, 0.5);
      segText(this, ed.x + 52, y, line, 15);
    });

    const n = 3 + Math.min(this.level, 4);
    this.left = n;
    this.counter = text(this, ed.x + ed.w - 16, ed.y - 16, '', 12, css(P.red)).setOrigin(1, 0.5);
    this.updateCounter();

    const speed = (90 + this.level * 20) * this.speed;
    this.bugs = [];
    for (let i = 0; i < n; i++) {
      const b = sprite(this, 0, 0, F.bug, 6).play('bug-walk').setTintFill(P.red);
      b.setPosition(
        Phaser.Math.Between(ed.x + 40, ed.x + ed.w - 40),
        Phaser.Math.Between(ed.y + 40, ed.y + ed.h - 40),
      );
      const a = Math.random() * Math.PI * 2;
      b.v = new Phaser.Math.Vector2(Math.cos(a), Math.sin(a)).scale(speed);
      b.turn = Phaser.Math.Between(300, 900);
      // Slightly larger hit area than the 8px sprite so fast bugs stay clickable.
      b.setInteractive(new Phaser.Geom.Rectangle(-2, -2, 12, 12), Phaser.Geom.Rectangle.Contains);
      b.input.cursor = 'pointer';
      b.on('pointerdown', () => this.squash(b));
      this.bugs.push(b);
    }
  }

  updateCounter() {
    this.counter.setText(this.left ? `${this.left} ERROS` : '0 ERROS').setColor(css(this.left ? P.red : P.lime));
  }

  squash(b) {
    if (this.done || !b.active) return;
    this.bugs = this.bugs.filter((o) => o !== b);
    // Leave a little splat behind on the code.
    const splat = this.add.ellipse(b.x, b.y + 6, 34, 14, P.green, 0.9).setAngle(Phaser.Math.Between(-30, 30));
    this.tweens.add({ targets: splat, alpha: 0, scaleX: 1.5, duration: 800, onComplete: () => splat.destroy() });
    burst(this, b.x, b.y, P.lime, 8);
    sfx(this, 'squash', { rate: Phaser.Math.FloatBetween(0.9, 1.2) });
    b.destroy();
    this.left--;
    this.updateCounter();
    pop(this, this.counter, 0.4);
    if (!this.left) this.win();
  }

  update(_, dt) {
    const { ed } = this;
    const s = dt / 1000;
    const p = this.input.activePointer;
    for (const b of this.bugs) {
      b.x += b.v.x * s;
      b.y += b.v.y * s;
      // Later levels: bugs scurry away from the cursor.
      if (this.level >= 3) {
        const d = Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y);
        if (d > 0 && d < 80) {
          b.x += ((b.x - p.x) / d) * 140 * s;
          b.y += ((b.y - p.y) / d) * 140 * s;
        }
      }
      if (b.x < ed.x + 24 || b.x > ed.x + ed.w - 24) b.v.x *= -1;
      if (b.y < ed.y + 24 || b.y > ed.y + ed.h - 24) b.v.y *= -1;
      b.x = Phaser.Math.Clamp(b.x, ed.x + 24, ed.x + ed.w - 24);
      b.y = Phaser.Math.Clamp(b.y, ed.y + 24, ed.y + ed.h - 24);
      b.turn -= dt;
      if (b.turn <= 0) {
        b.v.rotate(Phaser.Math.FloatBetween(-1.2, 1.2));
        b.turn = Phaser.Math.Between(300, 900);
      }
    }
  }
}
