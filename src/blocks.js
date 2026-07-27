// blocks.js — everything about the Blockly coding layer: custom block definitions,
// the toolbox palette, and workspace initialization. `Blockly`, like `THREE` and
// `CANNON`, is loaded globally via a classic <script> tag in app.html (not an ES
// module itself), so we just reference the global here.

export function defineRobotBlocks() {
  Blockly.Blocks['robot_move'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('move')
        .appendField(new Blockly.FieldDropdown([['forward', 'FORWARD'], ['backward', 'BACKWARD'], ['stop', 'STOP']]), 'DIR');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(210);
      this.setTooltip("Sets the robot's throttle for this tick.");
    },
  };
  Blockly.JavaScript.forBlock['robot_move'] = function (block) {
    const dir = block.getFieldValue('DIR');
    if (dir === 'FORWARD') return 'robotAPI.moveForward();\n';
    if (dir === 'BACKWARD') return 'robotAPI.moveBackward();\n';
    return 'robotAPI.stopMove();\n';
  };

  Blockly.Blocks['robot_turn'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('turn')
        .appendField(new Blockly.FieldDropdown([['left', 'LEFT'], ['right', 'RIGHT'], ['straight', 'STRAIGHT']]), 'DIR');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(210);
      this.setTooltip("Sets the robot's steering for this tick.");
    },
  };
  Blockly.JavaScript.forBlock['robot_turn'] = function (block) {
    const dir = block.getFieldValue('DIR');
    if (dir === 'LEFT') return 'robotAPI.turnLeft();\n';
    if (dir === 'RIGHT') return 'robotAPI.turnRight();\n';
    return 'robotAPI.straighten();\n';
  };

  Blockly.Blocks['robot_sensor_distance'] = {
    init: function () {
      this.appendDummyInput().appendField('distance ahead (m)');
      this.setOutput(true, 'Number');
      this.setColour(65);
      this.setTooltip('Live reading from the front ultrasonic sensor.');
    },
  };
  Blockly.JavaScript.forBlock['robot_sensor_distance'] = function () {
    return ['robotAPI.getDistance()', Blockly.JavaScript.ORDER_ATOMIC];
  };
}

export const TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    { kind: 'category', name: 'Robot', colour: '210', contents: [
      { kind: 'block', type: 'robot_move' },
      { kind: 'block', type: 'robot_turn' },
      { kind: 'block', type: 'robot_sensor_distance' },
    ] },
    { kind: 'category', name: 'Logic', colour: '210', contents: [
      { kind: 'block', type: 'controls_if' },
      { kind: 'block', type: 'logic_compare' },
      { kind: 'block', type: 'logic_boolean' },
    ] },
    { kind: 'category', name: 'Math', colour: '230', contents: [{ kind: 'block', type: 'math_number' }] },
  ],
};

export const STARTER_PROGRAM = { blocks: { languageVersion: 0, blocks: [
  { type: 'controls_if', x: 30, y: 30, inputs: {
      IF0: { block: { type: 'logic_compare', fields: { OP: 'LT' }, inputs: {
        A: { block: { type: 'robot_sensor_distance' } }, B: { block: { type: 'math_number', fields: { NUM: 1.5 } } } } } },
      DO0: { block: { type: 'robot_turn', fields: { DIR: 'LEFT' }, next: { block: { type: 'robot_move', fields: { DIR: 'STOP' } } } } } },
    next: { block: { type: 'robot_move', fields: { DIR: 'FORWARD' }, next: { block: { type: 'robot_turn', fields: { DIR: 'STRAIGHT' } } } } } },
] } };

export function initBlockly(containerId) {
  defineRobotBlocks();
  const workspace = Blockly.inject(containerId, { toolbox: TOOLBOX, theme: Blockly.Themes.Dark, trashcan: true });
  Blockly.serialization.workspaces.load(STARTER_PROGRAM, workspace);
  return workspace;
}
