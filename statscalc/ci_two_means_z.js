//////////////////////////////////////////////////////////////////////////////
// Z Interval for the Difference of Two Means
//
// Described rather than drawn: see statscalc/stat_page.js for what each part does.
//////////////////////////////////////////////////////////////////////////////

StatPage.create({
	id: 'z-int_2samp',
	title: 'Z Interval for the Difference of Two Means',
	group: 'mean2',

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
			rule: { test: function (v) { return v > 0; }, text: 'greater than 0' } },
		{ id: 'c', level: true, key: 'mean2.c', name: 'the confidence level', label: 'Other level <small>(95 or .95)</small>',
			normalize: function (v) { return v > 1 ? v / 100 : v; },
			rule: { test: function (v) { return v > 0 && v < 1; }, text: 'a percentage between 0 and 100 (such as 95 or .95)' } }
	],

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

	compute: function (v) {
		var se = Math.sqrt(v.sigma1 * v.sigma1 / v.n1 + v.sigma2 * v.sigma2 / v.n2);
		var r = StatCalcs.diffInterval({ center: v.mean1 - v.mean2, se: se, c: v.c });
		return {
			rows: [
				{ label: 'Confidence interval, <i>&mu;</i><sub>1</sub> &minus; <i>&mu;</i><sub>2</sub>', plain: 'Interval', value: '(' + StatCalcs.formatNumber(r.lower) + ', ' + StatCalcs.formatNumber(r.upper) + ')' },
				{ label: 'Critical value, <i>z<sub>c</sub></i>', plain: 'zc', value: StatCalcs.formatNumber(r.crit) },
				{ label: 'Margin of error, <i>E</i>', plain: 'E', value: StatCalcs.formatNumber(r.me) },
				{ label: 'Confidence level', plain: 'Level', value: StatCalcs.formatLevel(v.c) },
				{ label: 'Difference of sample means, <i>x&#772;</i><sub>1</sub> &minus; <i>x&#772;</i><sub>2</sub>', plain: 'x\u03041-x\u03042', value: StatCalcs.formatNumber(v.mean1 - v.mean2) },
				{ label: 'Sample mean, <i>x&#772;</i><sub>1</sub>', plain: 'x\u03041', value: StatCalcs.formatNumber(v.mean1) },
				{ label: 'Sample mean, <i>x&#772;</i><sub>2</sub>', plain: 'x\u03042', value: StatCalcs.formatNumber(v.mean2) },
				{ label: 'Population standard deviation, <i>&sigma;</i><sub>1</sub>', plain: '\u03c31', value: StatCalcs.formatNumber(v.sigma1) },
				{ label: 'Population standard deviation, <i>&sigma;</i><sub>2</sub>', plain: '\u03c32', value: StatCalcs.formatNumber(v.sigma2) },
				{ label: 'Sample size, <i>n</i><sub>1</sub>', plain: 'n1', value: String(v.n1) },
				{ label: 'Sample size, <i>n</i><sub>2</sub>', plain: 'n2', value: String(v.n2) }
			]
		};
	}
});
