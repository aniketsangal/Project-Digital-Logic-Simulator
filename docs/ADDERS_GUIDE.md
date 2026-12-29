# Binary Adders Guide

Binary adders are fundamental combinational circuits used inside every CPU ALU. LogicLab ships with live simulations and an interactive **Adders Lab** panel.

## Half-Adder

Adds two single-bit inputs `A` and `B`:

- **Sum**: `S = A ⊕ B`
- **Carry**: `C = A · B`

| A | B | S | C | Decimal |
| :-: | :-: | :-: | :-: | :-: |
| 0 | 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 | 1 |
| 1 | 0 | 1 | 0 | 1 |
| 1 | 1 | 0 | 1 | 2 |

## Full-Adder

Adds three single-bit inputs `A`, `B`, and `Cin`:

- **Sum**: `S = A ⊕ B ⊕ Cin`
- **Carry Out**: `Cout = (A · B) + Cin · (A ⊕ B)`

A Full-Adder can be built from **two Half-Adders and one OR gate** (load the `Full-Adder` preset to inspect this structure live).

## 2-Bit Ripple Carry Adder

Connects the carry output of a Half-Adder (LSB stage `A0 + B0`) into the carry input of a Full-Adder (MSB stage `A1 + B1 + C1`), producing a 3-bit result `(C2 S1 S0)` for sums from `0` to `6`.
