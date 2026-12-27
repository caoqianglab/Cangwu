'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/stats.js');
require('../src/data.js');
const { fields, parse, csv } = globalThis.MRData;

// Synthetic aggregate fixtures only.
const base = {
  study: 'Report A', cohort: 'Group 1', setting: 'Relapsed', compartment: 'Marrow',
  origin: 'Resident', infection: 'bacterial', strategy: 'Class A', pathway: 'Reported pathway',
  contrast: 'A vs reference', day: '7', axis: 'injury', endpoint: 'Change in score',
  direction: 'lower', type: 'continuous', n1: '30', n0: '24',
  mean1: '-1.2', sd1: '2.4', mean0: '0', sd0: '2', events1: '', events0: '', source: 'Table 2', mm_therapy: '', infection_detail: '', host_node: '', sd_diff: ''
};
const binary = {
  ...base, type: 'binary', axis: 'defense', endpoint: 'Response', direction: 'higher',
  mean1: '', sd1: '', mean0: '', sd0: '', events1: '9', events0: '0'
};
const one = (overrides, template = base) => parse(csv([{ ...template, ...overrides }]));

test('canonical order and mixed outcome round trip with UTF-8 BOM and multiline CSV', () => {
  assert.deepEqual(fields, Object.keys(base));
  const first = { ...base, source: 'Table β "A", p. 3\r\nSecond line; final column', day: '0.5' };
  const { rows, issues } = parse('\ufeff' + csv([first, binary]));
  assert.deepEqual(issues, []);
  assert.deepEqual(rows.map(r => r.line), [2, 4]);
  assert.deepEqual(rows[0], { ...first, day: 0.5, line: 2, fx: MRStats.effect(first) });
  assert.equal(rows[1].fx.corrected, true);
  assert.equal(csv(rows), csv([first, binary]));
});

test('reordered TSV and semicolon headers, omitted unused columns, trimming and normalized enums', () => {
  for (const [sep, newline, fixture] of [['\t', '\n', binary], [';', '\r', base]]) {
    const keys = fields.filter(key => fixture[key] && key !== 'source').reverse();
    const header = keys.map(k => ' "' + k.toUpperCase() + '" ').join(sep);
    const item = { ...fixture, infection: 'FUNGAL', axis: ' InNaTE ', direction: 'HiGhEr',
      type: fixture.type.toUpperCase(), study: ' Report ' + sep + ' A ' };
    const body = keys.map(k => ' "' + item[k] + '" ').join(sep);
    const { rows, issues } = parse(newline + header + newline + newline + body);
    assert.deepEqual(issues, []);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0], { ...fixture, study: item.study.trim(), source: '', line: 4,
      day: 7, infection: 'fungal', axis: 'innate', direction: 'higher', fx: rows[0].fx });
  }
});

test('invalid files and headers give actionable errors', () => {
  for (const [text, expected] of [
    [null, /UTF-8/], ['\0\0', /UTF-8/], ['\ufeff \r\n', /empty/],
    ['study|cohort', /comma/], [csv([]), /no outcome rows/],
    [csv([base], [...fields, 'STUDY']), /duplicate.*study/i],
    [csv([base], [...fields, 'unknown']), /unknown column/i],
    [csv([base], [...fields, '']), /empty column/i],
    [csv([base], fields.filter(k => k !== 'contrast')), /missing.*contrast/i],
    [csv([base], fields.filter(k => k !== 'sd0')), /missing.*sd0/i],
    [csv([base, binary], fields.filter(k => k !== 'events1')), /missing.*events1/i],
    [csv([]) + '"a\nb', /unclosed.*line 2/i],
    [csv([]) + 'a"b', /unexpected quote.*line 2/i],
    [csv([]) + '"a"oops', /closing quote.*line 2/i]
  ]) assert.throws(() => parse(text), expected);
});

test('ragged, all-empty and quoted-empty records each give issues on their physical lines', () => {
  const { rows, issues } = parse(csv([base]) + '\r\nshort,row\r\n' +
    ','.repeat(fields.length - 1) + '\n""\n' + csv([binary]).split('\r\n')[1] + ',extra');
  assert.equal(rows.length, 1);
  assert.deepEqual([...new Set(issues.map(i => i.line))], [4, 5, 6, 7]);
  assert.ok(issues.every(i => i.field && i.message));
});

