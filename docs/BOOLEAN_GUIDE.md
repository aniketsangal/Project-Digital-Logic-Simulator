# Boolean Algebra & Simplification Guide

LogicLab includes a built-in Boolean parser, **Quine–McCluskey minimizer** (with Petrick's method for optimal covering), and interactive **Karnaugh Maps** (2, 3, and 4 variables).

## Supported Syntax

| Operation | Accepted Tokens | Example |
| --- | --- | --- |
| NOT (Complement) | `'`, `!`, `~`, `¬`, `NOT` | `A'`, `!A`, `NOT A` |
| AND | `·`, `*`, `&`, `.`, `AND`, or adjacency | `A·B`, `AB`, `A AND B` |
| OR | `+`, `|`, `∨`, `OR` | `A + B`, `A OR B` |
| XOR | `^`, `⊕`, `XOR` | `A ^ B`, `A XOR B` |
| NAND | `NAND` | `A NAND B` |
| NOR | `NOR` | `A NOR B` |
| XNOR | `XNOR` | `A XNOR B` |
| Grouping | `( ... )` | `(A + B)(A + C)` |

## Core Simplification Laws

- **Identity**: `A + 0 = A`, `A · 1 = A`
- **Null**: `A + 1 = 1`, `A · 0 = 0`
- **Idempotent**: `A + A = A`, `A · A = A`
- **Complement**: `A + A' = 1`, `A · A' = 0`
- **De Morgan's Law**: `(A · B)' = A' + B'`, `(A + B)' = A' · B'`
- **Consensus**: `AB + A'C + BC = AB + A'C`

## Workflow in LogicLab

1. Open the **Simplifier** tab.
2. Type a Boolean expression or click an **Extract** button to pull the expression from a live circuit output.
3. Review the minimized **SOP** and **POS** forms, literal/gate savings, and prime implicants.
4. Click any implicant chip to highlight its group on the **K-Map**.
5. Click **Build Circuit from SOP** to auto-synthesize the minimized schematic onto the SVG canvas.
