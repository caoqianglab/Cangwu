'use strict';

// Run from any directory with Node.js, Playwright and Google Chrome.
// The two illustrations use only the built-in synthetic demonstration.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
for (const moduleName of ['stats', 'data', 'model']) require('../src/' + moduleName + '.js');

const directory = path.resolve(__dirname, '../docs/figures');
const {rows, issues} = MRData.parse(MRData.csv(MR.synthetic()));
assert.deepEqual(issues, []);
const axes = ['defense', 'injury', 'myeloma', 'innate', 'adaptive'];
const study = 'SIM-16', cohort = 'MM-D', day = 28;
const target = rows.find(r => r.study === study && r.cohort === cohort && r.axis === 'defense' && r.day === day);
const series = MR.frames(rows.filter(r => MR.sid(r) === MR.sid(target)), {});
const current = series.find(f => f.r.day === day);
const group = MR.compatible(rows).find(c => c.key === MR.gid(target));
const omissions = MR.omission(group);
assert.deepEqual(series.map(f => f.r.day), [7, 28, 84]);
assert.ok(series.every(f => f.complete && f.selected.innate));
assert.ok(!series[0].selected.adaptive && series.slice(1).every(f => f.selected.adaptive));
assert.ok(series.every(f => f.rr.every(r => r.fx.metric === 'g')));
assert.equal(group.pool.k, 3);
assert.ok(group.pool.lo > 0 && omissions.length === 3);
assert.ok(omissions.every(f => f.est > 0 && f.lo < 0 && f.hi > 0));

const number = x => x.toFixed(2).replace('-', '−');
const interval = f => '[' + number(f.lo) + ', ' + number(f.hi) + ']';
const xml = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const coord = x => +x.toFixed(2);
const width = 1160;
let ink;
function start(height, title, desc) {
  ink = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">`,
    `<title id="title">${xml(title)}</title>`, `<desc id="desc">${xml(desc)}</desc>`,
    '<rect width="100%" height="100%" fill="white"/>',
    '<g stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" font-family="Times New Roman">'
  ];
}
function finish() {
  return [...ink, '</g>', '</svg>', ''].join('\n');
}
function text(x, y, s, size = 23, style = '', align = 'middle') {
  const b = style.includes('b') ? ' font-weight="bold"' : '';
  const i = style.includes('i') ? ' font-style="italic"' : '';
  ink.push(`<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}"${b}${i} fill="black" stroke="none">${xml(s)}</text>`);
}
function line(d, sw = 2, fill = 'none', dash = '') {
  ink.push(`<path d="${d}" stroke-width="${sw}" fill="${fill}"${dash ? ' stroke-dasharray="' + dash + '"' : ''}/>`);
}
function rect(x, y, w, h, r = 0, sw = 2, fill = 'white') {
  ink.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" stroke-width="${sw}" fill="${fill}"/>`);
}
function circle(x, y, r, sw = 2, fill = 'white') {
  ink.push(`<circle cx="${x}" cy="${y}" r="${r}" stroke-width="${sw}" fill="${fill}"/>`);
}
function rule(y, from = 25, to = 1135, w = 1.4) {
  line(`M${from} ${y}H${to}`, w);
}
function arrow(x1, x2, y) {
  rule(y, x1, x2 - 9, 2.2);
  line(`M${x2 - 12} ${y - 6}l12 6-12 6Z`, 1, 'black');
}
function heading(letter, title, y, note = '') {
  text(25, y, letter, 36, 'bi', 'start');
  text(66, y, title, 31, 'b', 'start');
  if (note) text(1134, y, note, 23, 'i', 'end');
  rule(y + 16, 25, 1135, 1.7);
}
function icon(name, x, y, scale = 1) {
  ink.push(`<g transform="translate(${x} ${y}) scale(${scale})">`);
  drawings[name]();
  ink.push('</g>');
}

