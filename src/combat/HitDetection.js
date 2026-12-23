// Screen-space test against the crosshair. Solo prototype only: multiplayer hits belong on the server.
export function damageFor(w, target, cx, cy, rand = Math.random) {
  let total = 0;
  for (let p = 0; p < (w.pellets || 1); p++) {
    const a = rand() * Math.PI * 2, d = rand() * (w.spread || 0);
    if (Math.hypot(cx + Math.cos(a) * d - target.x, cy + Math.sin(a) * d - target.y) <= target.r) total += w.damage;
  }
  return total;
}
