import Phaser from 'phaser';
import { jingle } from './synth.js';

// Sound design: every effect the game plays, mapped to Kenney "Interface Sounds" files in assets/Audio.
// Each entry picks one of its files at random so repeated actions don't sound identical.
// Optional: `jitter` (random +/- pitch), `throttle` (min ms between plays), `synth` (a jingle in synth.js layered on top).
const DIR = 'assets/Audio/';

export const SFX = {
  // UI
  hover: { files: ['select_001'], volume: 0.25, jitter: 0.05, throttle: 60 },
  click: { files: ['click_002'], volume: 0.6, jitter: 0.05 },
  back: { files: ['back_001'], volume: 0.6 },
  start: { files: ['confirmation_001'], volume: 0.7 },
  toggle: { files: ['toggle_001'], volume: 0.6 },
  whoosh: { files: ['scroll_004'], volume: 0.35, throttle: 100 },
  pause: { files: ['minimize_001'], volume: 0.6 },
  resume: { files: ['maximize_001'], volume: 0.6 },

  // Hub loop
  next: { files: ['open_002'], volume: 0.5 },
  command: { files: ['maximize_004'], volume: 0.8 },
  tick: { files: ['tick_001'], volume: 0.7, synth: 'beep' },
  win: { files: ['confirmation_002'], volume: 0.8, synth: 'win' },
  lose: { files: ['error_006'], volume: 0.8, synth: 'lose' },
  lifeLost: { files: ['glitch_002'], volume: 0.6 },
  boom: { files: ['glitch_004'], volume: 0.7 },
  speedUp: { files: ['maximize_008'], volume: 0.8, synth: 'speedUp' },
  boss: { files: ['error_008'], volume: 0.7, synth: 'boss' },
  heartUp: { files: ['confirmation_003'], volume: 0.7, synth: 'heartUp' },
  streak: { files: ['select_004'], volume: 0.5, synth: 'streak' },
  gameOver: { files: ['bong_001'], volume: 0.8, synth: 'gameOver' },
  record: { files: ['confirmation_004'], volume: 0.8, synth: 'record' },

  // Microgames
  squash: { files: ['drop_002', 'drop_003', 'drop_004'], volume: 0.7, jitter: 0.05 },
  tap: { files: ['click_001', 'click_003', 'click_004', 'click_005'], volume: 0.6, jitter: 0.05 },
  pick: { files: ['pluck_001'], volume: 0.6 },
  drop: { files: ['drop_001'], volume: 0.6 },
  snap: { files: ['switch_002'], volume: 0.7 },
  dodge: { files: ['minimize_003', 'minimize_005'], volume: 0.6 },
  stretch: { files: ['scroll_001', 'scroll_002', 'scroll_003'], volume: 0.35 },
  shuffle: { files: ['switch_005'], volume: 0.4 },
  upload: { files: ['maximize_006'], volume: 0.7 },
};

// Soundtrack: Juhani Junkala, Retro Game Music Pack (CC0). Converted from the WAVs in assets/Audio/Music.
const MUSIC = {
  'music-title': 'title',
  'music-ending': 'ending',
  'music-level1': 'level1',
  'music-level2': 'level2',
  'music-level3': 'level3',
};

// ---------- Music tuning: every soundtrack knob lives here ----------
export const MUSIC_TUNING = {
  volume: 0.45, // master music volume (0-1); sound effects are ~0.6-0.8

  // Speed-up. Music rate = 1 + (game speed - 1) * speedUp, capped at maxRate.
  // Game speed goes 1.0 -> 2.2. Web Audio can't speed up without raising pitch, so lower = less chipmunk.
  speedUp: 0.2, // 0 = music never speeds up, 1 = same as the game
  maxRate: 1.6,

  // Crossfades between tracks, in ms. `delay` waits before the new track starts (a gap of silence).
  transitions: {
    title: { fadeOut: 600, fadeIn: 600, delay: 0 }, // into the title/menu music
    game: { fadeOut: 600, fadeIn: 600, delay: 0 }, // pressing JOGAR / starting a practice
    level: { fadeOut: 200, fadeIn: 200, delay: 0 }, // Level 1 -> 2 -> 3 on "ACELERA!"
    gameOver: { fadeOut: 400, fadeIn: 400, delay: 0 }, // into the Ending track
  },

  // Volume multipliers for different moments of a run, and how fast they change (ms).
  betweenRounds: 0.6, // "A SEGUIR" screen
  duringGame: 1, // while a microgame is playing
  mixFade: 300,

  // Dip under the "BOA!" / "FALHOU!" stingers.
  duckTo: 0.3, // fraction of current volume
  duckMs: 700, // how long it stays down
  duckRecover: 400, // fade back up

  // Low-pass filter (Hz): muffled between rounds and while paused, wide open during a microgame.
  filterBetween: 1400,
  filterPlay: 20000,
  filterPause: 500,
  filterFade: 250, // ms

  bossRateBoost: 0.05, // extra music rate during an EXAME! round

  levelsPerTrack: 10, // Nível 1-10 Level 1, 11-20 Level 2, 21+ Level 3
};

export const levelTrack = (level) =>
  `music-level${Math.min(Math.floor(level / MUSIC_TUNING.levelsPerTrack), 2) + 1}`;

export const musicRate = (speed) =>
  Math.min(1 + (speed - 1) * MUSIC_TUNING.speedUp, MUSIC_TUNING.maxRate);

export function preloadSfx(scene) {
  const files = new Set(Object.values(SFX).flatMap((s) => s.files));
  for (const f of files) scene.load.audio(f, DIR + f + '.ogg');
  for (const [key, f] of Object.entries(MUSIC)) {
    scene.load.audio(key, [DIR + 'Music/' + f + '.ogg', DIR + 'Music/' + f + '.mp3']);
  }
}

export const music = (scene) => scene.scene.get('Music');

const lastPlayed = {};

// rate > 1 raises pitch; used to make sequences (combo clicks, countdown) climb.
export function sfx(scene, name, { rate = 1, volume = 1 } = {}) {
  const s = SFX[name];
  if (!s || !prefs.sfx) return;
  const now = performance.now();
  if (s.throttle && now - (lastPlayed[name] ?? -Infinity) < s.throttle) return;
  lastPlayed[name] = now;
  const r = rate * (1 + (s.jitter ? Phaser.Math.FloatBetween(-s.jitter, s.jitter) : 0));
  scene.sound.play(Phaser.Utils.Array.GetRandom(s.files), { volume: s.volume * volume, rate: r });
  if (s.synth) jingle(scene, s.synth, { rate, volume });
}

// Separate on/off switches for sound effects, music and the CRT filter, remembered between sessions.
const PREFS_KEY = 'tdw-ware-audio';
const OLD_MUTE_KEY = 'tdw-ware-mute'; // single global mute from an earlier version
export const prefs = {
  sfx: true,
  music: true,
  crt: true,
  load() {
    try {
      localStorage.removeItem(OLD_MUTE_KEY);
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY));
      if (saved) {
        this.sfx = saved.sfx !== false;
        this.music = saved.music !== false;
        this.crt = saved.crt !== false;
      }
    } catch { /* storage unavailable: keep defaults */ }
  },
  save() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ sfx: this.sfx, music: this.music, crt: this.crt }));
    } catch { /* storage unavailable */ }
  },
};
