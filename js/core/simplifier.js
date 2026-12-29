(function (root) {
  'use strict';

  const LogicLab = root.LogicLab;

  function toBinary(num, width) {
    return num.toString(2).padStart(width, '0');
  }

  function countOnes(pattern) {
    let c = 0;
    for (let i = 0; i < pattern.length; i += 1) {
      if (pattern[i] === '1') c += 1;
    }
    return c;
  }

  function combinePatterns(a, b) {
    let diff = 0;
    let out = '';
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] === b[i]) {
        out += a[i];
      } else if (a[i] !== '-' && b[i] !== '-') {
        diff += 1;
        if (diff > 1) return null;
        out += '-';
      } else {
        return null;
      }
    }
    return diff === 1 ? out : null;
  }

  function patternCovers(pattern, minterm, width) {
    const bits = toBinary(minterm, width);
    for (let i = 0; i < width; i += 1) {
      if (pattern[i] !== '-' && pattern[i] !== bits[i]) return false;
    }
    return true;
  }

  function patternToSopTerm(pattern, vars) {
    const parts = [];
    for (let i = 0; i < pattern.length; i += 1) {
      if (pattern[i] === '1') parts.push(vars[i]);
      else if (pattern[i] === '0') parts.push(`${vars[i]}'`);
    }
    return parts.length ? parts.join('·') : '1';
  }

  function patternToPosTerm(pattern, vars) {
    const parts = [];
    for (let i = 0; i < pattern.length; i += 1) {
      if (pattern[i] === '0') parts.push(vars[i]);
      else if (pattern[i] === '1') parts.push(`${vars[i]}'`);
    }
    if (!parts.length) return '0';
    return parts.length === 1 ? parts[0] : `(${parts.join(' + ')})`;
  }

  function literalCount(pattern) {
    let count = 0;
    for (let i = 0; i < pattern.length; i += 1) {
      if (pattern[i] !== '-') count += 1;
    }
    return count;
  }

  function quineMcCluskey(minterms, varCount) {
    const unique = Array.from(new Set(minterms)).sort((a, b) => a - b);
    const total = 1 << varCount;

    if (unique.length === 0) {
      return {
        isConstant: true,
        constantValue: 0,
        primeImplicants: [],
        essential: [],
        selected: [],
        rounds: []
      };
    }

    if (unique.length === total) {
      return {
        isConstant: true,
        constantValue: 1,
        primeImplicants: [{ pattern: '-'.repeat(varCount), minterms: unique }],
        essential: [{ pattern: '-'.repeat(varCount), minterms: unique }],
        selected: [{ pattern: '-'.repeat(varCount), minterms: unique }],
        rounds: []
      };
    }

    let current = unique.map((m) => ({
      pattern: toBinary(m, varCount),
      minterms: [m],
      used: false
    }));

    const primeMap = new Map();
    const rounds = [];

    while (current.length) {
      const groups = new Map();
      for (const term of current) {
        const ones = countOnes(term.pattern);
        if (!groups.has(ones)) groups.set(ones, []);
        groups.get(ones).push(term);
      }

      const sortedKeys = Array.from(groups.keys()).sort((a, b) => a - b);
      const nextMap = new Map();
      const roundSnapshot = [];

      for (let i = 0; i < sortedKeys.length - 1; i += 1) {
        const k1 = sortedKeys[i];
        const k2 = sortedKeys[i + 1];
        if (k2 !== k1 + 1) continue;
        for (const t1 of groups.get(k1)) {
          for (const t2 of groups.get(k2)) {
            const combined = combinePatterns(t1.pattern, t2.pattern);
            if (combined !== null) {
              t1.used = true;
              t2.used = true;
              if (!nextMap.has(combined)) {
                const merged = Array.from(new Set([...t1.minterms, ...t2.minterms])).sort((a, b) => a - b);
                nextMap.set(combined, { pattern: combined, minterms: merged, used: false });
                roundSnapshot.push({ pattern: combined, minterms: merged });
              }
            }
          }
        }
      }

      for (const term of current) {
        if (!term.used && !primeMap.has(term.pattern)) {
          primeMap.set(term.pattern, {
            pattern: term.pattern,
            minterms: term.minterms.slice()
          });
        }
      }

      if (roundSnapshot.length) rounds.push(roundSnapshot);
      current = Array.from(nextMap.values());
    }

    const primeImplicants = Array.from(primeMap.values()).sort(
      (a, b) => literalCount(a.pattern) - literalCount(b.pattern) || a.pattern.localeCompare(b.pattern)
    );

    // Essential prime implicants
    const covered = new Set();
    const essential = [];
    const selectedSet = new Set();

    for (const m of unique) {
      const matching = primeImplicants
        .map((pi, idx) => ({ pi, idx }))
        .filter(({ pi }) => patternCovers(pi.pattern, m, varCount));
      if (matching.length === 1) {
        const { pi, idx } = matching[0];
        if (!selectedSet.has(idx)) {
          selectedSet.add(idx);
          essential.push(pi);
          for (const cm of pi.minterms) covered.add(cm);
        }
      }
    }

    const remaining = unique.filter((m) => !covered.has(m));
    const selected = [...essential];

    if (remaining.length > 0) {
      const extraIndices = solveMinimumCover(primeImplicants, remaining, varCount, selectedSet);
      for (const idx of extraIndices) {
        selected.push(primeImplicants[idx]);
      }
    }

    return {
      isConstant: false,
      constantValue: null,
      primeImplicants,
      essential,
      selected,
      rounds
    };
  }

  // Petrick's method with greedy fallback for large covers
  function solveMinimumCover(pis, remaining, varCount, alreadySelected) {
    const candidates = pis
      .map((pi, idx) => ({ pi, idx, covers: remaining.filter((m) => patternCovers(pi.pattern, m, varCount)) }))
      .filter((c) => !alreadySelected.has(c.idx) && c.covers.length > 0);

    // Build product-of-sums terms for Petrick's method
    let products = [[]];
    let blewUp = false;

    for (const m of remaining) {
      const covering = candidates.filter((c) => c.covers.includes(m)).map((c) => c.idx);
      const next = [];
      for (const prod of products) {
        for (const idx of covering) {
          const merged = prod.includes(idx) ? prod : [...prod, idx].sort((a, b) => a - b);
          next.push(merged);
        }
      }
      // Deduplicate & keep smallest subsets
      const seen = new Set();
      products = [];
      for (const p of next) {
        const key = p.join(',');
        if (!seen.has(key)) {
          seen.add(key);
          products.push(p);
        }
      }
      if (products.length > 256) {
        blewUp = true;
        break;
      }
    }

    if (!blewUp && products.length) {
      const score = (sol) => {
        const lits = sol.reduce((acc, idx) => acc + literalCount(pis[idx].pattern), 0);
        return sol.length * 1000 + lits;
      };
      products.sort((a, b) => score(a) - score(b));
      return products[0];
    }

    // Greedy fallback
    const uncovered = new Set(remaining);
    const chosen = [];
    while (uncovered.size > 0) {
      candidates.sort((a, b) => {
        const ca = a.covers.filter((m) => uncovered.has(m)).length;
        const cb = b.covers.filter((m) => uncovered.has(m)).length;
        return cb - ca || literalCount(a.pi.pattern) - literalCount(b.pi.pattern);
      });
      const best = candidates.find((c) => c.covers.some((m) => uncovered.has(m)));
      if (!best) break;
      chosen.push(best.idx);
      for (const m of best.covers) uncovered.delete(m);
    }
    return chosen;
  }

  function buildKMap(minterms, vars) {
    const n = vars.length;
    if (n < 2 || n > 4) return null;

    const gray1 = [0, 1];
    const gray2 = [0, 1, 3, 2];
    const mSet = new Set(minterms);

    if (n === 2) {
      return {
        rowVars: [vars[0]],
        colVars: [vars[1]],
        rowLabels: ['0', '1'],
        colLabels: ['0', '1'],
        cells: gray1.map((r) =>
          gray1.map((c) => {
            const idx = (r << 1) | c;
            return { minterm: idx, value: mSet.has(idx) ? 1 : 0, bits: toBinary(idx, 2) };
          })
        )
      };
    }

    if (n === 3) {
      return {
        rowVars: [vars[0]],
        colVars: [vars[1], vars[2]],
        rowLabels: ['0', '1'],
        colLabels: ['00', '01', '11', '10'],
        cells: gray1.map((r) =>
          gray2.map((c) => {
            const idx = (r << 2) | c;
            return { minterm: idx, value: mSet.has(idx) ? 1 : 0, bits: toBinary(idx, 3) };
          })
        )
      };
    }

    return {
      rowVars: [vars[0], vars[1]],
      colVars: [vars[2], vars[3]],
      rowLabels: ['00', '01', '11', '10'],
      colLabels: ['00', '01', '11', '10'],
      cells: gray2.map((r) =>
        gray2.map((c) => {
          const idx = (r << 2) | c;
          return { minterm: idx, value: mSet.has(idx) ? 1 : 0, bits: toBinary(idx, 4) };
        })
      )
    };
  }

  function simplifyFromMinterms(minterms, vars) {
    const varCount = vars.length;
    if (varCount === 0) {
      const val = minterms.includes(0) ? 1 : 0;
      return {
        variables: [],
        minterms: val ? [0] : [],
        maxterms: val ? [] : [0],
        sop: String(val),
        pos: String(val),
        sopTerms: [],
        posTerms: [],
        primeImplicants: [],
        essential: [],
        rounds: [],
        kmap: null,
        simplifiedLiterals: 0,
        simplifiedGates: 0
      };
    }

    if (varCount > 6) {
      throw new Error(`Simplifier supports up to 6 variables (got ${varCount}: ${vars.join(', ')}).`);
    }

    const total = 1 << varCount;
    const minSet = new Set(minterms.filter((m) => m >= 0 && m < total));
    const maxterms = [];
    for (let i = 0; i < total; i += 1) {
      if (!minSet.has(i)) maxterms.push(i);
    }

    const sopQm = quineMcCluskey(Array.from(minSet), varCount);
    const posQm = quineMcCluskey(maxterms, varCount);

    let sop = '0';
    let sopTerms = [];
    if (sopQm.isConstant) {
      sop = String(sopQm.constantValue);
    } else {
      sopTerms = sopQm.selected.map((pi) => ({
        pattern: pi.pattern,
        term: patternToSopTerm(pi.pattern, vars),
        minterms: pi.minterms
      }));
      sop = sopTerms.map((t) => t.term).join(' + ');
    }

    let pos = '1';
    let posTerms = [];
    if (posQm.isConstant) {
      pos = String(posQm.constantValue === 1 ? 0 : 1);
    } else {
      posTerms = posQm.selected.map((pi) => ({
        pattern: pi.pattern,
        term: patternToPosTerm(pi.pattern, vars),
        maxterms: pi.minterms
      }));
      pos = posTerms.map((t) => t.term).join('·');
    }

    const simplifiedLiterals = sopQm.isConstant
      ? 0
      : sopQm.selected.reduce((acc, pi) => acc + literalCount(pi.pattern), 0);

    const simplifiedGates = sopQm.isConstant
      ? 0
      : (sopTerms.length > 1 ? 1 : 0) +
        sopQm.selected.filter((pi) => literalCount(pi.pattern) > 1).length +
        sopQm.selected.reduce((acc, pi) => acc + (pi.pattern.match(/0/g) || []).length, 0);

    return {
      variables: vars.slice(),
      minterms: Array.from(minSet).sort((a, b) => a - b),
      maxterms,
      sop,
      pos,
      sopTerms,
      posTerms,
      primeImplicants: sopQm.primeImplicants.map((pi) => ({
        pattern: pi.pattern,
        term: patternToSopTerm(pi.pattern, vars),
        minterms: pi.minterms
      })),
      essential: sopQm.essential.map((pi) => ({
        pattern: pi.pattern,
        term: patternToSopTerm(pi.pattern, vars),
        minterms: pi.minterms
      })),
      rounds: sopQm.rounds,
      kmap: buildKMap(Array.from(minSet), vars),
      simplifiedLiterals,
      simplifiedGates
    };
  }

  function simplifyExpression(expression) {
    const parser = LogicLab.core.expressionParser;
    const parsed = parser.parseExpression(expression);
    const vars = parsed.variables;
    const total = 1 << vars.length;

    if (vars.length > 6) {
      throw new Error(`Simplifier supports up to 6 variables (got ${vars.length}: ${vars.join(', ')}).`);
    }

    const minterms = [];
    for (let i = 0; i < total; i += 1) {
      const env = {};
      for (let b = 0; b < vars.length; b += 1) {
        env[vars[b]] = (i >> (vars.length - 1 - b)) & 1;
      }
      if (parser.evaluateAst(parsed.ast, env) === 1) {
        minterms.push(i);
      }
    }

    const originalMetrics = parser.countAstMetrics(parsed.ast);
    const result = simplifyFromMinterms(minterms, vars);

    return {
      input: expression,
      normalized: parsed.formatted,
      originalLiterals: originalMetrics.literals,
      originalGates: originalMetrics.gates,
      literalSaved: Math.max(0, originalMetrics.literals - result.simplifiedLiterals),
      ...result
    };
  }

  LogicLab.core.simplifier = {
    quineMcCluskey,
    simplifyFromMinterms,
    simplifyExpression,
    buildKMap,
    patternCovers,
    patternToSopTerm,
    patternToPosTerm
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicLab.core.simplifier;
  }
})(typeof window !== 'undefined' ? window : globalThis);
