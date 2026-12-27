'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { crc32 } = require('node:zlib');
for (const moduleName of ['stats', 'data', 'model', 'charts', 'output']) require('../src/' + moduleName + '.js');

const { axes, compatible, dir, endpoint, frames, gid, group, omission, pairs, sid, subset, synthetic, tid } = MR;
function importRows(input) {
  const { rows, issues } = MRData.parse(MRData.csv(input));
  assert.deepEqual(issues, []);
  return rows;
}
const demo = importRows(synthetic());
const base = synthetic()[0];
const selected = Object.fromEntries(Object.keys(axes).map(axis =>
  [axis, endpoint(demo.find(r => r.axis === axis && r.type === 'continuous'))]));

test('Synthetic fixture has stable scope, coverage and denominators after CSV round trip', () => {
  assert.equal(MRData.csv(demo), MRData.csv(synthetic()));
  assert.equal(demo.length, 234);
  assert.equal(group(demo, sid).size, 18);
  const fs = frames(demo, selected);
  assert.equal(fs.length, 53);
  assert.deepEqual([7, 28, 84].map(day => fs.filter(f => f.r.day === day).length), [18, 18, 17]);
  assert.deepEqual([7, 28, 84].map(day => fs.filter(f => f.r.day === day && f.complete).length), [12, 10, 11]);
  const coverage = Object.fromEntries(Object.keys(axes).map(axis =>
    [axis, fs.filter(f => f.selected[axis]).length]));
  assert.deepEqual(coverage, { defense: 41, injury: 50, myeloma: 47, innate: 53, adaptive: 35 });
  assert.equal(pairs(fs, 'defense', 'injury').length, 39);
  assert.equal(pairs(fs, 'defense', 'myeloma').length, 35);
  assert.equal(pairs(fs, 'innate', 'adaptive').length, 35);
  assert.equal(frames(demo, {}).filter(f => f.complete).length, 40);
  const binary = demo.find(r => r.type === 'binary');
  const alt = frames(demo, { ...selected, defense: endpoint(binary) });
  assert.equal(alt.filter(f => f.complete).length, 7);
  assert.equal(alt.filter(f => f.selected.defense).length, 8);
  assert.ok(alt.every(f => !f.selected.defense || f.selected.defense.fx.metric === 'lnOR'));
  const groups = compatible(demo);
  assert.equal(groups.length, 84);
  assert.deepEqual([1, 2, 3].map(n => groups.filter(c => c.distinct === n).length), [1, 16, 67]);
  assert.equal(groups.filter(c => c.pool).length, 83);
});

test('Pairing requires an exact study, cohort, contrast and day, even across fractional days', () => {
  const injury = { ...base, axis: 'injury', endpoint: 'Second score' };
  const related = [
    { study: 'Other' }, { cohort: 'Other' }, { contrast: 'Other' }, { day: 7.01 }
  ].map(change => ({ ...injury, ...change }));
  const rows = importRows([base, ...related]);
  const fs = frames(rows, {});
  assert.equal(fs.length, 5);
  assert.equal(pairs(fs, 'defense', 'injury').length, 0);
  assert.equal(sid(rows[0]), sid(rows.at(-1)));
  assert.notEqual(tid(rows[0]), tid(rows.at(-1)));
  const linked = frames(importRows([...related, { ...injury, day: '7.0' }, base]), {});
  const match = pairs(linked, 'defense', 'injury');
  assert.equal(match.length, 1);
  assert.equal(match[0].key, tid(base));
  assert.equal(match[0].complete, false);
});

test('Competing endpoints need an explicit choice with matching type and direction', () => {
  const other = { ...base, endpoint: 'Other score', direction: 'lower' };
  const rows = importRows([base, other, ...synthetic().slice(1, 3)]);
  const [ambiguous] = frames(rows, {});
  assert.deepEqual(ambiguous.ambiguous, ['defense']);
  assert.equal(ambiguous.selected.defense, undefined);
  assert.equal(ambiguous.complete, false);
  for (const change of [{ type: 'binary' }, { direction: 'higher' }]) {
    const [f] = frames(rows, { defense: endpoint({ ...other, ...change }) });
    assert.equal(f.selected.defense, undefined);
  }
  const [resolved] = frames(rows, { defense: endpoint(other) });
  assert.equal(resolved.selected.defense, rows[1]);
  assert.equal(resolved.complete, true);
});

