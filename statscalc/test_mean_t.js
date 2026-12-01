//////////////////////////////////////////////////////////////////////////////
// T Test of a Mean
//
// This page is described rather than drawn: say what to ask for and how to
// calculate, and statscalc/stat_page.js builds the form, checks the entries,
// shows the results table and graph, and remembers what was typed.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 't-test',                     // the id of this page's <section> in the HTML
	title: 'T Test of a Mean',
	group: 'mean1',                   // pages with the same group share the list choices and sample/data switch

	hypotheses: {
		parameter: '&mu;',
		plain: '\u03bc',
		nullField: { id: 'mu0', key: 'mean1.mu0', name: 'the null hypothesis value' }
	},

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			fields: [
				// key: entries with the same key are shared by every page that uses it
				{ id: 'mean', key: 'mean1.mean', label: 'Sample mean, <i>x&#772;</i>', name: 'the sample mean' },
				{ id: 'sd', key: 'mean1.sd_t', label: 'Sample standard deviation, <i>s</i>', name: 'the sample standard deviation',
					rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } },
				{ id: 'n', key: 'mean1.n', label: 'Sample size, <i>n</i>', name: 'the sample size', integer: true,
					rule: { test: function (v) { return v >= 2; }, text: 'at least 2' } }
			]
		},
		{ id: 'lists', short: 'Data lists', label: 'Data lists', lists: { frequency: true } }
	],

	alpha: { key: 'mean1.alpha' },     // optional significance level: draws the rejection region

	// Turn the chosen list(s) into n, mean and s.  With a frequency list, n is the SUM of the frequencies.
	fromLists: function (x, f, xName) {
		var s = StatCalcs.sampleSummary(x, f);
		if (!(s.n >= 2)) { throw new Error('At least 2 values are needed (the sample size is ' + s.n + ').'); }
		if (!(s.sd > 0)) { throw new Error('All of the values in ' + xName + ' are the same, so s = 0 and t cannot be calculated.'); }
		return { mean: s.mean, sd: s.sd, n: s.n };
	},

	// v = the numbers entered (mu0, mean, sd, n); alt = 'ne', 'lt' or 'gt'
	compute: function (v, alt) {
		var r = StatCalcs.tTestOneMean({ mean: v.mean, sd: v.sd, n: v.n, mu0: v.mu0, alt: alt });
		var pText = StatCalcs.formatP(r.p);

		return {
			rows: [
				{ label: 'Test statistic, <i>t</i>',                       plain: 't',       value: StatCalcs.formatNumber(r.t) },
				{ label: '<i>p</i>-value',                                  plain: 'p-value', value: pText },
				{ label: 'Degrees of freedom, <i>df</i>',                   plain: 'df',      value: String(r.df) },
				{ label: 'Sample mean, <i>x&#772;</i>',                     plain: 'x\u0304', value: StatCalcs.formatNumber(v.mean) },
				{ label: 'Sample standard deviation, <i>s</i>',             plain: 's',       value: StatCalcs.formatNumber(v.sd) },
				{ label: 'Sample size, <i>n</i>',                           plain: 'n',       value: String(v.n) }
			],
			graph: StatGraph.testSpec({
				pdf: function (x) { return jStat.studentt.pdf(x, r.df); },
				stat: r.t, alt: alt, axisLabel: 't', pText: pText,
				reject: v.alpha === undefined ? null : { alphaText: String(round(v.alpha, 6)), bounds: StatCalcs.rejectionBounds(function (q) { return jStat.studentt.inv(q, r.df); }, v.alpha, alt) },
				title: 'Student\u2019s t distribution with ' + r.df + ' degrees of freedom'
			})
		};
	}
});
