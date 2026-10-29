import Phaser from 'phaser';
import { W, P, F, css, text, sprite, burst } from '../util.js';
import { Micro } from './Micro.js';
import { sfx } from '../audio.js';

const BAR_W = 420;

// Projeto: mash the mouse to push the site to the server before the deadline.
export class Deploy extends Micro {
  static meta = { key: 'deploy', uc: 'Laboratório de Projeto', command: 'FAZ DEPLOY!', input: 'mash', duration: 5000 };

  constructor() {
    super('deploy');
  }

  create() {
    this.backdrop(P.navy);
    this.add.rectangle(0, 450, W, 100, P.green).setOrigin(0);
    this.cloud = sprite(this, W / 2, 110, F.cloud, 14);
    this.tweens.add({ targets: this.cloud, y: 100, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    text(this, W / 2, 182, 'servidor', 12, css(P.white));
    this.add.rectangle(W / 2, 228, BAR_W + 8, 30, P.black).setStrokeStyle(3, P.white);
    this.bar = this.add.rectangle(W / 2 - BAR_W / 2, 228, BAR_W, 22, P.yellow).setOrigin(0, 0.5).setScale(0, 1);
    const ticks = this.add.graphics().lineStyle(2, P.black, 0.5);
    for (let i = 1; i < 10; i++) ticks.lineBetween(W / 2 - BAR_W / 2 + (i * BAR_W) / 10, 218, W / 2 - BAR_W / 2 + (i * BAR_W) / 10, 238);
    this.pct = text(this, W / 2 + BAR_W / 2 + 40, 228, '0%', 12, css(P.white)).setOrigin(0, 0.5);
    this.player = sprite(this, W / 2, 404, F.player, 10).play('player-idle');
    text(this, W / 2, 482, 'git push', 14, css(P.white));
    this.hint = text(this, W / 2, 310, 'CLICA SEM PARAR!', 18, css(P.white)).setStroke('#000', 8);
    this.tweens.add({ targets: this.hint, scale: 1.1, yoyo: true, repeat: -1, duration: 200 });

    // Clicks needed scale with the round's actual length so it stays fair as speed goes up.
    const cps = Math.min(2.6 + this.level * 0.3, 4.5);
    this.required = Math.max(6, Math.round((this.duration / 1000) * cps));
    this.p = 0;
    this.input.on('pointerdown', () => this.push());
  }

  push() {
    if (this.done) return;
    this.p = Math.min(1, this.p + 1 / this.required);
    // Pitch climbs with progress so mashing builds up to the upload.
    sfx(this, 'tap', { rate: 0.8 + this.p * 0.8 });
    // Packets arc up into the cloud.
    const pkt = sprite(this, this.player.x, this.player.y - 40, F.drop, 5);
    this.tweens.add({ targets: pkt, x: this.cloud.x + Phaser.Math.Between(-60, 60), duration: 300, ease: 'Sine.In' });
    this.tweens.add({ targets: pkt, y: this.cloud.y + 20, scale: 3, duration: 300, ease: 'Quad.Out', onComplete: () => pkt.destroy() });
    this.tweens.add({ targets: this.player, scaleY: 8, duration: 50, yoyo: true });
    if (this.p >= 1) {
      this.bar.scaleX = 1;
      this.pct.setText('100%').setColor(css(P.lime));
      this.cloud.setTint(P.lime);
      sfx(this, 'upload');
      this.hint.setText('200 OK').setColor(css(P.lime));
      burst(this, this.cloud.x, this.cloud.y, P.white);
      this.player.stop().setFrame(F.playerJump);
      this.win();
    }
  }

  update(_, dt) {
    if (this.done) return;
    if (this.level >= 2) this.p = Math.max(0, this.p - (dt / 1000) * 0.08);
    this.bar.scaleX = this.p;
    this.pct.setText(`${Math.round(this.p * 100)}%`);
  }
}
