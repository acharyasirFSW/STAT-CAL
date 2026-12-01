//////////////////////////////////////////////////////////////////////////////
// Z Test of a Proportion
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'prop-test',
	title: 'Z Test of a Proportion',
	group: 'prop1',

	hypotheses: {
		parameter: '<i>p</i>',
		plain: 'p',
		nullField: { id: 'p0', key: 'prop1.p0', name: 'the null hypothesis value',
			rule: { test: function (v) { return v > 0 && v < 1; }, text: 'between 0 and 1 (not 0 or 1)' } }
	},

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

	alpha: { key: 'prop1.alpha' },     // optional significance level: draws the rejection region

	compute: function (v, alt) {
		var r = StatCalcs.zTestOneProp({ x: v.x, n: v.n, p0: v.p0, alt: alt });
		var pText = StatCalcs.formatP(r.p);
		return {
			rows: [
				{ label: 'Test statistic, <i>z</i>', plain: 'z', value: StatCalcs.formatNumber(r.z) },
				{ label: '<i>p</i>-value', plain: 'p-value', value: pText },
				{ label: 'Sample proportion, <i>p&#770;</i>', plain: 'p\u0302', value: StatCalcs.formatNumber(r.phat) },
				{ label: 'Number of successes, <i>x</i>', plain: 'x', value: String(v.x) },
				{ label: 'Sample size, <i>n</i>', plain: 'n', value: String(v.n) }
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
