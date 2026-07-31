// robot.js — the dynamic, swappable robot itself. Everything here gets torn
// down and rebuilt whenever the user changes parts (see build()).
//
// DESIGN NOTE: earlier versions used CANNON.RaycastVehicle (spring-suspended
// wheels), which proved very difficult to tune stably for a lightweight body —
// it kept bouncing/hopping no matter how the spring constants were adjusted.
// A direct physics test confirmed a PLAIN BOX resting on the floor is
// perfectly stable with no bounce at all. So movement here is driven directly
// on the chassis body (force for throttle, direct angular velocity for
// steering) — simple, predictable, and free of suspension-spring instability.
// Wheels are purely cosmetic: spinning cylinders with no physics of their own.
// This trades away realistic suspension dynamics (not the point of this
// simulator) for solid, WASD-predictable driving (which is the point).

import { PARTS } from './parts.js';
import { START_POS } from './course.js';

const SAFE_DISTANCE = 0.5;
const SENSOR_LOCAL_ORIGIN = new CANNON.Vec3(0, 0, -1.0);
const TURN_RATE = 2.4; // rad/s of yaw rotation at full steering input

export class Robot {
  constructor(scene, world, onWallCollision) {
    this.scene = scene;
    this.world = world;
    this.onWallCollision = onWallCollision;
    this.wheelMeshes = [];
    this.wheelLocalPositions = [];
    this.beamLines = [];
    this.lastDistance = 6;
    this.cmdThrottle = 0;
    this.cmdSteer = 0;
    this.wheelSpinAngle = 0;
  }

  dispose() {
    if (this.chassisBody) this.world.removeBody(this.chassisBody);
    if (this.chassisMesh) this.scene.remove(this.chassisMesh);
    this.wheelMeshes.forEach((m) => this.scene.remove(m));
    this.wheelMeshes = [];
    this.beamLines.forEach((b) => this.scene.remove(b));
    this.beamLines = [];
  }

