const W = (name, damage, mag, delay, reload, color, spread = 0, pellets = 1) => ({ name, damage, mag, delay, reload, color, spread, pellets });
export const WEAPONS = [
  W('9mm Pistol', 15, 12, 300, 1200, '#ffd27a'), W('SMG', 8, 32, 90, 1600, '#ffd27a', 14),
  W('Assault Rifle', 20, 30, 130, 1800, '#ffd27a', 6), W('Shotgun', 7, 6, 800, 2000, '#ffb020', 70, 6),
  W('Magnum Revolver', 35, 6, 700, 2400, '#ffb020'), W('Sniper Rifle', 60, 5, 1500, 2600, '#fff2cc'),
];
export const MARKER_ID = 7;
