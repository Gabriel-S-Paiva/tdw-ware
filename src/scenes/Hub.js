import Phaser from 'phaser';
import {
  W, H, FUSE_H, P, F, INPUT, css, text, sprite, button, checker, burst, confetti, flash, floatText, pop, wipe, reveal, toTop,
} from '../util.js';
import { GAMES } from '../games/index.js';
import { sfx, music, levelTrack, musicRate, MUSIC_TUNING as T } from '../audio.js';

const LIVES = 4;
const FUSE_X = 70;
const WINS_PER_LEVEL = 5;
const WINS_PER_BOSS = 10; // every 10th win the next round is an EXAME!: harder, longer, and a win restores a heart
const STREAK_STEP = 5; // streak milestone sound every N wins in a row
const RESULT_HOLD = 750; // ms the result stays on screen; covers the longest microgame burst/tween
const TIERS = [P.navy, P.plum, P.green, P.brown]; // background colour per level, cycling

// Runs the WarioWare loop: interstitial -> command -> microgame with a fuse -> result -> repeat.
export class Hub extends Phaser.Scene {
  constructor() {
    super('Hub');
  }

  init(data) {
    this.only = data?.only ?? null;
    this.lives = LIVES;
    this.score = 0;
    this.level = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.stats = {}; // per microgame key: { uc, win, fail }
    this.bag = [];
    this.last = null;
    this.boss = false;
    this.bossNext = false;
    this.paused = false;
    this.state = 'idle';
  }

  get speed() {
    return Math.min(1 + this.level * 0.15, 2.2);
  }

  // Interstitial timings tighten as the game speeds up.
  beat(ms) {
    return ms / Math.sqrt(this.speed);
  }

  create() {
    this.bgRect = this.add.rectangle(0, 0, W, H, TIERS[0]).setOrigin(0);
    this.bg = checker(this);
    this.bossGlow = this.add.rectangle(0, 0, W, H, P.red, 0).setOrigin(0);
    this.hearts = [];
    for (let i = 0; i < LIVES; i++) this.hearts.push(sprite(this, 48 + i * 60, 48, F.heart, 6));
    this.levelText = text(this, W - 30, 48, '', 16, css(P.yellow)).setOrigin(1, 0.5);
    this.streakText = text(this, W - 30, 84, '', 12, css(P.peach)).setOrigin(1, 0.5);
    this.scoreText = text(this, W / 2, 130, '0', 72, css(P.white)).setStroke('#000', 10);
    this.player = sprite(this, W / 2, 280, F.player, 12).play('player-idle');
    this.ucLabel = text(this, W / 2, 392, '', 12, css(P.lav));
    this.ucText = text(this, W / 2, 428, '', 22, css(P.white));
    this.ui = this.add.container(0, 0, [
      this.bgRect, this.bg, this.bossGlow, ...this.hearts, this.levelText, this.streakText, this.scoreText,
      this.player, this.ucLabel, this.ucText,
    ]);

    // Pulsing red edge while on the last life; stays visible over the microgames too.
    this.danger = this.add.image(0, 0, 'vignette').setOrigin(0).setTint(P.red).setAlpha(0);

    this.banner = text(this, W / 2, H / 2 + 120, '', 36, css(P.yellow)).setStroke('#000', 10).setVisible(false);
    this.cmd = text(this, W / 2, H / 2 - 30, '', 52, css(P.white)).setStroke('#000', 14).setVisible(false);
    this.hint = text(this, W / 2, H / 2 + 44, '', 18, css(P.peach)).setStroke('#000', 8).setVisible(false);
    this.stamp = text(this, W / 2, H / 2, '', 64, '#fff').setStroke('#000', 14).setVisible(false);

    this.fuseBg = this.add.rectangle(0, H - FUSE_H, W, FUSE_H, P.black).setOrigin(0);
    this.fuse = this.add.rectangle(FUSE_X, H - FUSE_H / 2, W - FUSE_X, 10, P.orange).setOrigin(0, 0.5);
    this.spark = sprite(this, W, H - FUSE_H / 2, F.sparkle, 3).setTint(P.yellow);
    this.bomb = sprite(this, 34, H - FUSE_H - 6, F.bomb, 6);
    this.count = sprite(this, W - 70, H - 100, F.digit0, 10).setTintFill(P.red).setVisible(false);
    this.fuseParts = [this.fuseBg, this.fuse, this.spark, this.bomb];
    this.showFuse(false);

    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard?.on('keydown-P', () => this.togglePause());

    this.refreshHud();
    music(this).play(levelTrack(this.level), T.transitions.game, musicRate(this.speed));
    music(this).setFilter(T.filterBetween);
    reveal(this);
    this.time.delayedCall(400, () => this.nextRound());
  }

