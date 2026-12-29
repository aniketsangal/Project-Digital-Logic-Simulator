# LogicLab — Digital Logic Simulator

An interactive digital electronics laboratory built with pure **HTML, CSS, JavaScript, and SVG**. Design logic circuits on a live drafting board, toggle input switches in real time, inspect auto-generated truth tables, simulate Half-Adders and Full-Adders, simplify Boolean expressions with **Quine–McCluskey + interactive Karnaugh Maps**, and save/load or share circuits effortlessly.

> Zero dependencies. Zero build step. Works offline by opening `index.html`, or hosted directly on GitHub Pages.

## Key Features

- **Logic Gates & I/O**: `AND`, `OR`, `NOT`, `NAND`, `NOR`, `XOR`, `XNOR`, `BUF`, interactive **Input Switches**, **Clock** pulse generator, **LED Outputs**, and canvas **Notes** (crisp IEEE/ANSI SVG symbols, 2–4 configurable inputs on multi-input gates).
- **Live Circuit Simulation**: Topological DAG solver plus iterative convergence for sequential feedback loops (e.g., SR NOR Latch), animated HIGH signal flow, floating/unknown (`X`) detection, logic depth, and estimated propagation delay.
- **Automatic Truth Table Generator**: Enumerates all $2^N$ combinations (up to 8 inputs), highlights the active row matching live switch states, click any row to drive the circuit, displays canonical $\Sigma m$ / $\Pi M$ forms, and exports **CSV** or **Markdown**.
- **Adders Lab**: Dedicated interactive Half-Adder (`S = A ⊕ B`, `C = A · B`) and Full-Adder (`S = A ⊕ B ⊕ Cin`, `Cout = AB + Cin(A ⊕ B)`) simulators with clickable truth tables and one-click circuit loading.
- **Boolean Expression Simplification & K-Maps**: Full Boolean parser, exact **Quine–McCluskey** minimizer with Petrick's method for minimum SOP/POS, literal and gate savings, interactive 2/3/4-variable **Karnaugh Maps**, live circuit-to-expression **Extract**, and **Build Circuit from SOP** auto-synthesis.
- **Save / Load / Export / Share**: Named browser `localStorage` slots with autosave, **JSON** export/import, clean standalone **SVG** diagram export, and shareable URL hash links (`#circuit=...`).
- **Ergonomic Workspace**: Dark lab & light blueprint themes, snap-to-grid, curved or orthogonal wire routing, pan/zoom/fit-to-view, box multi-select, duplicate, undo/redo history, and keyboard shortcuts.

## Quick Start

1. Open [index.html](index.html) directly in any modern browser (Chrome, Edge, Firefox, Safari).
2. Alternatively, serve locally with any static server:
   ```bash
   npx serve .
   ```
3. Explore built-in presets from the top bar dropdown:
   - **Adders**: Half-Adder, Full-Adder, 2-Bit Ripple Carry Adder
   - **Basics**: All Gates Showcase, De Morgan's Law
   - **Combinational & Sequential**: 2:1 Multiplexer, 3-Input Majority Voter, SR NOR Latch

## Running Tests

Zero-dependency unit tests run with Node.js (verifying all gates, adders, truth table exporters, Boolean parser, Quine–McCluskey minimizer, K-Map builder, serializers, URL codec, extractor, synthesizer, and all presets):

```bash
npm test
```

## Documentation

- [Architecture & Simulation Pipeline](docs/ARCHITECTURE.md)
- [Boolean Algebra & K-Map Guide](docs/BOOLEAN_GUIDE.md)
- [Half-Adder, Full-Adder & Ripple Adder Guide](docs/ADDERS_GUIDE.md)
- [Keyboard & Mouse Shortcuts](docs/SHORTCUTS.md)

## Example Circuits

Ready-to-import circuit files are available in [`examples/`](examples/):

- `examples/half-adder.logiclab.json`
- `examples/full-adder.logiclab.json`
- `examples/majority-voter.logiclab.json`

## Project Structure

```text
├── index.html          # Application shell & script manifest
├── css/                # Design tokens, layout, canvas, components, panels, modals
├── js/
│   ├── core/           # Gates, graph, simulator, truth table, parser, simplifier, synthesizer, history
│   ├── storage/        # JSON/SVG/URL serializers & localStorage slot manager
│   ├── presets/        # Basic gates, adders, MUX, majority voter, SR latch
│   ├── svg/            # SVG defs, IEEE/ANSI gate symbols, live scene renderer
│   └── ui/             # Palette, canvas controller, header, inspector, truth table, simplifier, adders lab, modals
├── examples/           # Importable .logiclab.json circuits
├── docs/               # Architecture, shortcuts, Boolean & adder guides
└── tests/              # Zero-dependency Node.js test suite
```

## License

MIT License — see [LICENSE](LICENSE).
