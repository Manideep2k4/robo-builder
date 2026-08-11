export function resolveDriveCommand({ cmdThrottle, cmdSteer, sensorDistance, safeDistance, maxForce }) {
  const obstacleAhead = cmdThrottle > 0 && sensorDistance < safeDistance;
  const effectiveThrottle = obstacleAhead ? 0 : cmdThrottle;
  const effectiveSteer = obstacleAhead && cmdSteer === 0 ? 1 : cmdSteer;
  return {
    obstacleAhead,
    effectiveThrottle,
    effectiveSteer,
    forceMag: effectiveThrottle * maxForce,
  };
}
