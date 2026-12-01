//////////////////////////////////////////////////////////////////////////////
// Z Test of Two Means
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'z-test_2samp',
	title: 'Z Test of Two Means',
	group: 'mean2',

	hypotheses: { parameter: '&mu;<sub>1</sub>', compareTo: '&mu;<sub>2</sub>', plain: '\u03bc1', plainCompareTo: '\u03bc2' },

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			groups: [
				{ title: 'Sample 1', fields: [
						{ id: 'mean1', key: 'mean2.mean1', label: 'Sample mean, <i>x&#772;</i><sub>1</sub>', name: 'the mean of sample 1' },
						{ id: 'n1', key: 'mean2.n1', label: 'Sample size, <i>n</i><sub>1</sub>', name: 'the size of sample 1', integer: true,
							rule: { test: function (v) { return v >= 1; }, text: 'at least 1' } }
					] },
				{ title: 'Sample 2', fields: [
						{ id: 'mean2', key: 'mean2.mean2', label: 'Sample mean, <i>x&#772;</i><sub>2</sub>', name: 'the mean of sample 2' },
						{ id: 'n2', key: 'mean2.n2', label: 'Sample size, <i>n</i><sub>2</sub>', name: 'the size of sample 2', integer: true,
							rule: { test: function (v) { return v >= 1; }, text: 'at least 1' } }
					] }
			]
		},
		{ id: 'lists', short: 'Data lists', label: 'Data lists', lists: { frequency: true, samples: 2 } }
	],

	// the population standard deviations are known, so they are entered in either mode
	common: [
		{ id: 'sigma1', key: 'mean2.sigma1', label: 'Population standard deviation, <i>&sigma;</i><sub>1</sub>', name: 'the population standard deviation of sample 1',
			rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } },
		{ id: 'sigma2', key: 'mean2.sigma2', label: 'Population standard deviation, <i>&sigma;</i><sub>2</sub>', name: 'the population standard deviation of sample 2',
			rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } }
	],

	alpha: { key: 'mean2.alpha' },     // optional significance level: draws the rejection region

	// Turn the two chosen lists (and optional frequency lists) into n, mean.
	// With a frequency list, n is the SUM of the frequencies.
	fromLists: function (samples) {
		var out = {};
		samples.forEach(function (smp, k) {
			var i = k + 1, s = StatCalcs.sampleSummary(smp.x, smp.f);
			if (!(s.n >= 1)) { throw new Error('Sample ' + i + ' (' + smp.xName + ') needs at least 1 value; its sample size is ' + s.n + '.'); }
			out['mean' + i] = s.mean; out['n' + i] = s.n;
		});
		return out;
	},

	compute: function (v, alt) {
		var r = StatCalcs.zTestTwoMeans({ mean1: v.mean1, mean2: v.mean2, sigma1: v.sigma1, sigma2: v.sigma2, n1: v.n1, n2: v.n2, alt: alt });
		var pText = StatCalcs.formatP(r.p);

		return {
			rows: [
				{ label: 'Test statistic, <i>z</i>', plain: 'z', value: StatCalcs.formatNumber(r.z) },
				{ label: '<i>p</i>-value', plain: 'p-value', value: pText },
				{ label: 'Sample mean, <i>x&#772;</i><sub>1</sub>', plain: 'x\u03041', value: StatCalcs.formatNumber(v.mean1) },
				{ label: 'Sample mean, <i>x&#772;</i><sub>2</sub>', plain: 'x\u03042', value: StatCalcs.formatNumber(v.mean2) },
				{ label: 'Population standard deviation, <i>&sigma;</i><sub>1</sub>', plain: '\u03c31', value: StatCalcs.formatNumber(v.sigma1) },
				{ label: 'Population standard deviation, <i>&sigma;</i><sub>2</sub>', plain: '\u03c32', value: StatCalcs.formatNumber(v.sigma2) },
				{ label: 'Sample size, <i>n</i><sub>1</sub>', plain: 'n1', value: String(v.n1) },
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
