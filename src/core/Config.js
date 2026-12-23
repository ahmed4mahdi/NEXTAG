const W = (name, damage, mag, delay, reload, color, spread = 0, pellets = 1) => ({ name, damage, mag, delay, reload, color, spread, pellets });
export const WEAPONS = [
  W('Pulse Pistol', 15, 12, 350, 1200, '#19d3ff'), W('Rapid SMG', 8, 32, 90, 1600, '#7dff9b', 14),
  W('Plasma Rifle', 20, 20, 280, 1800, '#c77dff'), W('Scatter Blaster', 7, 6, 800, 2000, '#ffb020', 70, 6),
  W('Heavy Cannon', 35, 5, 900, 2400, '#ff2d55'), W('Sniper Beam', 60, 3, 1500, 2600, '#ffffff'),
];
export const MARKER_ID = 7;
