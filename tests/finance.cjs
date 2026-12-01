const assert = require('node:assert/strict');
const { pv, fv, npv, bestMix } = require('../js/finance.js');

let passed = 0;

function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${expected}, received ${actual}`
  );
}

test('Present value', () => {
  near(pv(110, 0.1, 1), 100);
});

test('Future value', () => {
  near(fv(100, 0.1, 2), 121);
});

test('Zero discount rate', () => {
  near(pv(100, 0, 5), 100);
  near(fv(100, 0, 5), 100);
});

test('PV and FV consistency', () => {
  near(pv(fv(25, 0.08, 4), 0.08, 4), 25);
});

test('Positive NPV', () => {
  near(npv(10, [6, 6], 0), 2);
});

test('Negative NPV', () => {
  near(npv(10, [3, 3], 0), -4);
});

test('Zero NPV', () => {
  near(npv(10, [11], 0.1), 0);
});

test('Negative cash flows', () => {
  near(npv(10, [15, -3], 0), 2);
});

test('No future cash flows', () => {
  near(npv(10, [], 0.1), -10);
});

test('Investment Lab default example', () => {
  near(
    npv(10, [3, 3, 3, 3, 3], 0.1),
    1.37236030822534
  );
});

test('Higher discount rate reduces positive cash flow NPV', () => {
  const flows = [3, 3, 3, 3, 3];

  assert.ok(
    npv(10, flows, 0.05) >
    npv(10, flows, 0.15)
  );
});

const projects = [
  {
    name: 'Simulator',
    cost: 6,
    flows: [14]
  },
  {
    name: 'Factory',
    cost: 5,
    flows: [12]
  },
  {
    name: 'Telemetry',
    cost: 5,
    flows: [12]
  },
  {
    name: 'Logistics',
    cost: 2,
    flows: [1]
  }
];

test('Optimal combination under budget', () => {
  const result = bestMix(projects, 10, 0);

  assert.deepEqual(
    result.names,
    ['Factory', 'Telemetry']
  );

  near(result.cost, 10);
  near(result.value, 14);
});

test('Zero budget', () => {
  const result = bestMix(projects, 0, 0);

  assert.deepEqual(result.names, []);
  near(result.cost, 0);
  near(result.value, 0);
});

test('Negative NPV project excluded', () => {
  const result = bestMix([
    {
      name: 'Unprofitable project',
      cost: 5,
      flows: [2]
    }
  ], 10, 0);

  assert.deepEqual(result.names, []);
  near(result.value, 0);
});

test('Lower cost preferred for equal NPV', () => {
  const result = bestMix([
    {
      name: 'Project A',
      cost: 5,
      flows: [10]
    },
    {
      name: 'Project B',
      cost: 4,
      flows: [9]
    }
  ], 5, 0);

  assert.deepEqual(result.names, ['Project B']);
  near(result.cost, 4);
  near(result.value, 5);
});

console.log(`\n${passed} finance tests passed.`);