'use strict';

module.exports = function ({ test, assert, LogicLab }) {
  const { serializeCircuit, deserializeCircuit, encodeCircuitToHash, decodeCircuitFromHash } = LogicLab.storage.serializers;
  const { synthesizeCircuit } = LogicLab.core.synthesizer;
  const { extractExpressionForOutput } = LogicLab.core.circuitExtractor;
  const { generateTruthTable } = LogicLab.core.truthTable;
  const manager = LogicLab.storage.manager;

  function makeMemoryStore() {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k)
    };
  }

  test('JSON serialization round-trip preserves nodes and wires', () => {
    const ha = LogicLab.presets.getAll().find((p) => p.id === 'half-adder').build();
    const json = serializeCircuit(ha);
    const loaded = deserializeCircuit(json);
    assert.strictEqual(loaded.name, ha.name);
    assert.strictEqual(loaded.nodes.length, ha.nodes.length);
    assert.strictEqual(loaded.wires.length, ha.wires.length);
  });

  test('URL hash codec round-trips circuit', () => {
    const fa = LogicLab.presets.getAll().find((p) => p.id === 'full-adder').build();
    const hash = encodeCircuitToHash(fa);
    const decoded = decodeCircuitFromHash(`#circuit=${hash}`);
    assert.strictEqual(decoded.nodes.length, fa.nodes.length);
    assert.strictEqual(decoded.wires.length, fa.wires.length);
  });

  test('localStorage slot manager save, list, load, delete', () => {
    const store = makeMemoryStore();
    const c = LogicLab.presets.getAll().find((p) => p.id === 'half-adder').build();
    const saved = manager.saveSlot('My Half Adder', c, store);
    assert.strictEqual(manager.listSlots(store).length, 1);
    const reloaded = manager.loadSlot(saved.id, store);
    assert.strictEqual(reloaded.name, 'My Half Adder');
    manager.deleteSlot(saved.id, store);
    assert.strictEqual(manager.listSlots(store).length, 0);
  });

  test('Synthesizer builds circuit whose truth table matches expression', () => {
    const circuit = synthesizeCircuit("A'B + AB'", 'Y');
    const tt = generateTruthTable(circuit);
    assert.strictEqual(tt.ok, true);
    assert.deepStrictEqual(tt.rows.map((r) => r.outputs[0]), [0, 1, 1, 0]);
  });

  test('Extractor recovers Boolean expression from Half-Adder Sum output', () => {
    const ha = LogicLab.presets.getAll().find((p) => p.id === 'half-adder').build();
    const sumOut = ha.nodes.find((n) => n.label === 'S');
    const ext = extractExpressionForOutput(ha, sumOut.id);
    assert.ok(ext.expression.includes('⊕'));
    assert.deepStrictEqual(ext.variables, ['A', 'B']);
  });
};
