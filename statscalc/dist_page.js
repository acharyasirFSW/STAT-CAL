//////////////////////////////////////////////////////////////////////////////
// A probability page for a distribution shaped like a bell curve (normal, t):
// find an area or an x-value for the left tail, the right tail, or between two
// values.  Type the numbers, or drag / use the arrow keys on the points on the
// graph; each updates the other.  Each page (normaldist.js, tdist.js) says only
// what is different about its distribution:
//
//   DistPage.create({
//     id, store,                       panel id, and the name its entries are remembered under
//     fields: [{ id, label, name, default, rule: [test, text] }, ...]   white boxes across the top
//     info:   [{ id, label, value(v) }, ...]                            gray boxes (calculated, optional)
//     columns,                         how many boxes per row (optional)
//     model(v),                        the curve for the entries v: see below
//     title(v, fmt), command(o), commandNames, helpExtra
//   })
//
// model(v) returns { cdf(x), pdf(x), inv(q), median, xmin, xmax, ticks: [{x, label}], step,
//                    defaults: [a, b], and optionally sf(x), invUpper(q), ymax }.
// DistPage.locationScale(standard) builds this for a bell curve that can be shifted and
// stretched (normal, t) from { cdf(z, v), pdf(z, v), inv(q, v) }.  DistPage.niceAxis(lo, hi)
// chooses the range and tick marks for a curve that starts at 0 (chi-square, F).
//////////////////////////////////////////////////////////////////////////////

