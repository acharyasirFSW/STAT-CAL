//////////////////////////////////////////////////////////////////////////////
// Linear Regression page: least-squares line y = ax + b for two lists, with
// the correlation coefficient and a t-test of rho != 0.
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

    function showError(message) {
        results.hidden = true;
        heading.hidden = true;
        equation.hidden = true;
        errorBox.textContent = 'Error: ' + message;
        errorBox.hidden = false;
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
        return stats.max(list) - stats.min(list);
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
        var df = n - 2;

        var t, p;
        if (rsqr >= 1) {                      // a perfect fit: t is infinite
            t = Infinity;
            p = 0;
        } else {
            t = r * sqrt(df / (1 - rsqr));
            p = 2 * (1 - jStat.studentt.cdf(abs(t), df));
        }

        errorBox.hidden = true;
        tbody.innerHTML = '';
        caption.textContent = 'Linear regression: x = ' + xName + ', y = ' + yName;

        var sign = b < 0 ? '-' : '+';
        equation.textContent = 'y = ' + fmt(a) + 'x ' + sign + ' ' + fmt(Math.abs(b));
        equation.hidden = false;

        addRow('Slope, <i>a</i>', fmt(a));
        addRow('Intercept, <i>b</i>', fmt(b));
        addRow('Correlation coefficient, <i>r</i>', fmt(r));
        addRow('Coefficient of determination, <i>r<sup>2</sup></i>', fmt(rsqr));
        addRow('Number of pairs, <i>n</i>', String(n));
        addRow('Test statistic, <i>t</i> (for &rho; &ne; 0)', t === Infinity ? 'undefined (perfect fit)' : fmt(t));
        addRow('<i>p</i>-value (two-tailed)', fmt(p));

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

    // Used by the Calc screen for typed  lin_reg(L1,L2)  expressions.
    window.linRegRun = function (xName, yName) {
        xSelect.value = xName;
        ySelect.value = yName;
        run();
    };
})();
