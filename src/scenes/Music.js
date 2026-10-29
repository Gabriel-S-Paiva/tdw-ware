import Phaser from 'phaser';
import { prefs, MUSIC_TUNING as T } from '../audio.js';

// Always-running, invisible scene that owns the soundtrack, so fades survive scene changes.
// Other scenes reach it through `music(scene)` in audio.js. All numbers come from MUSIC_TUNING.

// Turning music off keeps the track playing silently, so turning it back on resumes in place.
const volumeFor = (mix) => (prefs.music ? T.volume * mix : 0);

// Phaser's `volume` getter reads the gain node's `.value`, which can report 1 even after the volume
// was set to 0, so a tween that starts from it blares at full volume. Read the last value set instead.
const fadeVolume = (track, to, duration) => ({ targets: track, volume: { from: track.currentConfig.volume, to }, duration });

export class Music extends Phaser.Scene {
  constructor() {
    super('Music');
    this.track = null;
    this.key = null;
    this.mix = 1;
    this.rate = 1;
    this.filter = null;
  }

  create() {
    // Every track is routed through one low-pass filter (Web Audio only) so rounds can sound muffled or open.
    const ctx = this.sound.context;
    if (!ctx) return;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = T.filterPlay;
    this.filter.connect(this.sound.destination);
  }

  // Low-pass cutoff in Hz, glided over `fade` ms.
  setFilter(hz, fade = T.filterFade) {
    if (!this.filter) return;
    const f = this.filter.frequency;
    const now = this.sound.context.currentTime;
    f.cancelScheduledValues(now);
    f.setValueAtTime(f.value, now);
    f.exponentialRampToValueAtTime(hz, now + Math.max(fade, 10) / 1000);
  }

  route(track) {
    if (!this.filter) return;
    const last = track.pannerNode ?? track.spatialNode ?? track.volumeNode;
    last.disconnect();
    last.connect(this.filter);
  }

  // Crossfade to a looping track; does nothing if it is already playing.
  // `transition` is one of the MUSIC_TUNING.transitions entries.
  play(key, { fadeOut = 600, fadeIn = 600, delay = 0 } = {}, rate = 1) {
    if (this.key === key) return;
    this.fadeOut(fadeOut);
    this.key = key;
    this.rate = rate;
    const start = () => {
      if (this.key !== key) return; // another track was requested during the delay
      this.track = this.sound.add(key, { loop: true, volume: 0, rate: this.rate });
      this.route(this.track);
      this.track.play();
      this.track.setMute(!prefs.music);
      this.tweens.add(fadeVolume(this.track, volumeFor(this.mix), fadeIn));
    };
    if (delay > 0) this.time.delayedCall(delay, start);
    else start();
  }

  fadeOut(fade = 600) {
    const old = this.track;
    this.track = null;
    this.key = null;
    if (!old) return;
    this.tweens.killTweensOf(old);
    this.tweens.add({ ...fadeVolume(old, 0, fade), onComplete: () => old.destroy() });
  }

  // Volume multiplier for the current moment (e.g. quieter between rounds).
  setMix(mix, fade = T.mixFade) {
    this.mix = mix;
    if (!this.track) return;
    this.tweens.killTweensOf(this.track);
    this.tweens.add(fadeVolume(this.track, volumeFor(mix), fade));
  }

  // Briefly drop the music so a stinger cuts through, then restore the current mix.
  duck() {
    if (!this.track) return;
    this.tweens.killTweensOf(this.track);
    this.track.volume = volumeFor(this.mix) * T.duckTo;
    this.time.delayedCall(T.duckMs, () => this.setMix(this.mix, T.duckRecover));
  }

  // Re-apply the volume after the music on/off preference changes.
  refresh() {
    this.track?.setMute(!prefs.music);
    this.setMix(this.mix, 200);
  }

  pause() {
    this.track?.pause();
  }

  resume() {
    if (this.track?.isPaused) this.track.resume();
  }

  setRate(rate) {
    this.rate = rate;
    this.track?.setRate(rate);
  }
}