  showFuse(v) {
    this.fuseParts.forEach((o) => o.setVisible(v));
    this.fuse.setFillStyle(P.orange);
    this.bomb.setAngle(0).setScale(6);
    if (!v) this.count.setVisible(false);
  }

  refreshHud() {
    this.hearts.forEach((h, i) => h.setFrame(i < this.lives ? F.heart : F.heartEmpty));
    this.levelText.setText((this.only ? 'Treino · ' : '') + `Nível ${this.level + 1}`);
    this.scoreText.setText(String(this.score));
    this.streakText
      .setText(this.streak >= 2 ? `SEQUÊNCIA x${this.streak}` : '')
      .setColor(css(this.streak >= STREAK_STEP ? P.pink : P.peach));
  }

  pickGame() {
    if (this.only) return GAMES.find((g) => g.meta.key === this.only);
    if (!this.bag.length) {
      this.bag = Phaser.Utils.Array.Shuffle([...GAMES]);
      // Never play the same microgame twice in a row across bag refills.
      if (this.bag[this.bag.length - 1] === this.last) this.bag.unshift(this.bag.pop());
    }
    return (this.last = this.bag.pop());
  }

  nextRound() {
    const G = this.pickGame();
    this.current = G;
    this.boss = this.bossNext;
    this.bossNext = false;
    const level = this.boss ? this.level + 2 : this.level;
    const prep = G.prepare ? G.prepare(level) : {};
    this.state = 'between';

    this.ui.setVisible(true);
    this.player.clearTint().play('player-idle');
    this.ucLabel
      .setText(this.boss ? 'EXAME!' : 'A SEGUIR')
      .setFontSize(this.boss ? 24 : 12)
      .setColor(css(this.boss ? P.red : P.lav))
      .setStroke('#000', this.boss ? 8 : 0);
    this.ucText.setText(G.meta.uc);
    music(this).setMix(T.betweenRounds);
    music(this).setFilter(T.filterBetween);
    this.tweens.add({ targets: this.ucText, scale: { from: 0.5, to: 1 }, duration: 250, ease: 'Back.Out' });

    let wait = this.beat(900);
    if (this.boss) {
      sfx(this, 'boss');
      this.cameras.main.shake(300, 0.006);
      this.tweens.add({ targets: this.ucLabel, scale: { from: 2, to: 1 }, duration: 300, ease: 'Back.Out' });
      this.tweens.add({ targets: this.bossGlow, fillAlpha: { from: 0, to: 0.35 }, duration: 250, yoyo: true, repeat: -1 });
      wait = 1600;
    } else {
      sfx(this, 'next');
    }
    this.time.delayedCall(wait, () => wipe(this, () => this.startGame(G, prep, level)));
  }

