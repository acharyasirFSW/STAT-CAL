//////////////////////////////////////////////////////////////////////////////
// Scatter plot + least-squares regression line rendered as an inline SVG.
// Displays the data points, fitted line y = ax + b, equation, and summary
// values (r, r^2, n) together inside the graph box.
//////////////////////////////////////////////////////////////////////////////

var LinRegGraph = (function () {
	'use strict';

	var NS = 'http://www.w3.org/2000/svg';

	function el(tag, attrs, text) {
		var e = document.createElementNS(NS, tag);
		for (var k in attrs) { e.setAttribute(k, attrs[k]); }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	function shortLabel(v) {
		if (!isFinite(v)) { return ''; }
		var abs = Math.abs(v);
		if (abs !== 0 && (abs >= 1e5 || abs < 1e-3)) {
			return v.toExponential(2).replace('e+', 'e').replace('-', '\u2212');
		}
		return String(Number(v.toPrecision(5))).replace('-', '\u2212');
	}

	function niceScale(lo, hi, targetTicks) {
		if (lo === hi) {
			var pad = Math.abs(lo) > 0 ? Math.abs(lo) * 0.2 : 1;
			lo -= pad;
			hi += pad;
		} else {
			var margin = (hi - lo) * 0.08;
			lo -= margin;
			hi += margin;
		}
		var raw = (hi - lo) / (targetTicks || 5);
		var pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
		var f = raw / pow;
		var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
		var min = Math.floor(lo / step + 1e-9) * step;
		var max = Math.ceil(hi / step - 1e-9) * step;
		var ticks = [];
		for (var t = min; t <= max + step * 0.5; t += step) {
			var tr = Number(t.toPrecision(10));
			ticks.push({ v: tr, label: shortLabel(tr) });
		}
		return { min: min, max: max, ticks: ticks };
	}

	function draw(container, d) {
		var W = 480, H = 300;
		var M = { left: 56, right: 20, top: 34, bottom: 44 };
		var plotW = W - M.left - M.right;
		var plotH = H - M.top - M.bottom;

		var xminData = d.x[0], xmaxData = d.x[0];
		var yminData = d.y[0], ymaxData = d.y[0];
		for (var i = 1; i < d.x.length; i++) {
			if (d.x[i] < xminData) { xminData = d.x[i]; }
			if (d.x[i] > xmaxData) { xmaxData = d.x[i]; }
			if (d.y[i] < yminData) { yminData = d.y[i]; }
			if (d.y[i] > ymaxData) { ymaxData = d.y[i]; }
		}

		var yAtXmin = d.a * xminData + d.b;
		var yAtXmax = d.a * xmaxData + d.b;
		var yLo = Math.min(yminData, yAtXmin, yAtXmax);
		var yHi = Math.max(ymaxData, yAtXmin, yAtXmax);

		var sx = niceScale(xminData, xmaxData, 5);
		var sy = niceScale(yLo, yHi, 5);

		function px(v) { return M.left + (v - sx.min) / (sx.max - sx.min) * plotW; }
		function py(v) { return M.top + plotH - (v - sy.min) / (sy.max - sy.min) * plotH; }

		var desc = 'Scatter plot of ' + d.yName + ' versus ' + d.xName
			+ ' with regression line ' + d.eqText
			+ ', correlation r = ' + d.rText + ', r squared = ' + d.r2Text + '.';

		var svg = el('svg', {
			viewBox: '0 0 ' + W + ' ' + H,
			role: 'img',
			'aria-label': desc,
			'class': 'dg-svg lr-svg',
			focusable: 'false'
		});
		svg.appendChild(el('title', {}, 'Linear Regression: ' + d.eqText));
		svg.appendChild(el('desc', {}, desc));

		// Clip path so regression line stays strictly inside the plot frame
		var clipId = 'lr-clip-' + Math.random().toString(36).slice(2, 8);
		var defs = el('defs', {});
		var clip = el('clipPath', { id: clipId });
		clip.appendChild(el('rect', { x: M.left, y: M.top, width: plotW, height: plotH }));
		defs.appendChild(clip);
		svg.appendChild(defs);

		// Equation banner centered inside top of graph
		svg.appendChild(el('text', {
			'class': 'lr-eq-svg',
			x: (M.left + plotW / 2).toFixed(2),
			y: 21,
			'text-anchor': 'middle'
		}, d.eqText));

		// Gridlines and ticks
		sx.ticks.forEach(function (t) {
			var tx = px(t.v);
			if (tx < M.left - 1 || tx > M.left + plotW + 1) { return; }
			svg.appendChild(el('line', {
				'class': 'lr-grid',
				x1: tx.toFixed(2), x2: tx.toFixed(2),
				y1: M.top, y2: M.top + plotH
			}));
			svg.appendChild(el('line', {
				'class': 'dg-tick',
				x1: tx.toFixed(2), x2: tx.toFixed(2),
				y1: M.top + plotH, y2: M.top + plotH + 4
			}));
			svg.appendChild(el('text', {
				'class': 'dg-ticklabel',
				x: tx.toFixed(2),
				y: M.top + plotH + 19,
				'text-anchor': 'middle'
			}, t.label));
		});

		sy.ticks.forEach(function (t) {
			var ty = py(t.v);
			if (ty < M.top - 1 || ty > M.top + plotH + 1) { return; }
			svg.appendChild(el('line', {
				'class': 'lr-grid',
				x1: M.left, x2: M.left + plotW,
				y1: ty.toFixed(2), y2: ty.toFixed(2)
			}));
			svg.appendChild(el('line', {
				'class': 'dg-tick',
				x1: M.left - 4, x2: M.left,
				y1: ty.toFixed(2), y2: ty.toFixed(2)
			}));
			svg.appendChild(el('text', {
				'class': 'dg-ticklabel lr-ytick',
				x: M.left - 8,
				y: (ty + 4).toFixed(2),
				'text-anchor': 'end'
			}, t.label));
		});

		// Plot frame (axes along bottom & left, subtle border on top & right)
		svg.appendChild(el('rect', {
			'class': 'lr-frame',
			x: M.left, y: M.top, width: plotW, height: plotH
		}));
		svg.appendChild(el('line', {
			'class': 'dg-axis',
			x1: M.left, x2: M.left + plotW,
			y1: M.top + plotH, y2: M.top + plotH
		}));
		svg.appendChild(el('line', {
			'class': 'dg-axis',
			x1: M.left, x2: M.left,
			y1: M.top, y2: M.top + plotH
		}));

		// Axis labels
		svg.appendChild(el('text', {
			'class': 'lr-axislabel',
			x: (M.left + plotW / 2).toFixed(2),
			y: H - 6,
			'text-anchor': 'middle'
		}, d.xName));

		svg.appendChild(el('text', {
			'class': 'lr-axislabel',
			x: 14,
			y: (M.top + plotH / 2).toFixed(2),
			'text-anchor': 'middle',
			transform: 'rotate(-90 14 ' + (M.top + plotH / 2).toFixed(2) + ')'
		}, d.yName));

		// Clipped data layer (regression line + scatter points)
		var plotLayer = el('g', { 'clip-path': 'url(#' + clipId + ')' });

		var x1 = sx.min, x2 = sx.max;
		var y1 = d.a * x1 + d.b, y2 = d.a * x2 + d.b;
		plotLayer.appendChild(el('line', {
			'class': 'lr-line',
			x1: px(x1).toFixed(2), y1: py(y1).toFixed(2),
			x2: px(x2).toFixed(2), y2: py(y2).toFixed(2)
		}));

		for (var k = 0; k < d.x.length; k++) {
			var pt = el('circle', {
				'class': 'lr-point',
				cx: px(d.x[k]).toFixed(2),
				cy: py(d.y[k]).toFixed(2),
				r: 4.5
			});
			pt.appendChild(el('title', {}, '(' + d.x[k] + ', ' + d.y[k] + ')'));
			plotLayer.appendChild(pt);
		}
		svg.appendChild(plotLayer);

		container.innerHTML = '';
		container.appendChild(svg);
	}

	return { draw: draw };
})();