// Line drawings use local coordinates centred on the mark.
const drawings = {
  table() {
    rect(-18, -27, 40, 46, 2);
    rect(-24, -20, 40, 47, 2);
    line('M-17-12H6M-17-5H-3', 2.2);
    rect(-17, 2, 26, 18, 0, 1.5);
    line('M-17 8H9M-17 14H9M-8 2V20M1 2V20', 1.5);
  },
  link() {
    for (const s of [1, -1]) {
      ink.push(`<g transform="scale(${s})">`);
      line('M-4-11L6-21A11 11 0 0 1 22-5L10 7Q3 13-4 7', 3.3);
      line('M-19-7L-25-9M-14-14L-19-20M-7-19L-8-25', 2.3);
      ink.push('</g>');
    }
    line('M-10 10L10-10', 3.5);
  },
  select() {
    for (const y of [-18, 0, 18]) {
      rect(-24, y - 6, 12, 12, 1, 2);
      rule(y, -3, y === 0 ? 24 : 16, 2.3);
    }
    line('M-22-1L-17 4L-7-8', 2.8);
  },
  defense() {
    line('M0-24Q12-17 21-17C22 7 13 17 0 24C-13 17-22 7-21-17Q-12-17 0-24Z', 2.4);
    circle(0, -1, 7, 1.9);
    for (let i = 0; i < 8; i++) {
      ink.push(`<g transform="translate(0 -1) rotate(${i * 45})">`);
      line('M0-7V-11M-1.4-11H1.4', 1.7);
      ink.push('</g>');
    }
    circle(-2, -3, 1, 1, 'black');
    circle(2, 1, 1, 1, 'black');
  },
  injury() {
    line('M-26-11Q-20-17-13-11L-12 8Q-18 16-25 9ZM-10-11Q-4-15 3-9L3 9Q-4 14-10 9ZM6-10Q11-15 17-10L19 7Q15 14 7 10ZM20-9Q25-14 28-12M22 8Q26 13 29 9', 2.1);
    for (const x of [-19, -4, 12]) {
      ink.push(`<ellipse cx="${x}" cy="3" rx="3.3" ry="4.6" stroke-width="1.6"/>`);
    }
    line('M-27 16Q-17 21 0 17T28 16M-23-17L-22-21M-17-17L-16-21M-9-16L-8-20M-2-16L-1-20M6-15L7-19M13-16L14-20M20-15L21-19', 1.8);
  },
  myeloma() {
    line('M-21 5C-24-7-13-20-1-22C15-25 25-14 23 1C21 14 10 23-5 22C-15 22-21 15-21 5Z', 2.3);
    circle(-6, 5, 11, 2.1);
    for (let i = 0; i < 7; i++) {
      ink.push(`<g transform="translate(-6 5) rotate(${i * 360 / 7})">`);
      line('M0-9V-6', 2.7);
      ink.push('</g>');
    }
    line('M-4-15Q11-20 17-8M-3-11Q9-16 14-6M7 14Q17 9 17-1M9 8Q13 5 13 1', 1.6);
  },
  innate() {
    line('M-14-15C-14-25-8-24-5-19S4-22 9-24S9-16 14-15S26-20 24-15S19-8 24-4S30 2 24 4S17 6 20 12S21 20 14 17S7 17 4 21S-1 26-4 20S-13 22-18 20S-14 13-21 11S-29 7-24 3S-20-4-25-9S-24-17-20-14S-14-10-14-15Z', 2.2);
    line('M-6-9C-15-6-14 10-3 13C4 16 12 11 9 6C6 2 3 7-1 1S1-12-6-9Z', 1.9);
    circle(10, -8, 5, 1.7);
    line('M8-7L11-9', 2);
    circle(-14, -6, 1.7, 1.4);
    circle(-6, -15, 1.6, 1.3);
    circle(16, 1, 1.7, 1.3);
  },
  adaptive() {
    circle(0, 0, 18, 2.2);
    circle(-2, 1, 12.8, 1.9);
    line('M-10 1Q-9-5-4-7M3 9Q7 6 7 3', 1.8);
    for (const angle of [0, 45, 90, 135, 180, 225, 270, 315]) {
      ink.push(`<g transform="rotate(${angle})">`);
      line('M0-18V-23L-3-26M0-23L3-26', 1.8);
      ink.push('</g>');
    }
  },
  review() {
    rect(-23, -25, 36, 48, 2);
    line('M-16-16H6M-16-8H-2M-16 0H-8M-16 8H-9', 1.9);
    circle(9, 6, 14, 2.5);
    line('M19 17L28 26', 4);
    line('M2 6L7 11L16 1', 2.5);
  },
  forest() {
    line('M-26-22V24H27M-4-24V20', 1.7);
    line('M-17-17H13M-10-7H23M-20 3H8', 1.9);
    for (const [x, y] of [[0,-17],[8,-7],[-9,3]]) rect(x-2.5, y-2.5, 5, 5, 0, 1.2, 'black');
    line('M-12 14L2 9L16 14L2 19Z', 1.7, 'white');
  },
  save() {
    line('M-25 2V-17H-9L-4-11H22V1M-25 1V23H25V1H14L9 8H-9L-14 1Z', 2.2);
    line('M1-26V-1M-5-7L1-1L7-7', 2.7);
    rule(15, -5, 5, 2);
  }
};

