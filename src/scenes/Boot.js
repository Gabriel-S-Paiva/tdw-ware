import Phaser from 'phaser';
import { W, H } from '../util.js';
import { preloadSfx, prefs } from '../audio.js';

export class Boot extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.load.spritesheet('t', 'assets/Transparent/Tilemap/tilemap_packed.png', { frameWidth: 8, frameHeight: 8 });
    preloadSfx(this);
  }

  create() {
    prefs.load();

    const a = this.anims;
    a.create({ key: 'player-idle', frames: a.generateFrameNumbers('t', { frames: [105, 106] }), frameRate: 3, repeat: -1 });
    a.create({ key: 'bug-walk', frames: a.generateFrameNumbers('t', { frames: [110, 111] }), frameRate: 8, repeat: -1 });
    a.create({ key: 'red-idle', frames: a.generateFrameNumbers('t', { frames: [90, 91] }), frameRate: 3, repeat: -1 });

    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 32, 32);
    g.fillRect(32, 32, 32, 32);
    g.generateTexture('checker', 64, 64);
    g.clear();
    g.fillStyle(0x000000).fillRect(0, 2, 4, 1);
    g.generateTexture('scanlines', 4, 3);
    g.destroy();

    // White radial edge, tinted per use: black for the CRT overlay, red for the last-life warning.
    const v = this.textures.createCanvas('vignette', W, H);
    const ctx = v.getContext();
    const grd = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
    v.refresh();

    this.scene.launch('Music');
    this.scene.launch('Overlay');
    this.scene.start('Title');
  }
}
