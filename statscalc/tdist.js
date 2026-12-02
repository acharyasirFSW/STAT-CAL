//////////////////////////////////////////////////////////////////////////////
// Student's t Distribution (tcdf / invT).  The page itself is built by
// statscalc/dist_page.js; this file says what is specific to the t curve.
//
// As on the original page the curve can be shifted and stretched: with a mean
// and standard deviation entered, x = mean + t * (standard deviation).
//////////////////////////////////////////////////////////////////////////////

window.TPage = DistPage.create({
	id: 't-distribution',
	store: 't',
	randomVar: 'T',
	commandNames: '<code>tcdf</code> or <code>invT</code>',
	valueLabel: 't value',
	valuesLabel: '<i>t</i>-values',
	modeLabels: [
		['area', 'Area', 'Area (probability) from t-values'],
		['inverse', '<i>t</i> value', 't value from an area']
	],
	regionLabels: [
		['right', '<i>t</i> &ge; <i>a</i>', 'Right tail, t greater than or equal to a'],
		['between', '<i>a</i> &le; <i>t</i> &le; <i>b</i>', 'Between a and b'],
		['left', '<i>t</i> &le; <i>b</i>', 'Left tail, t less than or equal to b']
	],

	fields: [
		{ id: 'mean', label: 'Mean, <i>x&#772;</i>', name: 'the mean', default: '0' },
		{ id: 'sd', label: 'Standard deviation, <i>s</i>', name: 'the standard deviation', default: '1',
			rule: [function (x) { return x > 0; }, 'greater than 0'] },
		{ id: 'df', label: 'Degrees of freedom, <i>df</i>', name: 'the degrees of freedom', default: '10',
			rule: [function (x) { return x > 0; }, 'greater than 0'] }
	],

	model: DistPage.locationScale({
		cdf: function (z, p) { return jStat.studentt.cdf(z, p.df); },
		pdf: function (z, p) { return jStat.studentt.pdf(z, p.df); },
		inv: function (q, p) { return jStat.studentt.inv(q, p.df); }
	}),

	title: function (v, fmt) {
		var shifted = (v.mean !== 0 || v.sd !== 1) ? ', mean ' + fmt(v.mean) + ', standard deviation ' + fmt(v.sd) : '';
		return 'Student’s t curve with ' + fmt(v.df) + ' degrees of freedom' + shifted;
	},

	// the matching TI command.  tcdf and invT work with standard t values, so with another
	// mean or standard deviation the x-values are converted:  t = (x - mean) / sd
	command: function (o) {
		var std = (o.mean === 0 && o.sd === 1);
		function t(x) {
			if (std) { return String(x); }
			var top = o.mean === 0 ? String(x) : '(' + x + ' - ' + o.mean + ')';
			return o.sd === 1 ? top : top + '/' + o.sd;
		}
		if (o.mode === 'area') {
			if (o.region === 'between') { return 'tcdf(' + t(o.a) + ', ' + t(o.b) + ', ' + o.df + ')'; }
			if (o.region === 'left') { return 'tcdf(-E99, ' + t(o.b) + ', ' + o.df + ')'; }
			return 'tcdf(' + t(o.a) + ', E99, ' + o.df + ')';
		}
		var inv = { left: 'invT(' + o.p + ', ' + o.df + ')',
			right: 'invT(1 - ' + o.p + ', ' + o.df + ')',
			between: 'invT((1 - ' + o.p + ') / 2, ' + o.df + ')' }[o.region];
		if (std) { return inv; }
		// x = mean + sd * t   (for "right", the x-value is mean - sd * invT(p), which is mean + sd * invT(1 - p))
		return (o.mean === 0 ? '' : o.mean + ' + ') + (o.sd === 1 ? '' : o.sd + '*') + inv;
	}
});