function horizontalAxis(x, ticks, top, bottom) {
  for (const v of ticks) {
    const t = coord(x(v));
    line(`M${t} ${top}V${bottom}`, v ? 1.05 : 1.8, 'none', v ? '2 6' : '');
    line(`M${t} ${bottom}v6`, 1.5);
    text(t, bottom + 29, String(v).replace('-', '−'), 20);
  }
  rule(bottom, x(ticks[0]), x(ticks.at(-1)), 1.5);
}
function whisker(x, y, f, symbol = 'point') {
  const [l, p, h] = [f.lo, f.est, f.hi].map(t => coord(x(t)));
  line(`M${l} ${y}H${h}M${l} ${y - 6}v12M${h} ${y - 6}v12`, 2.2);
  if (symbol === 'point') circle(p, y, 5.8, 1.5, 'black');
  if (symbol === 'open') circle(p, y, 6.6, 2.6);
  if (symbol === 'square') rect(p - 5.6, y - 5.6, 11.2, 11.2, 0, 1.3, 'black');
}

function workflow() {
  start(863, 'From reported summaries to five matched outcomes',
    'Match one study, cohort, contrast and day. In synthetic study SIM-16, all five selected outcomes are available on day 28. The table shows standardized mean differences by day, with separate 95% confidence intervals for day 28. The first adaptive measurement is on day 28.');
  heading('a', 'Matching outcomes within a comparison', 45);
  const steps = [
    [25, 'table', 'Import summaries', 'Independent arms or', 'complete pairs in CSV or TSV'],
    [415, 'link', 'Match records', 'Same study, cohort,', 'contrast and day'],
    [805, 'select', 'Choose endpoints', 'One per axis, defined by', 'name, type and direction']
  ];
  for (const [x, mark, label, second, third] of steps) {
    rect(x, 86, 330, 145, 5);
    icon(mark, x + 45, 122, .81);
    text(x + 81, 130, label, 26, 'b', 'start');
    rule(154, x + 18, x + 312, 1.1);
    text(x + 165, 184, second, 22);
    text(x + 165, 212, third, 22);
  }
  arrow(355, 412, 158);
  arrow(745, 802, 158);

  heading('b', 'Three outcomes and two immune tracks', 282, 'Synthetic example');
  text(25, 335, [study, cohort, target.contrast].join('   ·   '), 23, 'i', 'start');
  text(1134, 335, 'Positive values favor arm 1.', 22, '', 'end');
  rule(352, 25, 1135, 1.1);
  const days = [368, 466, 564];
  text(100, 392, 'Measure', 23, 'b', 'start');
  for (const [i, frame] of series.entries()) text(days[i], 392, 'Day ' + frame.r.day, 22, frame === current ? 'b' : '');
  text(790, 392, 'Day 28, Hedges’ g', 23, 'b');
  text(1065, 392, '95% CI', 23, 'b');
  rule(408);
  const x = v => 630 + 160 * (v + .5);
  horizontalAxis(x, [-.5, 0, 0.5, 1, 1.5], 420, 675);
  for (const [i, axis] of axes.entries()) {
    const y = 437 + i * 51 + (i >= 3 ? 9 : 0);
    icon(axis, 57, y, .77);
    text(99, y + 8, MR.axes[axis], 23, '', 'start');
    for (const [j, f] of series.entries()) {
      const measurement = f.selected[axis];
      text(days[j], y + 8, measurement ? number(measurement.fx.est) : '—', 23, f === current ? 'b' : '');
    }
    const f = current.selected[axis].fx;
    whisker(x, y, f);
    text(1065, y + 8, interval(f), 22);
  }
  rule(569, 25, 611, 1.1);
  text(25, 703, 'Values are Hedges’ g. A dash marks an unreported score.', 21, 'i', 'start');

  heading('c', 'Review and export', 753);
  const outputs = [
    [51, 'review', 'Source ledger', 'Record holds and reasons.'],
    [441, 'forest', 'Study synthesis', 'Pool compatible studies.'],
    [831, 'save', 'Local files', 'Save JSON and export ZIP.']
  ];
  for (const [x, mark, label, detail] of outputs) {
    icon(mark, x + 4, 815, .96);
    text(x + 46, 808, label, 25, 'b', 'start');
    text(x + 46, 839, detail, 22, '', 'start');
  }
  arrow(357, 399, 815);
  arrow(747, 789, 815);
  return finish();
}

