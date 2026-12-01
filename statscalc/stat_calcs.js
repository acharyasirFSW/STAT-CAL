//////////////////////////////////////////////////////////////////////////////
// Calculations for the interval and test pages.  These are plain functions:
// numbers in, numbers out, no page elements involved, so they are easy to
// check against other software.
//////////////////////////////////////////////////////////////////////////////

var StatCalcs = (function () {
	'use strict';

	// n, mean and sample standard deviation of a list of values.
	// f (optional) is a list of whole-number frequencies, one per value.
	// With frequencies, n is the SUM of the frequencies, not the number of values.
	function sampleSummary(x, f) {
		if (f) {
			return { n: stats.wn(x, f), mean: stats.wmean(x, f), sd: stats.wstdev(x, f) };
		}
		return { n: x.length, mean: stats.mean(x), sd: stats.stdev(x) };
	}

	// p-value for a test statistic whose distribution is symmetric about 0.
	//   cdf(x) = P(statistic <= x)
	//   alt    = 'ne' (two-tailed), 'lt' (left-tailed), 'gt' (right-tailed)
	function tailProbability(cdf, stat, alt) {
		var p;
		if (alt === 'ne') {
			p = 2 * cdf(-Math.abs(stat));
		} else if (alt === 'lt') {
			p = cdf(stat);
		} else {
			p = cdf(-stat);       // right tail; by symmetry, more accurate than 1 - cdf(stat)
		}
		return Math.min(1, Math.max(0, p));
	}

	// T Test of a Mean: o = { mean, sd, n, mu0, alt }
	function tTestOneMean(o) {
		var df = o.n - 1;
		var se = o.sd / Math.sqrt(o.n);
		var t = (o.mean - o.mu0) / se;
		var p = tailProbability(function (x) { return jStat.studentt.cdf(x, df); }, t, o.alt);
		return { t: t, df: df, se: se, p: p };
	}

	// Z Test of a Mean (sigma known): o = { mean, sigma, n, mu0, alt }
	function zTestOneMean(o) {
		var se = o.sigma / Math.sqrt(o.n);
		var z = (o.mean - o.mu0) / se;
		var p = tailProbability(function (x) { return jStat.normal.cdf(x, 0, 1); }, z, o.alt);
		return { z: z, se: se, p: p };
	}

	// Confidence interval for a mean.  c is the confidence level as a fraction (0.95).
	//   o = { mean, spread, n, c, df }   df omitted -> normal (sigma known);  df given -> t
	function meanInterval(o) {
		var crit = (o.df === undefined)
			? Math.abs(jStat.normal.inv((1 - o.c) / 2, 0, 1))
			: Math.abs(jStat.studentt.inv((1 - o.c) / 2, o.df));
		var me = crit * o.spread / Math.sqrt(o.n);
		return { crit: crit, me: me, lower: o.mean - me, upper: o.mean + me };
	}

	// Bounds of the rejection region for significance level alpha.
	//   inv(p) = the value with area p to its LEFT.  Returns the boundary value(s):
	//   'ne' -> [-c, c],  'lt' -> [c],  'gt' -> [c]
	function rejectionBounds(inv, alpha, alt) {
		if (alt === 'ne') { var c = Math.abs(inv(alpha / 2)); return [-c, c]; }
		if (alt === 'lt') { return [inv(alpha)]; }
		return [-inv(alpha)];                // right tail: by symmetry
	}

	// ---- two samples ---------------------------------------------------------

	// Standard error and degrees of freedom for the difference of two means.
	//   o = { s1, s2, n1, n2, pooled }   (s = sample standard deviations)
	// Pooled: df = n1+n2-2 and one combined s.  Otherwise Welch (df is not a whole number).
	function twoMeanT(o) {
		var df, se, sp = null;
		if (o.pooled) {
			df = o.n1 + o.n2 - 2;
			sp = Math.sqrt(((o.n1 - 1) * o.s1 * o.s1 + (o.n2 - 1) * o.s2 * o.s2) / df);
			se = Math.sqrt(sp * sp / o.n1 + sp * sp / o.n2);
		} else {
			var v1 = o.s1 * o.s1 / o.n1, v2 = o.s2 * o.s2 / o.n2;
			se = Math.sqrt(v1 + v2);
			df = (v1 + v2) * (v1 + v2) / (v1 * v1 / (o.n1 - 1) + v2 * v2 / (o.n2 - 1));
		}
		if (!(se > 0)) { throw new Error('Both standard deviations are 0, so the standard error is 0 and the result cannot be calculated.'); }
		return { se: se, df: df, sp: sp };
	}

	// T Test of Two Means: o = { mean1, mean2, s1, s2, n1, n2, pooled, alt }
	function tTestTwoMeans(o) {
		var g = twoMeanT(o);
		var t = (o.mean1 - o.mean2) / g.se;
		var p = tailProbability(function (x) { return jStat.studentt.cdf(x, g.df); }, t, o.alt);
		return { t: t, df: g.df, se: g.se, sp: g.sp, p: p };
	}

	// Z Test of Two Means (sigmas known): o = { mean1, mean2, sigma1, sigma2, n1, n2, alt }
	function zTestTwoMeans(o) {
		var se = Math.sqrt(o.sigma1 * o.sigma1 / o.n1 + o.sigma2 * o.sigma2 / o.n2);
		var z = (o.mean1 - o.mean2) / se;
		var p = tailProbability(function (x) { return jStat.normal.cdf(x, 0, 1); }, z, o.alt);
		return { z: z, se: se, p: p };
	}

	// Interval for a difference.  center = estimate, se = its standard error, c = level (fraction).
	// df omitted -> normal; df given -> t.
	function diffInterval(o) {
		var crit = (o.df === undefined)
			? Math.abs(jStat.normal.inv((1 - o.c) / 2, 0, 1))
			: Math.abs(jStat.studentt.inv((1 - o.c) / 2, o.df));
		var me = crit * o.se;
		return { crit: crit, me: me, lower: o.center - me, upper: o.center + me };
	}

	// Z Test of Two Proportions (H0: p1 = p2): o = { x1, n1, x2, n2, alt }
	function zTestTwoProps(o) {
		var ph1 = o.x1 / o.n1, ph2 = o.x2 / o.n2;
		var pp = (o.x1 + o.x2) / (o.n1 + o.n2);
		if (pp <= 0 || pp >= 1) {
			throw new Error('The combined proportion is ' + pp + ' (all successes or no successes in both samples), so z cannot be calculated.');
		}
		var se = Math.sqrt(pp * (1 - pp) * (1 / o.n1 + 1 / o.n2));
		var z = (ph1 - ph2) / se;
		var p = tailProbability(function (x) { return jStat.normal.cdf(x, 0, 1); }, z, o.alt);
		return { z: z, se: se, p: p, ph1: ph1, ph2: ph2, pooled: pp };
	}

	// Z Interval for p1 - p2: o = { x1, n1, x2, n2, c }
	function zIntervalTwoProps(o) {
		var ph1 = o.x1 / o.n1, ph2 = o.x2 / o.n2;
		var se = Math.sqrt(ph1 * (1 - ph1) / o.n1 + ph2 * (1 - ph2) / o.n2);
		var r = diffInterval({ center: ph1 - ph2, se: se, c: o.c });
		r.ph1 = ph1; r.ph2 = ph2; r.diff = ph1 - ph2; r.se = se;
		return r;
	}

	// ---- one proportion ------------------------------------------------------

	// Z Test of a Proportion (standard error uses the hypothesized p0): o = { x, n, p0, alt }
	function zTestOneProp(o) {
		var phat = o.x / o.n;
		var se = Math.sqrt(o.p0 * (1 - o.p0) / o.n);
		var z = (phat - o.p0) / se;
		var p = tailProbability(function (x) { return jStat.normal.cdf(x, 0, 1); }, z, o.alt);
		return { z: z, se: se, p: p, phat: phat };
	}

	// Z Interval for a Proportion: o = { x, n, c }
	function zIntervalOneProp(o) {
		var phat = o.x / o.n;
		var r = diffInterval({ center: phat, se: Math.sqrt(phat * (1 - phat) / o.n), c: o.c });
		r.phat = phat;
		return r;
	}

	function formatLevel(c) { return String(round(c * 100, 6)) + '%'; }

	// ---- display ----------------------------------------------------------

	function formatNumber(v) {
		return isFinite(v) ? String(round(v, PRECISION)) : 'undefined';
	}

	// Very small p-values switch to scientific notation (like the TI: 1.23457E-8)
	function formatP(p) {
		if (!isFinite(p)) { return 'undefined'; }
		if (p === 0) { return '0'; }
		if (p < 0.0001) { return p.toExponential(5).replace('e', 'E'); }
		return String(round(p, PRECISION));
	}

	return {
		sampleSummary: sampleSummary,
		tailProbability: tailProbability,
		tTestOneMean: tTestOneMean,
		zTestOneMean: zTestOneMean,
		meanInterval: meanInterval,
		rejectionBounds: rejectionBounds,
		twoMeanT: twoMeanT,
		tTestTwoMeans: tTestTwoMeans,
		zTestTwoMeans: zTestTwoMeans,
		diffInterval: diffInterval,
		zTestTwoProps: zTestTwoProps,
		zIntervalTwoProps: zIntervalTwoProps,
		zTestOneProp: zTestOneProp,
		zIntervalOneProp: zIntervalOneProp,
		formatLevel: formatLevel,
		formatNumber: formatNumber,
		formatP: formatP
	};
})();
