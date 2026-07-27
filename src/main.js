// main.js — the composition root. Every other module is independent and knows
// nothing about the DOM; this file is the only place that reads/writes HTML
// elements and ties the pieces together. If you rewrite the UI later, this is
// the only file that should need major changes.

import { PARTS } from './parts.js';
import { initBlockly } from './blocks.js';
import { createWorld } from './scene.js';
import { buildCourse } from './course.js';
import { Robot } from './robot.js';
import { Task } from './task.js';
import { loadAllProjects, saveProject, deleteProject, GALLERY } from './storage.js';
import { downloadBuildSheet } from './export-sheet.js';

const viewport = document.getElementById('viewport');
const { scene, camera, renderer, world } = createWorld(viewport);
buildCourse(scene, world);

const workspace = initBlockly('blocklyDiv');

const task = new Task();
const robot = new Robot(scene, world, () => task.registerCollision());

function readConfig() {
  return {
    chassis: document.getElementById('pChassis').value,
    motor: document.getElementById('pMotor').value,
    wheels: document.getElementById('pWheels').value,
    sensor: document.getElementById('pSensor').value,
  };
}

function updateSpecBox() {
  const config = robot.config;
  const wheelSpec = PARTS.wheels[config.wheels];
  const totalCost = robot.chassisSpec.cost + robot.motorSpec.cost + wheelSpec.cost + robot.sensorSpec.cost;
  const totalWeight = (robot.chassisSpec.mass + wheelSpec.mass).toFixed(1);
  document.getElementById('specBox').innerHTML =
    `Est. cost: <b>₹${totalCost}</b> &nbsp;·&nbsp; Weight: <b>${totalWeight}kg</b><br/>` +
    `Motor: ${robot.motorSpec.label} (${robot.motorSpec.volt}) &nbsp;·&nbsp; Sensor range: ${robot.sensorSpec.range || '—'}m`;
}

function updateScoreUI() {
  document.getElementById('timeVal').textContent = task.elapsed.toFixed(1);
  document.getElementById('collVal').textContent = task.collisionCount;
  const el = document.getElementById('statusVal');
  el.textContent = task.status === 'running' ? 'Running' : task.status === 'success' ? 'Reached goal!' : 'Failed (time up)';
  el.className = task.status === 'running' ? 'statusRunning' : task.status === 'success' ? 'statusSuccess' : 'statusFail';
}

function rebuildRobot(config) {
  robot.build(config);
  task.reset();
  updateSpecBox();
  updateScoreUI();
}

function applyDesign(config, blocksJson) {
  document.getElementById('pChassis').value = config.chassis;
  document.getElementById('pMotor').value = config.motor;
  document.getElementById('pWheels').value = config.wheels;
  document.getElementById('pSensor').value = config.sensor;
  rebuildRobot(config);
  workspace.clear();
  Blockly.serialization.workspaces.load(blocksJson, workspace);
}

document.getElementById('rebuildBtn').addEventListener('click', () => rebuildRobot(readConfig()));
document.getElementById('resetBtn').addEventListener('click', () => { robot.resetPosition(); task.reset(); updateScoreUI(); });

// ---- Run / Stop program ----
let programMode = false;
let compiledProgram = null;
document.getElementById('runBtn').addEventListener('click', () => {
  try {
    compiledProgram = new Function('robotAPI', Blockly.JavaScript.workspaceToCode(workspace));
    programMode = true;
    document.getElementById('modeText').textContent = 'Program';
  } catch (err) {
    alert('Block program has an error: ' + err.message);
  }
});
document.getElementById('stopBtn').addEventListener('click', () => {
  programMode = false;
  robot.cmdThrottle = 0; robot.cmdSteer = 0;
  document.getElementById('modeText').textContent = 'Keyboard';
});

// ---- Keyboard fallback ----
const keys = {};
window.addEventListener('keydown', (e) => (keys[e.key.toLowerCase()] = true));
window.addEventListener('keyup', (e) => (keys[e.key.toLowerCase()] = false));

function applyControls() {
  const robotAPI = robot.getRobotAPI();
  if (programMode && compiledProgram) {
    robot.cmdThrottle = 0; robot.cmdSteer = 0;
    try { compiledProgram(robotAPI); } catch (err) { /* keep sim alive on program errors */ }
  } else {
    const forward = keys['arrowup'] || keys['w'], backward = keys['arrowdown'] || keys['s'];
    const left = keys['arrowleft'] || keys['a'], right = keys['arrowright'] || keys['d'];
    robot.cmdThrottle = forward ? 1 : backward ? -1 : 0;
    robot.cmdSteer = left ? 1 : right ? -1 : 0;
  }
  robot.applyPhysics();
}

// ---- Save / Load / Delete ----
function refreshSavedList() {
  const projects = loadAllProjects();
  const select = document.getElementById('savedList');
  select.innerHTML = Object.keys(projects).length
    ? Object.keys(projects).map((n) => `<option value="${n}">${n}</option>`).join('')
    : '<option value="">(no saved projects yet)</option>';
}
document.getElementById('saveBtn').addEventListener('click', () => {
  const name = document.getElementById('projectNameInput').value.trim();
  if (!name) { alert('Give your project a name first.'); return; }
  saveProject(name, readConfig(), Blockly.serialization.workspaces.save(workspace));
  refreshSavedList();
});
document.getElementById('loadBtn').addEventListener('click', () => {
  const name = document.getElementById('savedList').value;
  const projects = loadAllProjects();
  if (projects[name]) applyDesign(projects[name].config, projects[name].blocksJson);
});
document.getElementById('deleteBtn').addEventListener('click', () => {
  deleteProject(document.getElementById('savedList').value);
  refreshSavedList();
});
refreshSavedList();

// ---- Example gallery ----
const galleryListEl = document.getElementById('galleryList');
GALLERY.forEach((item) => {
  const btn = document.createElement('button');
  btn.className = 'galleryBtn';
  btn.textContent = item.name;
  btn.addEventListener('click', () => applyDesign(item.config, item.blocksJson));
  galleryListEl.appendChild(btn);
});

// ---- Export ----
document.getElementById('exportBtn').addEventListener('click', () => downloadBuildSheet(readConfig(), workspace));

// ---- Main loop ----
rebuildRobot(readConfig());
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);

  const dist = robot.readSensor();
  document.getElementById('dist').textContent = robot.sensorSpec.rays === 0 ? 'no sensor' : dist.toFixed(2);

  task.update(delta, robot.chassisBody.position);
  if (task.status === 'running') {
    applyControls();
  } else {
    robot.vehicle.applyEngineForce(0, 2);
    robot.vehicle.applyEngineForce(0, 3);
  }
  updateScoreUI();

  world.step(1 / 60, delta, 5);
  robot.syncMeshes();

  const target = robot.chassisBody.position;
  camera.position.lerp(new THREE.Vector3(target.x, target.y + 6, target.z + 9), 0.05);
  camera.lookAt(target.x, target.y, target.z);

  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => Blockly.svgResize(workspace));
