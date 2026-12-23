import { WEAPONS } from './Config.js';
import { WeaponManager } from '../combat/WeaponManager.js';
import { damageFor } from '../combat/HitDetection.js';
import { findMarker } from '../ar/ARTracker.js';
const $ = id => document.getElementById(id);
const video = $('cam'), fx = $('fx'), g = fx.getContext('2d');
let weapons, mode, paused = true, muted = false, target = null, hp = 100, score = 0;
let beam = 0, seen = 0, scanned = 0, audio, gun;

function beep(freq, dur = 0.12) {
  if (muted || !audio) return;
  const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq / 4, t + dur);
  v.gain.setValueAtTime(0.15, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(v).connect(audio.destination); o.start(t); o.stop(t + dur);
}

function makeGun() {
  const T = window.THREE; if (!T) return null;
  try {
    const renderer = new T.WebGLRenderer({ canvas: $('gun'), alpha: true, antialias: true });
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 10), body = new T.Group();
    const glow = new T.MeshBasicMaterial(), dark = new T.MeshStandardMaterial({ color: 0x202838, metalness: 0.7, roughness: 0.35 });
    const part = (w, h, d, x, y, z, m) => { const p = new T.Mesh(new T.BoxGeometry(w, h, d), m); p.position.set(x, y, z); body.add(p); };
    part(0.3, 0.28, 1.1, 0, 0, 0, dark); part(0.16, 0.45, 0.2, 0, -0.3, 0.3, dark);
    part(0.32, 0.05, 0.9, 0, 0.08, -0.05, glow); part(0.14, 0.14, 0.3, 0, 0, -0.68, glow);
    const light = new T.DirectionalLight(0xffffff, 2); light.position.set(-1, 2, 1);
    scene.add(body, light, new T.AmbientLight(0x6688aa, 1));
    body.position.set(0.55, -0.55, -2); body.rotation.set(0.05, 0.22, 0);
    renderer.setSize(300, 300, false);
    return { draw(w, now) {
      glow.color.set(w.color);
      body.position.y = w.reloadEnd ? -1 : -0.55;
      body.position.z = -2 + (now - beam < 80 ? 0.12 : 0);
      renderer.render(scene, cam);
    } };
  } catch { return null; }
}

function spawn() {
  hp = 100;
  target = { x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * (0.25 + Math.random() * 0.35), r: 45, phase: Math.random() * 6 };
}

async function start(m) {
  $('err').textContent = '';
  audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
  try {
    video.srcObject ||= await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    await video.play();
  } catch (e) {
    if (m === 'marker') { $('err').textContent = `Camera unavailable (${e.name}). Allow camera access for this site, then try again.`; return; }
  }
  if (m === 'marker' && !window.AR) { $('err').textContent = 'Tracking library did not load. Check your connection and reload.'; return; }
  mode = m; weapons = new WeaponManager(WEAPONS); score = 0; paused = false; gun ||= makeGun();
  target = null; hp = 100; if (m === 'practice') spawn();
  $('menu').hidden = true; $('hud').hidden = false;
}

function shoot() {
  if (paused) return;
  const now = performance.now(), w = weapons.fire(now);
  if (!w) return;
  beam = now; beep(w.damage > 30 ? 300 : 900);
  const dmg = target ? damageFor(w, target, innerWidth / 2, innerHeight / 2) : 0;
  if (!dmg) return;
  hp -= dmg; beep(1600, 0.06); navigator.vibrate?.(30);
  $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 70);
  if (hp <= 0) { score++; beep(200, 0.4); if (mode === 'practice') spawn(); else hp = 100; }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!weapons || paused) return;
  weapons.update(now);
  if (fx.width !== innerWidth || fx.height !== innerHeight) { fx.width = innerWidth; fx.height = innerHeight; }
  g.clearRect(0, 0, fx.width, fx.height);
  if (mode === 'marker' && now - scanned > 66) {
    scanned = now;
    const m = findMarker(video);
    if (m) { target = m; seen = now; } else if (now - seen > 250) target = null;
  }
  if (target) {
    let { x, y, r } = target;
    if (mode === 'practice') { x += Math.sin(now / 700 + target.phase) * 1.5; target.x = x; }
    g.strokeStyle = '#ff2d55'; g.lineWidth = 4; g.shadowColor = '#ff2d55'; g.shadowBlur = 14;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    g.beginPath(); g.arc(x, y, r * 0.35, 0, 7); g.moveTo(x - r * 1.6, y); g.lineTo(x + r * 1.6, y); g.stroke();
    g.fillStyle = '#ff2d55'; g.fillRect(x - r, y - r - 14, 2 * r * Math.max(hp, 0) / 100, 6);
  }
  const w = weapons.current;
  if (now - beam < 80) {
    g.strokeStyle = w.color; g.shadowColor = w.color; g.shadowBlur = 20; g.lineWidth = 5;
    g.beginPath(); g.moveTo(innerWidth * 0.72, innerHeight * 0.8); g.lineTo(innerWidth / 2, innerHeight / 2); g.stroke();
  }
  g.shadowBlur = 0;
  $('name').textContent = w.name;
  $('ammo').textContent = w.reloadEnd ? 'Reloading' : `${w.ammo} / ${w.mag}`;
  $('score').textContent = `Drones down: ${score}`;
  $('status').textContent = mode === 'practice' ? 'Practice (not AR tracked)' : target ? 'Marker locked' : 'Tracking lost. Aim at the marker.';
  gun?.draw(w, now);
}

$('marker').onclick = () => start('marker');
$('practice').onclick = () => start('practice');
$('fire').onpointerdown = shoot;
$('reload').onclick = () => weapons.reload(performance.now());
$('swap').onclick = () => weapons.next();
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Unmute' : 'Mute'; };
$('pause').onclick = () => { paused = true; $('paused').hidden = false; };
$('resume').onclick = () => { paused = false; $('paused').hidden = true; };
$('quit').onclick = () => { paused = true; $('paused').hidden = $('hud').hidden = true; $('menu').hidden = false; video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null; };
addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); shoot(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused) $('pause').click(); });
requestAnimationFrame(frame);
