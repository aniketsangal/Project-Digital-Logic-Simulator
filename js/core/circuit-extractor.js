(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function extractExpressionForOutput(circuit, outputNodeId) {
    const nodeMap = new Map(circuit.nodes.map((n) => [n.id, n]));
    const incoming = new Map();
    for (const wire of circuit.wires) {
      if (!incoming.has(wire.to)) incoming.set(wire.to, new Map());
      incoming.get(wire.to).set(wire.toPin, wire.from);
    }

    const target = nodeMap.get(outputNodeId);
    if (!target) {
      throw new Error('Selected output node does not exist.');
    }

    function buildAst(nodeId, visiting) {
      if (visiting.has(nodeId)) {
        throw new Error('Cannot extract a pure Boolean expression from a circuit with feedback loops.');
      }
      const node = nodeMap.get(nodeId);
      if (!node) return { type: 'CONST', value: 0 };

      if (node.type === 'INPUT' || node.type === 'CLOCK') {
        const cleanLabel = String(node.label || 'A').replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'A';
        return { type: 'VAR', name: cleanLabel };
      }

      const nextVisiting = new Set(visiting);
      nextVisiting.add(nodeId);

      const pinMap = incoming.get(nodeId) || new Map();
      const inCount = LogicLab.utils.geometry.getNodeInputCount(node);
      const children = [];
      for (let i = 0; i < inCount; i += 1) {
        const fromId = pinMap.get(i);
        children.push(fromId ? buildAst(fromId, nextVisiting) : { type: 'CONST', value: 0 });
      }

      switch (node.type) {
        case 'OUTPUT':
        case 'BUF':
          return children[0] || { type: 'CONST', value: 0 };
        case 'NOT':
          return { type: 'NOT', args: [children[0] || { type: 'CONST', value: 0 }] };
        case 'AND':
        case 'OR':
        case 'XOR':
        case 'NAND':
        case 'NOR':
        case 'XNOR':
          return foldBinary(node.type, children);
        default:
          return { type: 'CONST', value: 0 };
      }
    }

    function foldBinary(type, children) {
      if (children.length === 0) return { type: 'CONST', value: 0 };
      if (children.length === 1) return children[0];
      let acc = { type, args: [children[0], children[1]] };
      for (let i = 2; i < children.length; i += 1) {
        if (type === 'NAND' || type === 'NOR' || type === 'XNOR') {
          const base = type === 'NAND' ? 'AND' : (type === 'NOR' ? 'OR' : 'XOR');
          acc = { type: base, args: [acc.args[0], acc.args[1]] };
          acc = { type, args: [acc, children[i]] };
        } else {
          acc = { type, args: [acc, children[i]] };
        }
      }
      return acc;
    }

    const ast = buildAst(outputNodeId, new Set());
    const expression = LogicLab.core.expressionParser.formatAst(ast);
    const variables = LogicLab.core.expressionParser.collectVariables(ast);

    return {
      outputLabel: target.label || 'Y',
      ast,
      expression,
      variables
    };
  }

  LogicLab.core.circuitExtractor = {
    extractExpressionForOutput
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.circuitExtractor;
  }
})(typeof window !== 'undefined' ? window : globalThis);
