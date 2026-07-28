// scene.js — the base 3D world + physics world. Knows nothing about robots,
// sensors, or tasks — just sets up the render/physics pipeline and the ground.

export function createWorld(viewportEl) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a2230);
  scene.fog = new THREE.Fog(0x1a2230, 15, 40);

  const camera = new THREE.PerspectiveCamera(60, viewportEl.clientWidth / viewportEl.clientHeight, 0.1, 100);
  camera.position.set(0, 6, 9);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(viewportEl.clientWidth, viewportEl.clientHeight);
  renderer.shadowMap.enabled = true;
  viewportEl.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x8899aa, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(8, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.solver.iterations = 25;

  const groundMaterial = new CANNON.Material('ground');
  const wheelMaterial = new CANNON.Material('wheel');
  world.addContactMaterial(new CANNON.ContactMaterial(groundMaterial, wheelMaterial, { friction: 0.8, restitution: 0.0 }));

  const floorBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Box(new CANNON.Vec3(15, 0.1, 15)),
    material: groundMaterial,
    position: new CANNON.Vec3(0, -0.1, 0),
  });
  world.addBody(floorBody);

  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x2a3441 }));
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);
  scene.add(new THREE.GridHelper(30, 30, 0x445566, 0x2c3644));

  function handleResize() {
    camera.aspect = viewportEl.clientWidth / viewportEl.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(viewportEl.clientWidth, viewportEl.clientHeight);
  }
  window.addEventListener('resize', handleResize);

  return { scene, camera, renderer, world, groundMaterial, wheelMaterial };
}