  // config: { chassis: 'small'|'medium'|'large', motor: 'weak'|'standard'|'strong',
  //           wheels: '2'|'4', sensor: 'none'|'ultrasonic'|'wide' }
  build(config) {
    this.dispose();
    const chassisSpec = PARTS.chassis[config.chassis];
    const motorSpec = PARTS.motor[config.motor];
    const sensorSpec = PARTS.sensor[config.sensor];
    this.config = config;
    this.chassisSpec = chassisSpec;
    this.motorSpec = motorSpec;
    this.sensorSpec = sensorSpec;
    this.maxForce = motorSpec.force;
    this.isDifferential = config.wheels === '2';

    this.chassisBody = new CANNON.Body({
      mass: chassisSpec.mass,
      shape: new CANNON.Box(new CANNON.Vec3(chassisSpec.w / 2, chassisSpec.h / 2, chassisSpec.l / 2)),
      position: START_POS.clone(),
      linearDamping: 0.5, // gentle natural deceleration when no throttle input — avoids ice-skating
      angularDamping: 0.9,
    });
    // Lock rotation to yaw only (turning left/right) — the chassis can no
    // longer pitch (nose up/down) or roll (tip sideways), which eliminates
    // flipping entirely. Real robots CAN tip over; this simulator trades that
    // realism for predictable testing, since sensor/code logic is the point.
    this.chassisBody.angularFactor.set(0, 1, 0);
    this.world.addBody(this.chassisBody);
    this.chassisBody.addEventListener('collide', (e) => {
      if (e.body.isObstacle && this.onWallCollision) this.onWallCollision();
    });

    this.chassisMesh = new THREE.Mesh(
      new THREE.BoxGeometry(chassisSpec.w, chassisSpec.h, chassisSpec.l),
      new THREE.MeshStandardMaterial({ color: 0x58a6ff })
    );
    this.chassisMesh.castShadow = true;
    this.scene.add(this.chassisMesh);

    // Wheel count changes the visual layout (and, via isDifferential, the ratio
    // used for cosmetic spin) — but since wheels no longer carry physics, both
    // configurations share the same rock-stable movement underneath.
    const hw = chassisSpec.w / 2, hl = chassisSpec.l / 2, hh = chassisSpec.h / 2;
    this.wheelLocalPositions = this.isDifferential
      ? [[hw, -hh, 0], [-hw, -hh, 0]]
      : [[hw, -hh, -hl * 0.6], [-hw, -hh, -hl * 0.6], [hw, -hh, hl * 0.6], [-hw, -hh, hl * 0.6]];
    this.wheelMeshes = this.wheelLocalPositions.map(() => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x1c2733 }));
      mesh.castShadow = true;
      this.scene.add(mesh);
      return mesh;
    });

    for (let i = 0; i < sensorSpec.rays; i++) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: 0x44ff88 })
      );
      this.scene.add(line);
      this.beamLines.push(line);
    }
  }

  readSensor() {
    const rays = this.sensorSpec.rays;
    if (rays === 0) { this.lastDistance = 999; return this.lastDistance; }
    const origin = this.chassisBody.pointToWorldFrame(SENSOR_LOCAL_ORIGIN);
    const spreadRad = (this.sensorSpec.spreadDeg * Math.PI) / 180;
    let minDist = this.sensorSpec.range;
    for (let i = 0; i < rays; i++) {
      const t = rays === 1 ? 0 : (i / (rays - 1)) * 2 - 1;
      const angle = t * (spreadRad / 2);
      const localDir = new CANNON.Vec3(Math.sin(angle), 0, -Math.cos(angle));
      const forwardWorld = this.chassisBody.vectorToWorldFrame(localDir);
      const target = origin.vadd(forwardWorld.scale(this.sensorSpec.range));
      const result = new CANNON.RaycastResult();
      this.world.raycastClosest(origin, target, { skipBackfaces: true }, result);
      let dist = this.sensorSpec.range, hitPoint = target;
      if (result.hasHit && result.body !== this.chassisBody) { dist = origin.distanceTo(result.hitPointWorld); hitPoint = result.hitPointWorld; }
      minDist = Math.min(minDist, dist);
      const geom = this.beamLines[i].geometry;
      geom.setFromPoints([new THREE.Vector3(origin.x, origin.y, origin.z), new THREE.Vector3(hitPoint.x, hitPoint.y, hitPoint.z)]);
      geom.attributes.position.needsUpdate = true;
      this.beamLines[i].material.color.set(dist < SAFE_DISTANCE ? 0xff2222 : 0x44ff88);
    }
    this.lastDistance = minDist;
    return minDist;
  }

  // The robotAPI exposed to Blockly-generated code. Generated code never touches
  // physics directly — only these functions. Same boundary a real robot has
  // between "your code" and its motor driver.
  getRobotAPI() {
    return {
      moveForward: () => { this.cmdThrottle = 1; },
      moveBackward: () => { this.cmdThrottle = -1; },
      stopMove: () => { this.cmdThrottle = 0; },
      turnLeft: () => { this.cmdSteer = 1; },
      turnRight: () => { this.cmdSteer = -1; },
      straighten: () => { this.cmdSteer = 0; },
      getDistance: () => this.lastDistance,
      getDelta: () => this.currentDelta || 0,
    };
  }

  applyPhysics() {
    // Safety override — a real robot often has a hardware cutoff beneath the
    // "smart" code so a buggy program can't drive it straight into a wall.
    const blockForward = this.cmdThrottle > 0 && this.lastDistance < SAFE_DISTANCE;
    const forceMag = blockForward ? 0 : this.cmdThrottle * this.maxForce;

    // Push directly along the chassis's current facing direction (matches the
    // sensor's forward convention) — no wheel/suspension physics involved.
    const forward = this.chassisBody.vectorToWorldFrame(new CANNON.Vec3(0, 0, -1));
    forward.y = 0; // keep the push horizontal regardless of any tiny tilt
    this.chassisBody.applyForce(forward.scale(forceMag), this.chassisBody.position);

    // Steering: directly set yaw rotation speed. Predictable and immune to the
    // torque/traction coupling that made wheel-based steering unstable —
    // works the same for 4-wheel and differential (2-wheel) layouts.
    this.chassisBody.angularVelocity.y = this.cmdSteer * TURN_RATE;
  }

  syncMeshes(delta) {
    this.chassisMesh.position.copy(this.chassisBody.position);
    this.chassisMesh.quaternion.copy(this.chassisBody.quaternion);

    // Cosmetic wheel spin, proportional to current speed — purely visual,
    // no physics feeds back from this.
    const speed = this.chassisBody.velocity.length();
    const dir = this.cmdThrottle < 0 ? -1 : 1;
    this.wheelSpinAngle += speed * delta * 3 * dir;

    this.wheelLocalPositions.forEach((pos, i) => {
      const worldPos = this.chassisBody.pointToWorldFrame(new CANNON.Vec3(...pos));
      const mesh = this.wheelMeshes[i];
      mesh.position.set(worldPos.x, worldPos.y, worldPos.z);
      mesh.quaternion.copy(this.chassisMesh.quaternion);
      mesh.rotateZ(Math.PI / 2);
      mesh.rotateX(this.wheelSpinAngle);
    });
  }

  resetPosition() {
    this.chassisBody.position.copy(START_POS);
    this.chassisBody.velocity.set(0, 0, 0);
    this.chassisBody.angularVelocity.set(0, 0, 0);
    this.chassisBody.quaternion.set(0, 0, 0, 1);
  }
}