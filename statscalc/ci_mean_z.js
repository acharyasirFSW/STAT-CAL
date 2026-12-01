//////////////////////////////////////////////////////////////////////////////
// Z Interval for a Mean (population standard deviation known)
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'z-interval',
	title: 'Z Interval for a Mean',
	group: 'mean1',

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

	common: [
		{ id: 'sigma', key: 'mean1.sigma', label: 'Population standard deviation, <i>&sigma;</i>', name: 'the population standard deviation',
			rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } },
		{ id: 'c', level: true, key: 'mean1.c', name: 'the confidence level', label: 'Other level <small>(95 or .95)</small>',
			normalize: function (v) { return v > 1 ? v / 100 : v; },
			rule: { test: function (v) { return v > 0 && v < 1; }, text: 'a percentage between 0 and 100 (such as 95 or .95)' } }
	],

	// With a frequency list, n is the SUM of the frequencies.
	fromLists: function (x, f) {
		var s = StatCalcs.sampleSummary(x, f);
		if (!(s.n >= 1)) { throw new Error('The sample size is ' + s.n + '. At least 1 value is needed.'); }
		return { mean: s.mean, n: s.n };
	},

	compute: function (v) {
		var r = StatCalcs.meanInterval({ mean: v.mean, spread: v.sigma, n: v.n, c: v.c });
		var level = StatCalcs.formatLevel(v.c);
		return {
			rows: [
				{ label: 'Confidence interval',                          plain: 'Interval', value: '(' + StatCalcs.formatNumber(r.lower) + ', ' + StatCalcs.formatNumber(r.upper) + ')' },
				{ label: 'Critical value, <i>z<sub>c</sub></i>',        plain: 'zc',       value: StatCalcs.formatNumber(r.crit) },
				{ label: 'Margin of error, <i>E</i>',                    plain: 'E',        value: StatCalcs.formatNumber(r.me) },
				{ label: 'Confidence level',                             plain: 'Level',    value: level },
				{ label: 'Sample mean, <i>x&#772;</i>',                  plain: 'x\u0304',  value: StatCalcs.formatNumber(v.mean) },
				{ label: 'Population standard deviation, <i>&sigma;</i>', plain: '\u03c3',  value: StatCalcs.formatNumber(v.sigma) },
				{ label: 'Sample size, <i>n</i>',                        plain: 'n',        value: String(v.n) }
			]
		};
	}
});
