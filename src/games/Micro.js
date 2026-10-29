import Phaser from 'phaser';
import { W, H } from '../util.js';

// Base for every microgame. Subclasses set `static meta = { key, uc, command, input, duration, timeoutWins? }`
// (`input` is 'click' | 'drag' | 'mash', shown under the command)
// and may add `static prepare(level)` returning { command, variant } when the command depends on the round.
export class Micro extends Phaser.Scene {
  init(data) {
    this.level = data.level ?? 0;
    this.speed = data.speed ?? 1;
    this.duration = data.duration ?? this.constructor.meta.duration;
    this.variant = data.variant;
    this.boss = data.boss ?? false;
    this.report = data.report ?? (() => {});
    this.done = false;
  }

  win() {
    if (this.done) return;
    this.done = true;
    this.report(true);
  }

  lose() {
    if (this.done) return;
    this.done = true;
    this.report(false);
  }

  // Called by the Hub when the fuse runs out.
  timeout() {
    if (this.constructor.meta.timeoutWins) this.win();
    else this.lose();
  }

  backdrop(color) {
    return this.add.rectangle(0, 0, W, H, color).setOrigin(0);
  }

  // Keys 1-n pick options left to right, re-sorted on every press so moving options still map by position.
  numberKeys(options, onPick) {
    this.input.keyboard?.on('keydown', (e) => {
      const i = Number(e.key) - 1;
      const sorted = [...options].sort((a, b) => a.x - b.x);
      if (!this.done && sorted[i]) onPick(sorted[i]);
    });
  }
}
