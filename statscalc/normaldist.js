//////////////////////////////////////////////////////////////////////////////
// Normal Distribution (normalcdf / invNorm).  The page itself is built by
// statscalc/dist_page.js; this file says what is specific to the normal curve.
//////////////////////////////////////////////////////////////////////////////

window.NormalPage = DistPage.create({
	id: 'standard_normal',
	store: 'normal',
	commandNames: '<code>normalcdf</code> or <code>invNorm</code>',
	regionLabels: [
		['left', '<i>x</i> &le; <i>b</i>', 'Left tail, x less than or equal to b'],
		['between', '<i>a</i> &le; <i>x</i> &le; <i>b</i>', 'Between a and b'],
		['right', '<i>x</i> &ge; <i>a</i>', 'Right tail, x greater than or equal to a']
	],
	boundLabels: {
		aBetween: 'Lower bound, <i>a</i>',
		bBetween: 'Upper bound, <i>b</i>'
	},
	boundNames: {
		aBetween: 'the lower bound, a',
		bBetween: 'the upper bound, b',
		aHandle: 'Lower bound a',
		bHandle: 'Upper bound b',
		compareError: 'The lower bound must be less than the upper bound.'
	},

	fields: [
		{ id: 'mean', label: 'Mean, <i>&mu;</i>', name: 'the mean', default: '0' },
		{ id: 'sd', label: 'Standard deviation, <i>&sigma;</i>', name: 'the standard deviation', default: '1',
			rule: [function (x) { return x > 0; }, 'greater than 0'] }
	],

	model: DistPage.locationScale({
		cdf: function (z) { return jStat.normal.cdf(z, 0, 1); },
		pdf: function (z) { return jStat.normal.pdf(z, 0, 1); },
		inv: function (q) { return jStat.normal.inv(q, 0, 1); }
	}),

	title: function (v, fmt) { return 'Normal curve, mean ' + fmt(v.mean) + ', standard deviation ' + fmt(v.sd); },

	// the matching TI command
	command: function (o) {
		var tail = { between: 'CENTER', left: 'LEFT', right: 'RIGHT' }[o.region];
		if (o.mode === 'area') {
			if (o.region === 'between') { return 'normalcdf(' + o.a + ', ' + o.b + ', ' + o.mean + ', ' + o.sd + ')'; }
			if (o.region === 'left') { return 'normalcdf(-E99, ' + o.b + ', ' + o.mean + ', ' + o.sd + ')'; }
			return 'normalcdf(' + o.a + ', E99, ' + o.mean + ', ' + o.sd + ')';
		}
		return 'invNorm(' + o.p + ', ' + o.mean + ', ' + o.sd + ', ' + tail + ')';
	}
});
