import Phaser from 'phaser';
import { W, H, P } from './util.js';
import { Boot } from './scenes/Boot.js';
import { Title } from './scenes/Title.js';
import { Practice } from './scenes/Practice.js';
import { Credits } from './scenes/Credits.js';
import { Hub } from './scenes/Hub.js';
import { GameOver } from './scenes/GameOver.js';
import { Music } from './scenes/Music.js';
import { Overlay } from './scenes/Overlay.js';
import { GAMES } from './games/index.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: P.navy,
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // Hub sits before the microgames; it brings itself to the top while one is running. Overlay (CRT) stays last.
  scene: [Boot, Title, Practice, Credits, Hub, GameOver, ...GAMES, Music, Overlay],
};

// Canvas text needs the web fonts ready before the first frame, otherwise it falls back to a system font.
const fonts = ['16px "Press Start 2P"', '600 16px Lora', '600 16px "Work Sans"', '700 16px "Space Mono"'];
const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f))), timeout])
  .catch(() => {})
  .then(() => new Phaser.Game(config));
