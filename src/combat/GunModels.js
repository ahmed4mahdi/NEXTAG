// Weapons from Quaternius' Ultimate Gun Pack (CC0). x = forward, y = up.
import { parseObj, parseMtl } from './ObjParser.js';
const FILES = ['Pistol_1', 'SubmachineGun_1', 'AssaultRifle_1', 'Shotgun_1', 'Revolver_1', 'SniperRifle_1'];
const LENGTH = [1.1, 1.4, 1.9, 2.05, 1.2, 2.2];
const REAR = [-0.5, -0.6, -0.85, -0.9, -0.5, -0.95];

async function read(file) {
  const res = await fetch(file);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return res.text();
}

async function loadModel(T, name) {
  const [obj, mtl] = await Promise.all([read(name + '.obj'), read(name + '.mtl')]);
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
  el.style.cssText = 'position:fixed;left:12px;top:90px;color:#ffd27a;text-shadow:0 1px 3px #000';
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
    const guns = FILES.map(() => { const g = new T.Group(); rig.add(g); return g; });
    const flash = new T.Mesh(new T.OctahedronGeometry(0.16), new T.MeshBasicMaterial({ color: 0xffc04d, transparent: true, opacity: 0.95, blending: T.AdditiveBlending }));
    rig.add(flash);
    const sun = new T.DirectionalLight(0xfff1dd, 1.8); sun.position.set(-2, 3, 2);
    const rim = new T.DirectionalLight(0x8fb4ff, 1); rim.position.set(2, 1, -2);
    scene.add(rig, sun, rim, new T.HemisphereLight(0xdde8ff, 0x33281c, 1.1));
    note.textContent = 'Loading weapons';
    Promise.all(FILES.map(async (name, i) => {
      const model = await loadModel(T, name);
      const box = new T.Box3().setFromObject(model);
      const size = box.getSize(new T.Vector3()), centre = box.getCenter(new T.Vector3());
      const k = LENGTH[i] / size.x;
      model.scale.setScalar(k);
      model.position.set(REAR[i] - box.min.x * k, -centre.y * k, -centre.z * k);
      guns[i].add(model);
    })).then(() => note.remove(), e => { note.textContent = 'Weapon error: ' + e.message; });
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
