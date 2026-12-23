// Recorded gunshots (CC0, opengameart.org/content/gunshot-sounds) with a synthesised fallback.
let ctx, out, noise;
export let muted = false;
export const toggleMute = () => (muted = !muted);
const samples = {};
// per weapon: file, playback rate, seconds
const SHOTS = [['cz', 1, 0.7], ['cz', 1.15, 0.25], ['sks', 1, 0.8], ['shotty', 1, 1.2], ['cz', 0.78, 1], ['mosin', 1, 1.8]];

async function load(name) {
  try {
    const res = await fetch(`${name}.wav`);
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
    const d = buffer.getChannelData(0);
    let peak = 0, first = 0;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    while (first < d.length && Math.abs(d[first]) < peak * 0.4) first++;
    // skip the silence before the first shot
    samples[name] = { buffer, start: Math.max(0, first / buffer.sampleRate - 0.005), gain: 0.9 / (peak || 1) };
  } catch (e) { console.warn('Sound not loaded:', name, e); }
}

export function initAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ['cz', 'sks', 'shotty', 'mosin'].forEach(load);
  }
  ctx.resume();
}

function burst(at, dur, freq, vol, type = 'lowpass') {
  if (muted || !ctx) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(v).connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur);
}

export function shot(i) {
  if (muted || !ctx) return;
  const [name, rate, dur] = SHOTS[i], sample = samples[name];
  if (!sample) { burst(0, 0.25, 3500, 1); return; }
  const t = ctx.currentTime, s = ctx.createBufferSource(), v = ctx.createGain();
  s.buffer = sample.buffer; s.playbackRate.value = rate;
  v.gain.setValueAtTime(sample.gain, t); v.gain.setValueAtTime(sample.gain, t + dur * 0.6);
  v.gain.linearRampToValueAtTime(0, t + dur);
  s.connect(v).connect(out); s.start(t, sample.start); s.stop(t + dur);
}

export const click = (at = 0) => burst(at, 0.04, 2800, 0.6, 'bandpass');
export const reloadSound = ms => { click(0.1); click(0.18); click(ms / 1000 - 0.25); click(ms / 1000 - 0.1); };
export const hitSound = () => burst(0, 0.09, 5200, 0.8, 'bandpass');
export const boom = () => burst(0, 0.9, 900, 1.5);