test('An interval touching zero remains uncertain and a missing record stays separate', () => {
  const status = (lo, hi) => dir({ fx: { lo, hi } });
  assert.equal(status(0, 1), 'uncertain');
  assert.equal(status(-1, 0), 'uncertain');
  assert.equal(status(0.01, 1), 'positive');
  assert.equal(status(-1, -0.01), 'negative');
  assert.equal(dir(undefined), 'missing');
});

test('Synthesis separates each defining field but permits distinct cohorts from independent studies', () => {
  const changes = [
    { axis: 'innate' }, { endpoint: 'Other' }, { direction: 'lower' }, { day: 28 },
    { type: 'binary', mean1: '', mean0: '', sd1: '', sd0: '', events1: 1, events0: 2 },
    { setting: 'Other' }, { compartment: 'Other' }, { origin: 'Other' }, { infection: 'fungal' },
    { strategy: 'Other' }, { pathway: 'Other' }, { contrast: 'Other' }, { mm_therapy:'Other' }, { infection_detail:'Other' }, { host_node:'Other' }
  ];
  const rows = importRows([base, { ...base, study: 'Independent', cohort: 'Other', source: 'Another table' },
    ...changes.map((change, i) => ({ ...base, ...change, study: 'Study ' + i }))]);
  const groups = compatible(rows);
  assert.equal(groups.length, changes.length + 1);
  assert.equal(groups.filter(c => c.pool).length, 1);
  assert.equal(groups[0].key, gid(base));
  assert.equal(groups[0].pool.k, 2);
  assert.deepEqual(groups[0].list, rows.slice(0, 2));
  assert.ok(groups.slice(1).every(c => c.pool === null && !c.duplicate));
});

test('Repeated study IDs across cohorts block the whole pool until the overlap is resolved', () => {
  for (const study of [base.study, ' sim-01 ', 'ＳＩＭ-01']) {
    const rows = importRows([base, { ...base, study, cohort: 'Second cohort' }, { ...base, study: 'Other' }]);
    const [c] = compatible(rows);
    assert.equal(c.duplicate, true);
    assert.equal(c.distinct, 2);
    assert.equal(c.pool, null);
    assert.deepEqual(omission(c), []);
    const retained = rows.filter(r => sid(r) !== sid(rows[1]));
    const [resolved] = compatible(retained);
    assert.equal(resolved.pool.k, 2);
    assert.deepEqual(omission(resolved), []);
  }
});

test('Every deletion refits the other studies and reports the omitted ID', () => {
  const [c] = compatible(demo);
  const deleted = omission(c);
  assert.equal(deleted.length, 3);
  assert.deepEqual(deleted.map(item => item.study), c.list.map(r => r.study));
  for (const { study, ...fit } of deleted) {
    const remaining = c.list.filter(r => r.study !== study);
    assert.equal(fit.k, 2);
    assert.deepEqual(fit, MRStats.pool(remaining.map(r => ({ ...r.fx, study: r.study }))));
  }
  assert.equal(c.list.length, 3);
  const big = importRows(Array.from({ length: 121 }, (_, i) => ({ ...base, study: String(i) })));
  assert.deepEqual(omission(compatible(big)[0]), []);
});

test('Context filters intersect, match string day labels, and can omit one facet', () => {
  const filters = { day: '28', infection: 'fungal', origin: 'Recruited' };
  const scoped = subset(demo, filters);
  assert.equal(scoped.length, 29);
  assert.equal(group(scoped, sid).size, 6);
  assert.ok(scoped.every(r => r.day === 28 && r.infection === 'fungal' && r.origin === 'Recruited'));
  assert.equal(subset(demo, filters, 'infection').length, 43);
  assert.equal(subset(demo, filters, 'origin').length, 42);
  assert.equal(subset(demo, { day: '28', study: 'SIM-99' }).length, 0);
  assert.equal(subset(demo, { study: '' }).length, demo.length);
});

