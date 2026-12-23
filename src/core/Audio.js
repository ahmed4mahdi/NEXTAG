// Gunshots synthesised from filtered noise plus a low thump (no recordings).
let ctx, out, noise;
export let muted = false;
export const toggleMute = () => (muted = !muted);
export function initAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}
function burst(at, dur, freq, vol, type = 'lowpass') {
  if (muted || !ctx) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t);
  if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(freq / 8, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(v).connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur);
}
function thump(freq, dur, vol) {
  if (muted || !ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), v = ctx.createGain();
  o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(35, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(v).connect(out); o.start(t); o.stop(t + dur);
}
// filter Hz, tail seconds, thump Hz, volume
const SHOTS = [[5000, 0.22, 180, 0.9], [6000, 0.12, 160, 0.6], [4200, 0.25, 140, 1], [2600, 0.5, 110, 1.3], [3200, 0.55, 130, 1.3], [3800, 1, 100, 1.4]];
export function shot(i) {
  const [f, d, low, v] = SHOTS[i];
  burst(0, 0.03, 2500, v, 'highpass'); burst(0, d, f, v); thump(low, d * 0.6, v);
  burst(0.09, d * 1.4, f / 4, v * 0.2);
}
export const click = (at = 0) => burst(at, 0.04, 2800, 0.6, 'bandpass');
export const reloadSound = ms => { click(0.1); click(0.18); click(ms / 1000 - 0.25); click(ms / 1000 - 0.1); };
export const hitSound = () => burst(0, 0.09, 5200, 0.8, 'bandpass');
export const boom = () => { burst(0, 0.9, 1800, 1.2); thump(90, 0.7, 1.2); };
