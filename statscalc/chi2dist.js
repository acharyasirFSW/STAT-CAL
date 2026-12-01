//////////////////////////////////////////////////////////////////////////////
// Chi-Square Distribution.  The page itself is built by statscalc/dist_page.js;
// this file says what is specific to the chi-square curve.
//
// The curve starts at 0 and leans to the right, so the "between" x-value
// calculation uses equal areas in the two tails (the usual choice for a
// confidence interval).  The mean and standard deviation are shown for
// reference, as on the original page.
//////////////////////////////////////////////////////////////////////////////

window.ChiPage = DistPage.create({
	id: 'chi-distribution',
	store: 'chi',
	columns: 3,

	fields: [
		{ id: 'df', label: 'Degrees of freedom, <i>df</i>', name: 'the degrees of freedom', default: '6',
			rule: [function (x) { return x > 0; }, 'greater than 0'] }
	],
	info: [
		{ id: 'mean', label: 'Mean, <i>&mu;</i>', value: function (v) { return StatCalcs.formatNumber(v.df); } },
		{ id: 'sd', label: 'Standard deviation, <i>&sigma;</i>', value: function (v) { return StatCalcs.formatNumber(round(Math.sqrt(2 * v.df), 4)); } }
	],

	helpExtra: '<li>For a middle area, <b>x-value</b> finds <i>a</i> and <i>b</i> with the same area in each tail.</li>',

	model: function (v) {
		var df = v.df;
		var axis = DistPage.niceAxis(jStat.chisquare.inv(0.001, df), jStat.chisquare.inv(0.999, df));
		return {
			cdf: function (x) { return jStat.chisquare.cdf(x, df); },
			pdf: function (x) { return jStat.chisquare.pdf(x, df); },
			inv: function (q) { return jStat.chisquare.inv(q, df); },
			median: jStat.chisquare.inv(0.5, df),
			xmin: axis.xmin, xmax: axis.xmax, ticks: axis.ticks, step: axis.step,
			defaults: [jStat.chisquare.inv(0.025, df), jStat.chisquare.inv(0.975, df)],
			ymax: df > 2 ? jStat.chisquare.pdf(Math.max(df - 2, 0), df) * 1.1 : 0.55      // the curve rises without limit at 0 when df is below 2
		};
	},

	title: function (v, fmt) { return 'Chi-square curve with ' + fmt(v.df) + ' degrees of freedom'; }
});
