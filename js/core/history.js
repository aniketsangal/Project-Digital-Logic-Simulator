(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  class HistoryManager {
    constructor(maxSteps) {
      this.maxSteps = maxSteps || LogicLab.constants.MAX_HISTORY_STEPS;
      this.undoStack = [];
      this.redoStack = [];
    }

    push(circuit) {
      const snapshot = JSON.stringify(circuit);
      if (this.undoStack.length && this.undoStack[this.undoStack.length - 1] === snapshot) {
        return;
      }
      this.undoStack.push(snapshot);
      if (this.undoStack.length > this.maxSteps) {
        this.undoStack.shift();
      }
      this.redoStack = [];
    }

    canUndo() {
      return this.undoStack.length > 0;
    }

    canRedo() {
      return this.redoStack.length > 0;
    }

    undo(currentCircuit) {
      if (!this.canUndo()) return null;
      this.redoStack.push(JSON.stringify(currentCircuit));
      const prev = this.undoStack.pop();
      return JSON.parse(prev);
    }

    redo(currentCircuit) {
      if (!this.canRedo()) return null;
      this.undoStack.push(JSON.stringify(currentCircuit));
      const next = this.redoStack.pop();
      return JSON.parse(next);
    }

    clear() {
      this.undoStack = [];
      this.redoStack = [];
    }
  }

  LogicLab.core.HistoryManager = HistoryManager;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HistoryManager;
  }
})(typeof window !== 'undefined' ? window : globalThis);
