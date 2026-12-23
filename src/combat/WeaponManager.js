export class WeaponManager {
  constructor(weapons) { this.list = weapons.map(w => ({ ...w, ammo: w.mag, next: 0, reloadEnd: 0 })); this.i = 0; }
  get current() { return this.list[this.i]; }
  update(now) { for (const w of this.list) if (w.reloadEnd && now >= w.reloadEnd) { w.ammo = w.mag; w.reloadEnd = 0; } }
  fire(now) {
    this.update(now);
    const w = this.current;
    if (w.reloadEnd || now < w.next) return null;
    if (!w.ammo) { this.reload(now); return null; }
    w.ammo--; w.next = now + w.delay;
    return w;
  }
  reload(now) { const w = this.current; if (!w.reloadEnd && w.ammo < w.mag) w.reloadEnd = now + w.reload; }
  next() { this.current.reloadEnd = 0; this.i = (this.i + 1) % this.list.length; }
}
