// Tiny chiptune synth for stingers layered under the Kenney one-shots (see `synth` in the SFX table).
// Web Audio only: with HTML5 audio, or before the browser unlocks audio, it silently does nothing.

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

// notes: MIDI numbers, [midi, steps] for longer notes, or null for a rest. step = seconds per step.
export const JINGLES = {
  beep: { wave: 'square', step: 0.08, notes: [84], volume: 0.05 },
  win: { wave: 'square', step: 0.055, notes: [72, 76, 79, [84, 3]], volume: 0.06 },
  lose: { wave: 'triangle', step: 0.1, notes: [67, 66, 65, [58, 4]], volume: 0.16 },
  speedUp: { wave: 'square', step: 0.035, notes: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 79, [84, 4]], volume: 0.05 },
  boss: { wave: 'sawtooth', step: 0.13, notes: [[40, 3], null, [39, 6]], volume: 0.09, noise: 0.25 },
  heartUp: { wave: 'triangle', step: 0.05, notes: [79, 84, 88, 91, [96, 4]], volume: 0.16 },
  streak: { wave: 'square', step: 0.07, notes: [84, [91, 3]], volume: 0.05 },
  gameOver: { wave: 'triangle', step: 0.18, notes: [67, 64, 60, [55, 5]], volume: 0.18 },
  record: { wave: 'square', step: 0.1, notes: [72, 76, 79, [84, 2], 79, [84, 6]], volume: 0.05 },
};

let noiseBuffer = null;
function noiseBurst(ctx, out, t, volume) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = noiseBuffer;
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  src.connect(g).connect(out);
  src.start(t);
}

// rate > 1 plays higher and faster, the same way it bends the sampled effects.
export function jingle(scene, name, { rate = 1, volume = 1 } = {}) {
  const j = JINGLES[name];
  const ctx = scene.sound.context;
  if (!j || !ctx || ctx.state !== 'running') return;
  const out = scene.sound.destination ?? ctx.destination;
  const step = j.step / rate;
  let t = ctx.currentTime + 0.01;
  if (j.noise) noiseBurst(ctx, out, t, j.noise * volume);
  for (const n of j.notes) {
    const [midi, steps] = Array.isArray(n) ? n : [n, 1];
    const len = step * steps;
    if (midi !== null) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = j.wave;
      osc.frequency.value = freq(midi) * rate;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(j.volume * volume, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(len, 0.06) * 1.1);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + len * 1.2 + 0.05);
    }
    t += len;
  }
}
