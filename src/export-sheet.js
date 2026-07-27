// export-sheet.js — turns a design (parts config + Blockly program) into a
// downloadable build sheet: a real parts list with costs, and an Arduino C++
// skeleton translated from the same logic you coded in blocks.

import { PARTS, REAL_PARTS } from './parts.js';

// Our block set only ever produces robotAPI.<fn>() calls plus plain if/else and
// comparisons — both already C-like syntax — so translation is mostly renaming
// the API calls to functions defined in the generated sketch below.
function jsToArduinoSkeleton(jsCode) {
  return jsCode
    .replace(/robotAPI\.moveForward\(\);/g, 'moveForward();')
    .replace(/robotAPI\.moveBackward\(\);/g, 'moveBackward();')
    .replace(/robotAPI\.stopMove\(\);/g, 'stopRobot();')
    .replace(/robotAPI\.turnLeft\(\);/g, 'turnLeft();')
    .replace(/robotAPI\.turnRight\(\);/g, 'turnRight();')
    .replace(/robotAPI\.straighten\(\);/g, 'goStraight();')
    .replace(/robotAPI\.getDistance\(\)/g, 'readDistanceCM() / 100.0');
}

export function buildBuildSheet(config, workspace) {
  const chassisPart = REAL_PARTS.chassis[config.chassis];
  const motorPart = REAL_PARTS.motor[config.motor];
  const sensorPart = REAL_PARTS.sensor[config.sensor];
  const parts = [REAL_PARTS.controller, REAL_PARTS.driver, REAL_PARTS.battery, REAL_PARTS.misc, chassisPart, motorPart, sensorPart].filter(Boolean);
  const totalCost = parts.reduce((sum, p) => sum + p.cost, 0);
  const partsTable = parts.map((p) => `| ${p.name} | ₹${p.cost} |`).join('\n');

  const loopBody = jsToArduinoSkeleton(Blockly.JavaScript.workspaceToCode(workspace));
  const arduinoCode = `// Auto-generated SKELETON from the simulator's Blockly program.
// This is a correct starting point, not finished code — you still need to:
//  - Confirm these pin numbers match your actual wiring
//  - Tune motor PWM speeds (analogWrite values) to your actual motor

#define ENA 5
#define IN1 6
#define IN2 7   // left motor (L298N)
#define ENB 9
#define IN3 8
#define IN4 10  // right motor (L298N)
#define TRIG_PIN 2
#define ECHO_PIN 3

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(TRIG_PIN, OUTPUT); pinMode(ECHO_PIN, INPUT);
  Serial.begin(9600);
}

void loop() {
${loopBody.split('\n').map((l) => l ? '  ' + l : l).join('\n')}
}

// ---- motor helper functions (map to your driver's actual pins) ----
void moveForward() { digitalWrite(IN1,HIGH); digitalWrite(IN2,LOW); digitalWrite(IN3,HIGH); digitalWrite(IN4,LOW); analogWrite(ENA,200); analogWrite(ENB,200); }
void moveBackward(){ digitalWrite(IN1,LOW);  digitalWrite(IN2,HIGH);digitalWrite(IN3,LOW);  digitalWrite(IN4,HIGH);analogWrite(ENA,200); analogWrite(ENB,200); }
void stopRobot()   { analogWrite(ENA,0); analogWrite(ENB,0); }
void turnLeft()    { analogWrite(ENA,120); analogWrite(ENB,200); }
void turnRight()   { analogWrite(ENA,200); analogWrite(ENB,120); }
void goStraight()  { analogWrite(ENA,200); analogWrite(ENB,200); }

// ---- ultrasonic sensor: real HC-SR04 timing (sim used an instant raycast — a
// real sensor takes a few ms per reading, so calling this too often will slow your loop) ----
float readDistanceCM() {
  digitalWrite(TRIG_PIN, LOW); delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH);
  return duration * 0.0343 / 2.0;
}
`;

  return `# Robot Build Sheet
Generated from your simulator design. Skeleton — verify before building.

## Parts list (est. ₹${totalCost} total)
| Part | Est. cost |
|---|---|
${partsTable}
| **Total** | **₹${totalCost}** |

## Wiring notes
- Motors → L298N driver → Arduino digital pins (see code comments for exact pins)
- HC-SR04 sensor: TRIG → pin 2, ECHO → pin 3 (adjust if wiring differently)
- Power the L298N motor supply separately from Arduino's 5V — do not run motors off the Arduino's onboard regulator

## Arduino sketch (skeleton)
\`\`\`cpp
${arduinoCode}
\`\`\`
`;
}

export function downloadBuildSheet(config, workspace) {
  const sheet = buildBuildSheet(config, workspace);
  const blob = new Blob([sheet], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'robot-build-sheet.md';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
