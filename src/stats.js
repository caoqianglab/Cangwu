// Cangwu | Independent-arm and paired aggregate comparisons. See docs/Statistics.md.
(() => {
  "use strict";

  const Z95 = 1.959963984540054;
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/;

  function numeric(value, key) {
    if (typeof value === "string" && decimal.test(value.trim())) {
      const parsed = Number(value);
      if (parsed === 0 && /[1-9]/.test(value.split(/[Ee]/)[0])) {
        throw new Error(key + " is too small to represent.");
      }
      value = parsed;
    }
    if (!Number.isFinite(value)) throw new Error(key + " must be a finite decimal number.");
    return value;
  }

  function count(row, key, min, max = Number.MAX_SAFE_INTEGER) {
    const token = row[key];
    const n = numeric(token, key);
    // Number("2.0000000000000001") rounds to 2. Also check the source
    // digits below the units place, accounting for scientific notation.
    let fractional = false;
    if (typeof token === "string") {
      const [mantissa, exponent = 0] = token.trim().split(/[Ee]/);
      const dot = mantissa.indexOf(".");
      const places = (dot < 0 ? 0 : mantissa.length - dot - 1) - Number(exponent);
      fractional = places > 0 && /[1-9]/.test(mantissa.replace(".", "").slice(-places));
    }
    if (fractional || !Number.isSafeInteger(n) || n < min || n > max) {
      const range = max === Number.MAX_SAFE_INTEGER ? "at least " + min : "from " + min + " to " + max;
      throw new Error(key + " must be an integer " + range + ".");
    }
    return n;
  }

  function interval(est, se, critical) {
    const lo = est - critical * se;
    const hi = est + critical * se;
    if (!(se > 0) || !Number.isFinite(lo) || !Number.isFinite(hi) || lo === hi) {
      throw new Error("Cannot estimate a finite confidence interval. Check the input scale.");
    }
    return { est: est || 0, lo, hi, se };
  }

  // Gamma(m/2) / (sqrt(m/2) * Gamma((m-1)/2)). Use the exact recurrence
  // at small m and the log gamma-ratio expansion to machine precision above it.
  function hedgesJ(m) {
    if (m >= 128) {
      const x = 1 / m;
      const x2 = x * x;
      return Math.exp(Math.log1p(-x) + x * (1/4 + x2 * (-1/24 + x2 * (1/20 - x2 * 17/112))));
    }
    const odd = m % 2;
    let j = odd ? Math.sqrt(Math.PI / 6) : 1 / Math.sqrt(Math.PI);
    for (let d = 2 + odd; d < m; d += 2) j *= (d / (d - 1)) * Math.sqrt(d / (d + 2));
    return j;
  }

  function effect(row) {
    const paired = row?.type === "paired";
    if (!paired && row?.type !== "continuous" && row?.type !== "binary") {
      throw new Error("type must be continuous, binary or paired.");
    }
    if (paired && row.direction !== "as_reported") {
      throw new Error("Paired differences require direction as_reported.");
    }
    if (!paired && row.direction !== "higher" && row.direction !== "lower") {
      throw new Error("direction must be higher or lower.");
    }
    const sign = row.direction === "lower" ? -1 : 1;
    const min = row.type === "binary" ? 1 : 2;
    const n1 = count(row, "n1", min);
    const n0 = count(row, "n0", min);

    if (paired || row.type === "continuous") {
      const mean1 = numeric(row.mean1, "mean1");
      const mean0 = numeric(row.mean0, "mean0");
      const sd1 = numeric(row.sd1, "sd1");
      const sd0 = numeric(row.sd0, "sd0");
      if (sd1 < 0 || sd0 < 0) throw new Error("SDs cannot be negative.");
      const diff = mean1 - mean0;
      if (paired) {
        if (n1 !== n0) throw new Error("n1 and n0 must equal the number of complete pairs.");
        const sdDiff = numeric(row.sd_diff, "sd_diff");
        if (sdDiff <= 0) throw new Error("sd_diff must be positive.");
        // Valid correlations imply |sd1 - sd0| <= sd_diff <= sd1 + sd0.
        // Normalize for huge SDs and tolerate floating-point roundoff.
        const scale = Math.max(sd1, sd0, sdDiff);
        const d = sdDiff / scale;
        if (d < Math.abs(sd1 - sd0) / scale - 1e-12 || d > sd1 / scale + sd0 / scale + 1e-12) {
          const error = new Error("sd_diff must be between |sd1 - sd0| and sd1 + sd0.");
          error.field = "sd_diff";
          throw error;
        }
        const se = sdDiff / Math.sqrt(n1);
        return { ...interval(diff, se, t95(n1 - 1)), metric: "MDpaired", corrected: false };
      }
      const df = n1 + n0 - 2;
      // Rescale before pooling to avoid rounding tiny SDs to zero. Subtract
      // first for nearby means, but divide first if their difference overflows.
      const scale = Math.max(sd1, sd0);
      if (!scale) throw new Error("Pooled SD must be finite and positive.");
      const sd = Math.hypot(sd1 / scale * Math.sqrt((n1 - 1) / df), sd0 / scale * Math.sqrt((n0 - 1) / df));
      const delta = Number.isFinite(diff) ? diff / scale : mean1 / scale - mean0 / scale;
      const g = sign * hedgesJ(df) * (delta / sd);
      // Even an opposite pair must have a representable sample variance.
      if (Math.abs(g) > Math.sqrt(Number.MAX_VALUE / 2) || (diff !== 0 && g === 0)) {
        throw new Error("Standardized difference is outside the supported numeric range. Check the input scale.");
      }
      const se = Math.sqrt(1 / n1 + 1 / n0 + g * g / (2 * (n1 + n0)));
      return { ...interval(g, se, Z95), metric: "g", corrected: false };
    }

    const e1 = count(row, "events1", 0, n1);
    const e0 = count(row, "events0", 0, n0);
    if (!e1 && !e0) throw new Error("No events in either arm. Odds ratio is unestimable.");
    if (e1 === n1 && e0 === n0) throw new Error("All participants had events in both arms. Odds ratio is unestimable.");
    const cells = [e1, n1 - e1, e0, n0 - e0];
    const corrected = cells.includes(0);
    const [a, b, c, d] = corrected ? cells.map(x => x + 0.5) : cells;
    // Nearly identical event rates can yield cross products differing by
    // just one unit, even when the products themselves exceed 2^53.
    const [A, B, C, D] = cells.map(x => corrected ? 2n * BigInt(x) + 1n : BigInt(x));
    const ad = A * D, bc = B * C;
    const lnOR = sign * (ad * 2n >= bc && bc * 2n >= ad
      ? Math.log1p(Number(ad - bc) / Number(bc))
      : Math.log(Number(ad) / Number(bc)));
    const se = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
    return { ...interval(lnOR, se, Z95), metric: "lnOR", corrected };
  }

  // Central Student t probability by the incomplete beta recurrence for
  // integer df. Start with df 1 or 2, then add two degrees at each step.
  function tCoverage(t, df) {
    const x = t / Math.sqrt(df + t * t);
    const r = 1 - x * x;
    const odd = df % 2;
    let p = odd ? 2 / Math.PI * Math.asin(x) : x;
    let term = odd ? 2 / Math.PI * x * Math.sqrt(r) : x * r / 2;
    for (let d = odd ? 1 : 2; d < df; d += 2) {
      p += term;
      term *= r * (d + 1) / (d + 2);
    }
    return p;
  }

  const tCache = new Float64Array(1024);
  function t95(df) {
    // The Cornish–Fisher expansion avoids a loop proportional to the
    // reported number of pairs and is accurate to roundoff at this cutoff.
    if (df >= tCache.length) {
      const z = Z95;
      const a = (z**3 + z) / 4;
      const b = (5*z**5 + 16*z**3 + 3*z) / 96;
      const c = (3*z**7 + 19*z**5 + 17*z**3 - 15*z) / 384;
      const d = (79*z**9 + 776*z**7 + 1482*z**5 - 1920*z**3 - 945*z) / 92160;
      return z + (a + (b + (c + d / df) / df) / df) / df;
    }
    if (tCache[df]) return tCache[df];
    let low = 0;
    let high = 13; // The largest critical value is 12.706... at df = 1.
    for (let step = 0; step < 52; step++) {
      const mid = (low + high) / 2;
      if (tCoverage(mid, df) < 0.95) low = mid;
      else high = mid;
    }
    tCache[df] = (low + high) / 2;
    return tCache[df];
  }

  function fit(data, tau2) {
    const tau = Math.sqrt(tau2);
    const minSD = Math.hypot(data.minSE, tau);
    let weight = 0;
    let sum = 0;
    let correction = 0;
    // Scale to the largest weight. Center at the point in the range closest
    // to zero, avoiding cancellation from an arbitrary first study.
    for (const row of data.rows) {
      row.sd = tau ? Math.hypot(row.se, tau) : row.se;
      const ratio = minSD / row.sd;
      const w = ratio * ratio;
      weight += w;
      const term = (row.delta * ratio) * ratio;
      const next = sum + term;
      correction += Math.abs(sum) >= Math.abs(term) ? (sum - next) + term : (term - next) + sum;
      sum = next;
    }
    const offset = (sum + correction) / weight;
    let q = 0;
    for (const { delta, sd } of data.rows) q += ((delta - offset) / sd) ** 2;
    if (!Number.isFinite(q) || !Number.isFinite(offset) || weight <= 0) {
      throw new Error("Cannot compute finite weights and Q. Check estimates and standard errors.");
    }
    return { mean: data.center + offset, se: minSD / Math.sqrt(weight), q };
  }

  // Q(tau²) decreases monotonically. Bracket its crossing of k-1, then bisect.
  function pauleMandel(data, df) {
    let low = 0;
    let high = data.minSE ** 2;
    if (fit(data, high).q > df) {
      low = high;
      high = Number.MAX_VALUE;
      if (fit(data, high).q > df) throw new Error("Cannot estimate a finite between-study variance.");
      // First bisect the exponent range. Starting from the smallest variance
      // and doubling can otherwise take over a thousand passes.
      while (high > low * 2) {
        const mid = Math.sqrt(low) * Math.sqrt(high);
        if (fit(data, mid).q > df) low = mid;
        else high = mid;
      }
    }
    for (let step = 0; step < 54; step++) {
      const mid = low + (high - low) / 2;
      if (mid === low || mid === high) break;
      if (fit(data, mid).q > df) low = mid;
      else high = mid;
    }
    return high;
  }

  function pool(list) {
    if (!Array.isArray(list) || list.length < 2) throw new Error("Pooling requires at least two independent studies.");
    const metric = list[0]?.metric;
    const seen = new Set();
    let minSE = Infinity, low = Infinity, high = -Infinity;
    const rows = Array.from(list, row => {
      if (!row || (metric !== "g" && metric !== "lnOR") || row.metric !== metric) {
        throw new Error("All studies must use the same metric (g or lnOR).");
      }
      const id = typeof row.study === "string" || Number.isFinite(row.study)
        ? String(row.study).normalize("NFKC").trim().toLowerCase() : "";
      if (!id) throw new Error("A study ID is required for pooling.");
      if (seen.has(id)) throw new Error("Duplicate study ID. Include only one independent comparison per study.");
      seen.add(id);
      const est = numeric(row.est, "est");
      const se = numeric(row.se, "se");
      const v = se * se;
      if (se <= 0 || v === 0 || !Number.isFinite(v)) throw new Error("Each study needs a positive SE and finite variance.");
      minSE = Math.min(minSE, se);
      low = Math.min(low, est);
      high = Math.max(high, est);
      return { est, se };
    });
    const center = Math.max(low, Math.min(0, high));
    for (const row of rows) row.delta = row.est - center;
    const data = { rows, minSE, center };
    const k = rows.length;
    const df = k - 1;
    const fixed = fit(data, 0);
    const q = fixed.q;
    const i2 = q <= df ? 0 : 100 * (1 - df / q);
    const tau2 = q <= df ? 0 : pauleMandel(data, df);
    const random = tau2 === 0 ? fixed : fit(data, tau2);
    const se = random.se * Math.sqrt(Math.max(1, random.q / df));
    return { k, ...interval(random.mean, se, t95(df)), tau2, i2, q };
  }

  globalThis.MRStats = Object.freeze({ effect, pool });
})();
