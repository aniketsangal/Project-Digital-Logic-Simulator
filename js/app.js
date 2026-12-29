(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  class LogicLabApp {
    constructor() {
      this.svg = document.getElementById('circuit-canvas');
      this.paletteEl = document.getElementById('palette-root');
      this.drawerBody = document.getElementById('drawer-body');

      this.renderer = new LogicLab.svg.SceneRenderer(this.svg);
      this.history = new LogicLab.core.HistoryManager();

      this.circuit = LogicLab.core.graph.createCircuit('Half-Adder');
      this.simResult = {
        nodeValues: new Map(),
        inputPinValues: new Map(),
        wireValues: new Map(),
        hasCycle: false,
        oscillating: false,
        logicDepth: 0,
        propagationNs: 0
      };

      this.viewState = {
        panX: 80,
        panY: 80,
        zoom: 1,
        selectedNodes: new Set(),
        selectedWire: null,
        pendingWire: null,
        selectionBox: null,
        snapToGrid: true,
        wireStyle: 'bezier',
        animateSignals: true,
        gridMode: 'dots',
        activeTab: 'inspector',
        clockRunning: false,
        theme: LogicLab.storage.manager.getTheme()
      };

      this.clockTimer = null;
      this.header = LogicLab.ui.header.initHeader(this);
      this.canvasController = new LogicLab.ui.CanvasController(this.svg, this);

      LogicLab.ui.palette.initPalette(this.paletteEl, {
        onAddComponent: (type) => this.addComponentCentered(type)
      });

      this._applyTheme();
      this._initTabs();
      this._initKeyboardShortcuts();
      this._bootstrapInitialCircuit();
    }

    _applyTheme() {
      document.documentElement.setAttribute('data-theme', this.viewState.theme);
    }

    _initTabs() {
      const tabs = document.querySelectorAll('.drawer-tab');
      tabs.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.switchTab(btn.getAttribute('data-tab'));
        });
      });
    }

    _initKeyboardShortcuts() {
      window.addEventListener('keydown', (e) => {
        const target = e.target;
        const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          this.openStorageModal();
          return;
        }
        if (typing) return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) this.redo();
          else this.undo();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          this.redo();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
          e.preventDefault();
          this.duplicateSelected();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          this.setSelection(this.circuit.nodes.map((n) => n.id));
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          if (this.viewState.selectedNodes.size > 0 || this.viewState.selectedWire) {
            e.preventDefault();
            this.deleteSelected();
          }
          return;
        }
        if (e.key === 'Escape') {
          LogicLab.ui.modals.closeModal();
          this.clearSelection();
          return;
        }
        if (e.key.toLowerCase() === 'f') {
          this.fitToView();
        }
      });
    }

    _bootstrapInitialCircuit() {
      // 1. Check URL share hash first
      if (window.location.hash && window.location.hash.startsWith('#circuit=')) {
        try {
          const shared = LogicLab.storage.serializers.decodeCircuitFromHash(window.location.hash);
          if (shared) {
            this.loadCircuit(shared, `Loaded shared circuit "${shared.name}"`, true);
            return;
          }
        } catch (_) {
          LogicLab.ui.toast.error('Shared circuit link could not be decoded.');
        }
      }

      // 2. Check autosave
      const autosaved = LogicLab.storage.manager.loadAutosave();
      if (autosaved && autosaved.nodes.length > 0) {
        this.loadCircuit(autosaved, null, true);
        return;
      }

      // 3. Default to Half-Adder showcase
      this.loadPreset('half-adder', true);
    }

    recordHistory() {
      this.history.push(this.circuit);
      this._syncHeader();
    }

    persistAutosave() {
      LogicLab.storage.manager.saveAutosave(this.circuit);
    }

    runSimulation() {
      this.simResult = LogicLab.core.simulator.simulate(this.circuit, {
        previousValues: this.simResult.nodeValues
      });
      this._syncStatusBar();
    }

    renderScene() {
      this.renderer.render(this.circuit, this.simResult, this.viewState);
      this._syncHeader();
    }

    renderActiveTab() {
      const tab = this.viewState.activeTab;
      if (tab === 'inspector') {
        LogicLab.ui.inspector.renderInspector(this.drawerBody, this);
      } else if (tab === 'truth-table') {
        LogicLab.ui.truthTablePanel.renderTruthTablePanel(this.drawerBody, this);
      } else if (tab === 'simplifier') {
        LogicLab.ui.simplifierPanel.renderSimplifierPanel(this.drawerBody, this);
      } else if (tab === 'adders') {
        LogicLab.ui.addersPanel.renderAddersPanel(this.drawerBody, this);
      }
    }

    refreshAll() {
      this.runSimulation();
      this.renderScene();
      this.renderActiveTab();
      this._syncHeader();
    }

    _syncHeader() {
      this.header.sync({
        circuit: this.circuit,
        canUndo: this.history.canUndo(),
        canRedo: this.history.canRedo(),
        clockRunning: this.viewState.clockRunning,
        wireStyle: this.viewState.wireStyle,
        theme: this.viewState.theme,
        zoom: this.viewState.zoom
      });
    }

    _syncStatusBar() {
      const nodesEl = document.getElementById('status-nodes');
      const wiresEl = document.getElementById('status-wires');
      const depthEl = document.getElementById('status-depth');
      const cycleEl = document.getElementById('status-cycle');

      if (nodesEl) nodesEl.textContent = `${this.circuit.nodes.length} nodes`;
      if (wiresEl) wiresEl.textContent = `${this.circuit.wires.length} wires`;
      if (depthEl) depthEl.textContent = `depth ${this.simResult.logicDepth || 0}`;
      if (cycleEl) {
        if (this.simResult.oscillating) {
          cycleEl.textContent = '⚠ Oscillating loop';
          cycleEl.className = 'badge badge-warn';
        } else if (this.simResult.hasCycle) {
          cycleEl.textContent = '↻ Feedback latch';
          cycleEl.className = 'badge badge-accent';
        } else {
          cycleEl.textContent = '● Live';
          cycleEl.className = 'badge badge-high';
        }
      }
    }

    switchTab(tabId) {
      this.viewState.activeTab = tabId;
      document.querySelectorAll('.drawer-tab').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tabId);
      });
      this.renderActiveTab();
    }

    newCircuit() {
      this.recordHistory();
      this.circuit = LogicLab.core.graph.createCircuit('Untitled Circuit');
      this.viewState.selectedNodes.clear();
      this.viewState.selectedWire = null;
      this.simResult.nodeValues = new Map();
      this.persistAutosave();
      this.refreshAll();
      this.fitToView();
      LogicLab.ui.toast.info('Started a blank circuit.');
    }

    renameCircuit(name) {
      this.circuit.name = String(name || 'Untitled Circuit').trim() || 'Untitled Circuit';
      this.persistAutosave();
      this._syncHeader();
    }

    loadPreset(presetId, silent) {
      const preset = LogicLab.presets.getAll().find((p) => p.id === presetId);
      if (!preset) return;
      this.loadCircuit(preset.build(), silent ? null : `Loaded "${preset.name}"`, silent);
    }

    loadCircuit(circuitObj, toastMsg, skipHistory) {
      if (!skipHistory) this.recordHistory();
      else this.history.clear();
      this.circuit = LogicLab.core.graph.cloneCircuit(circuitObj);
      this.viewState.selectedNodes.clear();
      this.viewState.selectedWire = null;
      this.simResult.nodeValues = new Map();
      this.persistAutosave();
      this.refreshAll();
      this.fitToView();
      if (toastMsg) LogicLab.ui.toast.success(toastMsg);
    }

    addComponent(type, x, y) {
      this.recordHistory();
      const snap = LogicLab.utils.geometry.snap;
      const sx = this.viewState.snapToGrid ? snap(x) : Math.round(x);
      const sy = this.viewState.snapToGrid ? snap(y) : Math.round(y);
      const node = LogicLab.core.graph.addNode(this.circuit, type, sx, sy);
      this.viewState.selectedNodes = new Set([node.id]);
      this.viewState.selectedWire = null;
      this.persistAutosave();
      this.refreshAll();
    }

    addComponentCentered(type) {
      const rect = this.svg.getBoundingClientRect();
      const offset = (this.circuit.nodes.length % 5) * 20;
      const cx = (rect.width / 2 - this.viewState.panX) / this.viewState.zoom + offset - 40;
      const cy = (rect.height / 2 - this.viewState.panY) / this.viewState.zoom + offset - 24;
      this.addComponent(type, cx, cy);
    }

    toggleInputNode(nodeId) {
      const node = LogicLab.core.graph.findNode(this.circuit, nodeId);
      if (!node || (node.type !== 'INPUT' && node.type !== 'CLOCK')) return;
      this.recordHistory();
      node.value = node.value ? 0 : 1;
      this.persistAutosave();
      this.refreshAll();
    }

    applyInputAssignment(assignment) {
      this.recordHistory();
      for (const [id, val] of Object.entries(assignment)) {
        const node = LogicLab.core.graph.findNode(this.circuit, id);
        if (node) node.value = val ? 1 : 0;
      }
      this.persistAutosave();
      this.refreshAll();
    }

    updateNodeProps(nodeId, patch) {
      this.recordHistory();
      LogicLab.core.graph.updateNode(this.circuit, nodeId, patch);
      this.persistAutosave();
      this.refreshAll();
    }

    connectWire(fromId, fromPin, toId, toPin) {
      this.recordHistory();
      const res = LogicLab.core.graph.addWire(this.circuit, fromId, fromPin, toId, toPin);
      if (res.error) {
        LogicLab.ui.toast.error(res.error);
        this.undo();
        return;
      }
      this.persistAutosave();
      this.refreshAll();
    }

    selectNode(nodeId) {
      this.viewState.selectedNodes = new Set([nodeId]);
      this.viewState.selectedWire = null;
      this.renderScene();
      if (this.viewState.activeTab === 'inspector') this.renderActiveTab();
    }

    toggleNodeSelection(nodeId) {
      if (this.viewState.selectedNodes.has(nodeId)) this.viewState.selectedNodes.delete(nodeId);
      else this.viewState.selectedNodes.add(nodeId);
      this.viewState.selectedWire = null;
      this.renderScene();
      if (this.viewState.activeTab === 'inspector') this.renderActiveTab();
    }

    setSelection(nodeIds) {
      this.viewState.selectedNodes = new Set(nodeIds);
      this.viewState.selectedWire = null;
      this.renderScene();
      if (this.viewState.activeTab === 'inspector') this.renderActiveTab();
    }

    selectWire(wireId) {
      this.viewState.selectedNodes.clear();
      this.viewState.selectedWire = wireId;
      this.renderScene();
      if (this.viewState.activeTab === 'inspector') this.renderActiveTab();
    }

    clearSelection() {
      this.viewState.selectedNodes.clear();
      this.viewState.selectedWire = null;
      this.renderScene();
      if (this.viewState.activeTab === 'inspector') this.renderActiveTab();
    }

    setPendingWire(pending) {
      this.viewState.pendingWire = pending;
      this.renderScene();
    }

    setSelectionBox(box) {
      this.viewState.selectionBox = box;
      this.renderScene();
    }

    duplicateSelected() {
      if (!this.viewState.selectedNodes.size) return;
      this.recordHistory();
      const created = LogicLab.core.graph.duplicateSelection(
        this.circuit,
        Array.from(this.viewState.selectedNodes),
        40
      );
      this.viewState.selectedNodes = new Set(created.map((n) => n.id));
      this.persistAutosave();
      this.refreshAll();
    }

    deleteSelected() {
      if (this.viewState.selectedWire) {
        this.recordHistory();
        LogicLab.core.graph.removeWire(this.circuit, this.viewState.selectedWire);
        this.viewState.selectedWire = null;
        this.persistAutosave();
        this.refreshAll();
        return;
      }
      if (this.viewState.selectedNodes.size > 0) {
        this.recordHistory();
        LogicLab.core.graph.removeNodes(this.circuit, Array.from(this.viewState.selectedNodes));
        this.viewState.selectedNodes.clear();
        this.persistAutosave();
        this.refreshAll();
      }
    }

    undo() {
      const prev = this.history.undo(this.circuit);
      if (!prev) return;
      this.circuit = prev;
      this.viewState.selectedNodes.clear();
      this.viewState.selectedWire = null;
      this.persistAutosave();
      this.refreshAll();
    }

    redo() {
      const next = this.history.redo(this.circuit);
      if (!next) return;
      this.circuit = next;
      this.viewState.selectedNodes.clear();
      this.viewState.selectedWire = null;
      this.persistAutosave();
      this.refreshAll();
    }

    zoomAt(targetZoom, screenX, screenY) {
      const c = LogicLab.constants;
      const oldZoom = this.viewState.zoom;
      const newZoom = LogicLab.utils.geometry.clamp(targetZoom, c.MIN_ZOOM, c.MAX_ZOOM);
      const wx = (screenX - this.viewState.panX) / oldZoom;
      const wy = (screenY - this.viewState.panY) / oldZoom;
      this.viewState.zoom = newZoom;
      this.viewState.panX = screenX - wx * newZoom;
      this.viewState.panY = screenY - wy * newZoom;
      this.renderScene();
    }

    zoomStep(direction) {
      const rect = this.svg.getBoundingClientRect();
      this.zoomAt(
        this.viewState.zoom + direction * LogicLab.constants.ZOOM_STEP,
        rect.width / 2,
        rect.height / 2
      );
    }

    fitToView() {
      const rect = this.svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      if (!this.circuit.nodes.length) {
        this.viewState.panX = 80;
        this.viewState.panY = 80;
        this.viewState.zoom = 1;
        this.renderScene();
        return;
      }
      const bounds = LogicLab.utils.geometry.computeBounds(this.circuit.nodes, 70);
      const scaleX = rect.width / bounds.width;
      const scaleY = rect.height / bounds.height;
      const zoom = LogicLab.utils.geometry.clamp(Math.min(scaleX, scaleY, 1.15), 0.4, 1.6);
      this.viewState.zoom = zoom;
      this.viewState.panX = (rect.width - bounds.width * zoom) / 2 - bounds.x * zoom;
      this.viewState.panY = (rect.height - bounds.height * zoom) / 2 - bounds.y * zoom;
      this.renderScene();
    }

    stepClock() {
      const count = LogicLab.core.simulator.stepClocks(this.circuit);
      if (count === 0) {
        LogicLab.ui.toast.info('Add a Clock component from the palette to step pulses.');
        return;
      }
      this.refreshAll();
    }

    toggleClockRun() {
      if (this.viewState.clockRunning) {
        clearInterval(this.clockTimer);
        this.clockTimer = null;
        this.viewState.clockRunning = false;
        this._syncHeader();
        return;
      }
      const hasClock = this.circuit.nodes.some((n) => n.type === 'CLOCK');
      if (!hasClock) {
        LogicLab.ui.toast.info('Place a Clock component on the canvas first.');
        return;
      }
      this.viewState.clockRunning = true;
      this.clockTimer = setInterval(() => {
        LogicLab.core.simulator.stepClocks(this.circuit);
        this.refreshAll();
      }, 650);
      this._syncHeader();
    }

    toggleTheme() {
      this.viewState.theme = this.viewState.theme === 'dark' ? 'light' : 'dark';
      LogicLab.storage.manager.setTheme(this.viewState.theme);
      this._applyTheme();
      this._syncHeader();
    }

    toggleWireStyle() {
      this.viewState.wireStyle = this.viewState.wireStyle === 'bezier' ? 'orthogonal' : 'bezier';
      this.renderScene();
    }

    toggleSnapToGrid() {
      this.viewState.snapToGrid = !this.viewState.snapToGrid;
      this.renderActiveTab();
    }

    toggleSignalAnimation() {
      this.viewState.animateSignals = !this.viewState.animateSignals;
      this.renderScene();
      this.renderActiveTab();
    }

    cycleGridMode() {
      const modes = ['dots', 'lines', 'none'];
      const next = modes[(modes.indexOf(this.viewState.gridMode) + 1) % modes.length];
      this.viewState.gridMode = next;
      this.renderer.setGridMode(next);
      this.renderActiveTab();
    }

    sendExpressionToSimplifier(expr) {
      LogicLab.ui.simplifierPanel.setExpression(expr);
      this.switchTab('simplifier');
    }

    synthesizeFromExpression(expr, label) {
      try {
        const built = LogicLab.core.synthesizer.synthesizeCircuit(expr, label || 'Y');
        this.loadCircuit(built, `Synthesized circuit for ${expr}`);
      } catch (err) {
        LogicLab.ui.toast.error(err.message);
      }
    }

    openStorageModal() {
      LogicLab.ui.modals.openStorageModal(this);
    }

    openShortcutsModal() {
      LogicLab.ui.modals.openShortcutsModal();
    }
  }

  LogicLab.LogicLabApp = LogicLabApp;
})(typeof window !== 'undefined' ? window : globalThis);