  startGame(G, prep, level) {
    const s = this.speed;
    this.duration = (G.meta.duration / s) * (this.boss ? 1.5 : 1);
    this.elapsed = 0;
    this.lastTick = null;
    this.scene.launch(G.meta.key, {
      level,
      speed: s,
      duration: this.duration,
      variant: prep.variant,
      boss: this.boss,
      report: (win) => this.onResult(win),
    });
    toTop(this);
    this.tweens.killTweensOf(this.bossGlow);
    this.bossGlow.fillAlpha = 0;
    this.ui.setVisible(false);
    this.showFuse(true);
    this.state = 'play';

    this.tweens.killTweensOf([this.cmd, this.hint]);
    this.cmd.setText(prep.command ?? G.meta.command).setVisible(true).setScale(0.2).setAlpha(1);
    this.cmd.setColor(css(this.boss ? P.yellow : P.white));
    sfx(this, 'command', { rate: Math.min(this.speed, 1.5) });
    music(this).setMix(T.duringGame);
    music(this).setFilter(T.filterPlay);
    music(this).setRate(musicRate(s) + (this.boss ? T.bossRateBoost : 0));
    this.tweens.add({ targets: this.cmd, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({
      targets: this.cmd, alpha: 0, delay: 800, duration: 250, onComplete: () => this.cmd.setVisible(false),
    });
    this.showHint(G.meta.input);
  }

  // Small animated "CLICA! / ARRASTA! / MARTELA!" under the command.
  showHint(input) {
    const h = this.hint.setText(INPUT[input] ?? '').setVisible(true).setAlpha(1).setScale(1).setX(W / 2);
    if (input === 'mash') this.tweens.add({ targets: h, scale: 1.2, duration: 80, yoyo: true, repeat: 4 });
    else if (input === 'drag') this.tweens.add({ targets: h, x: { from: W / 2 - 40, to: W / 2 + 40 }, duration: 300, yoyo: true, ease: 'Sine.InOut' });
    else this.tweens.add({ targets: h, scale: { from: 1.4, to: 1 }, duration: 200, ease: 'Back.Out' });
    this.tweens.add({ targets: h, alpha: 0, delay: 800, duration: 250, onComplete: () => h.setVisible(false) });
  }

  update(time, dt) {
    if (this.paused) return;
    this.bg.tilePositionX += dt * 0.03 * this.speed;
    this.bg.tilePositionY += dt * 0.03 * this.speed;
    this.pulseHearts(time);
    if (this.state !== 'play') return;

    this.elapsed += dt;
    const r = Math.max(0, 1 - this.elapsed / this.duration);
    this.fuse.scaleX = r;
    this.spark.x = FUSE_X + (W - FUSE_X) * r;
    this.spark.setScale(2.5 + Math.random() * 1.5);
    if (Math.random() < 0.5) this.sparkle();

    const left = Math.ceil((this.duration - this.elapsed) / 1000);
    const hot = left > 0 && left <= 3;
    this.count.setVisible(hot);
    this.fuse.setFillStyle(hot ? P.red : P.orange);
    this.bomb.setAngle(hot ? Math.sin(time * 0.04) * 14 : 0);
    if (hot) {
      this.count.setFrame(F.digit0 + left);
      // Tick once per second of the countdown, rising in pitch as the fuse runs out.
      if (left !== this.lastTick) {
        sfx(this, 'tick', { rate: 1 + (3 - left) * 0.15 });
        this.count.setScale(14);
        this.tweens.add({ targets: this.count, scale: 10, duration: 200, ease: 'Back.Out' });
      }
      this.lastTick = left;
    }

    if (r <= 0) {
      this.state = 'timeout';
      this.explode();
      this.scene.get(this.current.meta.key).timeout();
    }
  }

  pulseHearts(time) {
    const last = this.lives === 1;
    this.hearts.forEach((h, i) => {
      if (i >= this.lives || this.tweens.isTweening(h)) return;
      h.setScale(6 * (1 + 0.06 * Math.sin(time * (last ? 0.014 : 0.004) + i)));
    });
    this.danger.setAlpha(last ? 0.22 + 0.12 * Math.sin(time * 0.007) : 0);
  }

  // Embers flying off the burning fuse.
  sparkle() {
    const p = this.add.rectangle(this.spark.x, this.spark.y, 4, 4, Math.random() < 0.5 ? P.yellow : P.orange);
    this.tweens.add({
      targets: p, x: p.x + Phaser.Math.Between(-10, 24), y: p.y - Phaser.Math.Between(6, 26), alpha: 0,
      duration: 260, onComplete: () => p.destroy(),
    });
  }

  explode() {
    sfx(this, 'boom');
    burst(this, this.bomb.x, this.bomb.y, P.orange, 16);
    flash(this, P.orange, 150, 0.3);
  }

  onResult(win) {
    if (this.state !== 'play' && this.state !== 'timeout') return;
    this.state = 'result';
    const key = this.current.meta.key;
    const micro = this.scene.get(key);
    this.showFuse(false);
    this.tweens.killTweensOf([this.cmd, this.hint]);
    this.cmd.setVisible(false);
    this.hint.setVisible(false);

    this.stamp
      .setText(win ? 'BOA!' : 'FALHOU!')
      .setColor(css(win ? P.lime : P.red))
      .setVisible(true)
      .setScale(0)
      .setAngle(Phaser.Math.Between(-8, 8));
    this.tweens.add({ targets: this.stamp, scale: 1, duration: 250, ease: 'Back.Out' });
    sfx(this, win ? 'win' : 'lose');
    music(this).duck();
    // The microgame keeps running so its win/lose animations play out; it just stops taking input.
    if (micro.input) micro.input.enabled = false;
    if (win) {
      flash(this, P.lime, 200, 0.3);
      confetti(this, W / 2, H / 2);
    } else {
      flash(this, P.red, 250, 0.35);
      this.cameras.main.shake(250, 0.012);
      micro.cameras.main.shake(250, 0.012);
      this.desaturate(micro, true);
    }

    // Hold at least RESULT_HOLD so bursts and tweens finish even at top speed.
    this.time.delayedCall(Math.max(this.beat(900), RESULT_HOLD), () => wipe(this, () => {
      this.desaturate(micro, false);
      this.scene.stop(key);
      this.stamp.setVisible(false);
      this.afterRound(win);
    }));
  }

  // Grey out a failed microgame (WebGL only; canvas just keeps its colours).
  desaturate(scene, on) {
    const fx = this.game.renderer.type === Phaser.WEBGL && scene.cameras.main?.postFX;
    if (!fx) return;
    if (on) fx.addColorMatrix().grayscale(0.85);
    else fx.clear();
  }

  afterRound(win) {
    const { key, uc } = this.current.meta;
    const st = (this.stats[key] ??= { uc, win: 0, fail: 0 });
    if (win) {
      this.score++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      st.win++;
    } else {
      this.lives--;
      this.streak = 0;
      st.fail++;
    }
    const healed = win && this.boss && this.lives < LIVES;
    if (healed) this.lives++;
    this.ui.setVisible(true);
    this.refreshHud();
    this.ucLabel.setText('').setFontSize(12).setStroke('#000', 0);

    this.player.stop();
    if (win) {
      this.player.setFrame(F.playerJump);
      this.tweens.add({ targets: this.player, y: 230, duration: 160, yoyo: true, repeat: 1, ease: 'Quad.Out' });
      this.ucText.setText(this.boss ? 'EXAME FEITO!' : 'UC FEITA!');
      pop(this, this.scoreText, 0.3, 120);
      floatText(this, W / 2 + 80, 110, '+1', P.lime, 24);
      if (this.streak % STREAK_STEP === 0) {
        this.time.delayedCall(250, () => sfx(this, 'streak'));
        floatText(this, W - 110, 120, `x${this.streak}!`, P.pink, 20);
      }
    } else {
      this.player.setFrame(F.playerSad).setTint(P.red);
      const heart = this.hearts[this.lives];
      if (heart) {
        this.tweens.add({ targets: heart, scale: { from: 10, to: 6 }, duration: 300 });
        burst(this, heart.x, heart.y, P.red, 8);
      }
      sfx(this, 'lifeLost');
      this.ucText.setText(this.boss ? 'CHUMBASTE NO EXAME!' : 'CHUMBASTE!');
    }

    if (healed) {
      const heart = this.hearts[this.lives - 1];
      this.time.delayedCall(350, () => {
        sfx(this, 'heartUp');
        burst(this, heart.x, heart.y, P.pink, 10);
        floatText(this, heart.x, heart.y + 30, '+1 VIDA', P.pink, 12);
        this.tweens.add({ targets: heart, scale: { from: 0, to: 6 }, duration: 350, ease: 'Back.Out' });
      });
    }
    this.boss = false;

    if (this.lives <= 0) {
      this.time.delayedCall(1300, () => wipe(this, () => this.scene.start('GameOver', {
        score: this.score, only: this.only, bestStreak: this.bestStreak, stats: this.stats,
      }), { out: false }));
      return;
    }

    if (win && this.score % WINS_PER_LEVEL === 0) {
      this.level++;
      if (this.score % WINS_PER_BOSS === 0) this.bossNext = true;
      this.time.delayedCall(this.beat(700), () => {
        this.refreshHud();
        this.bgRect.setFillStyle(TIERS[this.level % TIERS.length]);
        flash(this, P.white, 200, 0.4);
        this.banner.setText('ACELERA!').setColor(css(P.yellow)).setVisible(true);
        sfx(this, 'speedUp');
        // New track on Nível 11/21; otherwise play() is a no-op and the current track just speeds up.
        music(this).play(levelTrack(this.level), T.transitions.level, musicRate(this.speed));
        music(this).setRate(musicRate(this.speed));
        this.tweens.add({ targets: this.banner, scale: { from: 0, to: 1 }, duration: 300, ease: 'Back.Out' });
        this.tweens.add({ targets: this.banner, angle: { from: -4, to: 4 }, duration: 120, yoyo: true, repeat: 4 });
        this.time.delayedCall(1300, () => {
          this.banner.setVisible(false).setAngle(0);
          this.nextRound();
        });
      });
    } else {
      this.time.delayedCall(this.beat(1000), () => this.nextRound());
    }
  }

  togglePause() {
    if (this.paused) return this.resume();
    if (this.state === 'idle' || this.state === 'quit' || this.lives <= 0) return;
    this.paused = true;
    this.time.paused = true;
    this.tweens.pauseAll();
    // The microgame keeps running through the result stamp, so freeze it whenever it is still up.
    this.pausedMicro = this.current && this.scene.isActive(this.current.meta.key) ? this.current.meta.key : null;
    if (this.pausedMicro) this.scene.pause(this.pausedMicro);
    music(this).setFilter(T.filterPause, 100);
    music(this).pause();
    sfx(this, 'pause');

    const dim = this.add.rectangle(0, 0, W, H, P.ink, 0.8).setOrigin(0).setInteractive();
    const title = text(this, W / 2, 150, 'PAUSA', 48, css(P.yellow)).setStroke('#000', 12);
    const tip = text(this, W / 2, 210, 'ESC para continuar', 10, css(P.lgray));
    const go = button(this, W / 2, 300, 'CONTINUAR', { w: 300, h: 64, size: 18, sound: 'resume' }, () => this.resume(true));
    const quit = button(this, W / 2, 390, 'SAIR', { w: 300, h: 56, size: 16, fill: P.lav, color: css(P.white), sound: 'back' }, () => this.quit());
    this.pauseMenu = this.add.container(0, 0, [dim, title, tip, go, quit]).setDepth(800);
  }

  resume(silent = false) {
    this.paused = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    if (this.pausedMicro) this.scene.resume(this.pausedMicro);
    music(this).resume();
    music(this).setFilter(this.pausedMicro ? T.filterPlay : T.filterBetween, 150);
    this.pauseMenu.destroy();
    if (!silent) sfx(this, 'resume');
  }

  quit() {
    this.pauseMenu.destroy();
    this.paused = false;
    this.time.paused = false;
    // Drop queued rounds and wipes, or one could launch a microgame on top of the title screen.
    this.time.removeAllEvents();
    this.tweens.killAll();
    if (this.pausedMicro) this.scene.stop(this.pausedMicro);
    this.state = 'quit';
    music(this).resume();
    wipe(this, () => this.scene.start('Title'), { out: false });
  }
}
