"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
require("../src/stats.js");
const { effect, pool } = globalThis.MRStats;

// Reference values calculated separately using mpmath (45 digits) for J,
// NumPy weighted averages, and SciPy 1.17 brentq, norm.interval and t.interval.
function close(actual, expected, tolerance = 1e-11) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < tolerance,
    "Expected " + expected + ", got " + actual);
}

function matches(result, reference) {
  assert.deepEqual(Object.keys(result).sort(), Object.keys(reference).sort());
  for (const [key, value] of Object.entries(reference)) {
    if (typeof value === "number") close(result[key], value);
    else assert.equal(result[key], value);
  }
}

const continuous = Object.freeze({
  type: "continuous", direction: "higher",
  n1: "11", mean1: "6.6e1", sd1: 9, n0: 10, mean0: " 53 ", sd0: "12"
});
const binary = Object.freeze({
  type: "binary", direction: "lower", n1: "40", events1: "6", n0: 37, events0: 12
});
const studies = (estimates, errors, metric = "g") =>
  estimates.map((est, i) => ({ study: "Study " + i, metric, est, se: errors[i] }));

test("Hedges g uses the pooled sample SD and large-sample variance", () => {
  matches(effect(continuous), {
    est: 1.1852818796789628, se: 0.47366541718805194,
    lo: 0.25691472126824155, hi: 2.113649038089684, metric: "g", corrected: false
  });
  matches(effect({ ...continuous, n1: 20, n0: 14, mean1: "-.5", mean0: 2, sd1: 5, sd0: 2 }), {
    est: -0.6014697357933316, se: 0.3560177767417652,
    lo: -1.2992517560632133, hi: 0.09631228447654994, metric: "g", corrected: false
  });
});

test("J agrees with gamma ratios at the minimum df, the branch boundary and large sample sizes", () => {
  for (const [df, j] of [[2, 1 / Math.sqrt(Math.PI)], [3, Math.sqrt(Math.PI / 6)],
    [127, 0.9940808914485117], [128, 0.9941272401409856], [129, 0.9941728686196969],
    [200000000, 0.99999999625]]) {
    const row = { ...continuous, n1: df, n0: 2, mean1: 1, mean0: 0, sd1: 1, sd0: 1 };
    close(effect(row).est, j, 1e-14);
  }
  assert.ok(effect({ ...continuous, sd1: 0 }).se > 0);
});

test("Positive lnOR favors fewer events when lower is favorable", () => {
  matches(effect(binary), {
    est: 1.000631880307906, se: 0.5651652543335288, lo: -0.10707166349923014,
    hi: 2.108335424115042, metric: "lnOR", corrected: false
  });
});

test("A zero cell triggers +0.5 in all four cells, including opposite boundary rates", () => {
  matches(effect({ ...binary, events1: "0" }), {
    est: 3.6814993468163135, se: 1.4642086751208658, lo: 0.8117030777283079,
    hi: 6.551295615904319, metric: "lnOR", corrected: true
  });
  matches(effect({ ...binary, n1: 10, n0: 10, events1: 10, events0: 0 }), {
    est: -6.089044875446846, se: 2.047065262876636, lo: -10.10121906468807,
    hi: -2.0768706862056217, metric: "lnOR", corrected: true
  });
  for (const change of [{ events1: 40 }, { events0: 37 }, { events0: 0 }]) {
    assert.equal(effect({ ...binary, ...change }).corrected, true);
  }
});

test("Reversing direction reflects both estimates and intervals without changing SE", () => {
  for (const row of [continuous, binary, { ...binary, events0: 0 }]) {
    const a = effect({ ...row, direction: "higher" });
    const b = effect({ ...row, direction: "lower" });
    matches(b, { ...a, est: -a.est, lo: -a.hi, hi: -a.lo });
  }
});

test("Reject missing values, nondecimal values, impossible counts and undefined effects", () => {
  for (const value of [null, undefined, "", " ", false, true, "0x10", "1,2", "5kg",
    "1e-500", "1e500", NaN, Infinity, [], {}]) {
    assert.throws(() => effect({ ...continuous, mean0: value }), /mean0/);
  }
  for (const change of [{ n1: 1 }, { n0: "3.2" }, { n1: 1e18 }, { type: "paired" },
    { direction: "" }, { sd1: -1 }, { sd1: 0, sd0: 0 }, { mean1: 1e300 }]) {
    assert.throws(() => effect({ ...continuous, ...change }), Error);
  }
  for (const change of [{ n1: 0 }, { events1: -1 }, { events0: 38 }, { events1: ".5" },
    { events0: "" }, { events1: 0, events0: 0 }, { events1: 40, events0: 37 }]) {
    assert.throws(() => effect({ ...binary, ...change }), Error);
  }
});

test("Paule–Mandel on five unequal-precision estimates matches independent root finding", () => {
  const list = studies([0.8, -0.5, 0.1, 1.3, 1.7], [0.2, 0.1, 0.4, 0.6, 0.3], "lnOR");
  const expected = {
    k: 5, est: 0.6317729559569667, se: 0.4056349787832596, lo: -0.49445029538282514,
    hi: 1.7579962072967585, tau2: 0.7071521179177787, i2: 94.8415317030864, q: 77.5423976608187
  };
  matches(pool(list), expected);
  matches(pool([...list].reverse()), expected);
});

test("Modified Knapp–Hartung prevents the SE from collapsing when Q is small or zero", () => {
  matches(pool(studies([0.2, 0.3, 0.4], [0.1, 0.3, 0.3])), {
    k: 3, est: 0.2272727272727273, se: 0.09045340337332909, lo: -0.1619168556666563,
    hi: 0.616462310212111, tau2: 0, i2: 0, q: 0.46464646464646464
  });
  matches(pool(studies([0.2, 0.2], [0.1, 0.2])), {
    k: 2, est: 0.2, se: 0.08944271909999159, lo: -0.936477501044656,
    hi: 1.336477501044656, tau2: 0, i2: 0, q: 0
  });
});

test("Two-study equal-variance fit has a closed-form solution and t(1) interval", () => {
  const t1 = Math.tan(0.475 * Math.PI);
  matches(pool(studies(["1", "3"], [".5", ".5"])), {
    k: 2, est: 2, se: 1, lo: 2 - t1, hi: 2 + t1, tau2: 1.75, i2: 87.5, q: 8
  });
});

test("Student t critical values agree with SciPy for odd and even df", () => {
  for (const [df, critical] of [[3, 3.1824463052837078], [8, 2.306004135204166],
    [26, 2.0555294386428735], [80, 1.990063421254446], [400, 1.9659123432294627]]) {
    const result = pool(studies(Array(df + 1).fill(0), Array(df + 1).fill(1)));
    close(result.hi / result.se, critical);
  }
});

test("Pooling rejects duplicate, missing, mixed or unestimable studies", () => {
  const [a, b] = studies([1, 2], [0.2, 0.3]);
  for (const list of [[], [a], [a, a], [a, { ...b, study: " STUDY 0 " }],
    [a, { ...b, study: " " }], [a, { ...b, study: undefined }], [a, { ...b, metric: "lnOR" }],
    [a, { ...b, est: NaN }], [a, { ...b, se: 0 }], [a, { ...b, se: -2 }],
    studies([1, 2], [0.2, 0.3], "unknown")]) {
    assert.throws(() => pool(list), Error);
  }
});