test('Concordance selects one complete day per comparison and prioritizes opposing intervals', () => {
  const triad = (study, day, values) => values.map((value, i) => ({
    ...base, study, day, axis: ['defense', 'injury', 'myeloma'][i],
    mean1: value, mean0: 0, sd1: 1, sd0: 1
  }));
  const rows = importRows([
    ...triad('A', 0, [3]), ...triad('A', 4, [3, 3, 3]),
    ...triad('A', 7, [-3, -3, -3]), ...triad('A', 12, [3, 3]),
    ...triad('B', 4, [3, 0, -3]), ...triad('C', 4, [3, 0, 3]), ...triad('D', 7, [-3])
  ]);
  const fs = frames(rows, {}).reverse();
  const first = MR.concordance(fs, 'first').find(r => r.study === 'A');
  assert.equal(first.day, 4);
  assert.equal(first.status, 'All above zero');
  const latest = MR.concordance(fs);
  assert.equal(latest.length, 4);
  const result = Object.fromEntries(latest.map(r => [r.study, [r.day, r.complete_days, r.status]]));
  assert.deepEqual(result, {
    A: [7, 2, 'All below zero'], B: [4, 1, 'Opposing intervals'],
    C: [4, 1, 'Unresolved'], D: ['', 0, 'No complete day']
  });
});

test('Review shifts are limited to changed groups and only compare two estimable pooled means', () => {
  const [c] = compatible(demo);
  assert.deepEqual(MR.decisions(c.list, [c]), []);
  const [next] = compatible(c.list.slice(1));
  const [change] = MR.decisions(c.list, [next]);
  assert.deepEqual([change.from, change.to, change.before_k, change.after_k], ['Estimated', 'Estimated', 3, 2]);
  assert.equal(change.shift, next.pool.est - c.pool.est);
  const [single] = MR.decisions(c.list, compatible(c.list.slice(0, 1)));
  assert.equal(single.to, 'Single study');
  assert.equal(single.shift, null);
  const [removed] = MR.decisions(c.list, []);
  assert.equal(removed.to, 'No retained data');
  assert.equal(removed.after_k, 0);
  assert.equal(removed.shift, null);
  const [resolved] = MR.decisions([...c.list, { ...c.list[0], cohort: 'Overlap' }], [c]);
  assert.deepEqual([resolved.from, resolved.to, resolved.shift], ['Repeated study', 'Estimated', null]);
});

// Construct a report from a known retained subset, independently of any DOM.
function workspace(input, filters, held, picks) {
  const all = subset(input, filters);
  const rows = all.filter(r => !held.includes(sid(r)));
  const fs = frames(rows, picks);
  const pp = pairs(fs, 'defense', 'injury');
  const focus = pp[0]?.key || '';
  const series = pp[0]?.series || '';
  const cs = compatible(rows);
  const s = { name: 'QA', demo: true, rows: input, held, notes: {}, filters, picks, x: 'defense', y: 'injury',
    focus, series, tab: 'plane', poolKey: cs[0]?.key || '', by: 'setting', across: 'infection', when: 'last' };
  const v = { all, rows, fs, pairs: pp, picks, cs, current: cs[0], sf: fs.filter(f => f.series === series) };
  return { s, v };
}

