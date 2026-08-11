// task.js — the scorecard: turns "does it drive around" into "did it succeed,
// how long did it take, how many times did it hit something". Mirrors the
// "episode" concept from robotics/RL — a trial with a clear start and end.

import { GOAL_POS, GOAL_RADIUS } from './course.js';
import { registerCollision as registerCollisionState, updateTaskState } from './taskLogic.js';

const TIME_LIMIT = 180;
const COLLISION_DEBOUNCE = 0.5;

export class Task {
  constructor() {
    this.practiceMode = false;
    this.reset();
  }

  reset() {
    this.elapsed = 0;
    this.collisionCount = 0;
    this.status = 'running';
    this.lastCollisionAt = -999;
  }

  registerCollision() {
    const next = registerCollisionState(this, this.elapsed, COLLISION_DEBOUNCE);
    this.collisionCount = next.collisionCount;
    this.lastCollisionAt = next.lastCollisionAt;
  }

  update(delta, chassisPosition) {
    const next = updateTaskState(this, delta, chassisPosition, GOAL_POS, GOAL_RADIUS, TIME_LIMIT, this.practiceMode);
    this.elapsed = next.elapsed;
    this.collisionCount = next.collisionCount;
    this.status = next.status;
    this.lastCollisionAt = next.lastCollisionAt;
    return this.status;
  }
}