import Phaser from 'phaser';
import { W, P, F, css, text, sprite, button, shake, burst } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

// Spots inside the banner the "reject" link can dodge to, clear of the big accept button.
const SPOTS = [[200, 410], [760, 410], [480, 412], [760, 198], [240, 318], [730, 318]];

// UX: reject the cookies, despite the dark pattern.
export class Cookies extends Micro {
  static meta = { key: 'cookies', uc: 'Design de Interação', command: 'REJEITA OS COOKIES!', practiceLabel: 'REJEITA!', input: 'click', duration: 5000 };

  constructor() {
    super('cookies');
  }

  create() {
    // Fake page behind the banner.
    this.backdrop(P.white);
    this.add.rectangle(0, 0, W, 64, P.navy).setOrigin(0);
    text(this, 30, 32, 'FMAD NEWS', 16, css(P.white)).setOrigin(0, 0.5);
    this.add.rectangle(60, 100, 520, 220, P.lgray).setOrigin(0);
    for (let i = 0; i < 6; i++) this.add.rectangle(620, 100 + i * 40, 280, 18, P.lgray).setOrigin(0);
    this.add.rectangle(0, 0, W, 540, P.black, 0.55).setOrigin(0);

    this.add.rectangle(W / 2 + 8, 308, 720, 270, P.black, 0.4);
    this.add.rectangle(W / 2, 300, 720, 270, P.white).setStrokeStyle(4, P.navy);
    sprite(this, 190, 205, F.star, 6);
    text(this, 480, 205, 'Usamos cookies!', 22, css(P.navy));
    text(this, 480, 248, 'Para melhorar a tua experiência\n(e vender os teus dados).', 11, css(P.dgray));

    this.accept = button(this, W / 2, 322, 'ACEITAR TUDO', { w: 380, h: 72, size: 20, fill: P.lime }, (b) => {
      if (this.done) return;
      b.rect.setFillStyle(P.red);
      b.label.setText('DADOS VENDIDOS');
      shake(this, b);
      this.lose();
    });

    this.reject = text(this, 0, 0, 'rejeitar', 10, css(P.lgray));
    this.underline = this.add.rectangle(0, 0, this.reject.width, 2, P.lgray);
    this.placeReject(...SPOTS[0]);
    const { width, height } = this.reject;
    this.reject.setInteractive(new Phaser.Geom.Rectangle(-8, -8, width + 16, height + 16), Phaser.Geom.Rectangle.Contains);
    this.reject.input.cursor = 'pointer';
    this.reject.on('pointerdown', () => {
      if (this.done) return;
      sfx(this, 'tap');
      this.reject.setColor(css(P.green));
      burst(this, this.reject.x, this.reject.y, P.lime);
      this.win();
    });

    this.dodges = Math.min(this.level + 1, 4);
    this.input.on('pointermove', (p) => {
      if (this.done) return;
      // Later levels: the accept button swells toward the cursor, crowding the screen.
      if (this.level >= 3) {
        const d = Phaser.Math.Distance.Between(p.x, p.y, this.accept.x, this.accept.y);
        this.accept.setScale(1 + Phaser.Math.Clamp(1 - d / 450, 0, 1) * 0.2);
      }
      if (this.dodges <= 0) return;
      if (Phaser.Math.Distance.Between(p.x, p.y, this.reject.x, this.reject.y) > 55) return;
      const far = SPOTS.filter(([x, y]) => Phaser.Math.Distance.Between(p.x, p.y, x, y) > 180);
      const [x, y] = Phaser.Utils.Array.GetRandom(far);
      this.placeReject(x, y);
      sfx(this, 'dodge');
      this.dodges--;
    });
  }

  placeReject(x, y) {
    this.reject.setPosition(x, y);
    this.underline.setPosition(x, y + 9);
  }
}
