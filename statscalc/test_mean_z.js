//////////////////////////////////////////////////////////////////////////////
// Z Test of a Mean (population standard deviation known)
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'z-test',
	title: 'Z Test of a Mean',
	group: 'mean1',

	hypotheses: {
		parameter: '&mu;',
		plain: '\u03bc',
		nullField: { id: 'mu0', key: 'mean1.mu0', name: 'the null hypothesis value' }
	},

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			fields: [
				{ id: 'mean', key: 'mean1.mean', label: 'Sample mean, <i>x&#772;</i>', name: 'the sample mean' },
				{ id: 'n', key: 'mean1.n', label: 'Sample size, <i>n</i>', name: 'the sample size', integer: true,
					rule: { test: function (v) { return v >= 1; }, text: 'at least 1' } }
			]
		},
		{ id: 'lists', short: 'Data lists', label: 'Data lists', lists: { frequency: true } }
	],

	// sigma is needed whichever way the sample is entered
	common: [
		{ id: 'sigma', key: 'mean1.sigma', label: 'Population standard deviation, <i>&sigma;</i>', name: 'the population standard deviation',
			rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } }
	],

	alpha: { key: 'mean1.alpha' },     // optional significance level: draws the rejection region

	// With a frequency list, n is the SUM of the frequencies.
	fromLists: function (x, f) {
		var s = StatCalcs.sampleSummary(x, f);
		if (!(s.n >= 1)) { throw new Error('The sample size is ' + s.n + '. At least 1 value is needed.'); }
		return { mean: s.mean, n: s.n };
	},

	compute: function (v, alt) {
		var r = StatCalcs.zTestOneMean({ mean: v.mean, sigma: v.sigma, n: v.n, mu0: v.mu0, alt: alt });
		var pText = StatCalcs.formatP(r.p);
		return {
			rows: [
				{ label: 'Test statistic, <i>z</i>',                    plain: 'z',       value: StatCalcs.formatNumber(r.z) },
				{ label: '<i>p</i>-value',                               plain: 'p-value', value: pText },
				{ label: 'Sample mean, <i>x&#772;</i>',                  plain: 'x\u0304', value: StatCalcs.formatNumber(v.mean) },
				{ label: 'Population standard deviation, <i>&sigma;</i>', plain: '\u03c3', value: StatCalcs.formatNumber(v.sigma) },
				{ label: 'Sample size, <i>n</i>',                        plain: 'n',       value: String(v.n) }
			],
			graph: StatGraph.testSpec({
				pdf: function (x) { return jStat.normal.pdf(x, 0, 1); },
				stat: r.z, alt: alt, axisLabel: 'z', pText: pText,
				reject: v.alpha === undefined ? null : { alphaText: String(round(v.alpha, 6)), bounds: StatCalcs.rejectionBounds(function (q) { return jStat.normal.inv(q, 0, 1); }, v.alpha, alt) },
				title: 'Standard normal distribution'
			})
		};
	}
});
