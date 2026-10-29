import Phaser from 'phaser';
import { sfx } from './audio.js';

export const W = 960;
export const H = 540;
export const FUSE_H = 24;
export const PLAY_H = H - FUSE_H;

export const PIXEL = '"Press Start 2P", monospace';

// PICO-8 palette, matching the Kenney sprites.
export const P = {
  black: 0x000000, navy: 0x1d2b53, plum: 0x7e2553, green: 0x008751,
  brown: 0xab5236, dgray: 0x5f574f, lgray: 0xc2c3c7, white: 0xfff1e8,
  red: 0xff004d, orange: 0xffa300, yellow: 0xffec27, lime: 0x00e436,
  blue: 0x29adff, lav: 0x83769c, pink: 0xff77a8, peach: 0xffccaa,
  ink: 0x0b0f1e,
};

export const css = (n) => '#' + n.toString(16).padStart(6, '0');

// Brighter palette colours used for confetti.
export const BRIGHT = [P.red, P.orange, P.yellow, P.lime, P.blue, P.pink, P.white];

// What each microgame's `meta.input` asks the player to do, shown under the command.
export const INPUT = { click: 'CLICA!', drag: 'ARRASTA!', mash: 'MARTELA!' };

// Frame indices in assets/Transparent/Tilemap/tilemap_packed.png (15 x 10 tiles of 8px).
export const F = {
  player: 105, playerJump: 107, playerSad: 108,
  bug: 110, bomb: 112,
  heart: 132, heartEmpty: 134,
  star: 147, cloud: 81, sparkle: 100, drop: 98,
  digit0: 120,
};

export function sprite(scene, x, y, frame, scale = 6) {
  return scene.add.sprite(x, y, 't', frame).setScale(scale);
}

export function text(scene, x, y, str, size = 16, color = css(P.white), font = PIXEL) {
  return scene.add
    .text(x, y, str, { fontFamily: font, fontSize: size + 'px', color, align: 'center', lineSpacing: size * 0.6 })
    .setOrigin(0.5);
}

// Several differently coloured runs of text on one line, like syntax highlighting.
export function segText(scene, x, y, segs, size = 16, align = 'left') {
  const parts = segs.map(([s, c]) => text(scene, 0, y, s, size, css(c)).setOrigin(0, 0.5));
  const total = parts.reduce((sum, t) => sum + t.width, 0);
  let cx = align === 'center' ? x - total / 2 : x;
  for (const t of parts) {
    t.x = cx;
    cx += t.width;
  }
  return parts;
}

export function button(scene, x, y, label, opts, onClick) {
  const { w = 260, h = 64, size = 18, fill = P.orange, color = css(P.navy), sound = 'click' } = opts || {};
  const c = scene.add.container(x, y);
  const shadow = scene.add.rectangle(6, 6, w, h, P.black, 0.45);
  const rect = scene.add.rectangle(0, 0, w, h, fill).setStrokeStyle(4, P.black);
  const label_ = text(scene, 0, 0, label, size, color);
  c.add([shadow, rect, label_]);
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerover', () => {
    c.setScale(1.05);
    sfx(scene, 'hover');
  });
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerdown', () => {
    sfx(scene, sound);
    onClick(c);
  });
  c.rect = rect;
  c.label = label_;
  return c;
}

export function shake(scene, target) {
  scene.tweens.add({ targets: target, x: '+=10', duration: 40, yoyo: true, repeat: 3 });
}

export function burst(scene, x, y, color = P.yellow, n = 12) {
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Phaser.Math.FloatBetween(-0.2, 0.2);
    const r = Phaser.Math.Between(50, 110);
    const size = Phaser.Math.Between(6, 14);
    const p = scene.add.rectangle(x, y, size, size, color).setDepth(500);
    scene.tweens.add({
      targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r + 20, alpha: 0, angle: 180, scale: 0.4,
      duration: 500, ease: 'Cubic.Out', onComplete: () => p.destroy(),
    });
  }
}

