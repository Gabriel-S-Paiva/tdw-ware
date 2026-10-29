import Phaser from 'phaser';
import { W, H, P, F, css, text, sprite, button, checker, best, wipe, reveal } from '../util.js';
import { sfx, prefs, music, MUSIC_TUNING } from '../audio.js';

export class Title extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.leaving = false;
    music(this).play('music-title', MUSIC_TUNING.transitions.title);
    music(this).setMix(1);
    music(this).setFilter(MUSIC_TUNING.filterPlay);
    this.add.rectangle(0, 0, W, H, P.navy).setOrigin(0);
    this.bg = checker(this);

    const tdw = text(this, 0, 110, 'TDW', 88, css(P.orange)).setStroke('#000', 14);
    const ware = text(this, 0, 110, 'WARE', 88, css(P.pink)).setStroke('#000', 14);
    const gap = 30;
    const total = tdw.width + gap + ware.width;
    tdw.x = W / 2 - total / 2 + tdw.width / 2;
    ware.x = W / 2 + total / 2 - ware.width / 2;
    // Logo drops in, then wobbles.
    [tdw, ware].forEach((t, i) => {
      t.y = -80;
      this.tweens.add({ targets: t, y: 110, duration: 600, delay: 100 + i * 150, ease: 'Bounce.Out' });
    });
    this.tweens.add({ targets: [tdw, ware], angle: { from: -3, to: 3 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    text(this, W / 2, 190, 'Tecnologias e Desenvolvimento Web', 16, css(P.white));
    text(this, W / 2, 222, 'FMAD', 16, css(P.yellow));

    const row = [
      sprite(this, 0, 0, F.player, 7).play('player-idle'),
      sprite(this, 0, 0, F.bug, 7).play('bug-walk').setTintFill(P.red),
      sprite(this, 0, 0, F.heart, 7),
      sprite(this, 0, 0, F.star, 7),
      sprite(this, 0, 0, F.cloud, 7),
      sprite(this, 0, 0, 90, 7).play('red-idle'),
    ];
    row.forEach((s, i) => {
      s.setPosition(W / 2 + (i - (row.length - 1) / 2) * 90, 305);
      this.tweens.add({ targets: s, y: 290, duration: 350, yoyo: true, repeat: -1, delay: i * 90, ease: 'Sine.InOut' });
    });

    const glow = this.add.rectangle(W / 2, 400, 320, 92).setStrokeStyle(4, P.yellow);
    this.tweens.add({ targets: glow, alpha: { from: 1, to: 0.15 }, scale: { from: 1, to: 1.06 }, duration: 600, yoyo: true, repeat: -1 });
    const play = button(this, W / 2, 400, 'JOGAR', { w: 300, h: 72, size: 26, sound: 'start' }, () => this.go('Hub'));
    // The sprite row hops when you aim at JOGAR.
    play.on('pointerover', () => row.forEach((s, i) => this.tweens.add({ targets: s, angle: 360, duration: 400, delay: i * 40, onComplete: () => s.setAngle(0) })));
    button(this, W / 2, 482, 'TREINAR', { w: 300, h: 52, size: 16, fill: P.lav, color: css(P.white) }, () => this.go('Practice'));

    text(this, W - 20, 24, `RECORDE: ${best.get()}`, 12, css(P.yellow)).setOrigin(1, 0.5);
    text(this, 20, 24, 'Só precisas do rato · ESC pausa', 10, css(P.lgray)).setOrigin(0, 0.5);
    const credits = text(this, 20, H - 18, 'CRÉDITOS', 10, css(P.lav)).setOrigin(0, 0.5);
    credits.setInteractive({ useHandCursor: true });
    credits.on('pointerover', () => credits.setColor(css(P.white)));
    credits.on('pointerout', () => credits.setColor(css(P.lav)));
    credits.on('pointerdown', () => {
      sfx(this, 'click');
      this.go('Credits');
    });

    this.audioToggle(W - 20, H - 18, 'Música', 'music', () => music(this).refresh());
    this.audioToggle(W - 20, H - 40, 'Sons', 'sfx');
    this.audioToggle(W - 20, H - 62, 'CRT', 'crt', () => this.scene.get('Overlay').refresh());
    reveal(this);
  }

  go(key) {
    if (this.leaving) return;
    this.leaving = true;
    wipe(this, () => this.scene.start(key), { out: false });
  }

  // Clickable "Label: ON/OFF" text that flips one of the saved preferences.
  audioToggle(x, y, label, pref, onChange) {
    const caption = () => `${label}: ${prefs[pref] ? 'ON' : 'OFF'}`;
    const color = () => css(prefs[pref] ? P.lime : P.lgray);
    const t = text(this, x, y, caption(), 10, color()).setOrigin(1, 0.5);
    t.setInteractive({ useHandCursor: true });
    t.on('pointerdown', () => {
      prefs[pref] = !prefs[pref];
      prefs.save();
      t.setText(caption()).setColor(color());
      onChange?.();
      sfx(this, 'toggle');
    });
  }

  update(_, dt) {
    this.bg.tilePositionX += dt * 0.03;
    this.bg.tilePositionY += dt * 0.03;
  }
}
