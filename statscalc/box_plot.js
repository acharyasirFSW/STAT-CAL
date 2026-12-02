//////////////////////////////////////////////////////////////////////////////
// Box Plot page: draws a horizontal box-and-whisker plot (with optional
// 1.5 * IQR outlier detection) and five-number summary from List Editor data
// (L1, L2, L3), with an optional frequency list.
//////////////////////////////////////////////////////////////////////////////

(function () {
	'use strict';

	var NS       = 'http://www.w3.org/2000/svg';
	var form     = document.getElementById('bp-form');
	var xSelect  = document.getElementById('bp-x');
	var fSelect  = document.getElementById('bp-f');
	var outCheck = document.getElementById('bp-outliers');
	var errorBox = document.getElementById('bp-error');
	var heading  = document.getElementById('bp-results-heading');
	var figure   = document.getElementById('bp-figure');
	var graphBox = document.getElementById('bp-graph');
	var summary  = document.getElementById('bp-summary');
	var results  = document.getElementById('bp-results');
	var caption  = document.getElementById('bp-caption');
	var tbody    = document.getElementById('bp-body');

	if (!form) { return; }

	function el(tag, attrs, text) {
		var e = document.createElementNS(NS, tag);
		for (var k in attrs) { e.setAttribute(k, attrs[k]); }
		if (text !== undefined) { e.textContent = text; }
		return e;
	}

	function fmt(v) {
		return isFinite(v) ? String(round(v, PRECISION)) : 'undefined';
	}

	function shortNum(v) {
		return isFinite(v) ? String(round(v, 4)).replace('-', '\u2212') : '';
	}

	function showError(message) {
		figure.hidden = true;
		results.hidden = true;
		heading.hidden = true;
		errorBox.textContent = 'Error: ' + message;
		errorBox.hidden = false;
	}

	function clearOutput() {
		errorBox.hidden = true;
		figure.hidden = true;
		results.hidden = true;
		heading.hidden = true;
	}

	function addRow(labelHtml, valueText) {
		var tr = document.createElement('tr');
		var th = document.createElement('th');
		th.scope = 'row';
		th.innerHTML = labelHtml;
		var td = document.createElement('td');
		td.textContent = valueText;
		tr.appendChild(th);
		tr.appendChild(td);
		tbody.appendChild(tr);
	}

	// Nice axis bounds and tick marks covering [lo, hi]
	function niceScale(lo, hi) {
		if (lo === hi) {
			var pad = Math.abs(lo) > 0 ? Math.abs(lo) * 0.2 : 1;
			lo -= pad;
			hi += pad;
		} else {
			var margin = (hi - lo) * 0.08;
			lo -= margin;
			hi += margin;
		}
		var raw = (hi - lo) / 6;
		var pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
		var f = raw / pow;
		var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
		var xmin = Math.floor(lo / step + 1e-9) * step;
		var xmax = Math.ceil(hi / step - 1e-9) * step;
		var ticks = [];
		for (var t = xmin; t <= xmax + step * 0.5; t += step) {
			var tr = Number(t.toPrecision(10));
			ticks.push({ x: tr, label: String(tr).replace('-', '\u2212') });
		}
		return { xmin: xmin, xmax: xmax, ticks: ticks };
	}

	// Read list (and optional frequency list) and compute 5-number summary + outliers
	function analyze(xName, fName, showOutliers) {
		var x = readListValues(xName);
		if (x.length === 0) {
			throw new Error('List ' + xName + ' is empty. Enter your data in the List Editor first.');
		}

		var expanded = [];
		var totalN = 0;

		if (fName) {
			var f = readListValues(fName);
			if (f.length !== x.length) {
				throw new Error('List ' + xName + ' has ' + x.length + ' values but frequency list '
					+ fName + ' has ' + f.length + '. They must be the same length.');
			}
			for (var i = 0; i < f.length; i++) {
				if (f[i] < 0 || Math.floor(f[i]) !== f[i]) {
					throw new Error('Frequencies in ' + fName + ' must be whole numbers, 0 or greater.');
				}
				totalN += f[i];
			}
			if (totalN === 0) {
				throw new Error('The frequencies in ' + fName + ' add up to zero.');
			}
			if (totalN <= 50000) {
				for (var j = 0; j < x.length; j++) {
					for (var k = 0; k < f[j]; k++) { expanded.push(x[j]); }
				}
			}
		} else {
			totalN = x.length;
			expanded = x.slice();
		}

		var min, q1, median, q3, max, sortedDistinct;
		if (expanded.length > 0) {
			expanded.sort(function (a, b) { return a - b; });
			min = expanded[0];
			max = expanded[expanded.length - 1];
			if (expanded.length === 1) {
				q1 = median = q3 = min;
			} else {
				q1 = stats.q1(expanded);
				median = stats.median(expanded);
				q3 = stats.q3(expanded);
			}
			sortedDistinct = expanded;
		} else {
			var pairs = [];
			var fList = readListValues(fName);
			for (var p = 0; p < x.length; p++) {
				if (fList[p] > 0) { pairs.push({ v: x[p], f: fList[p] }); }
			}
			pairs.sort(function (a, b) { return a.v - b.v; });
			min = pairs[0].v;
			max = pairs[pairs.length - 1].v;
			var vals = pairs.map(function (it) { return it.v; });
			var freqs = pairs.map(function (it) { return it.f; });
			median = stats.wmedian(vals, freqs);
			q1 = stats.wq1(vals, freqs);
			q3 = stats.wq3(vals, freqs);
			if (!isFinite(q1)) { q1 = min; }
			if (!isFinite(q3)) { q3 = max; }
			sortedDistinct = vals;
		}

		var iqr = q3 - q1;
		var lowFence = q1 - 1.5 * iqr;
		var highFence = q3 + 1.5 * iqr;
		var outliers = [];
		var whiskerLow = min;
		var whiskerHigh = max;

		if (showOutliers) {
			whiskerLow = null;
			whiskerHigh = null;
			for (var idx = 0; idx < sortedDistinct.length; idx++) {
				var val = sortedDistinct[idx];
				if (val < lowFence || val > highFence) {
					if (outliers.length === 0 || outliers[outliers.length - 1] !== val) {
						outliers.push(val);
					}
				} else {
					if (whiskerLow === null || val < whiskerLow) { whiskerLow = val; }
					if (whiskerHigh === null || val > whiskerHigh) { whiskerHigh = val; }
				}
			}
			if (whiskerLow === null) { whiskerLow = q1; }
			if (whiskerHigh === null) { whiskerHigh = q3; }
		}

		return {
			xName: xName,
			fName: fName,
			n: totalN,
			min: min,
			q1: q1,
			median: median,
			q3: q3,
			max: max,
			iqr: iqr,
			whiskerLow: whiskerLow,
			whiskerHigh: whiskerHigh,
			outliers: outliers,
			showOutliers: showOutliers
		};
	}

	function drawSVG(d) {
		var W = 480, H = 220;
		var M = { left: 26, right: 26, top: 36, bottom: 48 };
		var AXIS_Y = H - M.bottom;
		var BOX_Y = 108;
		var BOX_H = 56;
		var CAP_H = 26;

		var scale = niceScale(d.min, d.max);
		var plotW = W - M.left - M.right;
		function px(v) {
			return M.left + (v - scale.xmin) / (scale.xmax - scale.xmin) * plotW;
		}

		var titleText = 'Box plot for ' + d.xName + (d.fName ? ' with frequencies ' + d.fName : '');
		var descText = titleText + '. Minimum ' + fmt(d.min) + ', Q1 ' + fmt(d.q1)
			+ ', median ' + fmt(d.median) + ', Q3 ' + fmt(d.q3) + ', maximum ' + fmt(d.max)
			+ (d.outliers.length ? '. Outliers: ' + d.outliers.map(fmt).join(', ') : '') + '.';

		var svg = el('svg', {
			viewBox: '0 0 ' + W + ' ' + H,
			role: 'img',
			'aria-label': descText,
			'class': 'dg-svg bp-svg',
			focusable: 'false'
		});
		svg.appendChild(el('title', {}, titleText));
		svg.appendChild(el('desc', {}, descText));

		// Subtle horizontal guide line at box center
		svg.appendChild(el('line', {
			'class': 'bp-guide',
			x1: M.left, x2: W - M.right,
			y1: BOX_Y, y2: BOX_Y
		}));

		// Axis & ticks
		svg.appendChild(el('line', {
			'class': 'dg-axis',
			x1: M.left, x2: W - M.right,
			y1: AXIS_Y, y2: AXIS_Y
		}));
		scale.ticks.forEach(function (t) {
			var tx = px(t.x);
			if (tx < M.left - 1 || tx > W - M.right + 1) { return; }
			svg.appendChild(el('line', { 'class': 'dg-tick', x1: tx.toFixed(2), x2: tx.toFixed(2), y1: AXIS_Y - 4, y2: AXIS_Y + 4 }));
			svg.appendChild(el('text', { 'class': 'dg-ticklabel', x: tx.toFixed(2), y: AXIS_Y + 24, 'text-anchor': 'middle' }, t.label));
		});

		var xLow = px(d.whiskerLow);
		var xQ1  = px(d.q1);
		var xMed = px(d.median);
		var xQ3  = px(d.q3);
		var xHigh = px(d.whiskerHigh);

		// Whiskers
		if (xLow < xQ1) {
			svg.appendChild(el('line', { 'class': 'bp-whisker', x1: xLow.toFixed(2), x2: xQ1.toFixed(2), y1: BOX_Y, y2: BOX_Y }));
		}
		svg.appendChild(el('line', { 'class': 'bp-whisker', x1: xLow.toFixed(2), x2: xLow.toFixed(2), y1: BOX_Y - CAP_H / 2, y2: BOX_Y + CAP_H / 2 }));

		if (xHigh > xQ3) {
			svg.appendChild(el('line', { 'class': 'bp-whisker', x1: xQ3.toFixed(2), x2: xHigh.toFixed(2), y1: BOX_Y, y2: BOX_Y }));
		}
		svg.appendChild(el('line', { 'class': 'bp-whisker', x1: xHigh.toFixed(2), x2: xHigh.toFixed(2), y1: BOX_Y - CAP_H / 2, y2: BOX_Y + CAP_H / 2 }));

		// Box (Q1 to Q3)
		var boxW = Math.max(xQ3 - xQ1, 2);
		svg.appendChild(el('rect', {
			'class': 'bp-box',
			x: xQ1.toFixed(2),
			y: (BOX_Y - BOX_H / 2).toFixed(2),
			width: boxW.toFixed(2),
			height: BOX_H
		}));

		// Median line
		svg.appendChild(el('line', {
			'class': 'bp-median',
			x1: xMed.toFixed(2), x2: xMed.toFixed(2),
			y1: (BOX_Y - BOX_H / 2).toFixed(2), y2: (BOX_Y + BOX_H / 2).toFixed(2)
		}));

		// Outliers
		d.outliers.forEach(function (val) {
			svg.appendChild(el('circle', {
				'class': 'bp-outlier',
				cx: px(val).toFixed(2),
				cy: BOX_Y,
				r: 4.5
			}));
		});

		// Value labels above the box / whiskers, staggered across two rows when adjacent labels are close
		var keyPoints = [
			{ x: xLow, text: shortNum(d.whiskerLow) },
			{ x: xQ1,  text: shortNum(d.q1) },
			{ x: xMed, text: shortNum(d.median) },
			{ x: xQ3,  text: shortNum(d.q3) },
			{ x: xHigh, text: shortNum(d.whiskerHigh) }
		];
		var deduped = [];
		keyPoints.forEach(function (pt) {
			var prev = deduped[deduped.length - 1];
			if (!prev || Math.abs(pt.x - prev.x) >= 2) {
				deduped.push(pt);
			}
		});
		var lastRow0X = -Infinity, lastRow1X = -Infinity;
		deduped.forEach(function (pt) {
			var row = 0;
			if (pt.x - lastRow0X < 42) {
				row = 1;
				if (pt.x - lastRow1X < 42) { return; }
				lastRow1X = pt.x;
			} else {
				lastRow0X = pt.x;
			}
			var ly = row === 0 ? BOX_Y - BOX_H / 2 - 12 : BOX_Y - BOX_H / 2 - 30;
			var anchor = pt.x < M.left + 20 ? 'start' : (pt.x > W - M.right - 20 ? 'end' : 'middle');
			svg.appendChild(el('text', {
				'class': 'bp-label',
				x: pt.x.toFixed(2),
				y: ly.toFixed(2),
				'text-anchor': anchor
			}, pt.text));
		});

		graphBox.innerHTML = '';
		graphBox.appendChild(svg);
	}

	function render(d) {
		errorBox.hidden = true;
		drawSVG(d);

		summary.textContent = 'Min = ' + shortNum(d.min)
			+ ', Q\u2081 = ' + shortNum(d.q1)
			+ ', Med = ' + shortNum(d.median)
			+ ', Q\u2083 = ' + shortNum(d.q3)
			+ ', Max = ' + shortNum(d.max);

		tbody.innerHTML = '';
		caption.textContent = d.fName
			? 'Box Plot summary for ' + d.xName + ' with frequencies ' + d.fName
			: 'Box Plot summary for ' + d.xName;

		addRow('Sample size, <i>n</i>', fmt(d.n));
		addRow('Minimum', fmt(d.min));
		addRow('First quartile, <i>Q<sub>1</sub></i>', fmt(d.q1));
		addRow('Median', fmt(d.median));
		addRow('Third quartile, <i>Q<sub>3</sub></i>', fmt(d.q3));
		addRow('Maximum', fmt(d.max));
		addRow('Interquartile range, <i>IQR</i>', fmt(d.iqr));
		if (d.showOutliers) {
			addRow('Outliers', d.outliers.length ? d.outliers.map(fmt).join(', ') : 'None');
		}

		heading.hidden = false;
		figure.hidden = false;
		results.hidden = false;
	}

	function run(focusHeading) {
		try {
			var d = analyze(xSelect.value, fSelect.value, outCheck.checked);
			render(d);
			if (focusHeading) { heading.focus(); }
		} catch (err) {
			showError(err.message);
		}
	}

	form.addEventListener('submit', function (e) {
		e.preventDefault();
		run(true);
	});

	[xSelect, fSelect, outCheck].forEach(function (ctrl) {
		ctrl.addEventListener('change', function () {
			try {
				var d = analyze(xSelect.value, fSelect.value, outCheck.checked);
				render(d);
			} catch (err) {
				clearOutput();
			}
		});
	});

	// Auto-render when switching to Box Plot if the selected list already contains data
	document.addEventListener('statscalc:toolshown', function (e) {
		if (e.detail && e.detail.id === 'box-plot') {
			try {
				var d = analyze(xSelect.value, fSelect.value, outCheck.checked);
				render(d);
			} catch (err) {
				clearOutput();
			}
		}
	});
})();
