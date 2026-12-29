(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function toBit(val) {
    if (val === 1 || val === true) return 1;
    if (val === 0 || val === false) return 0;
    return null;
  }

  function evaluateGate(type, inputs, nodeState) {
    const vals = (inputs || []).map(toBit);

    switch (type) {
      case 'INPUT':
      case 'CLOCK':
        return toBit(nodeState) === 1 ? 1 : 0;

      case 'OUTPUT':
        return vals.length ? (vals[0] === null ? null : vals[0]) : null;

      case 'BUF':
        return vals.length ? vals[0] : null;

      case 'NOT':
        if (!vals.length || vals[0] === null) return null;
        return vals[0] === 1 ? 0 : 1;

      case 'AND': {
        if (!vals.length) return 0;
        if (vals.includes(0)) return 0;
        if (vals.includes(null)) return null;
        return 1;
      }

      case 'NAND': {
        const res = evaluateGate('AND', vals);
        return res === null ? null : (res === 1 ? 0 : 1);
      }

      case 'OR': {
        if (!vals.length) return 0;
        if (vals.includes(1)) return 1;
        if (vals.includes(null)) return null;
        return 0;
      }

      case 'NOR': {
        const res = evaluateGate('OR', vals);
        return res === null ? null : (res === 1 ? 0 : 1);
      }

      case 'XOR': {
        if (!vals.length) return 0;
        if (vals.includes(null)) return null;
        const ones = vals.reduce((acc, v) => acc + v, 0);
        return ones % 2 === 1 ? 1 : 0;
      }

      case 'XNOR': {
        const res = evaluateGate('XOR', vals);
        return res === null ? null : (res === 1 ? 0 : 1);
      }

      case 'NOTE':
        return null;

      default:
        return null;
    }
  }

  function buildGateMiniTruthTable(type, inputCount) {
    const meta = LogicLab.constants.GATE_TYPES[type];
    if (!meta || meta.inputs === 0 || meta.outputs === 0) return null;
    const count = Math.min(Math.max(inputCount || meta.inputs, 1), 3);
    const rows = [];
    const total = 1 << count;
    for (let i = 0; i < total; i += 1) {
      const inputs = [];
      for (let b = count - 1; b >= 0; b -= 1) {
        inputs.push((i >> b) & 1);
      }
      rows.push({
        inputs,
        output: evaluateGate(type, inputs)
      });
    }
    return {
      headers: LogicLab.constants.INPUT_LABEL_SEQUENCE.slice(0, count),
      rows
    };
  }

  LogicLab.core.gates = {
    toBit,
    evaluateGate,
    buildGateMiniTruthTable
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.gates;
  }
})(typeof window !== 'undefined' ? window : globalThis);
