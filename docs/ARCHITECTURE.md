# LogicLab Architecture

LogicLab is a zero-dependency browser application built with classic scripts on a shared `window.LogicLab` namespace so it works cleanly both over `file://` and on static hosts such as GitHub Pages.

## Layer Overview

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Foundation | `js/namespace.js`, `js/constants.js`, `js/utils/` | Namespace, event bus, gate metadata, geometry, DOM/SVG helpers |
| Core Engine | `js/core/` | Gate evaluation, graph CRUD, simulation, truth tables, Boolean parser, Quine–McCluskey simplifier, extractor, synthesizer, history |
| Persistence | `js/storage/` | JSON serializer/validator, SVG exporter, URL hash codec, `localStorage` slot manager |
| Presets | `js/presets/` | Built-in showcase circuits (Basic gates, De Morgan's Law, Half-Adder, Full-Adder, 2-Bit Ripple Adder, 2:1 MUX, Majority Voter, SR Latch) |
| SVG Renderer | `js/svg/` | Reusable `<defs>`, IEEE/ANSI gate symbols, live scene renderer |
| UI Layer | `js/ui/`, `js/app.js`, `js/main.js` | Palette, canvas interaction controller, toolbar, inspector, truth table, simplifier + K-Map, adders lab, modals |
| Tests | `tests/` | Zero-dependency Node.js unit test suites covering core logic and round-trips |

## Simulation Flow

1. User edits a circuit (toggle switch, drop gate, draw wire, apply truth table row).
2. `HistoryManager` records a JSON snapshot for undo/redo.
3. `simulator.simulate()` runs Kahn's topological sort for DAGs (single pass) or iterative convergence for feedback loops (e.g., SR NOR latch), returning node states, pin states, wire states, logic depth, and oscillation flags.
4. `SceneRenderer.render()` updates SVG wire classes, glow filters, gate bodies, pin indicators, and LED lamps.
5. The active right-hand panel (Inspector, Truth Table, Simplifier, or Adders Lab) syncs to the updated circuit state.
