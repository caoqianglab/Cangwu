'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/stats.js');
require('../src/data.js');
const { effect, pool } = MRStats;
const { parse, csv, fields } = MRData;

const base = {
  study: 'Study 1', cohort: 'A', setting: 'Example', compartment: 'A',
  origin: 'A', infection: 'unmeasured', strategy: 'A', pathway: 'A',
  contrast: 'A vs B', day: '7', axis: 'injury', endpoint: 'Score',
  direction: 'higher', type: 'continuous', n1: 10, n0: 10,
  mean1: 9, mean0: 12, sd1: 4, sd0: 5
};
const paired = { ...base, type: 'paired', direction: 'as_reported', sd_diff: 3 };
const binary = {
  ...base, type: 'binary', events1: 3, events0: 4,
  mean1: '', mean0: '', sd1: '', sd0: ''
};
const imported = row => parse(csv([row]));
const fit = points => pool(points.map(([est, se], study) => ({ study, est, se, metric: 'g' })));
function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= Math.abs(expected) * tolerance,
    'Expected ' + expected + ', got ' + actual);
}

test('Paired differences use the raw signed change, within-pair SE and Student interval', () => {
  const { rows, issues } = imported(paired);
  assert.deepEqual(issues, []);
  assert.equal(rows[0].infection, 'unmeasured');
  const f = rows[0].fx;
  assert.equal(f.metric, 'MDpaired');
  assert.equal(f.corrected, false);
  assert.equal(f.est, -3);
  near(f.se, 3 / Math.sqrt(10));
  // scipy.stats.t.interval(.95, 9, loc=-3, scale=3/sqrt(10))
  near(f.lo, -5.146070717911995);
  near(f.hi, -0.8539292820880058);
  const reversed = effect({ ...paired, mean1: 12, mean0: 9 });
  near(reversed.lo, -f.hi);
  near(reversed.hi, -f.lo);
  assert.throws(() => pool([{ study: 'A', ...f }, { study: 'B', ...f }]), /metric/);
});

test('The paired column is required only on paired rows and omitted in legacy files', () => {
  const previous = fields.slice(0, -1);
  assert.equal(fields.at(-1), 'sd_diff');
  assert.equal(parse(csv([base], previous)).rows[0].sd_diff, '');
  assert.throws(() => parse(csv([paired], previous)), /sd_diff/);
  for (const row of [base, binary]) {
    assert.equal(imported({ ...row, sd_diff: 3 }).issues[0].field, 'sd_diff');
    assert.equal(imported({ ...row, direction: 'as_reported' }).issues[0].field, 'direction');
    assert.throws(() => effect({ ...row, direction: 'as_reported' }), /direction/);
  }
  const records = [paired, { ...base, endpoint: 'Second score' }];
  const { rows, issues } = parse(csv(records));
  assert.deepEqual(issues, []);
  assert.equal(csv(rows), csv(records));
});

test('Paired inputs require matching counts, neutral direction and a feasible positive difference SD', () => {
  for (const [field, values] of Object.entries({
    direction: ['lower', 'higher'], n0: [9, 1], sd_diff: ['', 0, -2, 0.99, 9.01, 'Infinity']
  })) {
    for (const value of values) {
      const row = { ...paired, [field]: value };
      assert.throws(() => effect(row));
      const { rows, issues } = imported(row);
      assert.equal(rows.length, 0);
      assert.ok(issues.some(issue => issue.field === field));
    }
  }
  for (const [sd1, sd0, sd_diff] of [[0, 2, 2], [0.4, 0.1, 0.3], [4, 5, 9], [4, 5, 1]]) {
    assert.deepEqual(imported({ ...paired, sd1, sd0, sd_diff }).issues, []);
  }
  assert.throws(() => effect({ ...paired, sd1: 0, sd0: 0 }), /sd_diff/);
});

test('Paired t values match SciPy at minimum df, across the expansion boundary and for large counts', () => {
  for (const [df, t] of [[1, 12.706204736174694], [1023, 1.9622856196472682],
    [1024, 1.962283349789597], [1025, 1.9622810843660596],
    [1000000, 1.9599663568141068], [Number.MAX_SAFE_INTEGER - 1, 1.9599639845400545]]) {
    const f = effect({ ...paired, mean1: 12, n0: df + 1, n1: df + 1 });
    near(f.hi / f.se, t);
  }
});

