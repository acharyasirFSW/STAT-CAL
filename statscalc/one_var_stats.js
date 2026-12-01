//////////////////////////////////////////////////////////////////////////////
// 1-Var Stats page: summary statistics for a list, with an optional
// frequency list.  Reads its data from the List Editor (L1, L2, L3).
//////////////////////////////////////////////////////////////////////////////

(function () {
    'use strict';

    var form     = document.getElementById('ovs-form');
    var xSelect  = document.getElementById('ovs-x');
    var fSelect  = document.getElementById('ovs-f');
    var errorBox = document.getElementById('ovs-error');
    var results  = document.getElementById('ovs-results');
    var caption  = document.getElementById('ovs-caption');
    var tbody    = document.getElementById('ovs-body');
    var heading  = document.getElementById('ovs-results-heading');

    function showError(message) {
        results.hidden = true;
        heading.hidden = true;
        errorBox.textContent = 'Error: ' + message;
        errorBox.hidden = false;
    }

    function fmt(v) {
        return isFinite(v) ? String(round(v, PRECISION)) : 'undefined';
    }

    function addRow(labelHtml, value) {
        var tr = document.createElement('tr');
        var th = document.createElement('th');
        th.scope = 'row';
        th.innerHTML = labelHtml;
        var td = document.createElement('td');
        td.textContent = fmt(value);
        tr.appendChild(th);
        tr.appendChild(td);
        tbody.appendChild(tr);
    }

    function compute(xName, fName) {
        var x = readListValues(xName);
        if (x.length === 0) {
            throw new Error('List ' + xName + ' is empty. Enter your data in the List Editor first.');
        }

        var n, mean, s, sigma, sum, sumofsqr, min, q1, median, q3, max;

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
            }
            n = stats.wn(x, f);
            if (n === 0) {
                throw new Error('The frequencies in ' + fName + ' add up to zero.');
            }
            mean = stats.wmean(x, f);
            s = stats.wstdev(x, f);
            sigma = stats.wstdevp(x, f);
            sum = stats.wsum(x, f);
            sumofsqr = stats.wsumofsqr(x, f);
            min = stats.wmin(x, f);
            q1 = stats.wq1(x, f);
            median = stats.wmedian(x, f);
            q3 = stats.wq3(x, f);
            max = stats.wmax(x, f);
        } else {
            n = x.length;
            mean = stats.mean(x);
            s = stats.stdev(x);
            sigma = stats.stdevp(x);
            sum = stats.sum(x);
            sumofsqr = stats.sumofsqr(x);
            min = stats.min(x);
            q1 = stats.q1(x);
            median = stats.median(x);
            q3 = stats.q3(x);
            max = stats.max(x);
        }

        errorBox.hidden = true;
        tbody.innerHTML = '';
        caption.textContent = fName
            ? '1-Var Stats for ' + xName + ' with frequencies ' + fName
            : '1-Var Stats for ' + xName;

        addRow('Sample size, <i>n</i>', n);
        addRow('Mean, <i>x&#772;</i>', mean);
        addRow('Sample standard deviation, <i>s</i>', s);
        addRow('Population standard deviation, <i>&sigma;</i>', sigma);
        addRow('Sum, &Sigma;<i>x</i>', sum);
        addRow('Sum of squares, &Sigma;<i>x<sup>2</sup></i>', sumofsqr);
        addRow('Minimum', min);
        addRow('First quartile, <i>Q<sub>1</sub></i>', q1);
        addRow('Median', median);
        addRow('Third quartile, <i>Q<sub>3</sub></i>', q3);
        addRow('Maximum', max);

        heading.hidden = false;
        results.hidden = false;
    }

    function run() {
        try {
            compute(xSelect.value, fSelect.value);
            heading.focus();     // so screen readers announce the results
        } catch (err) {
            showError(err.message);
        }
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        run();
    });

    // Used by the Calc screen for typed  1-var_stats(L1,L2)  expressions.
    window.oneVarStatsRun = function (xName, fName) {
        xSelect.value = xName;
        fSelect.value = fName || '';
        run();
    };
})();
