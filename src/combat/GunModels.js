// Procedural weapons: side profiles extruded and bevelled. x = forward, y = up.
export function makeGun(canvas) {
  const T = window.THREE; if (!T) return null;
  try {
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(340, 340, false);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.1, 20), rig = new T.Group();
    const mat = (color, metalness, roughness) => new T.MeshStandardMaterial({ color, metalness, roughness });
    const steel = mat(0x565b62, 0.65, 0.32), poly = mat(0x24262a, 0.15, 0.7), wood = mat(0x6b4226, 0.05, 0.6), skin = mat(0x2f3326, 0, 0.9);
    const shape = (g, pts, depth, m) => {
      const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
      const geo = new T.ExtrudeGeometry(s, { depth, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 });
      geo.translate(0, 0, -depth / 2); g.add(new T.Mesh(geo, m));
    };
    const box = (g, x0, x1, y0, y1, d, m) => shape(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], d, m);
    const tube = (g, x0, x1, y, r, m) => {
      const c = new T.Mesh(new T.CylinderGeometry(r, r, x1 - x0, 20), m);
      c.rotation.z = Math.PI / 2; c.position.set((x0 + x1) / 2, y, 0); g.add(c);
    };
    const grip = (g, x, m) => shape(g, [[x, 0], [x + 0.22, 0], [x + 0.08, -0.5], [x - 0.16, -0.46]], 0.14, m);
    const stock = (g, m) => shape(g, [[-0.45, 0.18], [-1.15, 0.12], [-1.18, -0.28], [-1.02, -0.3], [-0.45, -0.02]], 0.13, m);
    const build = [
      g => { box(g, -0.35, 0.6, 0.06, 0.26, 0.17, steel); box(g, -0.3, 0.55, -0.02, 0.06, 0.15, poly); grip(g, -0.25, poly); tube(g, 0.6, 0.66, 0.16, 0.05, steel); box(g, 0.5, 0.56, 0.26, 0.31, 0.04, poly); box(g, -0.32, -0.26, 0.26, 0.31, 0.12, poly); },
      g => { box(g, -0.45, 0.55, 0, 0.24, 0.17, steel); tube(g, 0.55, 0.95, 0.12, 0.06, poly); grip(g, -0.3, poly); box(g, 0.1, 0.27, -0.65, 0, 0.11, steel); box(g, -1, -0.45, 0.14, 0.19, 0.05, steel); box(g, -1.05, -0.98, -0.15, 0.2, 0.08, poly); box(g, -0.2, 0.2, 0.24, 0.33, 0.08, poly); },
      g => { box(g, -0.45, 0.35, 0, 0.23, 0.17, steel); box(g, 0.35, 0.95, 0.04, 0.22, 0.19, poly); tube(g, 0.95, 1.45, 0.13, 0.035, steel); tube(g, 1.4, 1.52, 0.13, 0.055, steel); grip(g, -0.38, poly); stock(g, poly); shape(g, [[0.02, 0], [0.22, 0], [0.36, -0.55], [0.14, -0.6]], 0.11, steel); tube(g, -0.2, 0.25, 0.36, 0.075, poly); box(g, -0.05, 0.08, 0.23, 0.32, 0.06, steel); },
      g => { box(g, -0.45, 0.25, -0.02, 0.22, 0.18, steel); tube(g, 0.25, 1.4, 0.15, 0.065, steel); tube(g, 0.25, 1.25, 0.02, 0.055, steel); tube(g, 0.5, 0.95, 0.02, 0.095, wood); grip(g, -0.4, wood); stock(g, wood); },
      g => { box(g, -0.3, 0.25, 0, 0.26, 0.12, steel); tube(g, -0.12, 0.2, 0.11, 0.14, steel); tube(g, 0.25, 1, 0.18, 0.06, steel); box(g, 0.25, 0.95, 0.06, 0.13, 0.07, steel); grip(g, -0.34, wood); box(g, -0.36, -0.28, 0.24, 0.34, 0.05, poly); },
      g => { box(g, -0.45, 0.45, 0, 0.21, 0.17, steel); box(g, 0.45, 0.9, 0.02, 0.14, 0.15, wood); tube(g, 0.45, 1.75, 0.14, 0.038, steel); grip(g, -0.38, wood); stock(g, wood); tube(g, -0.35, 0.5, 0.4, 0.075, poly); tube(g, 0.42, 0.6, 0.4, 0.11, poly); tube(g, -0.48, -0.3, 0.4, 0.1, poly); box(g, -0.15, -0.07, 0.2, 0.34, 0.05, steel); box(g, 0.2, 0.28, 0.2, 0.34, 0.05, steel); },
    ];
    const tips = [0.68, 0.98, 1.55, 1.42, 1.03, 1.77];
    const guns = build.map(b => { const g = new T.Group(); b(g); box(g, -0.42, -0.14, -0.4, -0.12, 0.24, skin); g.visible = false; rig.add(g); return g; });
    const flash = new T.Mesh(new T.OctahedronGeometry(0.16), new T.MeshBasicMaterial({ color: 0xffc04d, transparent: true, opacity: 0.95, blending: T.AdditiveBlending }));
    rig.add(flash);
    const sun = new T.DirectionalLight(0xfff1dd, 2.2); sun.position.set(-2, 3, 2);
    const rim = new T.DirectionalLight(0x8fb4ff, 1.2); rim.position.set(2, 1, -2);
    scene.add(rig, sun, rim, new T.HemisphereLight(0xdde8ff, 0x33281c, 0.9));
    return { draw(i, reloading, age) {
      const kick = Math.max(0, 1 - age / 140);
      guns.forEach((g, n) => (g.visible = n === i));
      flash.visible = age < 55; flash.position.set(tips[i], 0.15, 0);
      flash.rotation.x = Math.random() * 6; flash.scale.set(2, 0.8 + Math.random(), 0.8 + Math.random());
      rig.position.set(0.4, reloading ? -0.75 : -0.42, -3 + kick * 0.18);
      rig.rotation.set(reloading ? 0.5 : kick * 0.12, Math.PI / 2 + 0.3, 0, 'YXZ');
      if (reloading) rig.rotation.z = -0.3;
      renderer.render(scene, cam);
    } };
  } catch { return null; }
}
