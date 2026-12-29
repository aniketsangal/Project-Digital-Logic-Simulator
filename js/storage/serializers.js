(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function serializeCircuit(circuit) {
    const clean = {
      app: 'LogicLab',
      version: 1,
      name: circuit.name || 'Untitled Circuit',
      meta: {
        description: (circuit.meta && circuit.meta.description) || '',
        exportedAt: new Date().toISOString()
      },
      nodes: circuit.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        x: Math.round(n.x),
        y: Math.round(n.y),
        label: n.label || '',
        value: n.value ? 1 : 0,
        inputCount: n.inputCount,
        ...(n.note !== undefined ? { note: n.note } : {})
      })),
      wires: circuit.wires.map((w) => ({
        id: w.id,
        from: w.from,
        fromPin: w.fromPin || 0,
        to: w.to,
        toPin: w.toPin || 0
      }))
    };
    return JSON.stringify(clean, null, 2);
  }

  function deserializeCircuit(jsonText) {
    let parsed;
    try {
      parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
    } catch (err) {
      throw new Error(`Invalid JSON file: ${err.message}`);
    }

    const validation = LogicLab.core.graph.validateCircuit(parsed);
    if (!validation.valid) {
      throw new Error(validation.errors[0] || 'Invalid circuit file format.');
    }

    return {
      version: 1,
      name: parsed.name || 'Imported Circuit',
      nodes: parsed.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        x: Number(n.x) || 0,
        y: Number(n.y) || 0,
        label: n.label !== undefined ? String(n.label) : '',
        value: n.value ? 1 : 0,
        inputCount: n.inputCount || LogicLab.constants.GATE_TYPES[n.type].inputs,
        ...(n.note !== undefined ? { note: String(n.note) } : {})
      })),
      wires: parsed.wires.map((w) => ({
        id: w.id || LogicLab.utils.id.createId('wire'),
        from: w.from,
        fromPin: Number(w.fromPin) || 0,
        to: w.to,
        toPin: Number(w.toPin) || 0
      })),
      meta: {
        createdAt: Date.now(),
        updatedAt: Date.now(),
        description: (parsed.meta && parsed.meta.description) || ''
      }
    };
  }

  function encodeCircuitToHash(circuit) {
    const compact = JSON.stringify({
      n: circuit.name || 'Shared Circuit',
      nd: circuit.nodes.map((n) => [n.id, n.type, Math.round(n.x), Math.round(n.y), n.label || '', n.value ? 1 : 0, n.inputCount || 0]),
      wr: circuit.wires.map((w) => [w.from, w.fromPin || 0, w.to, w.toPin || 0])
    });
    const bytes = new TextEncoder().encode(compact);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeCircuitFromHash(hash) {
    const clean = String(hash || '').replace(/^#circuit=/, '').trim();
    if (!clean) return null;
    const base64 = clean.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);
    return deserializeCircuit({
      name: data.n,
      nodes: (data.nd || []).map((a) => ({
        id: a[0],
        type: a[1],
        x: a[2],
        y: a[3],
        label: a[4],
        value: a[5],
        inputCount: a[6] || LogicLab.constants.GATE_TYPES[a[1]].inputs
      })),
      wires: (data.wr || []).map((a, i) => ({
        id: `hw_${i}`,
        from: a[0],
        fromPin: a[1],
        to: a[2],
        toPin: a[3]
      }))
    });
  }

  function exportSvgSnapshot(svgElement, circuit) {
    const bounds = LogicLab.utils.geometry.computeBounds(circuit.nodes, 50);
    const clone = svgElement.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`);
    clone.setAttribute('width', String(Math.round(bounds.width)));
    clone.setAttribute('height', String(Math.round(bounds.height)));

    const viewport = clone.querySelector('#canvas-viewport');
    if (viewport) viewport.setAttribute('transform', 'translate(0, 0) scale(1)');

    const selectionLayer = clone.querySelector('#selection-layer');
    if (selectionLayer) selectionLayer.remove();
    const previewLayer = clone.querySelector('#wire-preview-layer');
    if (previewLayer) previewLayer.remove();

    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = `
      text { font-family: "Inter", "Segoe UI", system-ui, sans-serif; }
      .wire-path { fill: none; stroke-width: 2.5; stroke-linecap: round; }
      .wire-low { stroke: #475569; }
      .wire-high { stroke: #10b981; }
      .wire-unknown { stroke: #f59e0b; stroke-dasharray: 5 4; }
      .gate-body { fill: #162033; stroke: #64748b; stroke-width: 2; }
      .gate-label { fill: #e2e8f0; font-size: 11px; font-weight: 700; }
      .pin-circle { fill: #0f172a; stroke: #94a3b8; stroke-width: 1.8; }
      .pin-high { fill: #10b981; stroke: #a7f3d0; }
      .io-label { fill: #e2e8f0; font-size: 12px; font-weight: 700; }
      .note-text { fill: #94a3b8; font-size: 13px; }
    `;
    clone.insertBefore(style, clone.firstChild);

    return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
  }

  LogicLab.storage.serializers = {
    serializeCircuit,
    deserializeCircuit,
    encodeCircuitToHash,
    decodeCircuitFromHash,
    exportSvgSnapshot
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.storage.serializers;
  }
})(typeof window !== 'undefined' ? window : globalThis);
