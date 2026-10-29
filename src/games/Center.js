import Phaser from 'phaser';
import { W, P, css, text, dashedRect, burst, pop } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const BW = 170;
const BH = 100;

// CSS: drag the div until it is perfectly centred in the viewport.
export class Center extends Micro {
  static meta = { key: 'center', uc: 'Desenvolvimento Front-End', command: 'CENTRA A DIV!', input: 'drag', duration: 5500 };

  constructor() {
    super('center');
  }

  create() {
    this.backdrop(P.lav);
    const win = { x: 140, y: 36, w: 680, h: 440 };
    this.add.rectangle(win.x + 8, win.y + 8, win.w, win.h, P.black, 0.35).setOrigin(0);
    this.add.rectangle(win.x, win.y, win.w, win.h, P.white).setOrigin(0).setStrokeStyle(4, P.navy);
    this.add.rectangle(win.x, win.y, win.w, 40, P.navy).setOrigin(0);
    [P.red, P.yellow, P.lime].forEach((c, i) => this.add.circle(win.x + 26 + i * 24, win.y + 20, 7, c));
    text(this, W / 2 + 30, win.y + 20, 'localhost:3000', 12, css(P.lgray));
    text(this, W / 2, win.y + win.h + 20, '.box { margin: ???; }', 12, css(P.navy));

    const vp = { x: win.x + 4, y: win.y + 42, w: win.w - 8, h: win.h - 46 };
    this.vp = vp;
    this.cx = vp.x + vp.w / 2;
    this.cy = vp.y + vp.h / 2;
    this.tol = Math.max(8, 24 - this.level * 3);

    this.guides = this.add.graphics();
    this.target = this.add.graphics();
    this.drawTarget(P.lgray);

    let sx, sy;
    do {
      sx = Phaser.Math.Between(vp.x + BW / 2 + 10, vp.x + vp.w - BW / 2 - 10);
      sy = Phaser.Math.Between(vp.y + BH / 2 + 10, vp.y + vp.h - BH / 2 - 10);
    } while (Phaser.Math.Distance.Between(sx, sy, this.cx, this.cy) < 150);

    this.box = this.add.rectangle(sx, sy, BW, BH, P.orange).setStrokeStyle(4, P.navy);
    this.box.setInteractive({ draggable: true, useHandCursor: true });
    this.boxText = text(this, sx, sy, '<div>', 16, css(P.navy));
    this.dist = text(this, 0, 0, '', 10, css(P.pink)).setVisible(false);

    this.input.on('drag', (_p, obj, x, y) => {
      if (this.done) return;
      obj.x = Phaser.Math.Clamp(x, vp.x + BW / 2, vp.x + vp.w - BW / 2);
      obj.y = Phaser.Math.Clamp(y, vp.y + BH / 2, vp.y + vp.h - BH / 2);
      this.boxText.setPosition(obj.x, obj.y);
      this.updateGuides();
    });
    this.input.on('dragstart', () => !this.done && sfx(this, 'pick'));
    this.input.on('dragend', () => {
      if (this.done) return;
      if (!this.centred()) {
        pop(this, this.box, 0.12);
        return sfx(this, 'drop');
      }
      sfx(this, 'snap');
      this.dist.setVisible(false);
      this.tweens.add({ targets: [this.box, this.boxText], x: this.cx, y: this.cy, duration: 80 });
      this.box.setFillStyle(P.lime);
      burst(this, this.cx, this.cy, P.lime);
      this.win();
    });
  }

  centred() {
    return Math.abs(this.box.x - this.cx) <= this.tol && Math.abs(this.box.y - this.cy) <= this.tol;
  }

  drawTarget(color) {
    this.target.clear().lineStyle(4, color);
    dashedRect(this.target, this.cx - BW / 2, this.cy - BH / 2, BW, BH);
  }

  updateGuides() {
    const { vp } = this;
    const d = Phaser.Math.Distance.Between(this.box.x, this.box.y, this.cx, this.cy);
    this.guides.clear();
    // Smart guides like in a design tool, shown when the box is near the centre.
    if (d < 90) {
      this.guides.lineStyle(2, P.pink, 1 - d / 90);
      this.guides.lineBetween(this.cx, vp.y, this.cx, vp.y + vp.h);
      this.guides.lineBetween(vp.x, this.cy, vp.x + vp.w, this.cy);
    }
    // Distance readout above the box, like a design tool's measurement label.
    this.dist
      .setVisible(d < 90)
      .setText(`${Math.round(d)}px`)
      .setPosition(this.box.x, this.box.y - BH / 2 - 14)
      .setColor(css(this.centred() ? P.green : P.pink));
    this.drawTarget(this.centred() ? P.lime : P.lgray);
  }
}
