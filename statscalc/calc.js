//////////////////////////////////////////////////////////////////////////////
// Calc screen: an expression box plus an on-screen keypad (plain HTML).
//
// The keypad buttons insert text at the cursor in the expression box, so the
// box can also be typed into directly.  Enter or "=" evaluates the expression.
// Typed 1-var_stats(...) / lin_reg(...) expressions from the old Calc screen
// still work: they open the new pages with the same lists filled in.
//////////////////////////////////////////////////////////////////////////////

(function () {
    'use strict';

    var form    = document.getElementById('calc-form');
    var input   = document.getElementById('calc-expression');
    var result  = document.getElementById('calc-result');
    var keypad  = document.getElementById('calc-keypad');
    var lastAnswer = 0;

    // ----------------------------------------------------------- the keypad

    function insertText(text) {
        var start = input.selectionStart;
        var end = input.selectionEnd;
        if (start === null || start === undefined) { start = end = input.value.length; }
        input.value = input.value.slice(0, start) + text + input.value.slice(end);
        var pos = start + text.length;
        input.setSelectionRange(pos, pos);
    }

    function backspace() {
        var start = input.selectionStart;
        var end = input.selectionEnd;
        if (start === null || start === undefined) { start = end = input.value.length; }
        if (start === end && start > 0) { start -= 1; }
        input.value = input.value.slice(0, start) + input.value.slice(end);
        input.setSelectionRange(start, start);
    }

    function clearAll() {
        input.value = '';
        showResult('', false);
    }

    keypad.addEventListener('click', function (e) {
        var key = e.target.closest('button');
        if (!key || !keypad.contains(key)) { return; }

        var action = key.getAttribute('data-action');
        var text = key.getAttribute('data-insert');

        if (action === 'backspace') { backspace(); }
        else if (action === 'clear') { clearAll(); }
        else if (text !== null) { insertText(text); }
        else { return; }   // the "=" key submits the form

        // After a mouse click, put the cursor back in the box so typing can
        // continue.  Not for touch screens (it would pop up the on-screen
        // keyboard) and not for keyboard users (they would lose their place
        // in the keypad); a keyboard-triggered click has e.detail === 0.
        if (e.detail > 0 && window.matchMedia('(pointer: fine)').matches) {
            input.focus();
        }
    });

    // ----------------------------------------------------------- evaluating

    function showResult(text, isError) {
        result.textContent = text;
        result.classList.toggle('is-error', !!isError);
    }

    function normalize(expr) {
        return expr
            .replace(/\u00d7/g, '*')          // ×
            .replace(/\u00f7/g, '/')          // ÷
            .replace(/[\u2212\u2013]/g, '-')  // − –
            .replace(/\bAns\b/g, 'ans');
    }

    // Old-style  1-var_stats(L1,L2)  /  lin_reg(L1,L2)  typed into the box.
    function handleStatsCommand(expr) {
        var m = /^(1-var_stats|lin_reg)\s*(?:\(([^)]*)\)?)?\s*$/i.exec(expr);
        if (!m) { return false; }

        var names = (m[2] || '').split(',').map(function (s) { return s.trim().toUpperCase(); });
        var valid = function (s) { return s === 'L1' || s === 'L2' || s === 'L3'; };
        var a = valid(names[0]) ? names[0] : undefined;
        var b = valid(names[1]) ? names[1] : undefined;

        if (m[1].toLowerCase() === 'lin_reg') {
            window.statsNav.goToTool('lin-reg');
            if (window.linRegRun) { window.linRegRun(a || 'L1', b || 'L2'); }
        } else {
            window.statsNav.goToTool('one-var-stats');
            if (window.oneVarStatsRun) { window.oneVarStatsRun(a || 'L1', b || ''); }
        }
        return true;
    }

    function calculate() {
        var expr = normalize(input.value.trim());
        if (expr === '') {
            showResult('Enter an expression first.', true);
            return;
        }
        if (handleStatsCommand(expr)) { return; }

        try {
            var value = math.evaluate(expr, { ans: lastAnswer });
            if (typeof value === 'number') {
                if (isNaN(value)) {
                    showResult('Error: the result is not a number.', true);
                } else if (!isFinite(value)) {
                    showResult('Error: the result is undefined (division by zero?).', true);
                } else {
                    var v = round(value, PRECISION);
                    lastAnswer = v;
                    showResult('= ' + v, false);
                }
            } else if (value && value.isComplex) {
                showResult('Error: the result is not a real number.', true);
            } else if (value === undefined) {
                showResult('Error: nothing to calculate.', true);
            } else {
                showResult('= ' + math.format(value, { precision: 14 }), false);
            }
        } catch (err) {
            showResult('Error: ' + err.message, true);
        }
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        calculate();
    });
})();
