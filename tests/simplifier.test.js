'use strict';

module.exports = function ({ test, assert, LogicLab }) {
  const { simplifyExpression, simplifyFromMinterms } = LogicLab.core.simplifier;
  const { parseExpression, evaluateAst } = LogicLab.core.expressionParser;

  function assertEquivalent(expr1, expr2, vars) {
    const p1 = parseExpression(expr1);
    const p2 = parseExpression(expr2);
    const total = 1 << vars.length;
    for (let i = 0; i < total; i += 1) {
      const env = {};
      for (let b = 0; b < vars.length; b += 1) {
        env[vars[b]] = (i >> (vars.length - 1 - b)) & 1;
      }
      assert.strictEqual(evaluateAst(p1.ast, env), evaluateAst(p2.ast, env));
    }
  }

  test('Simplifies A\'B + AB + AB\' to A + B', () => {
    const res = simplifyExpression("A'B + AB + AB'");
    assertEquivalent("A'B + AB + AB'", res.sop, ['A', 'B']);
    assert.strictEqual(res.simplifiedLiterals, 2);
  });

  test('Simplifies 3-variable consensus expression accurately', () => {
    const expr = "A'B'C + A'BC + ABC + AB'C";
    const res = simplifyExpression(expr);
    assert.strictEqual(res.sop, 'C');
    assertEquivalent(expr, res.sop, ['A', 'B', 'C']);
  });

  test('Handles tautology (always 1) and contradiction (always 0)', () => {
    assert.strictEqual(simplifyExpression("A + A'").sop, '1');
    assert.strictEqual(simplifyExpression("A·A'").sop, '0');
  });

  test('Builds 4-variable K-Map with 4x4 Gray-code matrix', () => {
    const res = simplifyFromMinterms([0, 1, 2, 3, 8, 10], ['A', 'B', 'C', 'D']);
    assert.ok(res.kmap);
    assert.strictEqual(res.kmap.cells.length, 4);
    assert.strictEqual(res.kmap.cells[0].length, 4);
    assert.strictEqual(res.sopTerms.length >= 1, true);
  });

  test('Preserves semantic equivalence across arbitrary 3-var expression', () => {
    const expr = '(A + B)(A + C) + B\'C';
    const res = simplifyExpression(expr);
    assertEquivalent(expr, res.sop, ['A', 'B', 'C']);
  });
};
