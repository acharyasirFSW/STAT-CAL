//////////////////////////////////////////////////////////////////////////////
// T Test of Two Means
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 't-test_2samp',
	title: 'T Test of Two Means',
	group: 'mean2',

	hypotheses: { parameter: '&mu;<sub>1</sub>', compareTo: '&mu;<sub>2</sub>', plain: '\u03bc1', plainCompareTo: '\u03bc2' },

	modes: [
		{
			id: 'summary', short: 'Summary statistics', label: 'Summary statistics',
			groups: [
				{ title: 'Sample 1', fields: [
						{ id: 'mean1', key: 'mean2.mean1', label: 'Sample mean, <i>x&#772;</i><sub>1</sub>', name: 'the mean of sample 1' },
						{ id: 's1', key: 'mean2.s1', label: 'Sample standard deviation, <i>s</i><sub>1</sub>', name: 'the standard deviation of sample 1',
							rule: { test: function (v) { return v >= 0; }, text: '0 or greater' } },
						{ id: 'n1', key: 'mean2.n1', label: 'Sample size, <i>n</i><sub>1</sub>', name: 'the size of sample 1', integer: true,
							rule: { test: function (v) { return v >= 2; }, text: 'at least 2' } }
					] },
				{ title: 'Sample 2', fields: [
						{ id: 'mean2', key: 'mean2.mean2', label: 'Sample mean, <i>x&#772;</i><sub>2</sub>', name: 'the mean of sample 2' },
						{ id: 's2', key: 'mean2.s2', label: 'Sample standard deviation, <i>s</i><sub>2</sub>', name: 'the standard deviation of sample 2',
							rule: { test: function (v) { return v >= 0; }, text: '0 or greater' } },
						{ id: 'n2', key: 'mean2.n2', label: 'Sample size, <i>n</i><sub>2</sub>', name: 'the size of sample 2', integer: true,
							rule: { test: function (v) { return v >= 2; }, text: 'at least 2' } }
					] }
			]
		},
		{ id: 'lists', short: 'Data lists', label: 'Data lists', lists: { frequency: true, samples: 2 } }
	],

	options: [
		{ id: 'pooled', key: 'mean2.pooled', label: 'Pooled variance <small>(assume the two population variances are equal)</small>' }
	],

	alpha: { key: 'mean2.alpha' },     // optional significance level: draws the rejection region

	// Turn the two chosen lists (and optional frequency lists) into n, mean and s.
	// With a frequency list, n is the SUM of the frequencies.
	fromLists: function (samples) {
		var out = {};
		samples.forEach(function (smp, k) {
			var i = k + 1, s = StatCalcs.sampleSummary(smp.x, smp.f);
			if (!(s.n >= 2)) { throw new Error('Sample ' + i + ' (' + smp.xName + ') needs at least 2 values; its sample size is ' + s.n + '.'); }
			out['mean' + i] = s.mean; out['s' + i] = s.sd; out['n' + i] = s.n;
		});
		return out;
	},

	compute: function (v, alt) {
		var r = StatCalcs.tTestTwoMeans({ mean1: v.mean1, mean2: v.mean2, s1: v.s1, s2: v.s2, n1: v.n1, n2: v.n2, pooled: v.pooled, alt: alt });
		var pText = StatCalcs.formatP(r.p);
		var dfText = StatCalcs.formatNumber(r.df);
		var rows = [
				{ label: 'Test statistic, <i>t</i>', plain: 't', value: StatCalcs.formatNumber(r.t) },
				{ label: '<i>p</i>-value', plain: 'p-value', value: pText },
				{ label: 'Degrees of freedom, <i>df</i>', plain: 'df', value: dfText },
				{ label: 'Sample mean, <i>x&#772;</i><sub>1</sub>', plain: 'x\u03041', value: StatCalcs.formatNumber(v.mean1) },
				{ label: 'Sample mean, <i>x&#772;</i><sub>2</sub>', plain: 'x\u03042', value: StatCalcs.formatNumber(v.mean2) },
				{ label: 'Sample standard deviation, <i>s</i><sub>1</sub>', plain: 's1', value: StatCalcs.formatNumber(v.s1) },
				{ label: 'Sample standard deviation, <i>s</i><sub>2</sub>', plain: 's2', value: StatCalcs.formatNumber(v.s2) }
		];
		if (v.pooled) { rows.push({ label: 'Pooled standard deviation, <i>s<sub>p</sub></i>', plain: 'sp', value: StatCalcs.formatNumber(r.sp) }); }
		rows.push({ label: 'Sample size, <i>n</i><sub>1</sub>', plain: 'n1', value: String(v.n1) });
		rows.push({ label: 'Sample size, <i>n</i><sub>2</sub>', plain: 'n2', value: String(v.n2) });

		return {
			rows: rows,
			graph: StatGraph.testSpec({
				pdf: function (x) { return jStat.studentt.pdf(x, r.df); },
				stat: r.t, alt: alt, axisLabel: 't', pText: pText,
				reject: v.alpha === undefined ? null : { alphaText: String(round(v.alpha, 6)), bounds: StatCalcs.rejectionBounds(function (q) { return jStat.studentt.inv(q, r.df); }, v.alpha, alt) },
				title: 'Student\u2019s t distribution with ' + dfText + ' degrees of freedom'
			})
		};
	}
});
