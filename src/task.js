// task.js — the scorecard: turns "does it drive around" into "did it succeed,
// how long did it take, how many times did it hit something". Mirrors the
// "episode" concept from robotics/RL — a trial with a clear start and end.

import { GOAL_POS, GOAL_RADIUS } from './course.js';

const TIME_LIMIT = 180; // seconds — fail condition (was 60; bumped up for more breathing room while testing)
const COLLISION_DEBOUNCE = 0.5; // seconds — avoid counting one contact 50x in a row

export class Task {
  constructor() {
    this.practiceMode = false; // when true, the timer never ends the episode — for testing/debugging logic
    this.reset();
  }

  reset() {
    this.elapsed = 0;
    this.collisionCount = 0;
    this.status = 'running'; // 'running' | 'success' | 'fail'
    this.lastCollisionAt = -999;
  }

  registerCollision() {
    if (this.status === 'running' && this.elapsed - this.lastCollisionAt > COLLISION_DEBOUNCE) {
      this.collisionCount++;
      this.lastCollisionAt = this.elapsed;
    }
  }

  update(delta, chassisPosition) {
    if (this.status !== 'running') return this.status;
    this.elapsed += delta;
    if (!this.practiceMode && this.elapsed >= TIME_LIMIT) this.status = 'fail';
    const dx = chassisPosition.x - GOAL_POS.x, dz = chassisPosition.z - GOAL_POS.z;
    if (Math.sqrt(dx * dx + dz * dz) < GOAL_RADIUS) this.status = 'success';
    return this.status;
  }
}