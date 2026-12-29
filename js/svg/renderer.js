(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  class SceneRenderer {
    constructor(svg) {
      this.svg = svg;
      this.svg.innerHTML = '';

      const svgEl = LogicLab.utils.dom.svgEl;
      this.svg.appendChild(LogicLab.svg.defs.buildDefs());

      this.gridRect = svgEl('rect', {
        x: -10000,
        y: -10000,
        width: 20000,
        height: 20000,
        fill: 'url(#grid-dots)',
        class: 'canvas-grid-bg'
      });

      this.viewport = svgEl('g', { id: 'canvas-viewport' });
      this.wireLayer = svgEl('g', { id: 'wire-layer' });
      this.nodeLayer = svgEl('g', { id: 'node-layer' });
      this.wirePreviewLayer = svgEl('g', { id: 'wire-preview-layer' });
      this.selectionLayer = svgEl('g', { id: 'selection-layer' });

      this.viewport.appendChild(this.gridRect);
      this.viewport.appendChild(this.wireLayer);
      this.viewport.appendChild(this.wirePreviewLayer);
      this.viewport.appendChild(this.nodeLayer);
      this.viewport.appendChild(this.selectionLayer);

      this.svg.appendChild(this.viewport);
    }

    setGridMode(mode) {
      if (mode === 'lines') {
        this.gridRect.setAttribute('fill', 'url(#grid-lines)');
      } else if (mode === 'none') {
        this.gridRect.setAttribute('fill', 'transparent');
      } else {
        this.gridRect.setAttribute('fill', 'url(#grid-dots)');
      }
    }

    setTransform(panX, panY, zoom) {
      this.viewport.setAttribute('transform', `translate(${panX}, ${panY}) scale(${zoom})`);
    }

    render(circuit, simResult, viewState) {
      const vs = viewState || {};
      const selectedNodes = vs.selectedNodes || new Set();
      const selectedWire = vs.selectedWire || null;
      const wireStyle = vs.wireStyle || 'bezier';
      const animateSignals = vs.animateSignals !== false;
      const svgEl = LogicLab.utils.dom.svgEl;
      const geo = LogicLab.utils.geometry;

      this.setTransform(vs.panX || 0, vs.panY || 0, vs.zoom || 1);

      const nodeMap = new Map(circuit.nodes.map((n) => [n.id, n]));

      // Render wires
      this.wireLayer.innerHTML = '';
      for (const wire of circuit.wires) {
        const fromNode = nodeMap.get(wire.from);
        const toNode = nodeMap.get(wire.to);
        if (!fromNode || !toNode) continue;

        const p1 = geo.getPinPosition(fromNode, 'out', wire.fromPin || 0);
        const p2 = geo.getPinPosition(toNode, 'in', wire.toPin || 0);
        const val = simResult && simResult.wireValues ? simResult.wireValues.get(wire.id) : null;
        const signalClass = val === 1 ? 'wire-high' : (val === 0 ? 'wire-low' : 'wire-unknown');
        const pathData = geo.computeWirePath(p1, p2, wireStyle);

        const group = svgEl('g', {
          class: `wire-group ${selectedWire === wire.id ? 'is-selected' : ''}`,
          'data-wire-id': wire.id
        });

        // Wide invisible hit target for easy wire selection/deletion
        group.appendChild(svgEl('path', {
          d: pathData,
          class: 'wire-hit',
          'data-wire-id': wire.id
        }));

        group.appendChild(svgEl('path', {
          d: pathData,
          class: `wire-path ${signalClass} ${animateSignals && val === 1 ? 'is-animated' : ''}`,
          'data-wire-id': wire.id
        }));

        this.wireLayer.appendChild(group);
      }

      // Render nodes
      this.nodeLayer.innerHTML = '';
      for (const node of circuit.nodes) {
        const { width, height } = geo.getNodeSize(node);
        const outVal = simResult && simResult.nodeValues ? simResult.nodeValues.get(node.id) : node.value;
        const isSelected = selectedNodes.has(node.id);
        const isHigh = outVal === 1;

        const g = svgEl('g', {
          class: `node-group node-${node.type.toLowerCase()} ${isSelected ? 'is-selected' : ''} ${isHigh ? 'is-high' : ''}`,
          transform: `translate(${node.x}, ${node.y})`,
          'data-node-id': node.id
        });

        if (node.type === 'NOTE') {
          const textLen = String(node.label || '').length;
          const noteW = Math.max(120, Math.min(480, textLen * 7.8 + 28));
          g.appendChild(LogicLab.svg.symbols.drawGateSymbol('NOTE', noteW, height, { value: 0 }));
          g.appendChild(svgEl('text', {
            x: 14,
            y: height / 2 + 4.5,
            class: 'note-text'
          }, node.label || 'Note'));
          this.nodeLayer.appendChild(g);
          continue;
        }

        // Component selection bounding box
        if (isSelected) {
          g.appendChild(svgEl('rect', {
            x: -6,
            y: -6,
            width: width + 12,
            height: height + 12,
            rx: 10,
            class: 'node-selection-ring'
          }));
        }

        // Symbol body
        g.appendChild(LogicLab.svg.symbols.drawGateSymbol(node.type, width, height, { value: outVal }));

        // Input lead lines & pins
        const inCount = geo.getNodeInputCount(node);
        const pinVals = simResult && simResult.inputPinValues ? (simResult.inputPinValues.get(node.id) || []) : [];
        for (let i = 0; i < inCount; i += 1) {
          const localY = (height / (inCount + 1)) * (i + 1);
          const leadEnd = node.type === 'OUTPUT' ? 12 : 14;
          if (node.type !== 'OUTPUT') {
            g.appendChild(svgEl('line', { x1: 0, y1: localY, x2: leadEnd, y2: localY, class: 'gate-lead' }));
          }
          const pv = pinVals[i];
          const pinClass = pv === 1 ? 'pin-high' : (pv === 0 ? 'pin-low' : '');
          g.appendChild(svgEl('circle', {
            cx: 0,
            cy: localY,
            r: 5.2,
            class: `pin-circle pin-in ${pinClass}`,
            'data-node-id': node.id,
            'data-pin-kind': 'in',
            'data-pin-index': i
          }));
        }

        // Output pin
        const outCount = geo.getNodeOutputCount(node);
        if (outCount > 0) {
          const pinClass = outVal === 1 ? 'pin-high' : (outVal === 0 ? 'pin-low' : '');
          g.appendChild(svgEl('circle', {
            cx: width,
            cy: height / 2,
            r: 5.2,
            class: `pin-circle pin-out ${pinClass}`,
            'data-node-id': node.id,
            'data-pin-kind': 'out',
            'data-pin-index': 0
          }));
        }

        // External label for I/O or custom-renamed gates
        const defaultGateLabel = LogicLab.constants.GATE_TYPES[node.type].defaultLabel;
        if (node.type === 'INPUT' || node.type === 'OUTPUT' || node.type === 'CLOCK') {
          g.appendChild(svgEl('text', {
            x: width / 2,
            y: -9,
            class: 'io-label',
            'text-anchor': 'middle'
          }, node.label || defaultGateLabel));
        } else if (node.label && node.label !== defaultGateLabel) {
          g.appendChild(svgEl('text', {
            x: width / 2,
            y: height + 15,
            class: 'gate-sub-label',
            'text-anchor': 'middle'
          }, node.label));
        }

        this.nodeLayer.appendChild(g);
      }

      // Render wire preview
      this.wirePreviewLayer.innerHTML = '';
      if (vs.pendingWire) {
        const { fromPoint, toPoint } = vs.pendingWire;
        this.wirePreviewLayer.appendChild(svgEl('path', {
          d: geo.computeWirePath(fromPoint, toPoint, wireStyle),
          class: 'wire-preview'
        }));
      }

      // Render box selection rectangle
      this.selectionLayer.innerHTML = '';
      if (vs.selectionBox) {
        const r = vs.selectionBox;
        this.selectionLayer.appendChild(svgEl('rect', {
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          class: 'selection-marquee'
        }));
      }
    }
  }

  LogicLab.svg.SceneRenderer = SceneRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
