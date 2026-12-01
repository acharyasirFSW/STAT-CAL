//////////////////////////////////////////////////////////////////////////////
// Z Interval for the Difference of Two Proportions
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'prop-int_2samp',
	title: 'Z Interval for the Difference of Two Proportions',
	group: 'prop2',

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			groups: [
				{ title: 'Sample 1', fields: [
						{ id: 'x1', key: 'prop2.x1', label: 'Number of successes, <i>x</i><sub>1</sub>', name: 'the number of successes in sample 1', integer: true,
							rule: { test: function (v) { return v >= 0; }, text: '0 or greater' } },
						{ id: 'n1', key: 'prop2.n1', label: 'Sample size, <i>n</i><sub>1</sub>', name: 'the size of sample 1', integer: true,
							rule: { test: function (v) { return v >= 1; }, text: 'at least 1' } }
					] },
				{ title: 'Sample 2', fields: [
						{ id: 'x2', key: 'prop2.x2', label: 'Number of successes, <i>x</i><sub>2</sub>', name: 'the number of successes in sample 2', integer: true,
							rule: { test: function (v) { return v >= 0; }, text: '0 or greater' } },
						{ id: 'n2', key: 'prop2.n2', label: 'Sample size, <i>n</i><sub>2</sub>', name: 'the size of sample 2', integer: true,
							rule: { test: function (v) { return v >= 1; }, text: 'at least 1' } }
					] }
			]
		}
	],

	// x cannot be more than n.  (Each entry has already been checked on its own.)
	validate: function (v) {
		var bad = [];
		[1, 2].forEach(function (i) {
			if (v['x' + i] > v['n' + i]) {
				bad.push({ id: 'x' + i, message: 'The number of successes in sample ' + i + ' cannot be more than its sample size (' + v['n' + i] + ').' });
			}
		});
		return bad;
	},

	common: [
		{ id: 'c', level: true, key: 'prop2.c', name: 'the confidence level', label: 'Other level <small>(95 or .95)</small>',
			normalize: function (v) { return v > 1 ? v / 100 : v; },
			rule: { test: function (v) { return v > 0 && v < 1; }, text: 'a percentage between 0 and 100 (such as 95 or .95)' } }
	],

	compute: function (v) {
		var r = StatCalcs.zIntervalTwoProps({ x1: v.x1, n1: v.n1, x2: v.x2, n2: v.n2, c: v.c });
		return {
			rows: [
				{ label: 'Confidence interval, <i>p</i><sub>1</sub> &minus; <i>p</i><sub>2</sub>', plain: 'Interval', value: '(' + StatCalcs.formatNumber(r.lower) + ', ' + StatCalcs.formatNumber(r.upper) + ')' },
				{ label: 'Critical value, <i>z<sub>c</sub></i>', plain: 'zc', value: StatCalcs.formatNumber(r.crit) },
				{ label: 'Margin of error, <i>E</i>', plain: 'E', value: StatCalcs.formatNumber(r.me) },
				{ label: 'Confidence level', plain: 'Level', value: StatCalcs.formatLevel(v.c) },
				{ label: 'Difference of sample proportions, <i>p&#770;</i><sub>1</sub> &minus; <i>p&#770;</i><sub>2</sub>', plain: 'p\u03021-p\u03022', value: StatCalcs.formatNumber(r.diff) },
				{ label: 'Sample proportion, <i>p&#770;</i><sub>1</sub>', plain: 'p\u03021', value: StatCalcs.formatNumber(r.ph1) },
				{ label: 'Sample proportion, <i>p&#770;</i><sub>2</sub>', plain: 'p\u03022', value: StatCalcs.formatNumber(r.ph2) },
				{ label: 'Number of successes, <i>x</i><sub>1</sub>', plain: 'x1', value: String(v.x1) },
				{ label: 'Sample size, <i>n</i><sub>1</sub>', plain: 'n1', value: String(v.n1) },
				{ label: 'Number of successes, <i>x</i><sub>2</sub>', plain: 'x2', value: String(v.x2) },
				{ label: 'Sample size, <i>n</i><sub>2</sub>', plain: 'n2', value: String(v.n2) }
			]
		};
	}
});
