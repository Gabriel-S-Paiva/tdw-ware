import Phaser from 'phaser';
import { W, H, P, F, css, text, sprite, button, checker, best, confetti, wipe, reveal } from '../util.js';
import { sfx, music, MUSIC_TUNING } from '../audio.js';

const RANKS = [
  [30, 'CURSO TERMINADO!'],
  [18, 'FINALISTA'],
  [8, '2.º ANO'],
  [0, '1.º ANO'],
];

export class GameOver extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  init(data) {
    this.score = data?.score ?? 0;
    this.only = data?.only ?? null;
    this.bestStreak = data?.bestStreak ?? 0;
    this.stats = data?.stats ?? {};
    this.leaving = false;
  }

  create() {
    this.add.rectangle(0, 0, W, H, P.plum).setOrigin(0);
    checker(this, P.black, 0.15);

    const record = !this.only && this.score > best.get();
    if (record) best.set(this.score);

    const title = text(this, W / 2, 70, 'FIM DO SEMESTRE', 40, css(P.white)).setStroke('#000', 12);
    this.tweens.add({ targets: title, scale: { from: 2.5, to: 1 }, alpha: { from: 0, to: 1 }, duration: 400, ease: 'Back.Out' });
    const kid = sprite(this, W / 2, 170, F.playerSad, 12);
    this.tweens.add({ targets: kid, y: 176, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // The UC failed most often this run, if any.
    const worst = Object.values(this.stats).filter((s) => s.fail).sort((a, b) => b.fail - a.fail)[0];
    const rank = RANKS.find(([min]) => this.score >= min)[1];
    const lines = [
      [`UCs concluídas: ${this.score}`, 20, P.yellow],
      [this.only ? 'Modo treino' : rank, 16, P.peach],
      [record ? 'NOVO RECORDE!' : `Recorde: ${best.get()}`, 12, record ? P.lime : P.lgray],
      [`Melhor sequência: ${this.bestStreak}`, 10, P.white],
      [worst ? `UC em atraso: ${worst.uc}` : '', 10, P.orange],
    ];
    // Stats fade in one line at a time.
    let y = 250;
    lines.forEach(([str, size, color], i) => {
      const t = text(this, W / 2, y, str, size, css(color)).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, x: { from: W / 2 - 30, to: W / 2 }, delay: 350 + i * 180, duration: 250 });
      y += size + 20;
    });

    music(this).setMix(1);
    music(this).setFilter(MUSIC_TUNING.filterPlay);
    music(this).play('music-ending', MUSIC_TUNING.transitions.gameOver);
    sfx(this, 'gameOver');
    if (record) {
      this.time.delayedCall(700, () => {
        sfx(this, 'record');
        confetti(this, W / 2, -20, 70, W / 2);
      });
    }

    button(this, W / 2 - 150, 470, 'DE NOVO', { w: 260, h: 64, size: 18, sound: 'start' }, () =>
      this.go('Hub', { only: this.only }),
    );
    button(this, W / 2 + 150, 470, 'MENU', { w: 260, h: 64, size: 18, fill: P.lav, color: css(P.white), sound: 'back' }, () =>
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
