import test from 'node:test';
import assert from 'node:assert/strict';
import { registerCollision, updateTaskState } from '../src/taskLogic.js';

test('collision registration increments only after debounce window', () => {
  const state = { elapsed: 0, collisionCount: 0, status: 'running', lastCollisionAt: -999 };
  const afterFirst = registerCollision(state, 0.1, 0.5);
  assert.equal(afterFirst.collisionCount, 1);

  const afterSecond = registerCollision(afterFirst, 0.2, 0.5);
  assert.equal(afterSecond.collisionCount, 1);
});

test('task reaches success when the robot is inside the goal radius', () => {
  const state = { elapsed: 1.2, collisionCount: 0, status: 'running', lastCollisionAt: -999 };
  const next = updateTaskState(state, 0.1, { x: 0.2, z: -9.8 }, { x: 0, z: -10 }, 1, 180, false);
  assert.equal(next.status, 'success');
});
