import { WEAPONS } from './Config.js';
import { initAudio, toggleMute, shot, click, reloadSound, hitSound, boom } from './Audio.js';
import { WeaponManager } from '../combat/WeaponManager.js';
import { damageFor } from '../combat/HitDetection.js';
import { makeGun } from '../combat/GunModels.js';
import { findMarker } from '../ar/ARTracker.js';
const $ = id => document.getElementById(id);
const video = $('cam'), fx = $('fx'), g = fx.getContext('2d');
let weapons, mode, paused = true, target = null, hp = 100, score = 0;
let beam = -1000, seen = 0, scanned = 0, gun, held = false, reloading = false;

function spawn() {
  hp = 100;
  target = { x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * (0.25 + Math.random() * 0.3), r: 45, phase: Math.random() * 6 };
}

async function start(m) {
  $('err').textContent = '';
  initAudio();
  try {
    video.srcObject ||= await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    await video.play();
  } catch (e) {
    if (m === 'marker') { $('err').textContent = `Camera unavailable (${e.name}). Allow camera access for this site, then try again.`; return; }
  }
  if (m === 'marker' && !window.AR) { $('err').textContent = 'Tracking library did not load. Check your connection and reload.'; return; }
  mode = m; weapons = new WeaponManager(WEAPONS); score = 0; paused = false; reloading = held = false; gun ||= makeGun($('gun'));
  target = null; hp = 100; if (m === 'practice') spawn();
  $('menu').hidden = true; $('hud').hidden = false;
}

function shoot() {
  if (paused) return;
  const now = performance.now(), w = weapons.fire(now);
  if (!w) return;
  beam = now; shot(weapons.i); navigator.vibrate?.(w.damage > 30 ? 60 : 20);
  const dmg = target ? damageFor(w, target, innerWidth / 2, innerHeight / 2) : 0;
  if (!dmg) return;
  hp -= dmg; hitSound();
  $('cross').classList.add('hit'); setTimeout(() => $('cross').classList.remove('hit'), 120);
  if (hp <= 0) { score++; boom(); if (mode === 'practice') spawn(); else hp = 100; }
}

function drone(x, y, r, now) {
  g.save(); g.translate(x, y); g.scale(r / 45, r / 45);
  g.strokeStyle = '#2b2f33'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(-55, -18); g.lineTo(55, 18); g.moveTo(55, -18); g.lineTo(-55, 18); g.stroke();
  for (const [a, b] of [[-55, -18], [55, 18], [55, -18], [-55, 18]]) {
    g.fillStyle = '#c9d1d855'; g.beginPath(); g.ellipse(a, b - 8, 30, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#15171a'; g.fillRect(a - 6, b - 9, 12, 15);
  }
  const body = g.createLinearGradient(0, -22, 0, 22);
  body.addColorStop(0, '#8a939b'); body.addColorStop(0.5, '#454b52'); body.addColorStop(1, '#15171a');
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, 36, 22, 0, 0, 7); g.fill();
  g.fillStyle = '#05070a'; g.beginPath(); g.arc(0, 8, 10, 0, 7); g.fill();
  g.fillStyle = now % 600 < 300 ? '#ff3b30' : '#611'; g.beginPath(); g.arc(0, -9, 4, 0, 7); g.fill();
  g.restore();
  g.fillStyle = '#0008'; g.fillRect(x - r, y - r - 14, 2 * r, 5);
  g.fillStyle = '#e8e4d8'; g.fillRect(x - r, y - r - 14, 2 * r * Math.max(hp, 0) / 100, 5);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!weapons || paused) return;
  weapons.update(now);
  if (held && weapons.current.delay < 200) shoot();
  if (fx.width !== innerWidth || fx.height !== innerHeight) { fx.width = innerWidth; fx.height = innerHeight; }
  g.clearRect(0, 0, fx.width, fx.height);
  if (mode === 'marker' && now - scanned > 66) {
    scanned = now;
    const m = findMarker(video);
    if (m) { target = m; seen = now; } else if (now - seen > 250) target = null;
  }
  if (target) {
    if (mode === 'practice') target.x += Math.sin(now / 700 + target.phase) * 1.5;
    drone(target.x, target.y, target.r, now);
  }
  const w = weapons.current;
  if (now - beam < 60) {
    g.strokeStyle = w.color; g.lineWidth = 2;
    g.beginPath(); g.moveTo(innerWidth * 0.62, innerHeight * 0.66); g.lineTo(innerWidth / 2, innerHeight / 2); g.stroke();
  }
  if (w.reloadEnd && !reloading) reloadSound(w.reload);
  reloading = !!w.reloadEnd;
  $('name').textContent = w.name;
  $('ammo').textContent = w.reloadEnd ? 'Reloading' : `${w.ammo} / ${w.mag}`;
  $('score').textContent = `Drones down: ${score}`;
  $('status').textContent = mode === 'practice' ? 'Practice (not AR tracked)' : target ? 'Marker locked' : 'Tracking lost. Aim at the marker.';
  gun?.draw(weapons.i, reloading, now - beam);
}

$('marker').onclick = () => start('marker');
$('practice').onclick = () => start('practice');
$('fire').onpointerdown = () => { held = true; shoot(); };
for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => (held = false));
$('fire').oncontextmenu = e => e.preventDefault();
$('reload').onclick = () => weapons.reload(performance.now());
$('swap').onclick = () => { weapons.next(); reloading = false; click(); };
$('mute').onclick = () => { $('mute').textContent = toggleMute() ? 'Unmute' : 'Mute'; };
$('pause').onclick = () => { paused = true; held = false; $('paused').hidden = false; };
$('resume').onclick = () => { paused = false; $('paused').hidden = true; };
$('quit').onclick = () => { paused = true; $('paused').hidden = $('hud').hidden = true; $('menu').hidden = false; video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null; };
addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); shoot(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && !paused) $('pause').click(); });
requestAnimationFrame(frame);