function sensitivity() {
  start(826, 'Sensitivity of a synthetic day 28 estimate to study omission',
    'Three studies report the same intracellular infection control score in the synthetic MM-D cohort. The pooled standardized mean difference is ' +
    number(group.pool.est) + ' with a 95% confidence interval of ' + interval(group.pool) +
    '. Each two-study estimate is positive and its 95% confidence interval includes zero.');
  heading('a', 'Host defense at day 28', 45, 'Synthetic example');
  text(25, 99, target.endpoint, 25, 'b', 'start');
  text(1135, 99, [cohort, target.contrast].join('   ·   '), 23, 'i', 'end');
  text(25, 133, 'Bone marrow after BCMA-directed therapy. Higher scores favor arm 1.', 22, '', 'start');
  rule(153, 25, 1135, 1.2);
  text(25, 206, 'Study', 23, 'b', 'start');
  for (const [x, title] of [[231, 'Arm 1'], [466, 'Reference arm']]) {
    text(x, 184, title, 23, 'b');
    rule(195, x - 104, x + 104, 1.1);
    text(x - 75, 222, 'n', 22, 'i');
    text(x + 25, 222, 'Mean (SD)', 21);
  }
  text(744, 206, 'Hedges’ g', 23, 'b');
  arrow(595, 648, 198);
  text(1023, 206, 'Estimate [95% CI]', 23, 'b');
  rule(237);
  const x1 = v => 604 + (v + .5) * 140;
  horizontalAxis(x1, [-.5, 0, .5, 1, 1.5], 246, 378);
  for (const [i, r] of group.list.entries()) {
    const y = 264 + i * 44;
    text(25, y + 7, r.study, 23, '', 'start');
    for (const [x, arm] of [[231, '1'], [466, '0']]) {
      text(x - 75, y + 7, r['n' + arm], 22);
      text(x + 25, y + 7, number(+r['mean' + arm]) + ' (' + number(+r['sd' + arm]) + ')', 22);
    }
    whisker(x1, y, r.fx, 'square');
    text(952, y + 7, number(r.fx.est), 22);
    text(1064, y + 7, interval(r.fx), 22);
  }
  text(25, 403, 'SD, standard deviation. CI, confidence interval.', 21, 'i', 'start');
  heading('b', 'Sensitivity to omitting one comparison', 459, 'Random-effects model');
  text(25, 514, 'Held out', 23, 'b', 'start');
  const columns = [196, 301, 406];
  for (const [i, row] of group.list.entries()) text(columns[i], 514, row.study, 21, 'b');
  text(686, 514, 'Pooled Hedges’ g', 23, 'b');
  arrow(472, 525, 507);
  text(1023, 514, 'Estimate [95% CI]', 23, 'b');
  rule(531);
  const x2 = v => 480 + (v + 2) * 82;
  horizontalAxis(x2, [-2, -1, 0, 1, 2, 3], 543, 730);
  for (const [i, f] of [group.pool, ...omissions].entries()) {
    const y = 558 + i * 47;
    const style = i === 0 ? 'b' : '';
    text(25, y + 8, f.study || 'None', 23, style, 'start');
    for (const [j, r] of group.list.entries()) {
      const t = columns[j];
      if (f.study === r.study) rule(y, t - 8, t + 8, 2);
      else circle(t, y, 6, 1.4, 'black');
    }
    if (i === 0) {
      line(`M${coord(x2(f.lo))} ${y}L${coord(x2(f.est))} ${y - 11}L${coord(x2(f.hi))} ${y}L${coord(x2(f.est))} ${y + 11}Z`, 1.8, 'black');
    } else whisker(x2, y, f, 'open');
    text(952, y + 8, number(f.est), 23, style);
    text(1064, y + 8, interval(f), 22, style);
  }
  circle(32, 752, 5.5, 1.2, 'black');
  text(49, 759, 'Included', 21, '', 'start');
  rule(752, 162, 178, 2);
  text(191, 759, 'Held out', 21, '', 'start');
  rule(776);
  text(25, 809, 'After each omission, the pooled estimate remains positive and its 95% confidence interval includes zero.', 23, '', 'start');
  return finish();
}

async function render() {
  fs.mkdirSync(directory, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ deviceScaleFactor: 3 });
    for (const [name, draw] of Object.entries({workflow, sensitivity})) {
      const filename = path.join(directory, name + '.svg');
      const svg = draw();
      assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
      fs.writeFileSync(filename, svg, 'utf8');
      await page.goto(pathToFileURL(filename).href);
      const problems = await page.evaluate(async () => {
        await document.fonts.ready;
        const bounds = document.querySelector('svg').getBoundingClientRect();
        const all = Array.from(document.querySelectorAll('text'), e => ({box: e.getBoundingClientRect(), label: e.textContent}));
        const errors = [];
        for (const [i, {box: a, label}] of all.entries()) {
          if (a.left < bounds.left || a.right > bounds.right || a.top < bounds.top || a.bottom > bounds.bottom) errors.push(label);
          for (const {box: b, label: second} of all.slice(i+1)) {
            if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) errors.push([label, second]);
          }
        }
        return errors;
      });
      assert.deepEqual(problems, [], name + ' label bounds');
      await page.locator('svg').screenshot({path: path.join(directory, name + '.png')});
    }
  } finally {
    await browser.close();
  }
}
render().catch(error => { console.error(error); process.exitCode = 1; });
