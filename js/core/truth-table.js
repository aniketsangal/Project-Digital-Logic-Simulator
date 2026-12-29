(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function generateTruthTable(circuit, options) {
    const opts = options || {};
    const maxInputs = opts.maxInputs || LogicLab.constants.MAX_TRUTH_TABLE_INPUTS;
    const inputs = LogicLab.core.graph.getOrderedInputs(circuit);
    const outputs = LogicLab.core.graph.getOrderedOutputs(circuit);

    if (inputs.length === 0) {
      return {
        ok: false,
        reason: 'Add at least one Input Switch or Clock to generate a truth table.',
        inputs,
        outputs,
        rows: []
      };
    }

    if (inputs.length > maxInputs) {
      return {
        ok: false,
        reason: `Circuit has ${inputs.length} inputs (${1 << inputs.length} rows). Maximum supported is ${maxInputs} inputs (${1 << maxInputs} rows).`,
        inputs,
        outputs,
        rows: []
      };
    }

    const totalRows = 1 << inputs.length;
    const rows = [];
    const currentPattern = inputs.map((n) => (n.value ? 1 : 0)).join('');
    let activeRowIndex = -1;

    const mintermsByOutput = {};
    const maxtermsByOutput = {};
    for (const out of outputs) {
      mintermsByOutput[out.id] = [];
      maxtermsByOutput[out.id] = [];
    }

    for (let i = 0; i < totalRows; i += 1) {
      const assignment = {};
      const inputBits = [];
      for (let b = 0; b < inputs.length; b += 1) {
        const bit = (i >> (inputs.length - 1 - b)) & 1;
        assignment[inputs[b].id] = bit;
        inputBits.push(bit);
      }

      const sim = LogicLab.core.simulator.evaluateWithInputs(circuit, assignment);
      const outputBits = outputs.map((out) => {
        const v = sim.nodeValues.get(out.id);
        return v === 1 ? 1 : (v === 0 ? 0 : null);
      });

      outputs.forEach((out, idx) => {
        if (outputBits[idx] === 1) mintermsByOutput[out.id].push(i);
        else if (outputBits[idx] === 0) maxtermsByOutput[out.id].push(i);
      });

      const pattern = inputBits.join('');
      if (pattern === currentPattern) {
        activeRowIndex = i;
      }

      rows.push({
        index: i,
        inputs: inputBits,
        outputs: outputBits,
        assignment,
        oscillating: sim.oscillating
      });
    }

    const canonical = outputs.map((out) => {
      const m = mintermsByOutput[out.id];
      const M = maxtermsByOutput[out.id];
      return {
        outputId: out.id,
        label: out.label || 'Y',
        minterms: m,
        maxterms: M,
        sumOfMinterms: m.length ? `Σm(${m.join(', ')})` : '0',
        productOfMaxterms: M.length ? `ΠM(${M.join(', ')})` : '1'
      };
    });

    return {
      ok: true,
      inputs,
      outputs,
      rows,
      activeRowIndex,
      canonical,
      hasCycle: LogicLab.core.simulator.topologicalOrder(circuit).hasCycle
    };
  }

  function formatBit(v) {
    return v === 1 ? '1' : (v === 0 ? '0' : 'X');
  }

  function toCSV(table) {
    if (!table || !table.ok) return '';
    const header = [
      ...table.inputs.map((n) => n.label || 'IN'),
      ...table.outputs.map((n) => n.label || 'OUT')
    ];
    const lines = [header.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(',')];
    for (const row of table.rows) {
      lines.push([...row.inputs, ...row.outputs].map(formatBit).join(','));
    }
    return lines.join('\n');
  }

  function toMarkdown(table) {
    if (!table || !table.ok) return '';
    const header = [
      ...table.inputs.map((n) => n.label || 'IN'),
      ...table.outputs.map((n) => n.label || 'OUT')
    ];
    const sep = header.map(() => '---');
    const lines = [
      `| ${header.join(' | ')} |`,
      `| ${sep.join(' | ')} |`
    ];
    for (const row of table.rows) {
      lines.push(`| ${[...row.inputs, ...row.outputs].map(formatBit).join(' | ')} |`);
    }
    return lines.join('\n');
  }

  LogicLab.core.truthTable = {
    generateTruthTable,
    toCSV,
    toMarkdown,
    formatBit
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.truthTable;
  }
})(typeof window !== 'undefined' ? window : globalThis);
