//////////////////////////////////////////////////////////////////////////////
// T Interval for a Mean
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 't-interval',
	title: 'T Interval for a Mean',
	group: 'mean1',

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			fields: [
				{ id: 'mean', key: 'mean1.mean', label: 'Sample mean, <i>x&#772;</i>', name: 'the sample mean' },
				{ id: 'sd', key: 'mean1.sd_t', label: 'Sample standard deviation, <i>s</i>', name: 'the sample standard deviation',
					rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } },
				{ id: 'n', key: 'mean1.n', label: 'Sample size, <i>n</i>', name: 'the sample size', integer: true,
					rule: { test: function (v) { return v >= 2; }, text: 'at least 2' } }
			]
		},
		{ id: 'lists', short: 'Data lists', label: 'Data lists', lists: { frequency: true } }
	],

	common: [
		{ id: 'c', level: true, key: 'mean1.c', name: 'the confidence level', label: 'Other level <small>(95 or .95)</small>',
			normalize: function (v) { return v > 1 ? v / 100 : v; },
			rule: { test: function (v) { return v > 0 && v < 1; }, text: 'a percentage between 0 and 100 (such as 95 or .95)' } }
	],

	// With a frequency list, n is the SUM of the frequencies.
	fromLists: function (x, f, xName) {
		var s = StatCalcs.sampleSummary(x, f);
		if (!(s.n >= 2)) { throw new Error('At least 2 values are needed (the sample size is ' + s.n + ').'); }
		if (!(s.sd > 0)) { throw new Error('All of the values in ' + xName + ' are the same, so s = 0 and an interval cannot be found.'); }
		return { mean: s.mean, sd: s.sd, n: s.n };
	},

	compute: function (v) {
		var df = v.n - 1;
		var r = StatCalcs.meanInterval({ mean: v.mean, spread: v.sd, n: v.n, c: v.c, df: df });
		var level = StatCalcs.formatLevel(v.c);
		return {
			rows: [
				{ label: 'Confidence interval',                          plain: 'Interval', value: '(' + StatCalcs.formatNumber(r.lower) + ', ' + StatCalcs.formatNumber(r.upper) + ')' },
				{ label: 'Critical value, <i>t<sub>c</sub></i>',        plain: 'tc',       value: StatCalcs.formatNumber(r.crit) },
				{ label: 'Margin of error, <i>E</i>',                    plain: 'E',        value: StatCalcs.formatNumber(r.me) },
				{ label: 'Confidence level',                             plain: 'Level',    value: level },
				{ label: 'Degrees of freedom, <i>df</i>',                plain: 'df',       value: String(df) },
				{ label: 'Sample mean, <i>x&#772;</i>',                  plain: 'x\u0304',  value: StatCalcs.formatNumber(v.mean) },
				{ label: 'Sample standard deviation, <i>s</i>',          plain: 's',        value: StatCalcs.formatNumber(v.sd) },
				{ label: 'Sample size, <i>n</i>',                        plain: 'n',        value: String(v.n) }
			]
		};
	}
});