test('Days preserve their decimal identity and equivalent spellings still match', () => {
  for (const day of ['7.00000000000000001', '9007199254740993', '3e-324', '1e-500']) {
    const { rows, issues } = parse(csv([base, { ...base, day, axis: 'adaptive' }]));
    assert.equal(rows.length, 1);
    assert.equal(issues[0].field, 'day');
  }
  for (const day of ['+.700e+1', '0007.0', '70e-1']) {
    assert.match(parse(csv([base, { ...base, day }])).issues[0].message, /Duplicate/);
  }
  for (const day of ['-0', '.1', '1e-300', '1e300', '0.30000000000000004']) {
    assert.equal(imported({ ...base, day }).rows[0].day, Number(day) || 0);
  }
});

test('Rounded fractions cannot masquerade as whole sample or event counts', () => {
  for (const field of ['n0', 'n1', 'events0', 'events1']) {
    for (const value of ['2.0000000000000001', '299999999999999999e-17', '9007199254740990.9']) {
      const row = { ...binary, n1: Number.MAX_SAFE_INTEGER, n0: Number.MAX_SAFE_INTEGER, [field]: value };
      assert.throws(() => effect(row), new RegExp(field));
      assert.equal(imported(row).issues[0].field, field);
    }
  }
  assert.deepEqual(imported({ ...binary, n1: '1.00e1', events0: '0400e-2' }).issues, []);
});

test('Continuous effects are scale invariant near binary64 limits', () => {
  for (const x of [1, Number.MIN_VALUE, 1e-323, 1e308, Number.MAX_VALUE]) {
    const f = effect({ ...base, n1: 2, n0: 2, mean1: x, mean0: -x, sd1: x, sd0: x });
    near(f.est, 2 / Math.sqrt(Math.PI));
  }
  assert.throws(() => effect({ ...base, mean1: 1e-250, mean0: 0, sd1: 1e250, sd0: 1e250 }), /range/);
});

test('Exact cross products retain differences of a single unit in large odds ratios', () => {
  const x = 1e15;
  const f = effect({ ...binary, n1: 2*x+1, n0: 2*x-1, events1: x, events0: x-1 });
  near(f.est, 1e-30);
});

test('A low-precision outlier cannot erase the precise mean or change heterogeneity by input order', () => {
  const points = [[1e120, 1e119], ...Array(101).fill([0.2, 0.05])];
  for (const f of [fit(points), fit(points.reverse())]) {
    near(f.est, 0.2);
    near(f.se, 0.05 / Math.sqrt(101));
    near(f.q, 100);
    assert.equal(f.tau2, 0);
    assert.equal(f.i2, 0);
  }
});

test('Pooling handles translated data, very small SE and near-limit finite between-study variance', () => {
  const shifted = fit([[1e16, 1], [1e16 + 2, 1]]);
  near(shifted.q, 2);
  near(shifted.tau2, 1);
  near(shifted.se, 1);
  near(fit([[0, 1e-160], [0, 1e-160]]).se, 1e-160 / Math.sqrt(2));
  const large = fit([[1e154, 5e153], [-1e154, 5e153]]);
  near(large.q, 8);
  near(large.tau2, 1.75e308);
  near(large.se, 1e154);
});

test('Wide or malformed rows preserve line numbers and imports enforce the workspace row budget', () => {
  const row = { ...base, source: 'Text ""\r\n😀,quoted;\nline' };
  const { rows, issues } = parse(csv([row]) + ','.repeat(50000) + '\n' + csv([binary]).split('\r\n')[1]);
  assert.equal(rows[0].source, row.source);
  assert.equal(issues[0].line, 5);
  assert.match(issues[0].message, /50001/);
  assert.equal(issues[1].line, 6);
  assert.throws(() => parse(csv([]) + 'x\n'.repeat(25001)), /25,000/);
  assert.throws(() => parse(csv([base]) + '\ud800'), /UTF-8/);
  assert.equal(imported({ ...base, study: '\u200b' }).issues[0].field, 'study');
  assert.equal(imported({ ...base, mean1: '1'.repeat(50000) + 'x' }).issues[0].field, 'mean1');
});
