export function registerCollision(state, elapsed, debounceWindow) {
  const next = { ...state };
  if (next.status === 'running' && elapsed - next.lastCollisionAt > debounceWindow) {
    next.collisionCount += 1;
    next.lastCollisionAt = elapsed;
  }
  return next;
}

export function updateTaskState(state, delta, chassisPosition, goalPosition, goalRadius, timeLimit, practiceMode) {
  const next = { ...state };
  if (next.status !== 'running') return next;
  next.elapsed += delta;
  if (!practiceMode && next.elapsed >= timeLimit) next.status = 'fail';
  const dx = chassisPosition.x - goalPosition.x;
  const dz = chassisPosition.z - goalPosition.z;
  if (Math.sqrt(dx * dx + dz * dz) < goalRadius) next.status = 'success';
  return next;
}
