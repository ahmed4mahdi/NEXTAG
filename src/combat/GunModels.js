// Weapons from Quaternius' Ultimate Gun Pack (CC0), with procedural stand-ins until they load.
// x = forward, y = up.
const FILES = ['Pistol_1', 'SubmachineGun_1', 'AssaultRifle_1', 'Shotgun_1', 'Revolver_1', 'SniperRifle_1'];
const LENGTH = [0.95, 1.35, 1.95, 2.1, 1.1, 2.3];
const REAR = [-0.45, -0.55, -0.85, -0.9, -0.45, -0.95];
const LOADERS = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/';

const script = src => new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = fail; document.head.append(s);
});

async function loadModels(T, guns, tips) {
  await script(LOADERS + 'OBJLoader.js');
  await script(LOADERS + 'MTLLoader.js');
  FILES.forEach(async (name, i) => {
    try {
      const materials = await new T.MTLLoader().loadAsync(name + '.mtl');
      materials.preload();
      const model = await new T.OBJLoader().setMaterials(materials).loadAsync(name + '.obj');
      const box = new T.Box3().setFromObject(model);
      const size = box.getSize(new T.Vector3()), centre = box.getCenter(new T.Vector3());
      const k = LENGTH[i] / size.x;
      model.scale.setScalar(k);
      model.position.set(REAR[i] - box.min.x * k, -centre.y * k, -centre.z * k);
      guns[i].clear(); guns[i].add(model);
      tips[i] = REAR[i] + LENGTH[i];
    } catch (e) { console.warn('Model not loaded:', name, e); }
  });
}

export function makeGun(canvas) {
  const T = window.THREE; if (!T) return null;
  try {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(340, 340, false);
    renderer.outputEncoding = T.sRGBEncoding; // the pack's colours are linear and look black without this
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.1, 20), rig = new T.Group();
    const steel = new T.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.65, roughness: 0.32 });
    const tips = LENGTH.map((len, i) => REAR[i] + len);
    // plain stand-in: body and grip
    const guns = tips.map((tip, i) => {
      const g = new T.Group();
      const part = (w, h, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.14), steel); m.position.set(x, y, 0); g.add(m); };
      part(LENGTH[i], 0.2, REAR[i] + LENGTH[i] / 2, 0.1); part(0.2, 0.42, -0.28, -0.18);
      g.visible = false; rig.add(g); return g;
    });
    const flash = new T.Mesh(new T.OctahedronGeometry(0.16), new T.MeshBasicMaterial({ color: 0xffc04d, transparent: true, opacity: 0.95, blending: T.AdditiveBlending }));
    rig.add(flash);
    const sun = new T.DirectionalLight(0xfff1dd, 1.6); sun.position.set(-2, 3, 2);
    const rim = new T.DirectionalLight(0x8fb4ff, 0.8); rim.position.set(2, 1, -2);
    scene.add(rig, sun, rim, new T.HemisphereLight(0xdde8ff, 0x33281c, 0.9));
    loadModels(T, guns, tips).catch(e => console.warn('Model loaders failed', e));
    return { draw(i, reloading, age) {
      const kick = Math.max(0, 1 - age / 140);
      guns.forEach((g, n) => (g.visible = n === i));
      flash.visible = age < 55; flash.position.set(tips[i], 0.15, 0);
      flash.rotation.x = Math.random() * 6; flash.scale.set(2, 0.8 + Math.random(), 0.8 + Math.random());
      rig.position.set(0.4, reloading ? -0.75 : -0.42, -3.2 + kick * 0.18);
      rig.rotation.set(reloading ? 0.5 : kick * 0.12, Math.PI / 2 + 0.3, reloading ? -0.3 : 0, 'YXZ');
      renderer.render(scene, cam);
    } };
  } catch { return null; }
}
