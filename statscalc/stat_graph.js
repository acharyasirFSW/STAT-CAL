//////////////////////////////////////////////////////////////////////////////
// Draws a probability curve as an inline SVG picture, with the area that
// gives the p-value shaded and the test statistic marked (like the TI "Draw"
// option).  The picture scales to the width of the page.  It carries a text
// description, and the numbers in the results table say the same thing.
//////////////////////////////////////////////////////////////////////////////

var StatGraph = (function () {
	'use strict';

	var NS = 'http://www.w3.org/2000/svg';
	var W = 480, H = 250;
	var M = { left: 14, right: 18, top: 34, bottom: 40 };
	var EXTRA_TOP = 18;                 // room for the second row of labels when a rejection region is drawn   // margins inside the picture

	function svg(tag, attrs, text) {
		var e = document.createElementNS(NS, tag);
		for (var k in attrs) { e.setAttribute(k, attrs[k]); }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	function num(v) { return String(Math.round(v * 1000) / 1000); }   // for short labels

	// Describe what to draw for a test whose statistic is symmetric about 0.
	//   o = { pdf, stat, alt, axisLabel, title, pText, reject }
	//   reject (optional) = { bounds: [..], alphaText } : draws the rejection region
	function testSpec(o) {
		var s = o.stat, a = Math.abs(s);
		var far = a;
		if (o.reject) { o.reject.bounds.forEach(function (b) { far = Math.max(far, Math.abs(b)); }); }
		var xr = Math.min(12, Math.max(4, Math.ceil(far) + 1));    // the picture runs from -xr to +xr
		var off = a > xr - 0.5;                                    // statistic too far out to place exactly
		var clamp = function (v) { return Math.max(-(xr - 0.3), Math.min(xr - 0.3, v)); };

		var shade = [], markers = [], words;
		if (o.alt === 'ne') {
			shade = [[-xr, -clamp(a)], [clamp(a), xr]];
			markers = [{ x: clamp(s), label: o.axisLabel + ' = ' + num(s) }, { x: clamp(-s), label: num(-s) }];
			words = 'Shaded: both tails, beyond ' + o.axisLabel + ' = \u00b1' + num(a);
		} else if (o.alt === 'lt') {
			shade = [[-xr, clamp(s)]];
			markers = [{ x: clamp(s), label: o.axisLabel + ' = ' + num(s) }];
			words = 'Shaded: the area to the left of ' + o.axisLabel + ' = ' + num(s);
		} else {
			shade = [[clamp(s), xr]];
			markers = [{ x: clamp(s), label: o.axisLabel + ' = ' + num(s) }];
			words = 'Shaded: the area to the right of ' + o.axisLabel + ' = ' + num(s);
		}
		if (off) { markers[0].label += ' (off the scale)'; }

		var reject = null, rejectWords = '';
		if (o.reject) {
			var bs = o.reject.bounds;
			var segs = bs.map(function (b) {
				var dir = (o.alt === 'ne') ? (b < 0 ? -1 : 1) : (o.alt === 'lt' ? -1 : 1);
				var off2 = Math.abs(b) > xr - 0.5;
				return { x: Math.max(-(xr - 0.5), Math.min(xr - 0.5, b)), dir: dir, label: num(b) + (off2 ? ' (off the scale)' : '') };
			});
			reject = { segments: segs };
			var L = o.axisLabel;
			rejectWords = 'Rejection region (\u03b1 = ' + o.reject.alphaText + '): '
				+ (o.alt === 'ne' ? L + ' < ' + num(bs[0]) + ' or ' + L + ' > ' + num(bs[1]) : (o.alt === 'lt' ? L + ' < ' + num(bs[0]) : L + ' > ' + num(bs[0])));
		}

		return {
			pdf: o.pdf, xmin: -xr, xmax: xr, shade: shade, markers: markers, axisLabel: o.axisLabel, reject: reject,
			description: o.title + '. ' + words + '. The shaded area is the p-value, ' + o.pText + '.' + (rejectWords ? ' ' + rejectWords + '.' : ''),
			caption: words + '.\nShaded area (p\u2011value) = ' + o.pText + (rejectWords ? '\n' + rejectWords : '')
		};
	}

	function draw(container, spec) {
		container.innerHTML = '';
		var extra = spec.reject ? EXTRA_TOP : 0;
		var topM = M.top + extra, HH = H + extra;
		var plotW = W - M.left - M.right, plotH = HH - topM - M.bottom;
		var span = spec.xmax - spec.xmin;

		// sample the curve
		var N = 240, xs = [], ys = [], peak = 0;
		for (var i = 0; i <= N; i++) {
			var x = spec.xmin + span * i / N;
			var y = spec.pdf(x);
			xs.push(x); ys.push(y);
			if (y > peak) { peak = y; }
		}
		var ymax = peak * 1.12;
		var X = function (v) { return M.left + (v - spec.xmin) / span * plotW; };
		var Y = function (v) { return topM + plotH - v / ymax * plotH; };
		var f = function (v) { return v.toFixed(1); };

		var root = svg('svg', {
			viewBox: '0 0 ' + W + ' ' + HH, role: 'img', 'aria-label': spec.description,
			'class': 'stat-graph-svg', focusable: 'false',
			'data-xmin': spec.xmin, 'data-xmax': spec.xmax
		});
		var base = Y(0);

		// shaded regions (drawn first so the curve sits on top)
		spec.shade.forEach(function (r) {
			var pts = [f(X(r[0])) + ',' + f(base)];
			var steps = 80;
			for (var k = 0; k <= steps; k++) {
				var xv = r[0] + (r[1] - r[0]) * k / steps;
				pts.push(f(X(xv)) + ',' + f(Y(spec.pdf(xv))));
			}
			pts.push(f(X(r[1])) + ',' + f(base));
			root.appendChild(svg('polygon', { points: pts.join(' '), 'class': 'sg-shade', 'data-shade': r[0] + ',' + r[1] }));
		});

		// the curve
		var d = '';
		for (var j = 0; j <= N; j++) { d += (j ? 'L' : 'M') + f(X(xs[j])) + ',' + f(Y(ys[j])); }
		root.appendChild(svg('path', { d: d, 'class': 'sg-curve' }));

		// axis with whole-number ticks
		root.appendChild(svg('line', { x1: f(X(spec.xmin)), y1: f(base), x2: f(X(spec.xmax)), y2: f(base), 'class': 'sg-axis' }));
		var tickStep = (span / 2 > 6) ? 2 : 1;
		for (var t = Math.ceil(spec.xmin); t <= spec.xmax; t += 1) {
			if (t % tickStep !== 0) { continue; }
			root.appendChild(svg('line', { x1: f(X(t)), y1: f(base), x2: f(X(t)), y2: f(base + 5), 'class': 'sg-axis' }));
			root.appendChild(svg('text', { x: f(X(t)), y: f(base + 20), 'class': 'sg-tick', 'text-anchor': 'middle' }, String(t)));
		}
		root.appendChild(svg('text', { x: f(X(spec.xmax)), y: f(base + 36), 'class': 'sg-axislabel', 'text-anchor': 'end' }, spec.axisLabel));

		// markers for the test statistic
		spec.markers.forEach(function (m) {
			var mx = X(m.x);
			root.appendChild(svg('line', { x1: f(mx), y1: f(base), x2: f(mx), y2: f(topM - 6), 'class': 'sg-marker', 'data-x': m.x }));
			var anchor = mx < M.left + 50 ? 'start' : (mx > W - M.right - 50 ? 'end' : 'middle');
			root.appendChild(svg('text', { x: f(mx), y: f(topM - 12), 'class': 'sg-label', 'text-anchor': anchor }, m.label));
		});

		// rejection region: a thick red line along the axis, starting at a bracket and
		// ending in an arrow that points the way the test points; the bound is
		// marked with a vertical line topped by its value, like the test statistic
		if (spec.reject) {
			spec.reject.segments.forEach(function (sg) {
				var bx = X(sg.x), d = sg.dir;
				var edge = d > 0 ? X(spec.xmax) + 8 : X(spec.xmin) - 8;      // tip of the arrow
				var shaft = edge - d * 12;
				root.appendChild(svg('line', { x1: f(bx), y1: f(base), x2: f(shaft), y2: f(base), 'class': 'sg-reject', 'data-bound': sg.x }));
				root.appendChild(svg('polygon', { points: f(edge) + ',' + f(base) + ' ' + f(shaft) + ',' + f(base - 8) + ' ' + f(shaft) + ',' + f(base + 8), 'class': 'sg-reject-head' }));
				root.appendChild(svg('path', { d: 'M' + f(bx + d * 9) + ',' + f(base - 10) + ' L' + f(bx) + ',' + f(base - 10) + ' L' + f(bx) + ',' + f(base + 10) + ' L' + f(bx + d * 9) + ',' + f(base + 10), 'class': 'sg-reject-bracket' }));
				root.appendChild(svg('line', { x1: f(bx), y1: f(base - 10), x2: f(bx), y2: f(topM - 22), 'class': 'sg-reject-line', 'data-x': sg.x }));
				var anchor = bx < M.left + 50 ? 'start' : (bx > W - M.right - 50 ? 'end' : 'middle');
				root.appendChild(svg('text', { x: f(bx), y: f(topM - 28), 'class': 'sg-label sg-reject-label', 'text-anchor': anchor }, sg.label));
			});
		}

		container.appendChild(root);
	}

	return { testSpec: testSpec, draw: draw };
})();