// Read the uncompressed ZIP in memory and check each local record against its directory entry.
async function unzip(blob) {
  assert.equal(blob.type, 'application/zip');
  const b = Buffer.from(await blob.arrayBuffer());
  const end = b.length - 22;
  assert.equal(b.readUInt32LE(end), 0x06054b50);
  const files = {};
  let p = b.readUInt32LE(end + 16);
  const n = b.readUInt16LE(end + 10);
  for (let i = 0; i < n; i++) {
    assert.equal(b.readUInt32LE(p), 0x02014b50);
    const start = b.readUInt32LE(p + 42);
    const length = b.readUInt16LE(p + 28);
    const name = b.toString('utf8', p + 46, p + 46 + length);
    assert.equal(b.readUInt32LE(start), 0x04034b50);
    assert.equal(b.readUInt16LE(start + 8), 0);
    assert.equal(b.toString('utf8', start + 30, start + 30 + length), name);
    const data = start + 30 + length + b.readUInt16LE(start + 28);
    const content = b.subarray(data, data + b.readUInt32LE(p + 24));
    if (crc32) assert.equal(crc32(content), b.readUInt32LE(p + 16), name);
    files[name] = content.toString('utf8');
    p += 46 + length + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  assert.equal(p, end);
  assert.equal(Object.keys(files).length, n);
  return files;
}

test('Report bundle retains review provenance while excluding held and out-of-scope readouts from analysis', async () => {
  const key = sid(demo.find(r => r.study === 'SIM-02'));
  const { s, v } = workspace(demo, { infection: 'fungal' }, [key], selected);
  s.notes[key] = '=Review overlap';
  const files = await unzip(MROut.bundle(s, v));
  const reopened = JSON.parse(files['Reopen.json']);
  assert.deepEqual(reopened, JSON.parse(MROut.project(s)));
  assert.deepEqual(reopened.held, [key]);
  assert.equal(reopened.notes[key], s.notes[key]);
  assert.deepEqual(reopened.filters, s.filters);
  assert.deepEqual(reopened.picks, selected);
  assert.deepEqual(MRData.parse(reopened.csv), { rows: demo, issues: [] });
  assert.deepEqual(MRData.parse(files['Original-fields.csv']), { rows: demo, issues: [] });
  // This fixture has no embedded newlines in any field.
  const n = name => files[name].trimEnd().split(/\r?\n/).length - 1;
  assert.equal(n('Retained-effects.csv'), 103);
  assert.equal(n('Review.csv'), 18);
  assert.equal(n('Linked-days.csv'), 23);
  assert.equal(n('Concordance.csv'), 8);
  assert.equal(n('Review-shifts.csv'), 14);
  assert.equal(n('Synthesis.csv'), 42);
  assert.equal(n('Leave-one-out.csv'), 3);
  assert.match(files['Review.csv'], /SIM-02,[^\r\n]+,true,'=Review overlap/);
  for (const name of ['Retained-effects.csv', 'Linked-days.csv', 'Leave-one-out.csv']) {
    assert.doesNotMatch(files[name], /SIM-02|SIM-01,/);
  }
  assert.match(files['Report.html'], /103 readouts from 8 studies/);
  assert.match(files['Report.html'], /12 complete/);
  assert.match(files['Report.html'], /SYNTHETIC DEMONSTRATION/);
  for (const name of ['Paired-effects.svg', 'Immune-course.svg', 'Forest.svg']) {
    assert.match(files[name], /^<svg\b/);
    assert.doesNotMatch(files[name], /NaN|Infinity|undefined/);
  }
});

test('Empty retained scope keeps a review record and produces no stale figures or deletions', async () => {
  const { s, v } = workspace(demo, { study: base.study }, [sid(base)], selected);
  const files = await unzip(MROut.bundle(s, v));
  assert.equal(Object.keys(files).some(name => name.endsWith('.svg')), false);
  assert.ok(!('Leave-one-out.csv' in files));
  assert.match(files['Report.html'], /No matched pairs/);
  assert.match(files['Review.csv'], /SIM-01,[^\r\n]+,true,/);
  assert.equal(files['Retained-effects.csv'].trim().split(/\r?\n/).length, 1);
});

test('Report and SVG labels escape imported markup and preserve Unicode', () => {
  const label = 'A <tag> & "β"';
  const fixture = importRows(synthetic().slice(0, 3).map(r => ({ ...r, study: label, source: label })));
  const { s, v } = workspace(fixture, {}, [], selected);
  s.name = label;
  s.notes[sid(fixture[0])] = label;
  for (const text of [MROut.report(s, v), MRView.plane(v.pairs, s.x, s.y, s.focus),
    MRView.course(v.sf, s.focus), MRView.forest(v.current)]) {
    assert.doesNotMatch(text, /<tag>/);
    assert.match(text, /A &lt;tag&gt; &amp;/);
    assert.match(text, /β/);
  }
});
