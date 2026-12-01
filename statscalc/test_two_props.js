//////////////////////////////////////////////////////////////////////////////
// Z Test of Two Proportions
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'prop-test_2samp',
	title: 'Z Test of Two Proportions',
	group: 'prop2',

	hypotheses: { parameter: '<i>p</i><sub>1</sub>', compareTo: '<i>p</i><sub>2</sub>', plain: 'p1', plainCompareTo: 'p2' },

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

	alpha: { key: 'prop2.alpha' },     // optional significance level: draws the rejection region


	compute: function (v, alt) {
		var r = StatCalcs.zTestTwoProps({ x1: v.x1, n1: v.n1, x2: v.x2, n2: v.n2, alt: alt });
		var pText = StatCalcs.formatP(r.p);

		return {
			rows: [
				{ label: 'Test statistic, <i>z</i>', plain: 'z', value: StatCalcs.formatNumber(r.z) },
				{ label: '<i>p</i>-value', plain: 'p-value', value: pText },
				{ label: 'Sample proportion, <i>p&#770;</i><sub>1</sub>', plain: 'p\u03021', value: StatCalcs.formatNumber(r.ph1) },
				{ label: 'Sample proportion, <i>p&#770;</i><sub>2</sub>', plain: 'p\u03022', value: StatCalcs.formatNumber(r.ph2) },
				{ label: 'Combined proportion, <i>p&#770;</i>', plain: 'p\u0302', value: StatCalcs.formatNumber(r.pooled) },
				{ label: 'Number of successes, <i>x</i><sub>1</sub>', plain: 'x1', value: String(v.x1) },
				{ label: 'Sample size, <i>n</i><sub>1</sub>', plain: 'n1', value: String(v.n1) },
				{ label: 'Number of successes, <i>x</i><sub>2</sub>', plain: 'x2', value: String(v.x2) },
				{ label: 'Sample size, <i>n</i><sub>2</sub>', plain: 'n2', value: String(v.n2) }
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
