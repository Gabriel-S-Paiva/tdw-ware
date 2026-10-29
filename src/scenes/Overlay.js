import Phaser from 'phaser';
import { W, H } from '../util.js';
import { prefs } from '../audio.js';

// Always-on-top CRT look: scanlines plus a dark vignette. Holds nothing interactive, so it never blocks input.
export class Overlay extends Phaser.Scene {
  constructor() {
    super('Overlay');
  }

  create() {
    this.lines = this.add.tileSprite(0, 0, W, H, 'scanlines').setOrigin(0).setAlpha(0.14);
    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setTint(0x000000).setAlpha(0.6);
    this.refresh();
  }

  // Re-apply after the CRT preference changes.
  refresh() {
    this.lines.setVisible(prefs.crt);
    this.vignette.setVisible(prefs.crt);
  }
}
