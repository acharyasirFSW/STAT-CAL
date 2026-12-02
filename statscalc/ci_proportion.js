//////////////////////////////////////////////////////////////////////////////
// Z Interval for a Proportion
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'prop-interval',
	title: 'Z Interval for a Proportion',
	group: 'prop1',

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			fields: [
				{ id: 'x', key: 'prop1.x', label: 'Number of successes, <i>x</i>', name: 'the number of successes', integer: true,
					rule: { test: function (v) { return v >= 0; }, text: '0 or greater' } },
				{ id: 'n', key: 'prop1.n', label: 'Sample size, <i>n</i>', name: 'the sample size', integer: true,
					rule: { test: function (v) { return v >= 1; }, text: 'at least 1' } }
			]
		}
	],

	// x cannot be more than n.  (Each entry has already been checked on its own.)
	validate: function (v) {
		return v.x > v.n ? [{ id: 'x', message: 'The number of successes cannot be more than the sample size (' + v.n + ').' }] : [];
	},

	common: [
		{ id: 'c', key: 'prop1.c', name: 'the confidence level', label: 'Confidence Level (CL)',
			rule: { test: function (v) { return v > 0 && v < 1; }, text: 'a decimal between 0 and 1 (such as 0.95)' } }
	],

	compute: function (v) {
		var r = StatCalcs.zIntervalOneProp({ x: v.x, n: v.n, c: v.c });
		return {
			rows: [
				{ label: 'Confidence interval', plain: 'Interval', value: '(' + StatCalcs.formatNumber(r.lower) + ', ' + StatCalcs.formatNumber(r.upper) + ')' },
				{ label: 'Critical value, <i>z<sub>c</sub></i>', plain: 'zc', value: StatCalcs.formatNumber(r.crit) },
				{ label: 'Margin of error, <i>E</i>', plain: 'E', value: StatCalcs.formatNumber(r.me) },
				{ label: 'Confidence level', plain: 'Level', value: StatCalcs.formatLevel(v.c) },
				{ label: 'Sample proportion, <i>p&#770;</i>', plain: 'p\u0302', value: StatCalcs.formatNumber(r.phat) },
				{ label: 'Number of successes, <i>x</i>', plain: 'x', value: String(v.x) },
				{ label: 'Sample size, <i>n</i>', plain: 'n', value: String(v.n) }
			]
		};
	}
});
