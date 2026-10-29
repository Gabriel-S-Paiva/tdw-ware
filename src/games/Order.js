import Phaser from 'phaser';
import { W, P, F, css, text, segText, sprite, shake, burst } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const NAMES = ['Ana', 'Rui', 'Inês', 'Tiago', 'Bea', 'Duarte', 'Leo', 'Joana', 'Marta'];
const ROW_H = 52;

// Bases de dados: click the ids in ascending order, like ORDER BY.
export class Order extends Micro {
  static meta = { key: 'order', uc: 'Bases de Dados', command: 'ORDENA!', input: 'click', duration: 6000 };

  constructor() {
    super('order');
  }

  create() {
    this.backdrop(P.navy);
    segText(this, W / 2, 44, [
      ['SELECT ', P.pink], ['* ', P.white], ['FROM ', P.pink], ['alunos ', P.white], ['ORDER BY ', P.pink], ['id', P.yellow],
    ], 18, 'center');
    text(this, 380, 490, 'do menor para o maior', 10, css(P.lav));

    const n = Math.min(3 + this.level, 6);
    // From level 4 the ids go up to two digits, so you can't just count 1, 2, 3.
    const max = this.level >= 4 ? 49 : 9;
    const ids = Phaser.Utils.Array.Shuffle(Array.from({ length: max }, (_, i) => i + 1)).slice(0, n);
    this.sorted = [...ids].sort((a, b) => a - b);
    this.next = 0;

    // Results table.
    this.add.rectangle(690, 90, 220, 400, P.white).setOrigin(0).setStrokeStyle(4, P.black);
    this.add.rectangle(690, 90, 220, 40, P.lav).setOrigin(0);
    text(this, 730, 110, 'id', 12, css(P.white));
    text(this, 820, 110, 'nome', 12, css(P.white));

    const slots = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) slots.push([130 + c * 145, 190 + r * 170]);
    Phaser.Utils.Array.Shuffle(slots);

    ids.forEach((id, i) => {
      const [sx, sy] = slots[i];
      const card = this.add.container(sx + Phaser.Math.Between(-16, 16), sy + Phaser.Math.Between(-16, 16));
      const rect = this.add.rectangle(0, 0, 100, 100, P.peach).setStrokeStyle(4, P.black);
      const digits = String(id).split('').map(Number);
      const scale = digits.length > 1 ? 5 : 8;
      card.add([rect, ...digits.map((d, j) => sprite(this, (j - (digits.length - 1) / 2) * 8 * scale, 0, F.digit0 + d, scale))]);
      card.setSize(100, 100).setInteractive({ useHandCursor: true });
      card.on('pointerover', () => card.setScale(1.08));
      card.on('pointerout', () => card.setScale(1));
      card.on('pointerdown', () => this.pick(card, rect, id));
    });
  }

  pick(card, rect, id) {
    if (this.done) return;
    if (id !== this.sorted[this.next]) {
      rect.setFillStyle(P.red);
      shake(this, card);
      this.lose();
      return;
    }
    const y = 156 + this.next * ROW_H;
    // Each correct pick plays a step higher, like climbing a scale.
    sfx(this, 'pick', { rate: 1 + this.next * 0.12 });
    this.next++;
    card.disableInteractive();
    rect.setFillStyle(P.lime);
    this.tweens.add({
      targets: card, x: 730, y, scale: 0.42, duration: 180, ease: 'Quad.Out',
      onComplete: () => text(this, 820, y, NAMES[(id - 1) % NAMES.length], 12, css(P.navy)),
    });
    if (this.next === this.sorted.length) {
      burst(this, 800, 300, P.lime);
      this.win();
    }
  }
}
