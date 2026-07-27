// course.js — the maze walls and goal marker. Separated from scene.js because
// this is "level content", not "engine setup" — swapping in a second maze later
// means adding a new function here, not touching the rendering pipeline.

export const START_POS = new CANNON.Vec3(0, 1, 8);
export const GOAL_POS = new THREE.Vector3(0, 0, -10);
export const GOAL_RADIUS = 1.0;

const MAZE_WALLS = [
  { pos: [-2.5, 0.5, 4], size: [0.4, 1, 6] },
  { pos: [2.5, 0.5, 0], size: [0.4, 1, 8] },
  { pos: [-1, 0.5, -1], size: [4, 1, 0.4] },
  { pos: [-4, 0.5, -4], size: [0.4, 1, 8] },
  { pos: [1.5, 0.5, -6], size: [4, 1, 0.4] },
];

export function buildCourse(scene, world) {
  MAZE_WALLS.forEach(({ pos, size }) => {
    const [sx, sy, sz] = size;
    const body = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(sx / 2, sy / 2, sz / 2)), position: new CANNON.Vec3(...pos) });
    body.isObstacle = true;
    world.addBody(body);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshStandardMaterial({ color: 0xc9622b }));
    mesh.position.set(...pos);
    mesh.castShadow = true;
    scene.add(mesh);
  });

  const goalMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(GOAL_RADIUS, GOAL_RADIUS, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: 0x2ea043, transparent: true, opacity: 0.5 })
  );
  goalMesh.position.copy(GOAL_POS);
  scene.add(goalMesh);

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0xeeeeee }));
  flagPole.position.set(GOAL_POS.x, 0.7, GOAL_POS.z);
  scene.add(flagPole);

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshStandardMaterial({ color: 0x2ea043, side: THREE.DoubleSide }));
  flag.position.set(GOAL_POS.x + 0.25, 1.3, GOAL_POS.z);
  scene.add(flag);
}
