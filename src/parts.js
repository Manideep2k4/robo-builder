// parts.js — the component catalog. Pure data, no DOM/Three/Cannon dependencies,
// so it's easy to test, extend, or eventually load from a real API/database.

export const PARTS = {
  chassis: {
    small: { w: 0.7, h: 0.25, l: 1.1, mass: 3, cost: 800, label: 'Small' },
    medium: { w: 1.0, h: 0.30, l: 1.6, mass: 5, cost: 1400, label: 'Medium' },
    large: { w: 1.3, h: 0.35, l: 2.0, mass: 8, cost: 2200, label: 'Large' },
  },
  motor: {
    weak: { force: 220, cost: 150, volt: '6V', label: 'Weak' },
    standard: { force: 400, cost: 350, volt: '12V', label: 'Standard' },
    strong: { force: 650, cost: 700, volt: '24V', label: 'Strong' },
  },
  wheels: {
    2: { cost: 200, mass: 0.4, label: '2-wheel' },
    4: { cost: 400, mass: 0.8, label: '4-wheel' },
  },
  sensor: {
    none: { range: 0, cost: 0, rays: 0, spreadDeg: 0, label: 'None' },
    ultrasonic: { range: 6, cost: 80, rays: 1, spreadDeg: 0, label: 'Ultrasonic (narrow)' },
    wide: { range: 5, cost: 220, rays: 3, spreadDeg: 30, label: 'Wide-cone' },
  },
};

// Real purchasable equivalents, used only by the export/build-sheet feature.
export const REAL_PARTS = {
  controller: { name: 'Arduino Uno R3 (or clone)', cost: 550 },
  driver: { name: 'L298N Motor Driver Module', cost: 120 },
  battery: { name: 'battery pack (7-12V, e.g. 2x18650 holder)', cost: 250 },
  misc: { name: 'Breadboard/jumper wires + chassis screws', cost: 200 },
  chassis: {
    small: { name: '2WD Mini Robot Chassis Kit', cost: 650 },
    medium: { name: '4WD Robot Chassis Kit', cost: 1100 },
    large: { name: '4WD Heavy-Duty Chassis Kit', cost: 1800 },
  },
  motor: {
    weak: { name: 'TT DC Gear Motor, 100 RPM (x4, 6V)', cost: 4 * 60 },
    standard: { name: 'TT DC Gear Motor, 200 RPM (x4, 12V)', cost: 4 * 90 },
    strong: { name: '12V High-Torque Geared DC Motor (x4)', cost: 4 * 220 },
  },
  sensor: {
    none: null,
    ultrasonic: { name: 'HC-SR04 Ultrasonic Sensor (x1)', cost: 80 },
    wide: { name: 'HC-SR04 Ultrasonic Sensor (x3, fanned mount)', cost: 3 * 80 },
  },
};
