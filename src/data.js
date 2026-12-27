// Local import and export of published aggregate outcomes.
(function (root) {
  'use strict';

  const context = ['setting', 'compartment', 'origin', 'infection', 'strategy', 'pathway'];
  const shared = [
    'study', 'cohort', ...context, 'contrast', 'day', 'axis', 'endpoint',
    'direction', 'type', 'n1', 'n0'
  ];
  const continuous = ['mean1', 'sd1', 'mean0', 'sd0'];
  const binary = ['events1', 'events0'];
  const optional = ['source', 'mm_therapy', 'infection_detail', 'host_node'];
  const fields = Object.freeze([...shared, ...continuous, ...binary, ...optional, 'sd_diff']);
  const choices = {
    infection: ['bacterial', 'fungal', 'parasitic', 'unmeasured'],
    axis: ['defense', 'injury', 'myeloma', 'innate', 'adaptive'],
    direction: ['higher', 'lower', 'as_reported'],
    type: ['continuous', 'binary', 'paired']
  };
  const textFields = ['study', 'cohort', ...context, 'contrast', 'endpoint', ...optional]
    .filter(key => !Object.hasOwn(choices, key));

  // Require a full decimal token. Number() alone also accepts blanks and hex.
  function decimal(value) {
    const token = value.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:e[+-]?\d+)?$/i);
    const number = Number(value);
    // A nonzero decimal that underflows must not be linked to day zero.
    return !!token && Number.isFinite(number) && (number !== 0 || !/[1-9]/.test(token[1]));
  }

  // Compare decimal identities before and after conversion to Number.
  // Spelling differences such as 0.70e1 and 7 are harmless, but two
  // distinct days must never merge, nor may fractional counts round up.
  function decimalKey(value) {
    const [mantissa, exponent = 0] = value.split(/[Ee]/);
    const dot = mantissa.indexOf('.');
    const power = Number(exponent) - (dot < 0 ? 0 : mantissa.length - dot - 1);
    const digits = mantissa.replace(/^[+-]/, '').replace('.', '').replace(/^0+/, '');
    if (!digits) return '0';
    let end = digits.length;
    while (digits[end - 1] === '0') end--;
    return digits.slice(0, end) + 'e' + (power + digits.length - end);
  }

  function exactDecimal(value) {
    if (!decimal(value)) return false;
    const printed = String(Number(value));
    return value === printed || decimalKey(value) === decimalKey(printed);
  }

  function formula(value) {
    return /^[\s\x00-\x1f\p{Cf}]*[=+@\-＝＋＠－]/u.test(value)
      && !decimal(value.trim());
  }

  function csv(rows, columns = fields) {
    function escapeCell(cell) {
      let value = String(cell ?? '');
      if (formula(value) || /^[\t\r\n]/.test(value)) value = "'" + value;
      return /[",;\t\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
    }
    const record = values => values.map(escapeCell).join(',');
    return [record(columns), ...rows.map(row => record(columns.map(key => row[key])))].join('\r\n') + '\r\n';
  }

  function delimiter(text) {
    // The schema's header labels cannot contain any of these separators.
    const first = text.search(/\S/);
    if (first < 0) throw new Error('The file is empty. Include a header and at least one outcome.');
    const start = 1 + Math.max(text.lastIndexOf('\r', first), text.lastIndexOf('\n', first));
    const candidates = [',', '\t', ';'];
    const counts = [0, 0, 0];
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\r' || ch === '\n') break;
      const index = candidates.indexOf(ch);
      if (index >= 0) counts[index]++;
    }
    const most = Math.max(...counts);
    if (!most) throw new Error('Use a comma, tab or semicolon between column names in the header.');
    return candidates[counts.indexOf(most)];
  }

  // Preserve embedded newlines, tracking the physical start line for each record.
  function* records(text, sep) {
    let line = 1, start = 1, cells = [], width = 0;
    let begin = 0, end = -1, quoted = false;
    for (let i = 0; i <= text.length; i++) {
      const ch = text[i];
      const newline = ch === '\r' || ch === '\n';
      const crlf = ch === '\r' && text[i + 1] === '\n';
      if (quoted) {
        if (ch === undefined) throw new Error('Unclosed quote in the record starting on line ' + start + '.');
        if (ch === '"') {
          if (text[i + 1] === '"') {
            i++;
          } else {
            quoted = false;
            end = i;
          }
        } else {
          if (crlf) i++;
          if (newline) line++;
        }
      } else if (ch === sep || newline || ch === undefined) {
        // Only skip blank physical lines. Explicit empty cells count as data.
        // Keep original slices rather than building long fields character by
        // character. Count excess cells without allocating a malformed row.
        const cell = end < 0 ? text.slice(begin, i).trim() : text.slice(begin, end).replace(/""/g, '"').trim();
        if (ch === sep || width || end >= 0 || cell) {
          if (width <= fields.length) cells.push(cell);
          width++;
        }
        if (ch !== sep) {
          if (width) yield { line: start, cells, width };
          cells = [];
          width = 0;
          if (crlf) i++;
          start = ++line;
        }
        begin = i + 1;
        end = -1;
      } else if (end >= 0) {
        if (ch.trim()) throw new Error('Unexpected text after a closing quote on line ' + line + '.');
      } else if (ch === '"') {
        if (text.slice(begin, i).trim()) throw new Error('Unexpected quote in an unquoted cell on line ' + line + '.');
        quoted = true;
        begin = i + 1;
      }
    }
  }

  function checkHeader(cells, line) {
    const names = cells.map(value => value.toLowerCase());
    const seen = new Set();
    for (const name of names) {
      if (!name) throw new Error('Empty column name in the header on line ' + line + '.');
      if (seen.has(name)) throw new Error('Duplicate column in the header: ' + name + '.');
      if (!fields.includes(name)) throw new Error('Unknown column in the header: ' + name + '.');
      seen.add(name);
    }
    requireColumns(names, shared);
    return names;
  }

  function requireColumns(names, required) {
    const missing = required.filter(name => !names.includes(name));
    if (missing.length) throw new Error('Missing required columns in the header: ' + missing.join(', ') + '.');
  }

  function validate(row, names, report) {
    for (const key of textFields) {
      if (!optional.includes(key) && !/[^\s\p{Cf}]/u.test(row[key])) report(key, 'A value is required.');
      else if (formula(row[key])) report(key, 'Remove the spreadsheet formula prefix.');
    }
    for (const [key, allowed] of Object.entries(choices)) {
      row[key] = row[key].toLowerCase();
      if (!allowed.includes(row[key])) {
        report(key, 'Choose one of ' + allowed.join(', ') + '.');
      }
    }
    if (!decimal(row.day) || Number(row.day) < 0) report('day', 'Enter a finite day of zero or more.');
    else if (!exactDecimal(row.day)) report('day', 'Day loses precision on import. Use a shorter decimal that preserves the reported day.');
    else row.day = Number(row.day) || 0;

    if (!choices.type.includes(row.type)) return;
    const isBinary = row.type === 'binary';
    const isPaired = row.type === 'paired';
    if (choices.direction.includes(row.direction) && isPaired !== (row.direction === 'as_reported')) {
      report('direction', isPaired ? 'Use as_reported for paired differences.' : 'Choose higher or lower for independent arms.');
    }
    requireColumns(names, isBinary ? binary : continuous);
    if (isPaired) {
      requireColumns(names, ['sd_diff']);
      if (!decimal(row.sd_diff) || Number(row.sd_diff) <= 0) {
        report('sd_diff', 'Enter the positive sample SD of the within-pair differences.');
      }
    } else if (row.sd_diff) {
      report('sd_diff', 'Leave this cell empty unless the outcome is paired.');
    }
    for (const key of isBinary ? continuous : binary) {
      if (row[key]) report(key, 'Leave this cell empty for a ' + row.type + ' outcome.');
    }
    for (const arm of ['1', '0']) {
      const n = 'n' + arm;
      const size = Number(row[n]);
      const minimum = isBinary ? 1 : 2;
      const validSize = exactDecimal(row[n]) && Number.isSafeInteger(size) && size >= minimum;
      if (!validSize) report(n, 'Enter a whole sample size of at least ' + minimum + '.');
      if (isBinary) {
        const key = 'events' + arm;
        const count = Number(row[key]);
        if (!exactDecimal(row[key]) || !Number.isSafeInteger(count) || count < 0 || (validSize && count > size)) {
          report(key, 'Enter a whole count from zero through ' + n + '.');
        }
      } else {
        const mean = 'mean' + arm, sd = 'sd' + arm;
        if (!decimal(row[mean])) report(mean, 'Enter a finite mean.');
        if (!decimal(row[sd]) || Number(row[sd]) < 0) report(sd, 'Enter a finite, nonnegative standard deviation.');
      }
    }
    if (isPaired && exactDecimal(row.n1) && exactDecimal(row.n0) && Number(row.n1) !== Number(row.n0)) {
      report('n0', 'n1 and n0 must both equal the number of complete pairs.');
    }
  }

  function parse(text) {
    if (typeof text !== 'string' || /[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffd]/u.test(text)) {
      throw new Error('Provide a UTF-8 text file. Check for invalid characters or a different encoding.');
    }
    text = text.replace(/^\ufeff/, '');
    const rows = [], issues = [];
    const comparisons = new Map(), outcomes = new Map();
    let names, rowCount = 0;
    for (const { line, cells, width } of records(text, delimiter(text))) {
      if (!names) {
        names = checkHeader(cells, line);
        continue;
      }
      if (++rowCount > 25000) throw new Error('Open up to 25,000 rows at a time. Split larger projects by research context.');
      const report = (field, message) => issues.push({ line, field, message });
      if (width !== names.length) {
        report('row', 'Expected ' + names.length + ' cells but found ' + width + '.');
        continue;
      }
      const row = Object.fromEntries(fields.map(key => [key, '']));
      names.forEach((key, i) => { row[key] = cells[i]; });
      row.line = line;
      const before = issues.length;
      validate(row, names, report);
      if (issues.length !== before) continue;

      const comparison = [row.study, row.cohort, row.contrast];
      const group = JSON.stringify(comparison);
      const outcome = JSON.stringify([...comparison, row.day, row.axis, row.endpoint]);
      const previous = comparisons.get(group);
      if (previous) {
        for (const key of [...context,...optional.slice(1)]) {
          if (row[key] !== previous[key]) report(key, 'Must match line ' + previous.line + ' for this study, cohort and contrast.');
        }
      }
      if (outcomes.has(outcome)) report('endpoint', 'Duplicate outcome for this contrast, day and axis on line ' + outcomes.get(outcome) + '.');
      if (issues.length !== before) continue;
      if (typeof root.MRStats?.effect !== 'function') throw new Error('Load the statistics module before importing outcomes.');
      try {
        row.fx = root.MRStats.effect(row);
      } catch (error) {
        report(error.field || 'effect', error.message || 'Unable to estimate this outcome.');
        continue;
      }
      if (!previous) comparisons.set(group, row);
      outcomes.set(outcome, line);
      rows.push(row);
    }
    if (!rows.length && !issues.length) throw new Error('The file has a header but no outcome rows.');
    return { rows, issues };
  }

  root.MRData = Object.freeze({ fields, parse, csv });
})(globalThis);
