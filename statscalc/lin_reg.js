//////////////////////////////////////////////////////////////////////////////
// Linear Regression page: least-squares line y = ax + b for two lists, with
// scatter plot, regression equation, correlation coefficient, and r^2.
// Reads its data from the List Editor (L1, L2, L3).
//////////////////////////////////////////////////////////////////////////////

(function () {
    'use strict';

    var form     = document.getElementById('lr-form');
    var xSelect  = document.getElementById('lr-x');
    var ySelect  = document.getElementById('lr-y');
    var errorBox = document.getElementById('lr-error');
    var results  = document.getElementById('lr-results');
    var caption  = document.getElementById('lr-caption');
    var tbody    = document.getElementById('lr-body');
    var heading  = document.getElementById('lr-results-heading');
    var equation = document.getElementById('lr-equation');
    var figure   = document.getElementById('lr-figure');
    var graphBox = document.getElementById('lr-graph');
    var summary  = document.getElementById('lr-summary');

    function showError(message) {
        results.hidden = true;
        heading.hidden = true;
        if (equation) { equation.hidden = true; }
        if (figure) { figure.hidden = true; }
        errorBox.textContent = 'Error: ' + message;
        errorBox.hidden = false;
    }

    function clearOutput() {
        errorBox.hidden = true;
        results.hidden = true;
        heading.hidden = true;
        if (equation) { equation.hidden = true; }
        if (figure) { figure.hidden = true; }
    }

    function fmt(v) {
        return isFinite(v) ? String(round(v, PRECISION)) : 'undefined';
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

    function spread(list) {
        var lo = list[0], hi = list[0];
        for (var i = 1; i < list.length; i++) {
            if (list[i] < lo) { lo = list[i]; }
            if (list[i] > hi) { hi = list[i]; }
        }
        return hi - lo;
    }

    function compute(xName, yName) {
        if (xName === yName) {
            throw new Error('Choose two different lists for x and y.');
        }
        var x = readListValues(xName);
        var y = readListValues(yName);

        if (x.length === 0 || y.length === 0) {
            throw new Error('List ' + (x.length === 0 ? xName : yName)
                + ' is empty. Enter your data in the List Editor first.');
        }
        if (x.length !== y.length) {
            throw new Error('List ' + xName + ' has ' + x.length + ' values but list '
                + yName + ' has ' + y.length + '. They must be the same length.');
        }
        var n = x.length;
        if (n < 3) {
            throw new Error('Linear regression needs at least 3 pairs of values.');
        }
        if (spread(x) === 0) {
            throw new Error('All of the values in ' + xName + ' are the same, so a line cannot be fit.');
        }
        if (spread(y) === 0) {
            throw new Error('All of the values in ' + yName + ' are the same, so the correlation is undefined.');
        }

        var r = stats.correlation(x, y);
        var rsqr = sqr(r);
        var reg = stats.linreg(x, y);
        var a = reg[0];
        var b = reg[1];

        errorBox.hidden = true;
        tbody.innerHTML = '';
        caption.textContent = 'Linear regression: x = ' + xName + ', y = ' + yName;

        var sign = b < 0 ? '-' : '+';
        var eqText = 'y = ' + fmt(a) + 'x ' + sign + ' ' + fmt(Math.abs(b));
        if (equation) {
            equation.hidden = true;
        }

        if (window.LinRegGraph && graphBox && figure) {
            LinRegGraph.draw(graphBox, {
                x: x,
                y: y,
                a: a,
                b: b,
                r: r,
                rsqr: rsqr,
                n: n,
                xName: xName,
                yName: yName,
                eqText: eqText,
                rText: fmt(r),
                r2Text: fmt(rsqr)
            });
            if (summary) {
                summary.innerHTML = '<i>r</i> = ' + fmt(r) + ', &nbsp;<i>r</i><sup>2</sup> = ' + fmt(rsqr) + ', &nbsp;<i>n</i> = ' + n;
            }
            figure.hidden = false;
        } else if (equation) {
            equation.textContent = eqText;
            equation.hidden = false;
        }

        addRow('Slope, <i>a</i>', fmt(a));
        addRow('Intercept, <i>b</i>', fmt(b));
        addRow('Correlation coefficient, <i>r</i>', fmt(r));
        addRow('Coefficient of determination, <i>r<sup>2</sup></i>', fmt(rsqr));
        addRow('Number of pairs, <i>n</i>', String(n));

        heading.hidden = false;
        results.hidden = false;
    }

    function run() {
        try {
            compute(xSelect.value, ySelect.value);
            heading.focus();     // so screen readers announce the results
        } catch (err) {
            showError(err.message);
        }
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        run();
    });

    [xSelect, ySelect].forEach(function (sel) {
        sel.addEventListener('change', function () {
            try {
                compute(xSelect.value, ySelect.value);
            } catch (err) {
                clearOutput();
            }
        });
    });

    document.addEventListener('statscalc:toolshown', function (e) {
        if (e.detail && e.detail.id === 'lin-reg') {
            try {
                compute(xSelect.value, ySelect.value);
            } catch (err) {
                clearOutput();
            }
        }
    });

    // Used by the Calc screen for typed  lin_reg(L1,L2)  expressions.
    window.linRegRun = function (xName, yName) {
        xSelect.value = xName;
        ySelect.value = yName;
        run();
    };
})();
