'use strict';

module.exports = function ({ test, assert, LogicLab }) {
  const { validateCircuit } = LogicLab.core.graph;
  const { generateTruthTable } = LogicLab.core.truthTable;

  test('All built-in presets pass structural validation', () => {
    const presets = LogicLab.presets.getAll();
    assert.ok(presets.length >= 8);
    for (const preset of presets) {
      const circuit = preset.build();
      const validation = validateCircuit(circuit);
      assert.strictEqual(validation.valid, true, `Preset "${preset.name}" failed: ${validation.errors.join(', ')}`);
    }
  });

  test('2:1 Multiplexer selects I0 when S=0 and I1 when S=1', () => {
    const mux = LogicLab.presets.getAll().find((p) => p.id === 'mux-2to1').build();
    const tt = generateTruthTable(mux);
    assert.strictEqual(tt.ok, true);
    const labels = tt.inputs.map((n) => n.label);
    for (const row of tt.rows) {
      const env = Object.fromEntries(labels.map((l, i) => [l, row.inputs[i]]));
      const expected = env.S === 0 ? env.I0 : env.I1;
      assert.strictEqual(row.outputs[0], expected);
    }
  });

  test('Majority Voter outputs 1 iff at least two inputs are HIGH', () => {
    const mv = LogicLab.presets.getAll().find((p) => p.id === 'majority-voter').build();
    const tt = generateTruthTable(mv);
    assert.strictEqual(tt.ok, true);
    for (const row of tt.rows) {
      const ones = row.inputs.reduce((a, b) => a + b, 0);
      assert.strictEqual(row.outputs[0], ones >= 2 ? 1 : 0);
    }
  });

  test('All Gates Showcase matches expected gate outputs', () => {
    const showcase = LogicLab.presets.getAll().find((p) => p.id === 'all-gates').build();
    const tt = generateTruthTable(showcase);
    assert.strictEqual(tt.ok, true);
    assert.strictEqual(tt.rows.length, 4);
    const outLabels = tt.outputs.map((n) => n.label);
    for (const row of tt.rows) {
      const [a, b] = row.inputs;
      const out = Object.fromEntries(outLabels.map((l, i) => [l, row.outputs[i]]));
      assert.strictEqual(out.AND, a & b);
      assert.strictEqual(out.OR, a | b);
      assert.strictEqual(out.NAND, (a & b) ? 0 : 1);
      assert.strictEqual(out.NOR, (a | b) ? 0 : 1);
      assert.strictEqual(out.XOR, a ^ b);
      assert.strictEqual(out["A'"], a ? 0 : 1);
    }
  });
};
