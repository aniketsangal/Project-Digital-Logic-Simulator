'use strict';

module.exports = function ({ test, assert, LogicLab }) {
  const { evaluateGate, buildGateMiniTruthTable } = LogicLab.core.gates;

  test('AND gate truth table', () => {
    assert.strictEqual(evaluateGate('AND', [0, 0]), 0);
    assert.strictEqual(evaluateGate('AND', [0, 1]), 0);
    assert.strictEqual(evaluateGate('AND', [1, 0]), 0);
    assert.strictEqual(evaluateGate('AND', [1, 1]), 1);
  });

  test('OR gate truth table', () => {
    assert.strictEqual(evaluateGate('OR', [0, 0]), 0);
    assert.strictEqual(evaluateGate('OR', [0, 1]), 1);
    assert.strictEqual(evaluateGate('OR', [1, 0]), 1);
    assert.strictEqual(evaluateGate('OR', [1, 1]), 1);
  });

  test('NOT and BUF gates', () => {
    assert.strictEqual(evaluateGate('NOT', [0]), 1);
    assert.strictEqual(evaluateGate('NOT', [1]), 0);
    assert.strictEqual(evaluateGate('NOT', [null]), null);
    assert.strictEqual(evaluateGate('BUF', [1]), 1);
    assert.strictEqual(evaluateGate('BUF', [0]), 0);
  });

  test('NAND, NOR, XOR, XNOR gates', () => {
    assert.strictEqual(evaluateGate('NAND', [1, 1]), 0);
    assert.strictEqual(evaluateGate('NAND', [1, 0]), 1);
    assert.strictEqual(evaluateGate('NOR', [0, 0]), 1);
    assert.strictEqual(evaluateGate('NOR', [0, 1]), 0);
    assert.strictEqual(evaluateGate('XOR', [0, 1]), 1);
    assert.strictEqual(evaluateGate('XOR', [1, 1]), 0);
    assert.strictEqual(evaluateGate('XOR', [1, 1, 1]), 1);
    assert.strictEqual(evaluateGate('XNOR', [1, 1]), 1);
    assert.strictEqual(evaluateGate('XNOR', [1, 0]), 0);
  });

  test('AND/OR dominant value with floating input', () => {
    assert.strictEqual(evaluateGate('AND', [0, null]), 0);
    assert.strictEqual(evaluateGate('AND', [1, null]), null);
    assert.strictEqual(evaluateGate('OR', [1, null]), 1);
    assert.strictEqual(evaluateGate('OR', [0, null]), null);
  });

  test('Mini truth table generator', () => {
    const tt = buildGateMiniTruthTable('XOR', 2);
    assert.strictEqual(tt.rows.length, 4);
    assert.deepStrictEqual(tt.rows.map((r) => r.output), [0, 1, 1, 0]);
  });
};
