'use strict';

module.exports = function ({ test, assert, LogicLab }) {
  const { parseExpression, evaluateAst } = LogicLab.core.expressionParser;

  test('Parses implicit AND and postfix negation', () => {
    const p = parseExpression("A'B + AB'");
    assert.deepStrictEqual(p.variables, ['A', 'B']);
    assert.strictEqual(evaluateAst(p.ast, { A: 0, B: 0 }), 0);
    assert.strictEqual(evaluateAst(p.ast, { A: 0, B: 1 }), 1);
    assert.strictEqual(evaluateAst(p.ast, { A: 1, B: 0 }), 1);
    assert.strictEqual(evaluateAst(p.ast, { A: 1, B: 1 }), 0);
  });

  test('Supports keyword operators and parentheses', () => {
    const p = parseExpression('(A OR B) AND NOT (A AND B)');
    assert.strictEqual(evaluateAst(p.ast, { A: 1, B: 0 }), 1);
    assert.strictEqual(evaluateAst(p.ast, { A: 1, B: 1 }), 0);
  });

  test('Supports XOR, NAND, NOR, XNOR keywords', () => {
    const p1 = parseExpression('A NAND B');
    assert.strictEqual(evaluateAst(p1.ast, { A: 1, B: 1 }), 0);
    const p2 = parseExpression('A NOR B');
    assert.strictEqual(evaluateAst(p2.ast, { A: 0, B: 0 }), 1);
    const p3 = parseExpression('A XNOR B');
    assert.strictEqual(evaluateAst(p3.ast, { A: 1, B: 1 }), 1);
    const p4 = parseExpression('A ^ B');
    assert.strictEqual(evaluateAst(p4.ast, { A: 1, B: 0 }), 1);
  });

  test('Throws helpful error on unbalanced parentheses', () => {
    assert.throws(() => parseExpression('(A + B'), /parenthesis/i);
  });
};
