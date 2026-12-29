'use strict';

module.exports = function ({ test, assert, LogicLab }) {
  const { generateTruthTable, toCSV, toMarkdown } = LogicLab.core.truthTable;
  const { simulate } = LogicLab.core.simulator;

  function findPreset(id) {
    return LogicLab.presets.getAll().find((p) => p.id === id).build();
  }

  test('Half-Adder truth table matches binary addition', () => {
    const ha = findPreset('half-adder');
    const tt = generateTruthTable(ha);
    assert.strictEqual(tt.ok, true);
    assert.strictEqual(tt.rows.length, 4);
    // Ordered outputs: S (y=136), C (y=256)
    const expected = [
      [0, 0],
      [1, 0],
      [1, 0],
      [0, 1]
    ];
    assert.deepStrictEqual(tt.rows.map((r) => r.outputs), expected);
  });

  test('Full-Adder truth table matches A + B + Cin', () => {
    const fa = findPreset('full-adder');
    const tt = generateTruthTable(fa);
    assert.strictEqual(tt.ok, true);
    assert.strictEqual(tt.rows.length, 8);
    for (const row of tt.rows) {
      const [a, b, cin] = row.inputs;
      const [s, cout] = row.outputs;
      assert.strictEqual(a + b + cin, s + cout * 2);
    }
  });

  test('2-Bit Ripple Carry Adder computes all 16 sums accurately', () => {
    const rca = findPreset('ripple-2bit');
    const tt = generateTruthTable(rca);
    assert.strictEqual(tt.ok, true);
    assert.strictEqual(tt.rows.length, 16);
    const inLabels = tt.inputs.map((n) => n.label);
    const outLabels = tt.outputs.map((n) => n.label);
    for (const row of tt.rows) {
      const mapIn = Object.fromEntries(inLabels.map((l, i) => [l, row.inputs[i]]));
      const mapOut = Object.fromEntries(outLabels.map((l, i) => [l, row.outputs[i]]));
      const valA = mapIn.A1 * 2 + mapIn.A0;
      const valB = mapIn.B1 * 2 + mapIn.B0;
      const sum = mapOut.C2 * 4 + mapOut.S1 * 2 + mapOut.S0;
      assert.strictEqual(sum, valA + valB);
    }
  });

  test("De Morgan's Law preset LHS equals RHS for all inputs", () => {
    const dm = findPreset('demorgan');
    const tt = generateTruthTable(dm);
    assert.strictEqual(tt.ok, true);
    for (const row of tt.rows) {
      assert.strictEqual(row.outputs[0], row.outputs[1]);
    }
  });

  test('Truth table CSV and Markdown exporters produce valid text', () => {
    const ha = findPreset('half-adder');
    const tt = generateTruthTable(ha);
    assert.ok(toCSV(tt).includes('"A","B","S","C"'));
    assert.ok(toMarkdown(tt).includes('| A | B | S | C |'));
  });

  test('SR NOR Latch detects feedback loop and stabilizes on Set', () => {
    const latch = findPreset('sr-latch');
    const sim = simulate(latch);
    assert.strictEqual(sim.hasCycle, true);
    assert.strictEqual(sim.oscillating, false);
    const q = latch.nodes.find((n) => n.label === 'Q');
    const qn = latch.nodes.find((n) => n.label === "Q'");
    assert.strictEqual(sim.nodeValues.get(q.id), 1);
    assert.strictEqual(sim.nodeValues.get(qn.id), 0);
  });
};
