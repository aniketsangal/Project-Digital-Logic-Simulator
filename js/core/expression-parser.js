(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  const KEYWORD_OPS = {
    AND: 'AND',
    OR: 'OR',
    NOT: 'NOT',
    XOR: 'XOR',
    NAND: 'NAND',
    NOR: 'NOR',
    XNOR: 'XNOR'
  };

  function tokenize(input) {
    const src = String(input || '').trim();
    const tokens = [];
    let i = 0;

    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }
      if (ch === '(') {
        tokens.push({ type: 'LPAREN', value: '(' });
        i += 1;
        continue;
      }
      if (ch === ')') {
        tokens.push({ type: 'RPAREN', value: ')' });
        i += 1;
        continue;
      }
      if (ch === "'" || ch === '′') {
        tokens.push({ type: 'POSTFIX_NOT', value: "'" });
        i += 1;
        continue;
      }
      if (ch === '!' || ch === '~' || ch === '¬') {
        tokens.push({ type: 'NOT', value: ch });
        i += 1;
        continue;
      }
      if (ch === '&' || ch === '*' || ch === '·' || ch === '∧' || ch === '.') {
        tokens.push({ type: 'AND', value: ch });
        i += 1;
        continue;
      }
      if (ch === '|' || ch === '+' || ch === '∨') {
        tokens.push({ type: 'OR', value: ch });
        i += 1;
        continue;
      }
      if (ch === '^' || ch === '⊕') {
        tokens.push({ type: 'XOR', value: ch });
        i += 1;
        continue;
      }
      if (ch === '0' || ch === '1') {
        tokens.push({ type: 'CONST', value: Number(ch) });
        i += 1;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j += 1;
        const word = src.slice(i, j);
        const upper = word.toUpperCase();
        if (KEYWORD_OPS[upper]) {
          tokens.push({ type: KEYWORD_OPS[upper], value: upper });
        } else if (word.length > 1 && /^[A-Za-z]+$/.test(word)) {
          // Support implicit adjacency like "AB" -> "A", "B"
          for (const letter of word) {
            tokens.push({ type: 'VAR', value: letter.toUpperCase() });
          }
        } else {
          tokens.push({ type: 'VAR', value: upper });
        }
        i = j;
        continue;
      }
      throw new Error(`Unexpected character "${ch}" at position ${i + 1}.`);
    }

    // Insert implicit AND tokens between adjacent value/RPAREN/POSTFIX_NOT and value/LPAREN/NOT
    const out = [];
    for (let k = 0; k < tokens.length; k += 1) {
      const curr = tokens[k];
      if (k > 0) {
        const prev = tokens[k - 1];
        const prevEndsTerm =
          prev.type === 'VAR' ||
          prev.type === 'CONST' ||
          prev.type === 'RPAREN' ||
          prev.type === 'POSTFIX_NOT';
        const currStartsTerm =
          curr.type === 'VAR' ||
          curr.type === 'CONST' ||
          curr.type === 'LPAREN' ||
          curr.type === 'NOT';
        if (prevEndsTerm && currStartsTerm) {
          out.push({ type: 'AND', value: '·' });
        }
      }
      out.push(curr);
    }

    return out;
  }

  function parseExpression(input) {
    const tokens = tokenize(input);
    if (!tokens.length) {
      throw new Error('Enter a Boolean expression such as A·B + A\'·C or (A + B) · C\'.');
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function parseOr() {
      let left = parseXor();
      while (peek() && (peek().type === 'OR' || peek().type === 'NOR')) {
        const op = consume().type;
        const right = parseXor();
        left = { type: op, args: [left, right] };
      }
      return left;
    }

    function parseXor() {
      let left = parseAnd();
      while (peek() && (peek().type === 'XOR' || peek().type === 'XNOR')) {
        const op = consume().type;
        const right = parseAnd();
        left = { type: op, args: [left, right] };
      }
      return left;
    }

    function parseAnd() {
      let left = parseUnary();
      while (peek() && (peek().type === 'AND' || peek().type === 'NAND')) {
        const op = consume().type;
        const right = parseUnary();
        left = { type: op, args: [left, right] };
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().type === 'NOT') {
        consume();
        return { type: 'NOT', args: [parseUnary()] };
      }
      let node = parsePrimary();
      while (peek() && peek().type === 'POSTFIX_NOT') {
        consume();
        node = { type: 'NOT', args: [node] };
      }
      return node;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) {
        throw new Error('Unexpected end of expression.');
      }
      if (tok.type === 'VAR') {
        consume();
        return { type: 'VAR', name: tok.value };
      }
      if (tok.type === 'CONST') {
        consume();
        return { type: 'CONST', value: tok.value };
      }
      if (tok.type === 'LPAREN') {
        consume();
        const inner = parseOr();
        if (!peek() || peek().type !== 'RPAREN') {
          throw new Error('Missing closing parenthesis ")".');
        }
        consume();
        return inner;
      }
      throw new Error(`Unexpected token "${tok.value}".`);
    }

    const ast = parseOr();
    if (pos < tokens.length) {
      throw new Error(`Unexpected trailing token "${tokens[pos].value}".`);
    }

    return {
      ast,
      variables: collectVariables(ast),
      formatted: formatAst(ast)
    };
  }

  function collectVariables(ast) {
    const vars = new Set();
    function walk(node) {
      if (!node) return;
      if (node.type === 'VAR') {
        vars.add(node.name);
        return;
      }
      if (node.args) {
        for (const child of node.args) walk(child);
      }
    }
    walk(ast);
    return Array.from(vars).sort();
  }

  function evaluateAst(ast, env) {
    switch (ast.type) {
      case 'CONST':
        return ast.value ? 1 : 0;
      case 'VAR':
        return env[ast.name] ? 1 : 0;
      case 'NOT':
        return evaluateAst(ast.args[0], env) ? 0 : 1;
      case 'AND':
        return evaluateAst(ast.args[0], env) & evaluateAst(ast.args[1], env);
      case 'NAND':
        return (evaluateAst(ast.args[0], env) & evaluateAst(ast.args[1], env)) ? 0 : 1;
      case 'OR':
        return evaluateAst(ast.args[0], env) | evaluateAst(ast.args[1], env);
      case 'NOR':
        return (evaluateAst(ast.args[0], env) | evaluateAst(ast.args[1], env)) ? 0 : 1;
      case 'XOR':
        return evaluateAst(ast.args[0], env) ^ evaluateAst(ast.args[1], env);
      case 'XNOR':
        return (evaluateAst(ast.args[0], env) ^ evaluateAst(ast.args[1], env)) ? 0 : 1;
      default:
        return 0;
    }
  }

  function precedence(type) {
    switch (type) {
      case 'CONST':
      case 'VAR':
        return 5;
      case 'NOT':
        return 4;
      case 'AND':
      case 'NAND':
        return 3;
      case 'XOR':
      case 'XNOR':
        return 2;
      case 'OR':
      case 'NOR':
        return 1;
      default:
        return 0;
    }
  }

  function formatAst(ast, parentPrec) {
    const p = parentPrec || 0;
    const curr = precedence(ast.type);
    let out = '';

    switch (ast.type) {
      case 'CONST':
        return String(ast.value);
      case 'VAR':
        return ast.name;
      case 'NOT': {
        const inner = ast.args[0];
        if (inner.type === 'VAR' || inner.type === 'CONST') {
          return `${formatAst(inner, 5)}'`;
        }
        return `(${formatAst(inner, 0)})'`;
      }
      case 'AND':
        out = `${formatAst(ast.args[0], curr)}·${formatAst(ast.args[1], curr)}`;
        break;
      case 'OR':
        out = `${formatAst(ast.args[0], curr)} + ${formatAst(ast.args[1], curr)}`;
        break;
      case 'XOR':
        out = `${formatAst(ast.args[0], curr)} ⊕ ${formatAst(ast.args[1], curr)}`;
        break;
      case 'NAND':
        out = `${formatAst(ast.args[0], curr)} NAND ${formatAst(ast.args[1], curr)}`;
        break;
      case 'NOR':
        out = `${formatAst(ast.args[0], curr)} NOR ${formatAst(ast.args[1], curr)}`;
        break;
      case 'XNOR':
        out = `${formatAst(ast.args[0], curr)} XNOR ${formatAst(ast.args[1], curr)}`;
        break;
      default:
        out = '?';
    }

    return curr < p ? `(${out})` : out;
  }

  function countAstMetrics(ast) {
    let literals = 0;
    let gates = 0;
    function walk(node) {
      if (!node) return;
      if (node.type === 'VAR') {
        literals += 1;
        return;
      }
      if (node.type === 'CONST') return;
      gates += 1;
      for (const child of node.args || []) walk(child);
    }
    walk(ast);
    return { literals, gates };
  }

  LogicLab.core.expressionParser = {
    tokenize,
    parseExpression,
    collectVariables,
    evaluateAst,
    formatAst,
    countAstMetrics
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.expressionParser;
  }
})(typeof window !== 'undefined' ? window : globalThis);
