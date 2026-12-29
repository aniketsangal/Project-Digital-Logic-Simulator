'use strict';

const assert = require('assert');
const path = require('path');

// Load core LogicLab modules in deterministic browser order into globalThis
const rootDir = path.resolve(__dirname, '..');
const modulesToLoad = [
  'js/namespace.js',
  'js/constants.js',
  'js/utils/id.js',
  'js/utils/geometry.js',
  'js/core/gates.js',
  'js/core/graph.js',
  'js/core/simulator.js',
  'js/core/truth-table.js',
  'js/core/expression-parser.js',
  'js/core/simplifier.js',
  'js/core/circuit-extractor.js',
  'js/core/synthesizer.js',
  'js/core/history.js',
  'js/storage/serializers.js',
  'js/storage/storage.js',
  'js/presets/basic-gates.js',
  'js/presets/adders.js',
  'js/presets/combinational.js'
];

for (const rel of modulesToLoad) {
  require(path.join(rootDir, rel));
}

const suites = [
  './gates.test.js',
  './simulator.test.js',
  './parser.test.js',
  './simplifier.test.js',
  './storage.test.js',
  './presets.test.js'
];

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.message}`);
  }
}

for (const suite of suites) {
  console.log(`\n${suite}`);
  const runSuite = require(suite);
  runSuite({ test, assert, LogicLab: globalThis.LogicLab });
}

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
