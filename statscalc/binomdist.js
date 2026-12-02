//////////////////////////////////////////////////////////////////////////////
// Binomial Distribution (binompdf / binomcdf).
//
// n and p across the top (with the mean and standard deviation calculated beside them),
// a region (between, left, right, or exactly one value), a bar chart whose two points can
// be dragged or moved with the arrow keys, and the probability, which is calculated for you.
//
// Large n: every bar is drawn while there are at most 100 of them (n <= 100).  Beyond that the
// graph shows the stretch of values that holds all of the probability essentially (the mean
// plus or minus 4.5 standard deviations; the rest is smaller than a pixel).  If that stretch
// still has too many bars for each to be seen, the bars are joined into one outline.  The
// probability itself is always exact, for the whole distribution.
//////////////////////////////////////////////////////////////////////////////

window.BinomPage = (function () {
	'use strict';
	var ID = 'binomial-distribution', P = ID + '-', STORE = 'statscalc.v2.form.binom.';
	var MAXN = 100000, ALL_BARS = 100, SPAN = 4.5;
	var root = document.getElementById(ID);
	if (!root) { return null; }

	// ---- the exact probabilities ----
	function lgamma(z) {                       // Lanczos approximation (about 15 digits)
		var c = [57.1562356658629235, -59.5979603554754912, 14.1360979747417471, -0.491913816097620199, 0.339946499848118887e-4, 0.465236289270485756e-4, -0.983744753048795646e-4, 0.158088703224912494e-3, -0.210264441724104883e-3, 0.217439618115212643e-3, -0.164318106536763890e-3, 0.844182239838527433e-4, -0.261908384015814087e-4, 0.368991826595316234e-5];
		var y = z, x = z, tmp = x + 5.24218750000000000;
		tmp = (x + 0.5) * Math.log(tmp) - tmp;
		var ser = 0.999999999999997092;
		for (var j = 0; j < 14; j++) { ser += c[j] / ++y; }
		return tmp + Math.log(2.5066282746310005 * ser / x);
	}
	function logFact(k) { return k < 2 ? 0 : lgamma(k + 1); }
	function pmf(n, p, k) {
		if (k < 0 || k > n) { return 0; }
		if (p === 0) { return k === 0 ? 1 : 0; }
		if (p === 1) { return k === n ? 1 : 0; }
		return Math.exp(logFact(n) - logFact(k) - logFact(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
	}
	function sumRange(n, p, lo, hi) {          // P(lo <= X <= hi), adding terms; the nearer tail is used when that is shorter
		lo = Math.max(lo, 0); hi = Math.min(hi, n);
		if (hi < lo) { return 0; }
		var s = 0, k;
		if (hi - lo > n / 2) {                  // 1 - (the two outside pieces) is shorter
			var out = 0;
			for (k = 0; k < lo; k++) { out += pmf(n, p, k); }
			for (k = hi + 1; k <= n; k++) { out += pmf(n, p, k); }
			return Math.max(0, 1 - out);
		}
		for (k = lo; k <= hi; k++) { s += pmf(n, p, k); }
		return Math.min(1, s);
	}

	// ---- markup ----
	function field(id, label, extra) {
		return '<div class="field" id="' + P + id + '-wrap"><label for="' + P + id + '">' + label + '</label>'
			+ '<input type="text" id="' + P + id + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ' + (extra || '') + '>'
			+ '<div class="field-error" id="' + P + id + '-error" hidden></div></div>';
	}
	var REGIONS = [['between', '<i>a</i> &le; <i>x</i> &le; <i>b</i>', 'Between a and b, inclusive'], ['left', '<i>x</i> &le; <i>b</i>', 'At most b'],
		['right', '<i>x</i> &ge; <i>a</i>', 'At least a'], ['equal', '<i>x</i> = <i>a</i>', 'Exactly a']];
	var seg = '<div class="segmented" role="radiogroup" aria-labelledby="' + P + 'region-label">';
	REGIONS.forEach(function (o) {
		seg += '<label><input type="radio" name="' + P + 'region" value="' + o[0] + '"' + (o[0] === 'between' ? ' checked' : '') + '><span aria-hidden="true">' + o[1] + '</span><span class="sr-only">' + o[2] + '</span></label>';
	});
	seg += '</div>';

	root.innerHTML = '<form class="stat-form dist-form" novalidate>'
		+ '<div class="dist-params" style="--cols: 4; --cols-phone: 2">'
		+ field('n', 'Trials, <i>n</i>') + field('p', 'Probability, <i>p</i>')
		+ field('mean', 'Mean, <i>&mu;</i><span class="sr-only"> (calculated, read only)</span>', 'readonly aria-readonly="true" class="calc-box"')
		+ field('sd', 'Std. dev., <i>&sigma;</i><span class="sr-only"> (calculated, read only)</span>', 'readonly aria-readonly="true" class="calc-box"')
		+ '</div>'
		+ '<div class="dist-selectors"><div class="source-line"><span class="hyp-text" id="' + P + 'region-label">Region</span>' + seg + '</div></div>'
		+ '<figure class="dist-figure"><div id="' + P + 'graph" class="dist-graph"></div>'
		+ '<div class="dist-echo" id="' + P + 'echo" role="status" aria-live="polite"></div></figure>'
		+ '<div class="dist-note" id="' + P + 'note" hidden></div>'
		+ '<div class="dist-values">'
		+ field('a', 'Lower value, <i>a</i>') + field('b', 'Upper value, <i>b</i>')
		+ field('prob', 'Probability<span class="sr-only"> (calculated, read only)</span>', 'readonly aria-readonly="true" class="calc-box"')
		+ '</div>'
		+ '<details class="dist-help" id="' + P + 'help"><summary>Help</summary>'
		+ '<ul><li>White boxes are where you type; gray boxes are calculated for you.</li>'
		+ '<li><i>n</i> is a whole number of trials (up to ' + MAXN + '), and <i>p</i> is the probability of success on each trial. The values <i>a</i> and <i>b</i> are whole numbers from 0 to <i>n</i>.</li>'
		+ '<li>The bars that are counted are dark. Drag a black point along the graph, or select it and use the arrow keys (Page Up and Page Down jump farther). The boxes update as you move it.</li>'
		+ '<li>For a large <i>n</i> the graph shows only the values that have noticeable probability; the answer still uses every value from 0 to <i>n</i>.</li>'
		+ '<li>Numbers can be expressions, such as <code>1/4</code> or <code>2*3</code>.</li></ul>'
		+ '<div class="stat-buttons"><button type="button" class="btn-secondary" id="' + P + 'copy">Copy calculator command</button>'
		+ '<span class="copy-status" id="' + P + 'copystatus" role="status" aria-live="polite"></span></div>'
		+ '<p class="dist-hint">The command is the matching <code>binompdf</code> or <code>binomcdf</code> entry for a TI calculator.</p>'
		+ '</details></form>';

	var $ = function (s) { return document.getElementById(P + s); };
	var form = root.querySelector('form');
	var TEXT = ['n', 'p', 'a', 'b'];
	var DEFAULTS = { n: '', p: '', a: '', b: '', region: 'between' };
	var NAMES = { n: 'the number of trials, n', p: 'the probability, p' };
	function fieldName(id, r) {
		if (id === 'a') { return r === 'between' ? 'the lower value, a' : (r === 'equal' ? 'the value, x' : 'the number of successes'); }
		if (id === 'b') { return r === 'between' ? 'the upper value, b' : 'the value, b'; }
		return NAMES[id];
	}

	function save(k, v) { try { sessionStorage.setItem(STORE + k, v); } catch (e) { /* not remembered */ } }
	function load(k) { try { return sessionStorage.getItem(STORE + k); } catch (e) { return null; } }
	function radio() { var r = form.querySelector('input[name="' + P + 'region"]:checked'); return r ? r.value : 'between'; }
	function setRadio(v) { var r = form.querySelector('input[name="' + P + 'region"][value="' + v + '"]'); if (r) { r.checked = true; } }
	function fmt(v) { return StatCalcs.formatNumber(v); }
	function parse(t) { t = t.trim(); return t === '' ? null : evalstr(t); }
	function setErr(id, msg) {
		var i = $(id), m = $(id + '-error');
		if (msg) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', P + id + '-error'); m.textContent = msg; m.hidden = false; }
		else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); m.hidden = true; m.textContent = ''; }
	}
	function clearErrs() { TEXT.forEach(function (id) { setErr(id, ''); }); }
	var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

	function layout() {
		var r = radio();
		$('a-wrap').hidden = r === 'left'; $('b-wrap').hidden = !(r === 'between' || r === 'left');
		$('a').previousElementSibling.innerHTML = r === 'between' ? 'Lower value, <i>a</i>' : (r === 'equal' ? 'Value, <i>x</i>' : 'Number of Success');
		$('b').previousElementSibling.innerHTML = r === 'between' ? 'Upper value, <i>b</i>' : 'Value, <i>b</i>';
	}

	// ---- reading the boxes ----
	function read(show) {
		var r = radio(), bad = {}, v = { region: r };
		function whole(id, lo, hi, text) {
			var x = parse($(id).value), nm = fieldName(id, r);
			if (x === null) { bad[id] = 'Enter ' + nm + '.'; return; }
			if (!isFinite(x) || x !== Math.floor(x) || x < lo || x > hi) { bad[id] = cap(nm) + ' must be ' + text + '.'; return; }
			v[id] = x;
		}
		whole('n', 1, MAXN, 'a whole number from 1 to ' + MAXN);
		var p = parse($('p').value);
		if (p === null) { bad.p = 'Enter the probability, p.'; }
		else if (!isFinite(p) || p < 0 || p > 1) { bad.p = 'The probability, p, must be between 0 and 1.'; }
		else { v.p = p; }
		var n = v.n === undefined ? MAXN : v.n, rng = 'a whole number from 0 to ' + (v.n === undefined ? 'n' : v.n);
		if (r !== 'left') { whole('a', 0, n, rng); }
		if (r === 'between' || r === 'left') { whole('b', 0, n, rng); }
		if (r === 'between' && v.a !== undefined && v.b !== undefined && v.a > v.b) { bad.a = 'The lower value must not be greater than the upper value.'; }
		if (show) { clearErrs(); for (var k in bad) { setErr(k, bad[k]); } }
		if (Object.keys(bad).length) { return null; }
		return v;
	}
	// the range of values counted, for the region chosen
	function bounds(v) {
		if (v.region === 'left') { return [0, v.b]; }
		if (v.region === 'right') { return [v.a, v.n]; }
		if (v.region === 'equal') { return [v.a, v.a]; }
		return [v.a, v.b];
	}

	var graph, seen = null;

	function draw(v) {
		var n = v.n, p = v.p, mu = n * p, sd = Math.sqrt(n * p * (1 - p));
		var lo = 0, hi = n, windowed = false;
		if (n > ALL_BARS) {
			lo = Math.max(0, Math.floor(mu - SPAN * sd)); hi = Math.min(n, Math.ceil(mu + SPAN * sd));
			if (hi - lo < 10) { hi = Math.min(n, lo + 10); lo = Math.max(0, hi - 10); }
			windowed = lo > 0 || hi < n;
		}
		var heights = [], k;
		for (k = lo; k <= hi; k++) { heights.push(pmf(n, p, k)); }
		var bd = bounds(v), cLo = bd[0], cHi = bd[1], prob = sumRange(n, p, cLo, cHi);
		var A = fmt(prob), echo;
		if (v.region === 'left') { echo = 'P(<i>X</i> &le; ' + v.b + ')'; }
		else if (v.region === 'right') { echo = 'P(<i>X</i> &ge; ' + v.a + ')'; }
		else if (v.region === 'equal') { echo = 'P(<i>X</i> = ' + v.a + ')'; }
		else { echo = 'P(' + v.a + ' &le; <i>X</i> &le; ' + v.b + ')'; }
		$('echo').innerHTML = echo + ' = ' + A;
		$('prob').value = A;
		$('mean').value = fmt(Number(mu.toFixed(4))); $('sd').value = fmt(Number(sd.toFixed(4)));

		var note = $('note');
		if (windowed) { note.hidden = false; note.textContent = 'Showing ' + lo + ' to ' + hi + ' of 0 to ' + n + ' (the rest has almost no probability). The answer counts every value.'; }
		else { note.hidden = true; note.textContent = ''; }

		// ticks: whole numbers, spaced so about 12 or fewer show
		var span = hi - lo, raw = span / 10, pow = Math.pow(10, Math.floor(Math.log(Math.max(raw, 1)) / Math.LN10)), f = Math.max(raw, 1) / pow;
		var tick = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow, ticks = [];
		for (var t = Math.ceil(lo / tick) * tick; t <= hi; t += tick) { ticks.push({ x: t, label: String(t) }); }

		var between = v.region === 'between', handles = [];
		var inWin = function (x) { return x >= lo && x <= hi; };
		var pageStep = Math.max(2, Math.round(span / 10));
		function H(id, x, name, anchor) {
			handles.push({ id: id, x: x, label: String(x), valuetext: String(x) + (inWin(x) ? '' : ' (off the graph)'), name: name, step: 1, arrowStep: 1, pageStep: pageStep, anchor: anchor, visible: inWin(x), draggable: true });
		}
		if (v.region !== 'right' && v.region !== 'equal') { H('b', v.b, between ? 'Upper value b' : 'Value b', between ? 'start' : 'middle'); }
		if (v.region !== 'left') { H('a', v.a, v.region === 'equal' ? 'Value x' : (between ? 'Lower value a' : 'Number of Success'), between ? 'end' : 'middle'); }

		graph.render({
			xmin: lo - 0.5, xmax: hi + 0.5, handleMin: lo, handleMax: hi, ticks: ticks, shade: [], handles: handles,
			bars: { lo: lo, heights: heights, selected: function (i) { var x = lo + i; return x >= cLo && x <= cHi; } },
			pdf: function (x) { var i = Math.round(x) - lo; return heights[Math.max(0, Math.min(heights.length - 1, i))]; },
			title: 'Binomial distribution, n = ' + n + ', p = ' + fmt(p),
			description: echo.replace(/&le;/g, 'at most').replace(/&ge;/g, 'at least').replace(/<[^>]+>/g, '') + ' = ' + A + '. Drag the points, or use the arrow keys, to change the values.'
		});
		seen = { v: v, prob: prob, lo: lo, hi: hi, tick: tick };
		return true;
	}

	function refresh(show) {
		var v = read(show);
		if (!v) { return false; }
		draw(v); persist();
		return true;
	}

	function onMove(id, x) {
		var v = read(false); if (!v) { return; }
		x = Math.round(x);
		if (v.region === 'between') { x = id === 'a' ? Math.min(x, v.b) : Math.max(x, v.a); }
		$(id).value = String(x);
		refresh(true);
	}

	function persist() {
		TEXT.forEach(function (id) { save(id, $(id).value); });
		save('region', radio());
	}
	function clearCalculated() {
		$('mean').value = '';
		$('sd').value = '';
		$('prob').value = '';
		$('echo').innerHTML = '';
		var note = $('note');
		note.hidden = true;
		note.textContent = '';
		graph.clear();
		seen = null;
	}
	function clearEmpty() {
		clearErrs();
		clearCalculated();
	}
	function restore() {
		TEXT.forEach(function (id) { var s = load(id); $(id).value = s !== null ? s : DEFAULTS[id]; });
		setRadio(load('region') || 'between');
		layout();
		if (!refresh(false)) { clearEmpty(); }
	}

	// ---- copy ----
	function command(v) {
		var n = v.n, p = v.p;
		if (v.region === 'equal') { return 'binompdf(' + n + ', ' + p + ', ' + v.a + ')'; }
		if (v.region === 'left') { return 'binomcdf(' + n + ', ' + p + ', ' + v.b + ')'; }
		if (v.region === 'right') { return v.a === 0 ? '1' : '1 - binomcdf(' + n + ', ' + p + ', ' + (v.a - 1) + ')'; }
		return v.a === 0 ? 'binomcdf(' + n + ', ' + p + ', ' + v.b + ')' : 'binomcdf(' + n + ', ' + p + ', ' + v.b + ') - binomcdf(' + n + ', ' + p + ', ' + (v.a - 1) + ')';
	}
	function copyCommand() {
		var v = read(true), status = $('copystatus');
		if (!v) { status.textContent = 'Fix the entries marked above first.'; return; }
		var text = command(v);
		var done = function (ok) { status.textContent = ok ? 'Copied: ' + text : 'Could not copy. The command is: ' + text; };
		if (navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback(text)); });
		} else { done(fallback(text)); }
	}
	function fallback(text) {
		var ta = document.createElement('textarea');
		ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
		document.body.appendChild(ta); ta.select();
		var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
		document.body.removeChild(ta); return ok;
	}

	// ---- wiring ----
	graph = DistGraph.create($('graph'), { onMove: onMove });
	TEXT.forEach(function (id) {
		var el = $(id);
		el.addEventListener('input', function () {
			if (refresh(false)) { clearErrs(); }
			else { clearCalculated(); persist(); }
		});
		el.addEventListener('change', function () {
			if (id === 'n') { clampToN(); }
			refresh(true);
		});
		el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (id === 'n') { clampToN(); } refresh(true); } });
	});
	// a smaller n pulls a and b back into 0..n, as the old page did
	function clampToN() {
		var n = parse($('n').value);
		if (n === null || !isFinite(n) || n !== Math.floor(n) || n < 1 || n > MAXN) { return; }
		['a', 'b'].forEach(function (id) {
			var x = parse($(id).value);
			if (x !== null && isFinite(x) && x > n) { $(id).value = String(n); }
		});
		var a = parse($('a').value), b = parse($('b').value);
		if (a !== null && b !== null && a > b && radio() === 'between') { $('a').value = $('b').value; }
	}
	form.addEventListener('submit', function (e) { e.preventDefault(); refresh(true); });
	form.addEventListener('change', function (e) {
		if (e.target.name === P + 'region') {
			layout();
			if (!refresh(false)) { clearEmpty(); }
			persist();
		}
	});
	$('copy').addEventListener('click', copyCommand);
	document.addEventListener('statscalc:toolshown', function (e) { if (e.detail && e.detail.id === ID) { restore(); } });
	restore();
	return { refresh: refresh, state: function () { return seen; }, pmf: pmf, sumRange: sumRange, command: command };
})();