// Multicoloured pieces that pop up and fall with a little spin. `spread` widens the launch area (for rain).
export function confetti(scene, x, y, n = 28, spread = 0) {
  for (let i = 0; i < n; i++) {
    const sx = x + Phaser.Math.Between(-spread, spread);
    const p = scene.add.rectangle(sx, y, Phaser.Math.Between(6, 12), Phaser.Math.Between(4, 8), Phaser.Utils.Array.GetRandom(BRIGHT));
    p.setDepth(500).setAngle(Phaser.Math.Between(0, 180));
    const dx = Phaser.Math.Between(-220, 220);
    const up = spread ? 0 : Phaser.Math.Between(80, 200);
    const t = Phaser.Math.Between(700, 1100);
    scene.tweens.add({ targets: p, x: sx + dx, angle: p.angle + Phaser.Math.Between(-540, 540), duration: t, onComplete: () => p.destroy() });
    scene.tweens.add({
      targets: p, y: y - up, duration: t * 0.3, ease: 'Quad.Out',
      onComplete: () => p.active && scene.tweens.add({ targets: p, y: y + (spread ? H + 40 : 400), alpha: 0, duration: t * 0.7, ease: 'Quad.In' }),
    });
  }
}

// Squash-and-stretch punch on a game object, returning it to its current scale.
export function pop(scene, target, amount = 0.15, duration = 90) {
  const sx = target.scaleX;
  const sy = target.scaleY;
  scene.tweens.add({
    targets: target, scaleX: sx * (1 + amount), scaleY: sy * (1 - amount * 0.6),
    duration, yoyo: true, ease: 'Quad.Out', onComplete: () => target.setScale(sx, sy),
  });
}

export function flash(scene, color = P.white, duration = 180, alpha = 0.5) {
  const r = scene.add.rectangle(0, 0, W, H, color, alpha).setOrigin(0).setDepth(900);
  scene.tweens.add({ targets: r, alpha: 0, duration, onComplete: () => r.destroy() });
}

// "+1"-style text that rises and fades.
export function floatText(scene, x, y, str, color = P.yellow, size = 20) {
  const t = text(scene, x, y, str, size, css(color)).setStroke('#000', 8).setDepth(600);
  scene.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 800, ease: 'Cubic.Out', onComplete: () => t.destroy() });
  return t;
}

// Diagonal panel that sweeps across the screen. `onMid` runs while it fully covers the screen;
// pass `out: false` when `onMid` starts another scene (that scene calls `reveal` instead).
const WIPE_MS = 170;
function wipePanel(scene, x) {
  const c = scene.add.container(x, H / 2).setDepth(1000).setAngle(-12);
  c.add([
    scene.add.rectangle(0, 0, 1300, 1400, P.ink),
    scene.add.rectangle(650, 0, 36, 1400, P.pink),
    scene.add.rectangle(-650, 0, 36, 1400, P.orange),
  ]);
  return c;
}

export function wipe(scene, onMid, { out = true } = {}) {
  sfx(scene, 'whoosh');
  const c = wipePanel(scene, -800);
  scene.tweens.add({
    targets: c, x: W / 2, duration: WIPE_MS, ease: 'Cubic.In',
    onComplete: () => {
      onMid?.();
      if (!out) return;
      scene.tweens.add({ targets: c, x: W + 800, duration: WIPE_MS, ease: 'Cubic.Out', onComplete: () => c.destroy() });
    },
  });
}

export function reveal(scene) {
  const c = wipePanel(scene, W / 2);
  scene.tweens.add({ targets: c, x: W + 800, duration: WIPE_MS, ease: 'Cubic.Out', onComplete: () => c.destroy() });
}

// Bring a scene to the front while keeping the CRT overlay above everything.
export function toTop(scene) {
  scene.scene.bringToTop();
  scene.scene.bringToTop('Overlay');
}

// Small "1"/"2" key badge for options that can also be picked from the keyboard.
export function keyBadge(scene, x, y, n) {
  scene.add.rectangle(x, y, 30, 30, P.navy).setStrokeStyle(3, P.lgray);
  return text(scene, x, y + 1, String(n), 12, css(P.lgray));
}

export function dashedRect(g, x, y, w, h, dash = 12, gap = 8) {
  const seg = (x1, y1, x2, y2) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const dx = (x2 - x1) / len;
    const dy = (y2 - y1) / len;
    for (let d = 0; d < len; d += dash + gap) {
      const e = Math.min(d + dash, len);
      g.lineBetween(x1 + dx * d, y1 + dy * d, x1 + dx * e, y1 + dy * e);
    }
  };
  seg(x, y, x + w, y);
  seg(x + w, y, x + w, y + h);
  seg(x + w, y + h, x, y + h);
  seg(x, y + h, x, y);
}

export function checker(scene, tint = P.lav, alpha = 0.12) {
  return scene.add.tileSprite(0, 0, W, H, 'checker').setOrigin(0).setTint(tint).setAlpha(alpha);
}

const BEST_KEY = 'tdw-ware-best';
export const best = {
  get() {
    try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
  },
  set(v) {
    try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage unavailable */ }
  },
};
