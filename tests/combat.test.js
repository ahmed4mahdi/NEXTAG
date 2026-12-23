import test from 'node:test';
import assert from 'node:assert';
import { WeaponManager } from '../src/combat/WeaponManager.js';
import { damageFor } from '../src/combat/HitDetection.js';
const gun = { damage: 15, mag: 2, delay: 100, reload: 500 };
test('fire rate, ammo, reload', () => {
  const m = new WeaponManager([gun]);
  assert.ok(m.fire(0)); assert.equal(m.fire(50), null); assert.ok(m.fire(100));
  assert.equal(m.fire(200), null); assert.equal(m.fire(600), null);
  assert.ok(m.fire(700)); assert.equal(m.current.ammo, 1);
});
test('hit and miss', () => {
  const t = { x: 0, y: 0, r: 10 };
  assert.equal(damageFor(gun, t, 5, 0), 15);
  assert.equal(damageFor(gun, t, 11, 0), 0);
  assert.equal(damageFor({ damage: 7, pellets: 6 }, t, 0, 0), 42);
});
