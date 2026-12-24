// Weapons from Quaternius' Ultimate Gun Pack (CC0). x = forward, y = up.
import { parseObj, parseMtl } from './ObjParser.js';
const FILES = ['Pistol_1', 'SubmachineGun_1', 'AssaultRifle_1', 'Shotgun_1', 'Revolver_1', 'SniperRifle_1'];
const LENGTH = [1.1, 1.4, 1.9, 2.05, 1.2, 2.2];
const REAR = [-0.5, -0.6, -0.85, -0.9, -0.5, -0.95];
// the game's own site first, then a public mirror of the repository
const SOURCES = ['', 'https://cdn.jsdelivr.net/gh/ahmed4mahdi/NEXTAG@main/'];

async function read(file) {
  let problem;
  for (const base of SOURCES) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    try {
      const res = await fetch(base + file, { signal: stop.signal });
      if (!res.ok) throw new Error(res.status);
      return await res.text();
    } catch (e) {
      problem = e.name === 'AbortError' ? 'timed out' : e.message;
    } finally { clearTimeout(timer); }
  }
  throw new Error(`${file} ${problem}`);
}

async function loadModel(T, name) {
  const mtl = await read(name + '.mtl'), obj = await read(name + '.obj');
  const colors = parseMtl(mtl), model = new T.Group();
  for (const [mat, points] of Object.entries(parseObj(obj))) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.computeVertexNormals();
    const color = new T.Color(...(colors[mat] || [0.1, 0.1, 0.1]));
    model.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.45, side: T.DoubleSide })));
  }
  return model;
}

function notice() {
  const el = document.createElement('small');
  el.style.cssText = 'position:fixed;left:12px;right:12px;top:90px;color:#ffd27a;text-shadow:0 1px 3px #000';
  document.getElementById('hud').append(el);
  return el;
}

export function makeGun(canvas) {
  const T = window.THREE, note = notice();
  if (!T) { note.textContent = '3D library did not load'; return null; }
  try {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(340, 340, false);
    renderer.outputEncoding = T.sRGBEncoding;
    canvas.style.right = '-10px'; canvas.style.bottom = '165px';
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.1, 20), rig = new T.Group();
    const plain = new T.MeshStandardMaterial({ color: 0x333840, metalness: 0.5, roughness: 0.4 });
    // box stand-ins so a weapon is visible while its file downloads
    const guns = LENGTH.map((len, i) => {
      const g = new T.Group();
      const part = (w, h, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.14), plain); m.position.set(x, y, 0); g.add(m); };
      part(len, 0.2, REAR[i] + len / 2, 0.1); part(0.2, 0.42, -0.28, -0.18);
      rig.add(g); return g;
    });
    const flash = new T.Mesh(new T.OctahedronGeometry(0.16), new T.MeshBasicMaterial({ color: 0xffc04d, transparent: true, opacity: 0.95, blending: T.AdditiveBlending }));
    rig.add(flash);
    const sun = new T.DirectionalLight(0xfff1dd, 1.8); sun.position.set(-2, 3, 2);
    const rim = new T.DirectionalLight(0x8fb4ff, 1); rim.position.set(2, 1, -2);
    scene.add(rig, sun, rim, new T.HemisphereLight(0xdde8ff, 0x33281c, 1.1));
    (async () => {
      const failed = [];
      for (const [i, name] of FILES.entries()) {
        note.textContent = `Loading weapon ${i + 1}/6: ${name}`;
        try {
          const model = await loadModel(T, name);
          const box = new T.Box3().setFromObject(model);
          const size = box.getSize(new T.Vector3()), centre = box.getCenter(new T.Vector3());
          const k = LENGTH[i] / size.x;
          model.scale.setScalar(k);
          model.position.set(REAR[i] - box.min.x * k, -centre.y * k, -centre.z * k);
          guns[i].clear(); guns[i].add(model);
        } catch (e) { failed.push(e.message); }
      }
      if (failed.length) note.textContent = 'Weapon error: ' + failed.join(', ');
      else note.remove();
    })();
    return { draw(i, reloading, age) {
      const kick = Math.max(0, 1 - age / 140);
      guns.forEach((g, n) => (g.visible = n === i));
      flash.visible = age < 55; flash.position.set(REAR[i] + LENGTH[i], 0.12, 0);
      flash.rotation.x = Math.random() * 6; flash.scale.set(2, 0.8 + Math.random(), 0.8 + Math.random());
      rig.position.set(0.1, reloading ? -0.7 : -0.35, -3.4 + kick * 0.18);
      rig.rotation.set(reloading ? 0.5 : kick * 0.12, Math.PI / 2 + 0.35, reloading ? -0.3 : 0, 'YXZ');
      renderer.render(scene, cam);
    } };
  } catch (e) { note.textContent = '3D error: ' + e.message; return null; }
}