var DistPage = (function () {
	'use strict';

	// A bell curve in standard form, shifted to `mean` and stretched by `sd`.  The scale is always
	// three standard deviations either side of the mean, with a label at each whole standard deviation.
	function locationScale(std) {
		return function (v) {
			var mu = v.mean, sd = v.sd, vals = [], ticks = [];
			for (var k = -3; k <= 3; k++) { vals.push(mu + k * sd); }
			var dec = 2;                                // two places; more only when two would be too coarse for the spacing
			while (dec < 12 && 0.5 * Math.pow(10, -dec) > 0.05 * sd) { dec++; }
			vals.forEach(function (x) { ticks.push({ x: x, label: String(Number(x.toFixed(dec))).replace('-', '\u2212') }); });
			return {
				cdf: function (x) { return std.cdf((x - mu) / sd, v); },
				sf: function (x) { return std.cdf(-(x - mu) / sd, v); },
				pdf: function (x) { return std.pdf((x - mu) / sd, v) / sd; },
				inv: function (q) { return mu + sd * std.inv(q, v); },
				invUpper: function (q) { return mu - sd * std.inv(q, v); },
				median: mu, xmin: mu - 3 * sd, xmax: mu + 3 * sd, ticks: ticks,
				step: Math.pow(10, Math.floor(Math.log(sd) / Math.LN10) - 2),
				defaults: [mu - 2 * sd, mu + 2 * sd]
			};
		};
	}

	// Range and tick marks for a curve that holds its mass between lo and hi (starting at 0 when it is near 0).
	function niceAxis(lo, hi) {
		if (lo < 0.25 * hi) { lo = 0; }
		var raw = (hi - lo) / 7, pow = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / pow;
		var tick = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
		var xmin = Math.floor(lo / tick + 1e-9) * tick, xmax = Math.ceil(hi / tick - 1e-9) * tick, ticks = [];
		for (var x = xmin; x <= xmax + tick / 2; x += tick) {
			var xr = Number(x.toPrecision(10));
			ticks.push({ x: xr, label: String(xr) });
		}
		return { xmin: xmin, xmax: xmax, ticks: ticks, step: Math.pow(10, Math.floor(Math.log((xmax - xmin) / 6) / Math.LN10) - 2) };
	}

function create(cfg) {
	var ID = cfg.id, P = ID + '-', STORE = 'statscalc.v2.form.' + cfg.store + '.';
	var root = document.getElementById(ID);
	if (!root) { return null; }

	// the boxes across the top: mean, standard deviation, and any other parameter (such as df)
	var PARAMS = cfg.fields, INFO = cfg.info || [];
	var DEFAULTS = { a: '', b: '', prob: '', mode: 'area', region: 'between', touched: '0' };
	PARAMS.forEach(function (f) { DEFAULTS[f.id] = ''; });

	function segmented(name, labelId, opts, checked) {
		var h = '<div class="segmented" role="radiogroup" aria-labelledby="' + labelId + '">';
		opts.forEach(function (o) {
			h += '<label><input type="radio" name="' + P + name + '" value="' + o[0] + '"' + (o[0] === checked ? ' checked' : '') + '>'
				+ '<span aria-hidden="true">' + o[1] + '</span><span class="sr-only">' + o[2] + '</span></label>';
		});
		return h + '</div>';
	}
	function field(id, label, extra) {
		return '<div class="field" id="' + P + id + '-wrap"><label for="' + P + id + '">' + label + '</label>'
			+ '<input type="text" id="' + P + id + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ' + (extra || '') + '>'
			+ '<div class="field-error" id="' + P + id + '-error" hidden></div></div>';
	}

	root.innerHTML = '<form class="stat-form dist-form" novalidate>'
		+ '<div class="dist-params" style="--cols: ' + (cfg.columns || (PARAMS.length + INFO.length)) + '; --cols-phone: ' + (cfg.phoneColumns || cfg.columns || (PARAMS.length + INFO.length)) + '">'
		+ PARAMS.map(function (f) { return field(f.id, f.label); }).join('')
		+ INFO.map(function (f) { return field(f.id, f.label + '<span class="sr-only"> (calculated, read only)</span>', 'readonly aria-readonly="true" class="calc-box"'); }).join('') + '</div>'
		+ '<div class="dist-selectors"><div class="source-line"><span class="hyp-text" id="' + P + 'mode-label">Find</span>'
		+ segmented('mode', P + 'mode-label', cfg.modeLabels || [['area', 'Area', 'Area (probability) from x-values'], ['inverse', '<i>x</i>-value', 'x-value from an area']], 'area') + '</div>'
		+ '<div class="source-line"><span class="hyp-text" id="' + P + 'region-label">Region</span>'
		+ segmented('region', P + 'region-label', cfg.regionLabels || [['left', 'Left', 'Left tail, P(X less than b)'], ['between', 'Between', 'Between two values'], ['right', 'Right', 'Right tail, P(X greater than a)']], 'between') + '</div></div>'
		+ '<figure class="dist-figure"><div id="' + P + 'graph" class="dist-graph"></div>'
		+ '<div class="dist-echo" id="' + P + 'echo" role="status" aria-live="polite"></div></figure>'
		+ '<div class="dist-values">'
		+ field('a', (cfg.boundLabels && cfg.boundLabels.aBetween) || 'Lower value, <i>a</i>') + field('b', (cfg.boundLabels && cfg.boundLabels.bBetween) || 'Upper value, <i>b</i>') + field('prob', 'Area <small>(probability)</small>')
		+ '</div>'
		+ '<details class="dist-help" id="' + P + 'help"><summary>Help</summary>'
		+ '<ul><li>White boxes are where you type; gray boxes are calculated for you.</li>'
		+ '<li>Choose <b>Area</b> to enter ' + (cfg.valuesLabel || '<i>x</i>-values') + ' and find the probability, or <b>' + (cfg.valueLabel || 'x-value') + '</b> to enter a probability and find the ' + (cfg.valuesLabel || '<i>x</i>-values') + '.</li>'
		+ '<li>Drag the black points on the graph, or select one and use the arrow keys (Shift for fine steps, Page Up and Page Down for big steps). The boxes update as you move them.</li>'
		+ '<li>Numbers can be expressions, such as <code>1/4</code> or <code>sqrt(2)</code>.</li>' + (cfg.helpExtra || '') + '</ul>'
		+ (cfg.command
			? '<div class="stat-buttons"><button type="button" class="btn-secondary" id="' + P + 'copy">Copy calculator command</button>'
				+ '<span class="copy-status" id="' + P + 'copystatus" role="status" aria-live="polite"></span></div>'
				+ '<p class="dist-hint">The command is the matching ' + cfg.commandNames + ' entry for a TI calculator.</p>'
			: '')
		+ '</details>'
		+ '</form>';

	var $ = function (s) { return document.getElementById(P + s); };
	var form = root.querySelector('form');
	var TEXT = PARAMS.map(function (f) { return f.id; }).concat(['a', 'b', 'prob']);
	var NAMES = { prob: 'the area' };
	PARAMS.forEach(function (f) { NAMES[f.id] = f.name; });
	function fieldName(id, region) {
		if (id === 'a') { return region === 'between' ? ((cfg.boundNames && cfg.boundNames.aBetween) || 'the lower value, a') : 'the value, a'; }
		if (id === 'b') { return region === 'between' ? ((cfg.boundNames && cfg.boundNames.bBetween) || 'the upper value, b') : 'the value, b'; }
		return NAMES[id];
	}

	// ---- the probabilities, from the model for the current entries ----
	function sfOf(m, x) { return m.sf ? m.sf(x) : 1 - m.cdf(x); }
	function area(o) {
		var m = o.m;
		if (o.region === 'left') { return m.cdf(o.b); }
		if (o.region === 'right') { return sfOf(m, o.a); }
		return o.a >= m.median ? sfOf(m, o.a) - sfOf(m, o.b) : m.cdf(o.b) - m.cdf(o.a);     // use the nearer tail for accuracy
	}
	function invUpper(m, q) { return m.invUpper ? m.invUpper(q) : m.inv(1 - q); }
	// For a middle area the two tails are made equal (for a symmetric curve, that is centered on the middle).
	function inverse(o) {
		var m = o.m;
		if (o.region === 'left') { return { b: m.inv(o.p) }; }
		if (o.region === 'right') { return { a: invUpper(m, o.p) }; }
		return { a: m.inv((1 - o.p) / 2), b: invUpper(m, (1 - o.p) / 2) };
	}

	// ---- small helpers ----
	function save(k, v) { try { sessionStorage.setItem(STORE + k, v); } catch (e) { /* not remembered */ } }
	function load(k) { try { return sessionStorage.getItem(STORE + k); } catch (e) { return null; } }
	function drop(k) { try { sessionStorage.removeItem(STORE + k); } catch (e) { /* ignore */ } }
	function radio(name) { var r = form.querySelector('input[name="' + P + name + '"]:checked'); return r ? r.value : null; }
	function setRadio(name, v) { var r = form.querySelector('input[name="' + P + name + '"][value="' + v + '"]'); if (r) { r.checked = true; } }
	function fmt(v) { return StatCalcs.formatNumber(v); }
	function minus(s) { return String(s).replace('-', '−'); }
	function parse(text) {
		text = text.trim();
		if (text === '') { return null; }
		return evalstr(text);
	}
	function setErr(id, msg) {
		var i = $(id), m = $(id + '-error');
		if (msg) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', P + id + '-error'); m.textContent = msg; m.hidden = false; }
		else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); m.hidden = true; m.textContent = ''; }
	}
	function clearErrs() { TEXT.forEach(function (id) { setErr(id, ''); }); }

	var touched = false;                         // has the person set a or b themselves?
	var applied = { sig: null };                 // the curve entries the graph was last drawn for
	var seen = null;                             // last drawn state, for tests and the copy button

	// ---- which boxes are inputs ----
	function layout() {
		var mode = radio('mode'), region = radio('region');
		var usesA = region !== 'left', usesB = region !== 'right';
		$('a-wrap').hidden = !usesA; $('b-wrap').hidden = !usesB;
		var ro = { a: mode === 'inverse', b: mode === 'inverse', prob: mode === 'area' };
		['a', 'b', 'prob'].forEach(function (id) {
			var el = $(id);
			el.readOnly = ro[id]; el.classList.toggle('calc-box', ro[id]);
			if (ro[id]) { el.setAttribute('aria-readonly', 'true'); } else { el.removeAttribute('aria-readonly'); }
		});
		$('a').previousElementSibling.innerHTML = region === 'between' ? ((cfg.boundLabels && cfg.boundLabels.aBetween) || 'Lower value, <i>a</i>') : 'Value, <i>a</i>';
		$('b').previousElementSibling.innerHTML = region === 'between' ? ((cfg.boundLabels && cfg.boundLabels.bBetween) || 'Upper value, <i>b</i>') : 'Value, <i>b</i>';
		['a', 'b', 'prob'].forEach(function (id) {
			var lab = $(id).previousElementSibling, old = lab.querySelector('.sr-only');
			if (old) { old.remove(); }
			if (ro[id]) { lab.insertAdjacentHTML('beforeend', '<span class="sr-only"> (calculated, read only)</span>'); }
		});
	}

	// ---- reading the boxes ----
	// Returns the numbers, or null when something is not usable.  show = report problems next to the boxes.
	function read(show) {
		var mode = radio('mode'), region = radio('region'), bad = {}, v = {};
		function num(id, rule) {
			var t = $(id).value, x = parse(t), nm = fieldName(id, region);
			if (x === null) { bad[id] = 'Enter ' + nm + '.'; return; }
			if (!isFinite(x)) { bad[id] = (nm.charAt(0).toUpperCase() + nm.slice(1)) + ' must be a number.'; return; }
			if (rule && !rule[0](x)) { bad[id] = (nm.charAt(0).toUpperCase() + nm.slice(1)) + ' must be ' + rule[1] + '.'; return; }
			v[id] = x;
		}
		PARAMS.forEach(function (f) { num(f.id, f.rule); });
		if (mode === 'area') {
			if (region !== 'right') { num('b'); }
			if (region !== 'left') { num('a'); }
			if (region === 'between' && v.a !== undefined && v.b !== undefined && !(v.a < v.b)) { bad.a = (cfg.boundNames && cfg.boundNames.compareError) || 'The lower value must be less than the upper value.'; }
		} else {
			num('prob', [function (x) { return x > 0 && x < 1; }, 'between 0 and 1 (not 0 or 1)']);
		}
		var any = Object.keys(bad).length > 0;
		if (show) { clearErrs(); for (var k in bad) { setErr(k, bad[k]); } }
		if (any) { return null; }
		v.mode = mode; v.region = region; v.m = cfg.model(v);
		return v;
	}

	// ---- the main update: numbers -> other boxes -> graph ----
	function refresh(show) {
		var v = read(show);
		if (!v) { return false; }
		if (show) { clearErrs(); }
		var mode = v.mode, region = v.region;

		// a change to the curve moves the starting points with it, unless the person has set them
		var sig = PARAMS.map(function (f) { return v[f.id]; }).join('|');
		applied.sig = sig;

		var o = Object.assign({}, v, { region: region });
		if (mode === 'area') {
			v.prob = area(o);
			$('prob').value = fmt(v.prob);
		} else {
			o.p = v.prob;
			var inv = inverse(o);
			if (inv.a !== undefined) { v.a = inv.a; $('a').value = fmt(inv.a); }
			if (inv.b !== undefined) { v.b = inv.b; $('b').value = fmt(inv.b); }
		}
		showInfo(v);
		draw(v);
		persist();
		return true;
	}
	function showInfo(v) { INFO.forEach(function (f) { $(f.id).value = f.value(v); }); }

	function draw(v) {
		var region = v.region, mode = v.mode, m = v.m, xmin = m.xmin, xmax = m.xmax, step = m.step, ticks = m.ticks;
		var shade = region === 'left' ? [[xmin, v.b]] : (region === 'right' ? [[v.a, xmax]] : [[v.a, v.b]]);
		var A = fmt(v.prob), words;
		var aT = minus(fmt(v.a)), bT = minus(fmt(v.b));
		var aS = minus(String(round(v.a, 4))), bS = minus(String(round(v.b, 4)));      // shorter, for the labels on the graph
		if (region === 'left') { words = 'the area to the left of ' + bT; }
		else if (region === 'right') { words = 'the area to the right of ' + aT; }
		else { words = 'the area between ' + aT + ' and ' + bT; }
		var caption = 'Shaded: ' + words + ' = ' + A + '.';
		var rv = cfg.randomVar || 'X';
		var echo = region === 'left' ? 'P(<i>' + rv + '</i> &lt; ' + bT + ')' : (region === 'right' ? 'P(<i>' + rv + '</i> &gt; ' + aT + ')' : 'P(' + aT + ' &lt; <i>' + rv + '</i> &lt; ' + bT + ')');
		$('echo').innerHTML = echo + ' = ' + A;

		var between = region === 'between';
		var handles = [];
		if (region !== 'right') {
			handles.push({ id: 'b', x: v.b, label: bS, valuetext: bT + (v.b < xmin || v.b > xmax ? ' (off the scale)' : ''), name: between ? ((cfg.boundNames && cfg.boundNames.bHandle) || 'Upper value b') : 'Value b', step: step, anchor: between ? 'start' : 'middle', draggable: true });
		}
		if (region !== 'left') {
			// in "find x" mode for a middle area, a follows from b (equal tails), so only b is moved
			var dragA = !(mode === 'inverse' && between);
			handles.push({ id: 'a', x: v.a, label: aS, valuetext: aT + (v.a < xmin || v.a > xmax ? ' (off the scale)' : ''), name: between ? ((cfg.boundNames && cfg.boundNames.aHandle) || 'Lower value a') : 'Value a', step: step, anchor: between ? 'end' : 'middle', draggable: dragA });
		}
		graph.render({
			pdf: m.pdf, ymax: m.ymax,
			xmin: xmin, xmax: xmax, ticks: ticks, shade: shade, handles: handles,
			title: cfg.title(v, fmt),
			description: caption + ' Drag the points, or use the arrow keys, to change the values.'
		});
		seen = { v: v, step: step };
	}

	// ---- moving a point (drag or keyboard) ----
	function onMove(id, x) {
		var mode = radio('mode'), region = radio('region');
		var v = read(false); if (!v) { return; }
		touched = true;
		var m = v.m, step = m.step, dec = Math.max(0, -Math.round(Math.log(step) / Math.LN10));
		x = Number(x.toFixed(dec));
		var a = parse($('a').value), b = parse($('b').value);
		if (region === 'between' && mode === 'area') {          // the two points cannot cross
			if (id === 'a') { x = Math.min(x, (isFinite(b) ? b : x) - step); } else { x = Math.max(x, (isFinite(a) ? a : x) + step); }
		}
		if (mode === 'inverse' && region === 'between') {         // a follows b, with equal areas in the two tails
			x = Math.max(x, m.median + step);
			$('b').value = fmt(x); $('a').value = fmt(round(m.inv(sfOf(m, x)), dec + 2));
		} else {
			$(id).value = fmt(x);
		}
		if (mode === 'inverse') {                                 // the area follows the point
			var cur = Object.assign({}, v, { a: parse($('a').value), b: parse($('b').value), region: region });
			var p = area(cur);
			$('prob').value = fmt(round(p, 9));
		}
		refreshKeepInputs();
	}
	// After a drag in "find x" mode the boxes already hold the right values; just redraw from them.
	function refreshKeepInputs() {
		var v = read(true); if (!v) { return; }
		var mode = v.mode, region = v.region;
		var a = parse($('a').value), b = parse($('b').value), p;
		if (mode === 'inverse') { v.a = a; v.b = b; p = parse($('prob').value); v.prob = p; }
		else { v.a = a; v.b = b; v.prob = area(Object.assign({}, v, { a: a, b: b })); $('prob').value = fmt(v.prob); }
		applied.sig = PARAMS.map(function (f) { return v[f.id]; }).join('|');
		showInfo(v); draw(v); persist();
	}

	// ---- remembering ----
	function persist() {
		TEXT.forEach(function (id) { save(id, $(id).value); });
		save('mode', radio('mode')); save('region', radio('region')); save('touched', touched ? '1' : '0');
	}
	function clearCalculated() {
		INFO.forEach(function (f) { $(f.id).value = ''; });
		if (radio('mode') === 'area') { $('prob').value = ''; }
		else { $('a').value = ''; $('b').value = ''; }
		$('echo').innerHTML = '';
		graph.clear();
		seen = null;
	}
	function clearEmpty() {
		clearErrs();
		clearCalculated();
	}
	function restore() {
		TEXT.forEach(function (id) { var s = load(id); $(id).value = s !== null ? s : (DEFAULTS[id] || ''); });
		setRadio('mode', load('mode') || 'area'); setRadio('region', load('region') || 'between');
		touched = load('touched') === '1';
		layout();
		applied.sig = null;
		if (!refresh(false)) { clearEmpty(); }
	}
	// ---- copy ----
	function copyCommand() {
		var v = read(true), status = $('copystatus');
		if (!v) { status.textContent = 'Fix the entries marked above first.'; return; }
		var text = cfg.command(Object.assign({}, v, { a: parse($('a').value), b: parse($('b').value), p: v.prob }));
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
	var graph = DistGraph.create($('graph'), { onMove: onMove });

	TEXT.forEach(function (id) {
		var el = $(id);
		el.addEventListener('input', function () {
			if (el.readOnly) { return; }
			if (id === 'a' || id === 'b') { touched = true; }
			// update quietly while typing; problems are shown when the box is left or Enter is pressed
			if (refresh(false)) { clearErrs(); }
			else { clearCalculated(); persist(); }
		});
		el.addEventListener('change', function () { refresh(true); });
		el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); refresh(true); } });
	});
	form.addEventListener('submit', function (e) { e.preventDefault(); refresh(true); });
	form.addEventListener('change', function (e) {
		if (e.target.name === P + 'mode' || e.target.name === P + 'region') {
			layout();
			if (!refresh(false)) { clearEmpty(); }
			persist();
		}
	});
	if (cfg.command) { $('copy').addEventListener('click', copyCommand); }
	document.addEventListener('statscalc:toolshown', function (e) { if (e.detail && e.detail.id === ID) { restore(); } });
	restore();
	return { refresh: refresh, state: function () { return seen; } };
}

	return { create: create, locationScale: locationScale, niceAxis: niceAxis };
})();
