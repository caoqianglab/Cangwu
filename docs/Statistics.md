# Cangwu statistical methods

For independent-arm pooling use one published comparison per study in each analysis. Arm 1 is the group of interest and arm 0 is the comparator. Check the sample, endpoint definition, comparison, direction and follow-up time before combining studies. Shared controls, overlapping cohorts, repeated measurements beyond a single paired contrast and clustered samples require a separate analysis that accounts for dependence.

## Reading a result

Zero represents no difference for all three metrics. For independent groups positive estimates favor arm 1 under the selected direction. Set `higher` when a higher mean or event probability favors arm 1, and `lower` when a lower value favors it. This sets the sign multiplier `s` to +1 or −1. A sign convention alone cannot establish clinical benefit.

For example, if six of 40 people in arm 1 and 12 of 37 in arm 0 experienced an unfavorable event, choose `lower`. The oriented log odds ratio is 1.001 with approximate 95% limits of −0.107 and 2.108. The interval includes zero. To recover the conventional arm 1 versus arm 0 event odds ratio, exponentiate the negative estimate and reverse the limits before exponentiating them. For `higher`, exponentiate directly.

## Per-study estimates

`MRStats.effect(row)` returns `{est, lo, hi, se, metric, corrected}`. Independent-arm 95% confidence limits use `est ± 1.95996398454 × se`. Numeric inputs accept finite numbers and decimal strings, including scientific notation. Required blanks and invalid counts raise errors. The CSV importer requires unused numeric fields to remain blank.

### Continuous outcomes

Enter `n1`, `mean1`, `sd1`, `n0`, `mean0` and `sd0` for `type = continuous`. Each arm needs at least two independent observations. Use sample standard deviations, with both arms on the same measurement scale. The method assumes a common within-arm population variance. Negative SDs or a zero pooled SD are invalid.

For `m = n1 + n0 − 2`, Hedges’ g uses the pooled SD and small-sample gamma correction.

~~~text
SD = √(((n1 − 1) sd1² + (n0 − 1) sd0²) / m)
J  = Γ(m / 2) / (√(m / 2) Γ((m − 1) / 2))
g  = s J (mean1 − mean0) / SD
SE = √(1/n1 + 1/n0 + g² / (2 (n1 + n0)))
~~~

The implementation evaluates the gamma ratio by recurrence below 128 degrees of freedom and a log expansion at higher values to avoid overflow. The variance follows [metafor's SMD large-sample convention](https://wviechtb.github.io/metafor/reference/escalc.html). The output metric is `g`. The `corrected` flag refers specifically to a binary continuity correction and stays false here.

### Binary outcomes

Enter `n1`, `events1`, `n0` and `events0` for `type = binary`. Counts must be whole numbers, with positive arm sizes and events between zero and the corresponding arm size. Use people with the event for each numerator. Recurrent event totals per person are unsuitable.

Let `a,b` be the event and non-event counts in arm 1, and `c,d` the corresponding counts in arm 0. If both arms have zero events or both have only events, the odds ratio is unestimable and the function raises an error. Otherwise any zero cell triggers an addition of 0.5 to every cell, including when one arm has no events and the other has only events. This sets `corrected = true`.

~~~text
lnOR = s ln((a d) / (b c))
SE   = √(1/a + 1/b + 1/c + 1/d)
~~~

The output metric is `lnOR`. With sparse events or imbalanced arm sizes, this correction can bias estimates and normal intervals can be unreliable. See the [Cochrane Handbook, section 10.4.4](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10).

### Complete paired observations

Use `type = paired` and `direction = as_reported` for one continuous contrast measured in the same units on both occasions or conditions. Require equal counts `n1 = n0 = n` of complete pairs and supply means and sample SDs within that subset. Enter `sd_diff` as the positive sample SD of the n within-pair differences. The feasible bounds are |sd1 − sd0| ≤ sd_diff ≤ sd1 + sd0. The metric is `MDpaired`. Its sign describes the recorded direction without assigning a benefit.

~~~text
MD = mean1 − mean0
SE = sd_diff / √n
95% CI = MD ± t(0.975, n − 1) × SE
~~~

These intervals assume independent pairs and approximately normal differences. Estimates from overlapping donors are displayed separately. Paired rows cannot enter random-effects pooling. The label `unmeasured` records absence of a measured infection context. It does not mean a negative result.

## Random-effects pooling

`MRStats.pool(list)` accepts at least two entries containing `{study, metric, est, se}` and returns `{k, est, se, lo, hi, tau2, i2, q}`. All entries need the same supported metric and positive SEs. Study identifiers are compared after Unicode normalization, trimming and lowercasing. Distinct IDs cannot rule out shared participants. Check independence and scientific comparability separately.

For `k` studies, set `df = k − 1`. Given a candidate between-study variance `v`, use weights `wᵢ(v) = 1/(seᵢ² + v)`, weighted mean `μ(v) = Σ wᵢ(v) estᵢ / Σ wᵢ(v)` and residual sum `Q(v) = Σ wᵢ(v) (estᵢ − μ(v))²`.

1. Report Cochran’s `q = Q(0)` and `i2 = 100 × max(0, 1 − df/q)` in percent, with zero for `q = 0`. This is the conventional Q-based I².
2. Estimate `tau2` by [Paule–Mandel](https://doi.org/10.1002/jrsm.1164). Use zero when `q ≤ df`. Otherwise solve `Q(tau2) = df` by bracketing and bisection.
3. Report `est = μ(tau2)`. The [modified Knapp–Hartung method](https://pmc.ncbi.nlm.nih.gov/articles/PMC4647507/) uses `se = √(max(1, Q(tau2)/df) / Σ wᵢ(tau2))`. With Paule–Mandel, the maximum evaluates to one up to rounding.
4. Compute the 95% confidence limits for the mean effect as `est ± t(0.975, df) × se`. This interval describes uncertainty in the average across studies. It does not predict the effect in a new study.

With few studies, heterogeneity estimates are uncertain and t intervals can be very wide. Review individual estimates, extraction accuracy and differences in design before interpreting a pooled result. See [Cochrane Handbook, section 10.10](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10).

## Reproducibility

Run `node --test tests/stats.test.cjs` from the project folder. Reference calculations use independently computed gamma ratios, normal and Student t quantiles, and numerical roots. The tests and browser code run without installing statistical packages.
