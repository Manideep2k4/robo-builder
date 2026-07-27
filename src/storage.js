// storage.js — save/load designs via the browser's localStorage (no backend yet —
// see the project's README for why a server gets added later, not now), and the
// pre-built example gallery, which is just data in the same shape as a save.

const STORAGE_KEY = 'robotsim_projects';

export function loadAllProjects() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch (e) { return {}; }
}

export function saveProject(name, config, blocksJson) {
  const projects = loadAllProjects();
  projects[name] = { config, blocksJson };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function deleteProject(name) {
  const projects = loadAllProjects();
  delete projects[name];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export const GALLERY = [
  {
    name: 'Cautious Explorer — stops early, plays safe',
    config: { chassis: 'medium', motor: 'standard', wheels: '4', sensor: 'ultrasonic' },
    blocksJson: { blocks: { languageVersion: 0, blocks: [
      { type: 'controls_if', x: 30, y: 30, inputs: {
          IF0: { block: { type: 'logic_compare', fields: { OP: 'LT' }, inputs: {
            A: { block: { type: 'robot_sensor_distance' } }, B: { block: { type: 'math_number', fields: { NUM: 2 } } } } } },
          DO0: { block: { type: 'robot_turn', fields: { DIR: 'LEFT' }, next: { block: { type: 'robot_move', fields: { DIR: 'STOP' } } } } } },
        next: { block: { type: 'robot_move', fields: { DIR: 'FORWARD' }, next: { block: { type: 'robot_turn', fields: { DIR: 'STRAIGHT' } } } } } },
    ] } },
  },
  {
    name: 'Speed Runner — big motor, no sensor, full send',
    config: { chassis: 'large', motor: 'strong', wheels: '4', sensor: 'none' },
    blocksJson: { blocks: { languageVersion: 0, blocks: [
      { type: 'robot_move', x: 30, y: 30, fields: { DIR: 'FORWARD' }, next: { block: { type: 'robot_turn', fields: { DIR: 'STRAIGHT' } } } },
    ] } },
  },
  {
    name: 'Wide Scanner — light build, sees obstacles early',
    config: { chassis: 'small', motor: 'weak', wheels: '2', sensor: 'wide' },
    blocksJson: { blocks: { languageVersion: 0, blocks: [
      { type: 'controls_if', x: 30, y: 30, inputs: {
          IF0: { block: { type: 'logic_compare', fields: { OP: 'LT' }, inputs: {
            A: { block: { type: 'robot_sensor_distance' } }, B: { block: { type: 'math_number', fields: { NUM: 2.5 } } } } } },
          DO0: { block: { type: 'robot_turn', fields: { DIR: 'RIGHT' }, next: { block: { type: 'robot_move', fields: { DIR: 'STOP' } } } } } },
        next: { block: { type: 'robot_move', fields: { DIR: 'FORWARD' }, next: { block: { type: 'robot_turn', fields: { DIR: 'STRAIGHT' } } } } } },
    ] } },
  },
];
