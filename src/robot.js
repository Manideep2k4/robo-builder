// robot.js — the dynamic, swappable robot itself. Everything here gets torn
// down and rebuilt whenever the user changes parts (see build()). This is the
// only module that touches CANNON.RaycastVehicle directly.

import { PARTS } from './parts.js';
import { START_POS } from './course.js';

const SAFE_DISTANCE = 1.2;
const SENSOR_LOCAL_ORIGIN = new CANNON.Vec3(0, 0, -1.0);

export class Robot {
  constructor(scene, world, onWallCollision) {
    this.scene = scene;
    this.world = world;
    this.onWallCollision = onWallCollision;
    this.wheelMeshes = [];
    this.beamLines = [];
    this.lastDistance = 6;
    this.cmdThrottle = 0;
    this.cmdSteer = 0;
  }

  dispose() {
    if (this.vehicle) this.vehicle.removeFromWorld(this.world);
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

    this.chassisBody = new CANNON.Body({
      mass: chassisSpec.mass,
      shape: new CANNON.Box(new CANNON.Vec3(chassisSpec.w / 2, chassisSpec.h / 2, chassisSpec.l / 2)),
      position: START_POS.clone(),
    });
    this.world.addBody(this.chassisBody);
    // Lock rotation to yaw only (turning left/right) — the chassis can no longer
    // pitch (nose up/down) or roll (tip sideways), which eliminates flipping.
    // This is a deliberate simplification: real robots CAN tip over under hard
    // acceleration or on uneven ground, but since this simulator is about testing
    // sensor/code logic rather than vehicle dynamics, removing that failure mode
    // keeps testing predictable. Worth knowing if you ever need realistic tipping.
    this.chassisBody.angularFactor.set(0, 1, 0);
    // Angular damping resists unwanted spin buildup — without this, any tiny
    // left/right force asymmetry gets amplified into an uncontrolled yaw spin,
    // since locking rotation to yaw-only (above) removed the natural pitch/roll
    // "give" that would otherwise absorb some of that imbalance.
    this.chassisBody.angularDamping = 0.9;
    this.chassisBody.linearDamping = 0.05;
    this.chassisBody.addEventListener('collide', (e) => {
      if (e.body.isObstacle && this.onWallCollision) this.onWallCollision();
    });

    this.chassisMesh = new THREE.Mesh(
      new THREE.BoxGeometry(chassisSpec.w, chassisSpec.h, chassisSpec.l),
      new THREE.MeshStandardMaterial({ color: 0x58a6ff })
    );
    this.chassisMesh.castShadow = true;
    this.scene.add(this.chassisMesh);

    this.vehicle = new CANNON.RaycastVehicle({ chassisBody: this.chassisBody });
    const wheelOptions = {
      radius: 0.28, directionLocal: new CANNON.Vec3(0, -1, 0), suspensionStiffness: 20,
      suspensionRestLength: 0.3, frictionSlip: 3.5, dampingRelaxation: 1.8, dampingCompression: 3.4,
      maxSuspensionForce: 100000, rollInfluence: 0.01, axleLocal: new CANNON.Vec3(1, 0, 0),
      chassisConnectionPointLocal: new CANNON.Vec3(), maxSuspensionTravel: 0.12,
      customSlidingRotationalSpeed: -30, useCustomSlidingRotationalSpeed: true,
    };
    // Wheel count now genuinely changes how the robot is built and controlled:
    // - 4-wheel: car-style — front wheels steer, rear wheels drive (as before)
    // - 2-wheel: differential/tank drive — two wheels on a single center axle,
    //   no steering angle at all. Turning comes from spinning the wheels at
    //   different speeds, exactly like a real two-motor robot with a caster.
    //   This only works cleanly because we already lock pitch/roll above —
    //   a single axle with no front/rear wheel would otherwise tip forward.
    this.isDifferential = config.wheels === '2';
    const hw = chassisSpec.w / 2, hl = chassisSpec.l / 2, hh = chassisSpec.h / 2;
    const wheelPositions = this.isDifferential
      ? [[hw, -hh, 0], [-hw, -hh, 0]]
      : [[hw, -hh, -hl * 0.6], [-hw, -hh, -hl * 0.6], [hw, -hh, hl * 0.6], [-hw, -hh, hl * 0.6]];
    wheelPositions.forEach((pos) => { wheelOptions.chassisConnectionPointLocal.set(...pos); this.vehicle.addWheel(wheelOptions); });
    this.vehicle.addToWorld(this.world);

    this.wheelMeshes = wheelPositions.map(() => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x1c2733 }));
      mesh.rotation.z = Math.PI / 2;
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
    };
  }

  applyPhysics(maxSteer = 0.5) {
    // Safety override — a real robot often has a hardware cutoff beneath the
    // "smart" code so a buggy program can't drive it straight into a wall.
    const blockForward = this.cmdThrottle > 0 && this.lastDistance < SAFE_DISTANCE;
    const baseForce = blockForward ? 0 : this.cmdThrottle > 0 ? this.maxForce : this.cmdThrottle < 0 ? -this.maxForce : 0;

    if (this.isDifferential) {
      // Tank/differential drive: turning comes from applying more force to one
      // side than the other, not from a steering angle — wheel 0 is right,
      // wheel 1 is left (see build()).
      const turnAmount = this.cmdSteer * this.maxForce * 0.6;
      this.vehicle.applyEngineForce(baseForce - turnAmount, 0); // right wheel
      this.vehicle.applyEngineForce(baseForce + turnAmount, 1); // left wheel
    } else {
      this.vehicle.applyEngineForce(baseForce, 2);
      this.vehicle.applyEngineForce(baseForce, 3);
      const steerValue = this.cmdSteer > 0 ? maxSteer : this.cmdSteer < 0 ? -maxSteer : 0;
      this.vehicle.setSteeringValue(steerValue, 0);
      this.vehicle.setSteeringValue(steerValue, 1);
    }
  }

  syncMeshes() {
    this.chassisMesh.position.copy(this.chassisBody.position);
    this.chassisMesh.quaternion.copy(this.chassisBody.quaternion);
    for (let i = 0; i < this.vehicle.wheelInfos.length; i++) {
      this.vehicle.updateWheelTransform(i);
      const t = this.vehicle.wheelInfos[i].worldTransform;
      this.wheelMeshes[i].position.copy(t.position);
      this.wheelMeshes[i].quaternion.copy(t.quaternion);
    }
  }

  resetPosition() {
    this.chassisBody.position.copy(START_POS);
    this.chassisBody.velocity.set(0, 0, 0);
    this.chassisBody.angularVelocity.set(0, 0, 0);
    this.chassisBody.quaternion.set(0, 0, 0, 1);
  }
}