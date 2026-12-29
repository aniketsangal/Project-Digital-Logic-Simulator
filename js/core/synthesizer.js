(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function synthesizeCircuit(expression, outputLabel) {
    const parser = LogicLab.core.expressionParser;
    const graph = LogicLab.core.graph;
    const parsed = parser.parseExpression(expression);
    const circuit = graph.createCircuit(`Expr: ${parsed.formatted}`);

    const inputNodes = new Map();
    const sortedVars = parsed.variables.slice();
    sortedVars.forEach((v, idx) => {
      const node = graph.addNode(circuit, 'INPUT', 80, 100 + idx * 80, {
        label: v,
        value: 0
      });
      inputNodes.set(v, node);
    });

    const columnBuckets = new Map();

    function buildNode(ast) {
      if (ast.type === 'VAR') {
        return { node: inputNodes.get(ast.name), depth: 0 };
      }
      if (ast.type === 'CONST') {
        const node = graph.addNode(circuit, 'INPUT', 80, 100 + (circuit.nodes.length) * 60, {
          label: String(ast.value),
          value: ast.value
        });
        return { node, depth: 0 };
      }

      const builtChildren = ast.args.map((child) => buildNode(child));
      const depth = Math.max(...builtChildren.map((c) => c.depth)) + 1;
      const bucket = columnBuckets.get(depth) || [];
      columnBuckets.set(depth, bucket);

      const gate = graph.addNode(circuit, ast.type, 140 + depth * 180, 100 + bucket.length * 90, {
        label: ast.type,
        inputCount: builtChildren.length
      });
      bucket.push(gate);

      builtChildren.forEach((child, pinIdx) => {
        graph.addWire(circuit, child.node.id, 0, gate.id, pinIdx);
      });

      return { node: gate, depth };
    }

    const rootRes = buildNode(parsed.ast);
    const maxDepth = Math.max(1, rootRes.depth);

    // Center each column vertically for a tidy schematic layout
    const colEntries = Array.from(columnBuckets.entries());
    const maxColLen = Math.max(sortedVars.length, ...colEntries.map(([, list]) => list.length), 1);
    const canvasMidY = 100 + ((maxColLen - 1) * 90) / 2;

    sortedVars.forEach((v, idx) => {
      const n = inputNodes.get(v);
      const totalH = (sortedVars.length - 1) * 80;
      n.y = Math.round(canvasMidY - totalH / 2 + idx * 80);
    });

    for (const [depth, list] of colEntries) {
      const totalH = (list.length - 1) * 90;
      list.forEach((n, idx) => {
        n.x = Math.round(120 + depth * 180);
        n.y = Math.round(canvasMidY - totalH / 2 + idx * 90);
      });
    }

    const outNode = graph.addNode(circuit, 'OUTPUT', 140 + (maxDepth + 1) * 180, Math.round(canvasMidY + 6), {
      label: outputLabel || 'Y'
    });
    graph.addWire(circuit, rootRes.node.id, 0, outNode.id, 0);

    return circuit;
  }

  LogicLab.core.synthesizer = {
    synthesizeCircuit
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.synthesizer;
  }
})(typeof window !== 'undefined' ? window : globalThis);
