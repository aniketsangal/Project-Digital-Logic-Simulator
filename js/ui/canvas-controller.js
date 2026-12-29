(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  class CanvasController {
    constructor(svg, app) {
      this.svg = svg;
      this.app = app;

      this.mode = null; // 'pan' | 'drag' | 'wire' | 'box'
      this.pointerStart = { x: 0, y: 0 };
      this.worldStart = { x: 0, y: 0 };
      this.dragOrigins = new Map();
      this.dragMoved = false;
      this.toggleCandidateId = null;
      this.spaceHeld = false;
      this.pendingWire = null;
      this.selectionBox = null;

      this._bindEvents();
    }

    clientToWorld(clientX, clientY) {
      const rect = this.svg.getBoundingClientRect();
      const vs = this.app.viewState;
      return {
        x: (clientX - rect.left - vs.panX) / vs.zoom,
        y: (clientY - rect.top - vs.panY) / vs.zoom
      };
    }

    _bindEvents() {
      this.svg.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      this.svg.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
      this.svg.addEventListener('dblclick', (e) => this._onDoubleClick(e));

      // Drag-and-drop from palette
      this.svg.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      });
      this.svg.addEventListener('drop', (e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData('application/x-logiclab-type') || e.dataTransfer.getData('text/plain');
        if (!type || !LogicLab.constants.GATE_TYPES[type]) return;
        const pt = this.clientToWorld(e.clientX, e.clientY);
        const meta = LogicLab.constants.GATE_TYPES[type];
        this.app.addComponent(type, pt.x - meta.width / 2, pt.y - meta.height / 2);
      });

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && !this._isTypingTarget(e.target)) {
          this.spaceHeld = true;
          this.svg.classList.add('is-panning');
        }
      });
      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') {
          this.spaceHeld = false;
          if (this.mode !== 'pan') this.svg.classList.remove('is-panning');
        }
      });
    }

    _isTypingTarget(target) {
      if (!target) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    }

    _onPointerDown(e) {
      if (e.button === 1 || (e.button === 0 && (this.spaceHeld || e.altKey))) {
        this.mode = 'pan';
        this.pointerStart = { x: e.clientX, y: e.clientY };
        this.panOrigin = { x: this.app.viewState.panX, y: this.app.viewState.panY };
        this.svg.classList.add('is-panning');
        e.preventDefault();
        return;
      }

      if (e.button !== 0) return;

      const pinEl = e.target.closest('[data-pin-kind]');
      if (pinEl) {
        const nodeId = pinEl.getAttribute('data-node-id');
        const kind = pinEl.getAttribute('data-pin-kind');
        const pinIndex = Number(pinEl.getAttribute('data-pin-index')) || 0;
        const node = LogicLab.core.graph.findNode(this.app.circuit, nodeId);
        if (!node) return;

        // If user clicked an input pin while already pending a wire from an output, finish it
        if (this.pendingWire && kind === 'in' && this.pendingWire.fromKind === 'out') {
          this.app.connectWire(this.pendingWire.fromNodeId, this.pendingWire.fromPin, nodeId, pinIndex);
          this._clearWirePreview();
          return;
        }
        if (this.pendingWire && kind === 'out' && this.pendingWire.fromKind === 'in') {
          this.app.connectWire(nodeId, pinIndex, this.pendingWire.fromNodeId, this.pendingWire.fromPin);
          this._clearWirePreview();
          return;
        }

        const startPt = LogicLab.utils.geometry.getPinPosition(node, kind, pinIndex);
        this.mode = 'wire';
        this.pendingWire = {
          fromNodeId: nodeId,
          fromKind: kind,
          fromPin: pinIndex,
          fromPoint: startPt,
          toPoint: this.clientToWorld(e.clientX, e.clientY)
        };
        this.svg.classList.add('is-wiring');
        this.app.setPendingWire(this.pendingWire);
        e.stopPropagation();
        return;
      }

      const wireEl = e.target.closest('[data-wire-id]');
      if (wireEl) {
        const wireId = wireEl.getAttribute('data-wire-id');
        this._clearWirePreview();
        this.app.selectWire(wireId);
        e.stopPropagation();
        return;
      }

      const nodeEl = e.target.closest('[data-node-id]');
      if (nodeEl) {
        this._clearWirePreview();
        const nodeId = nodeEl.getAttribute('data-node-id');
        const multi = e.shiftKey || e.ctrlKey || e.metaKey;

        if (multi) {
          this.app.toggleNodeSelection(nodeId);
        } else if (!this.app.viewState.selectedNodes.has(nodeId)) {
          this.app.selectNode(nodeId);
        }

        this.mode = 'drag';
        this.dragMoved = false;
        this.worldStart = this.clientToWorld(e.clientX, e.clientY);
        this.dragOrigins.clear();
        for (const id of this.app.viewState.selectedNodes) {
          const n = LogicLab.core.graph.findNode(this.app.circuit, id);
          if (n) this.dragOrigins.set(id, { x: n.x, y: n.y });
        }
        const clicked = LogicLab.core.graph.findNode(this.app.circuit, nodeId);
        this.toggleCandidateId = clicked && (clicked.type === 'INPUT' || clicked.type === 'CLOCK') && !multi
          ? nodeId
          : null;
        e.stopPropagation();
        return;
      }

      // Empty background -> clear selection and start box select (or pan with Shift)
      this._clearWirePreview();
      if (!e.shiftKey) {
        this.app.clearSelection();
      }
      this.mode = 'box';
      this.worldStart = this.clientToWorld(e.clientX, e.clientY);
      this.selectionBox = { x: this.worldStart.x, y: this.worldStart.y, width: 0, height: 0 };
    }

    _onPointerMove(e) {
      if (!this.mode) return;

      if (this.mode === 'pan') {
        this.app.viewState.panX = this.panOrigin.x + (e.clientX - this.pointerStart.x);
        this.app.viewState.panY = this.panOrigin.y + (e.clientY - this.pointerStart.y);
        this.app.renderScene();
        return;
      }

      if (this.mode === 'wire' && this.pendingWire) {
        const pt = this.clientToWorld(e.clientX, e.clientY);
        this.pendingWire.toPoint = pt;
        this.app.setPendingWire(this.pendingWire);
        return;
      }

      if (this.mode === 'drag') {
        const pt = this.clientToWorld(e.clientX, e.clientY);
        const dx = pt.x - this.worldStart.x;
        const dy = pt.y - this.worldStart.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          this.dragMoved = true;
          this.toggleCandidateId = null;
          if (!this._dragSnapshotTaken) {
            this.app.recordHistory();
            this._dragSnapshotTaken = true;
          }
          const snapGrid = this.app.viewState.snapToGrid;
          const snap = LogicLab.utils.geometry.snap;
          for (const [id, origin] of this.dragOrigins.entries()) {
            const node = LogicLab.core.graph.findNode(this.app.circuit, id);
            if (!node) continue;
            node.x = snapGrid ? snap(origin.x + dx) : Math.round(origin.x + dx);
            node.y = snapGrid ? snap(origin.y + dy) : Math.round(origin.y + dy);
          }
          this.app.renderScene();
        }
        return;
      }

      if (this.mode === 'box') {
        const pt = this.clientToWorld(e.clientX, e.clientY);
        this.selectionBox = LogicLab.utils.geometry.rectFromPoints(this.worldStart, pt);
        this.app.setSelectionBox(this.selectionBox);
      }
    }

    _onPointerUp(e) {
      if (!this.mode) return;

      if (this.mode === 'wire' && this.pendingWire) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const pinEl = el ? el.closest('[data-pin-kind]') : null;
        if (pinEl) {
          const targetNodeId = pinEl.getAttribute('data-node-id');
          const targetKind = pinEl.getAttribute('data-pin-kind');
          const targetPin = Number(pinEl.getAttribute('data-pin-index')) || 0;
          if (this.pendingWire.fromKind === 'out' && targetKind === 'in') {
            this.app.connectWire(this.pendingWire.fromNodeId, this.pendingWire.fromPin, targetNodeId, targetPin);
            this._clearWirePreview();
          } else if (this.pendingWire.fromKind === 'in' && targetKind === 'out') {
            this.app.connectWire(targetNodeId, targetPin, this.pendingWire.fromNodeId, this.pendingWire.fromPin);
            this._clearWirePreview();
          } else {
            this._clearWirePreview();
          }
        } else {
          this._clearWirePreview();
        }
      }

      if (this.mode === 'drag') {
        if (this.dragMoved) {
          this.app.persistAutosave();
        } else if (this.toggleCandidateId) {
          this.app.toggleInputNode(this.toggleCandidateId);
        }
        this._dragSnapshotTaken = false;
        this.dragOrigins.clear();
        this.toggleCandidateId = null;
      }

      if (this.mode === 'box' && this.selectionBox) {
        if (this.selectionBox.width > 5 || this.selectionBox.height > 5) {
          const hits = this.app.circuit.nodes.filter((n) => {
            const size = LogicLab.utils.geometry.getNodeSize(n);
            return LogicLab.utils.geometry.rectsIntersect(this.selectionBox, {
              x: n.x,
              y: n.y,
              width: size.width,
              height: size.height
            });
          });
          this.app.setSelection(hits.map((n) => n.id));
        }
        this.selectionBox = null;
        this.app.setSelectionBox(null);
      }

      if (this.mode === 'pan' && !this.spaceHeld) {
        this.svg.classList.remove('is-panning');
      }

      this.mode = null;
    }

    _onWheel(e) {
      e.preventDefault();
      const rect = this.svg.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      this.app.zoomAt(this.app.viewState.zoom * factor, mx, my);
    }

    _onDoubleClick(e) {
      const nodeEl = e.target.closest('[data-node-id]');
      if (!nodeEl) return;
      const nodeId = nodeEl.getAttribute('data-node-id');
      this.app.selectNode(nodeId);
      this.app.switchTab('inspector');
      const labelInput = document.getElementById('inspector-label-input');
      if (labelInput) {
        labelInput.focus();
        labelInput.select();
      }
    }

    _clearWirePreview() {
      this.pendingWire = null;
      this.svg.classList.remove('is-wiring');
      this.app.setPendingWire(null);
    }
  }

  LogicLab.ui.CanvasController = CanvasController;
})(typeof window !== 'undefined' ? window : globalThis);