test('required strings, enums and strict finite arm data report the offending fields', () => {
  const invalid = {
    study: [' '], cohort: [''], setting: [''], compartment: [''], origin: [''], infection: ['', 'viral'],
    strategy: [''], pathway: [''], contrast: [''], day: ['', '-0.1', '3 days', 'Infinity', '0x20', '1e-500'],
    axis: ['', 'unknown'], endpoint: [' '], direction: ['', 'high'], type: ['', 'other'],
    n1: ['', '1', '3.5', '9007199254740993'], n0: ['0', '-3'], mean1: ['', '0x10', 'NaN', '1e999'],
    sd1: ['-1', ''], mean0: ['1,000', '1.0x'], sd0: ['Infinity'], events1: ['0'], events0: ['1']
  };
  const invalidBinary = {
    n1: ['0'], events1: ['', '-1', '1.5', '31'], events0: ['25', 'NaN'],
    sd1: ['0'], sd0: ['2'], mean1: ['1'], mean0: ['0']
  };
  for (const [fixture, cases] of [[base, invalid], [binary, invalidBinary]]) {
    for (const [field, values] of Object.entries(cases)) {
      for (const value of values) {
        const { rows, issues } = one({ [field]: value }, fixture);
        assert.equal(rows.length, 0);
        assert.ok(issues.some(i => i.field === field && i.line === 2), field + ' = ' + value);
      }
    }
  }
  assert.deepEqual(one({ day: '0', mean1: '-.5e+1', sd1: '0', mean0: '+.7', infection: 'Parasitic' }).issues, []);
  assert.deepEqual(one({ n1: '1', events1: '1', events0: '10' }, binary).issues, []);
});

test('effect errors exclude that record without reserving its outcome key', () => {
  const { rows, issues } = parse(csv([{ ...base, sd0: '0', sd1: '0' }, base]));
  assert.deepEqual(rows.map(r => r.line), [3]);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].field, 'effect');
  assert.ok(issues[0].message);
});

test('duplicate outcomes use numeric day and normalized axis but allow different endpoints', () => {
  const { rows, issues } = parse(csv([base, { ...base, day: '7.0', axis: 'INJURY', source: 'Table 3' },
    { ...base, endpoint: 'Other score' }, { ...base, axis: 'adaptive' },
    { ...base, day: '14' }, { ...base, cohort: 'Group 2', origin: 'Other' }]));
  assert.deepEqual(rows.map(r => r.line), [2, 4, 5, 6, 7]);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].line, 3);
  assert.match(issues[0].message, /duplicate.*line 2/i);
});

test('all six comparison descriptors stay consistent across days and axes', () => {
  const changed = ['setting', 'compartment', 'origin', 'infection', 'strategy', 'pathway'];
  const other = { ...binary, day: 14 };
  const bad = changed.map(key => ({ ...other, [key]: key === 'infection' ? 'fungal' : 'Different' }));
  const { rows, issues } = parse(csv([base, ...bad, other, { ...bad[0], contrast: 'B vs C' }]));
  assert.deepEqual(rows.map(r => r.line), [2, 9, 10]);
  assert.deepEqual(issues.map(i => i.field), changed);
  assert.ok(issues.every(i => /line 2/.test(i.message)));
});

test('rejects formula-like text on import and guards every export cell, including custom headers', () => {
  for (const value of ['=1+1', '  +SUM(1)', '-2+3', '@name', '\t=3', '\u200b@x', '＝1+2']) {
    const input = csv([base]).replace('Table 2', '"' + value + '"');
    const { rows, issues } = parse(input);
    assert.equal(rows.length, 0);
    assert.equal(issues[0].field, 'source');
    assert.match(csv([{ x: value }], ['x']), /^x\r\n"?'/);
  }
  assert.equal(csv([{ '=name': '-3.25e-4', lo: -2, hi: 0 }], ['=name', 'lo', 'hi']),
    "'=name,lo,hi\r\n-3.25e-4,-2,0\r\n");
});
