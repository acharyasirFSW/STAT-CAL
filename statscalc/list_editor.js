//////////////////////////////////////////////////////////////////////////////
// List Editor: three lists (L1, L2, L3) in a scrolling HTML table.
//
//   - Rows are added on demand, up to MAXLISTSIZE (999, like the TI-84).
//   - Enter moves down a row (Shift+Enter up), Tab moves across, and the
//     Up / Down arrow keys move between rows.
//   - Pasting several values from a spreadsheet fills the cells below and to
//     the right of the one that was pasted into.
//   - Entries that are not numbers are flagged as they are entered.
//   - Click a column heading to sort that list.  With "Sort lists together"
//     ticked, the other lists move with it so every row stays together.
//   - Undo reverses the last sort, clear, formula or paste (up to 25 steps).
//   - Formulas such as  L3 = L1 * 2 + L2  are applied to every row.
//   - The lists are remembered (for this browser tab only) in sessionStorage.
//
// Other tools read the lists through getListByName() / getRawData() /
// readListValues() in list_utils.js, which look the cells up by their
// data-list attribute.
//////////////////////////////////////////////////////////////////////////////

(function () {
    'use strict';

    var NAMES = ['L1', 'L2', 'L3'];
    var INITIAL_ROWS = 25;
    var GROW_BY = 20;
    var MAX_ROWS = MAXLISTSIZE;
    var STORAGE_KEY = 'statscalc.lists.v1';

    var body       = document.getElementById('le-body');
    var statusEl   = document.getElementById('le-status');
    var errorEl    = document.getElementById('le-error');
    var formulaEl  = document.getElementById('le-formula');
    var formulaForm = document.getElementById('le-formula-form');
    var table      = document.getElementById('le-table');
    var undoBtn    = document.getElementById('le-undo');
    var togetherBox = document.getElementById('le-together');

    var UNDO_LIMIT = 25;
    var TOGETHER_KEY = 'statscalc.lists.sortTogether';
    var undoStack = [];     // newest last: { label, snap } where snap = the state BEFORE the change

    var cols = [[], [], []];                   // cols[list][row] = the <input>
    var sortState = ['none', 'none', 'none'];  // 'none' | 'ascending' | 'descending'

    // -------------------------------------------------------------- messages

    function announce(message) {
        errorEl.hidden = true;
        statusEl.textContent = message;
    }

    function showError(message) {
        statusEl.textContent = '';
        errorEl.textContent = 'Error: ' + message;
        errorEl.hidden = false;
    }

    function clearMessages() {
        statusEl.textContent = '';
        errorEl.hidden = true;
    }

    // ------------------------------------------------------------------ rows

    function rowCount() { return cols[0].length; }

    function addRows(howMany) {
        howMany = Math.min(howMany, MAX_ROWS - rowCount());
        if (howMany <= 0) { return 0; }
        var fragment = document.createDocumentFragment();
        var first = rowCount();

        for (var i = 0; i < howMany; i++) {
            var r = first + i;
            var tr = document.createElement('tr');
            var th = document.createElement('th');
            th.scope = 'row';
            th.className = 'le-rownum';
            th.textContent = r + 1;
            tr.appendChild(th);

            for (var c = 0; c < 3; c++) {
                var td = document.createElement('td');
                var input = document.createElement('input');
                input.type = 'text';
                input.className = 'le-cell';
                input.setAttribute('data-list', c);
                input.setAttribute('data-row', r);
                input.setAttribute('aria-label', NAMES[c] + ' row ' + (r + 1));
                input.setAttribute('autocomplete', 'off');
                input.setAttribute('autocapitalize', 'off');
                input.setAttribute('autocorrect', 'off');
                input.setAttribute('spellcheck', 'false');
                input.setAttribute('enterkeyhint', 'next');
                td.appendChild(input);
                tr.appendChild(td);
                cols[c].push(input);
            }
            fragment.appendChild(tr);
        }
        body.appendChild(fragment);
        return howMany;
    }

    function ensureRows(count) {
        if (rowCount() < count) { addRows(count - rowCount()); }
    }

    // Keep a few spare rows below wherever the person is working.
    function ensureBuffer(row) {
        if (row >= rowCount() - 3) { addRows(GROW_BY); }
    }

    function focusCell(list, row) {
        var cell = cols[list][row];
        if (cell) { cell.focus(); cell.select(); }
    }

    // -------------------------------------------------------- reading values

    // The number in a cell, or null if the text is not a finite number.
    // (Entries such as 1/2 or 3+4 are allowed, like everywhere else.)
    function parseCell(text) {
        try {
            var v = math.evaluate(text);
            return (typeof v === 'number' && isFinite(v)) ? v : null;
        } catch (err) {
            return null;
        }
    }

    function setInvalid(cell, invalid) {
        cell.classList.toggle('le-invalid', invalid);
        if (invalid) { cell.setAttribute('aria-invalid', 'true'); }
        else { cell.removeAttribute('aria-invalid'); }
    }

    // Flag a cell that holds something that is not a number.  Returns true if OK.
    function validateCell(cell) {
        var text = cell.value.trim();
        var ok = (text === '') || parseCell(text) !== null;
        setInvalid(cell, !ok);
        return ok;
    }

    // ------------------------------------------------- counts and saving

    function updateCounts() {
        for (var c = 0; c < 3; c++) {
            var n = 0, bad = 0;
            for (var r = 0; r < cols[c].length; r++) {
                var cell = cols[c][r];
                if (cell.value.trim() === '') { continue; }
                if (cell.classList.contains('le-invalid')) { bad++; } else { n++; }
            }
            document.getElementById('le-count-' + c).textContent =
                'n = ' + n + (bad ? ' (' + bad + ' invalid)' : '');
        }
    }

    function saveNow() {
        try {
            var data = cols.map(function (list) {
                var values = list.map(function (cell) { return cell.value; });
                while (values.length && values[values.length - 1].trim() === '') { values.pop(); }
                return values;
            });
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (err) { /* storage unavailable: the lists just are not remembered */ }
    }

    function loadSaved() {
        try {
            var data = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
            if (!Array.isArray(data) || data.length !== 3) { return; }
            var longest = 0;
            data.forEach(function (list) {
                if (!Array.isArray(list)) { throw new Error('bad data'); }
                longest = Math.max(longest, Math.min(list.length, MAX_ROWS));
            });
            ensureRows(Math.max(INITIAL_ROWS, longest + 10));
            data.forEach(function (list, c) {
                list.slice(0, MAX_ROWS).forEach(function (text, r) {
                    cols[c][r].value = String(text);
                    validateCell(cols[c][r]);
                });
            });
        } catch (err) { /* ignore damaged or missing saved data */ }
    }

    var updateTimer = null;
    function scheduleUpdate() {
        clearTimeout(updateTimer);
        updateTimer = setTimeout(function () { updateCounts(); saveNow(); }, 150);
    }

    function updateNow() {
        clearTimeout(updateTimer);
        updateCounts();
        saveNow();
    }

    function setSortState(list, state) {
        sortState[list] = state;
        table.querySelector('th[data-col="' + list + '"]').setAttribute('aria-sort', state);
    }

    // ------------------------------------------------------------------ undo

    function takeSnapshot() {
        return {
            data: cols.map(function (list) { return list.map(function (cell) { return cell.value; }); }),
            sort: sortState.slice()
        };
    }

    function sameData(a, b) {
        for (var c = 0; c < 3; c++) {
            var n = Math.max(a.data[c].length, b.data[c].length);
            for (var r = 0; r < n; r++) {
                if ((a.data[c][r] || '') !== (b.data[c][r] || '')) { return false; }
            }
        }
        return true;
    }

    // Call with the snapshot taken BEFORE a change.  Records an undo step only
    // if the change really altered the lists (so no-ops do not clutter the stack).
    function commitChange(label, before) {
        if (sameData(before, takeSnapshot())) { return; }
        undoStack.push({ label: label, snap: before });
        if (undoStack.length > UNDO_LIMIT) { undoStack.shift(); }
        refreshUndoButton();
    }

    function refreshUndoButton() {
        // aria-disabled (not "disabled") so the button keeps keyboard focus when it empties
        undoBtn.setAttribute('aria-disabled', undoStack.length === 0 ? 'true' : 'false');
        undoBtn.title = undoStack.length ? 'Undo ' + undoStack[undoStack.length - 1].label : 'Nothing to undo';
    }

    function undo() {
        var entry = undoStack.pop();
        if (!entry) { announce('Nothing to undo.'); return; }
        var longest = 0;
        entry.snap.data.forEach(function (list) { longest = Math.max(longest, list.length); });
        ensureRows(longest);
        for (var c = 0; c < 3; c++) {
            for (var r = 0; r < cols[c].length; r++) {
                var cell = cols[c][r];
                cell.value = (r < entry.snap.data[c].length) ? entry.snap.data[c][r] : '';
                validateCell(cell);
            }
            setSortState(c, entry.snap.sort[c]);
        }
        clearMessages();
        announce('Undid ' + entry.label + '.');
        refreshUndoButton();
        updateNow();
    }

    undoBtn.addEventListener('click', function () { undo(); });

    // Ctrl/Cmd+Z undoes a list change when the focus is on a button (for example
    // right after pressing Clear).  Inside a cell the browser's own undo of typing is left alone.
    document.getElementById('list-editor').addEventListener('keydown', function (e) {
        if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') { return; }
        if (e.target.tagName === 'INPUT') { return; }
        e.preventDefault();
        undo();
    });

    // ---------------------------------------------------------- cell events

    body.addEventListener('input', function (e) {
        var cell = e.target;
        if (!cell.classList.contains('le-cell')) { return; }
        var list = Number(cell.getAttribute('data-list'));
        var row = Number(cell.getAttribute('data-row'));

        // Stop flagging as soon as the entry becomes valid again.
        if (cell.classList.contains('le-invalid') && validateCell(cell)) { clearMessages(); }
        setSortState(list, 'none');
        ensureBuffer(row);
        scheduleUpdate();
    });

    body.addEventListener('change', function (e) {
        var cell = e.target;
        if (!cell.classList.contains('le-cell')) { return; }
        if (!validateCell(cell)) {
            var list = Number(cell.getAttribute('data-list'));
            var row = Number(cell.getAttribute('data-row'));
            showError(NAMES[list] + ' row ' + (row + 1) + ': \u201c' + cell.value.trim() + '\u201d is not a number.');
        }
        scheduleUpdate();
    });

    body.addEventListener('focusin', function (e) {
        if (e.target.classList.contains('le-cell')) {
            ensureBuffer(Number(e.target.getAttribute('data-row')));
        }
    });

    body.addEventListener('keydown', function (e) {
        var cell = e.target;
        if (!cell.classList.contains('le-cell')) { return; }
        if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) { return; }

        var list = Number(cell.getAttribute('data-list'));
        var row = Number(cell.getAttribute('data-row'));
        var target = null;

        if (e.key === 'Enter') { target = e.shiftKey ? row - 1 : row + 1; }
        else if (e.key === 'ArrowDown' && !e.shiftKey) { target = row + 1; }
        else if (e.key === 'ArrowUp' && !e.shiftKey) { target = row - 1; }
        else { return; }

        e.preventDefault();
        if (target < 0) { return; }
        ensureRows(target + 1 + GROW_BY);
        if (target < rowCount()) { focusCell(list, target); }
    });

    // Pasting several values (e.g. a column or block copied from a spreadsheet)
    body.addEventListener('paste', function (e) {
        var cell = e.target;
        if (!cell.classList.contains('le-cell')) { return; }

        var text = (e.clipboardData || window.clipboardData).getData('text');
        text = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
        if (text.indexOf('\n') < 0 && text.indexOf('\t') < 0) {
            return;                           // a single value: let the browser paste it normally
        }
        e.preventDefault();
        var before = takeSnapshot();

        var startList = Number(cell.getAttribute('data-list'));
        var startRow = Number(cell.getAttribute('data-row'));
        var lines = text.split('\n');
        var rowsUsed = 0, colsUsed = 0, droppedColumns = false, truncated = false, notNumbers = 0;

        for (var i = 0; i < lines.length; i++) {
            var row = startRow + i;
            if (row >= MAX_ROWS) { truncated = true; break; }
            ensureRows(row + 1);
            var fields = lines[i].split('\t');
            for (var j = 0; j < fields.length; j++) {
                var c = startList + j;
                if (c > 2) { droppedColumns = true; break; }
                var target = cols[c][row];
                target.value = fields[j].trim();
                if (!validateCell(target)) { notNumbers++; }
                colsUsed = Math.max(colsUsed, j + 1);
            }
            rowsUsed++;
        }
        for (var k = 0; k < colsUsed; k++) { setSortState(startList + k, 'none'); }
        ensureBuffer(startRow + rowsUsed);

        var message = 'Pasted ' + rowsUsed + (rowsUsed === 1 ? ' row' : ' rows') + ' into '
            + NAMES[startList] + (colsUsed > 1 ? '\u2013' + NAMES[startList + colsUsed - 1] : '')
            + ' starting at row ' + (startRow + 1) + '.';
        if (droppedColumns) { message += ' Columns beyond L3 were ignored.'; }
        if (truncated) { message += ' Only ' + MAX_ROWS + ' rows fit; the rest were ignored.'; }
        if (notNumbers) { message += ' ' + notNumbers + (notNumbers === 1 ? ' entry is' : ' entries are') + ' not a number (marked).'; }
        if (notNumbers) { showError(message); } else { announce(message); }
        commitChange('the paste', before);
        updateNow();
    });

    // ----------------------------------------------------------- sort / clear

    function rowHasData(r) {
        return cols[0][r].value.trim() !== '' || cols[1][r].value.trim() !== '' || cols[2][r].value.trim() !== '';
    }

    // Sort one list.  With "Sort lists together" ticked, the other two lists are
    // re-ordered the same way, so the values in each row stay together (like
    // SortA(L1,L2,L3) on a TI).  Rows with a blank in the sorted list but values
    // elsewhere are kept, below the sorted rows, in their original order.
    function sortList(list) {
        var together = togetherBox.checked;
        var before = takeSnapshot();
        var items = [];      // rows with a number in the sorted list
        var leftover = [];   // together only: rows blank in this list but with data elsewhere

        for (var r = 0; r < cols[list].length; r++) {
            var text = cols[list][r].value;
            if (text.trim() === '') {
                if (together && rowHasData(r)) { leftover.push(r); }
                continue;
            }
            var v = parseCell(text.trim());
            if (v === null) {
                showError('Cannot sort ' + NAMES[list] + ': row ' + (r + 1) + ' (\u201c' + text.trim() + '\u201d) is not a number.');
                return;
            }
            items.push({ row: r, value: v });
        }
        if (items.length === 0) {
            announce(NAMES[list] + ' is empty.');
            return;
        }
        var order = (sortState[list] === 'ascending') ? 'descending' : 'ascending';
        items.sort(function (a, b) {
            var d = (order === 'ascending') ? a.value - b.value : b.value - a.value;
            return d !== 0 ? d : a.row - b.row;          // equal values keep their original order
        });

        var sourceRows = items.map(function (x) { return x.row; }).concat(leftover);
        var lists = together ? [0, 1, 2] : [list];
        lists.forEach(function (c) {
            for (var i = 0; i < cols[c].length; i++) {
                cols[c][i].value = (i < sourceRows.length) ? before.data[c][sourceRows[i]] : '';
                validateCell(cols[c][i]);
            }
        });

        for (var k = 0; k < 3; k++) { if (k !== list && lists.indexOf(k) >= 0) { setSortState(k, 'none'); } }
        setSortState(list, order);
        announce(NAMES[list] + ' sorted ' + order + (together ? ', with the other lists kept in step.' : '.'));
        commitChange('sorting ' + NAMES[list] + (together ? ' (lists together)' : ''), before);
        updateNow();
    }

    function clearList(list) {
        var before = takeSnapshot();
        cols[list].forEach(function (cell) { cell.value = ''; setInvalid(cell, false); });
        setSortState(list, 'none');
        announce(NAMES[list] + ' cleared.');
        commitChange('clearing ' + NAMES[list], before);
        updateNow();
    }

    table.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sort]');
        if (btn) { sortList(Number(btn.getAttribute('data-sort'))); }
    });

    document.getElementById('le-clear-buttons').addEventListener('click', function (e) {
        var btn = e.target.closest('[data-clear]');
        if (btn) { clearList(Number(btn.getAttribute('data-clear'))); }
    });

    // ---------------------------------------------------------------- formula

    // Apply a formula such as  L3 = L1 * 2 + L2  to every row that has a value
    // in each list the formula uses.  The whole formula is worked out first, so
    // if anything is wrong, nothing is changed.
    function applyFormula() {
        var raw = formulaEl.value.trim();
        var m = /^l([123])\s*=\s*(.+)$/i.exec(raw);
        if (!m) {
            showError('The formula must begin with L1=, L2=, or L3=, for example L3 = L1 * 2 + L2.');
            return;
        }
        var target = Number(m[1]) - 1;
        var rhs = m[2].trim().toLowerCase();

        var used = [false, false, false];
        var re = /\bl([123])\b/g, found;
        while ((found = re.exec(rhs)) !== null) { used[Number(found[1]) - 1] = true; }
        if (!used[0] && !used[1] && !used[2]) {
            showError('The formula must use at least one list, for example L3 = L1 * 2.');
            return;
        }
        var usedNames = NAMES.filter(function (n, i) { return used[i]; }).join(', ');

        var results = [];
        for (var r = 0; r < rowCount(); r++) {
            var scope = { l1: 0, l2: 0, l3: 0 };
            var skipRow = false;
            for (var c = 0; c < 3; c++) {
                if (!used[c]) { continue; }
                var text = cols[c][r].value.trim();
                if (text === '') { skipRow = true; break; }
                var v = parseCell(text);
                if (v === null) {
                    showError(NAMES[c] + ' row ' + (r + 1) + ' (\u201c' + text + '\u201d) is not a number, so the formula was not applied.');
                    return;
                }
                scope['l' + (c + 1)] = v;
            }
            if (skipRow) { continue; }

            var value;
            try {
                value = math.evaluate(rhs, scope);
            } catch (err) {
                showError('Formula error: ' + err.message);
                return;
            }
            if (typeof value !== 'number' || !isFinite(value)) {
                showError('Row ' + (r + 1) + ': the formula does not give a number (division by zero?). Nothing was changed.');
                return;
            }
            results.push({ row: r, value: round(value, PRECISION) });
        }

        if (results.length === 0) {
            showError('There are no rows to calculate: no row has a value in every list the formula uses (' + usedNames + ').');
            return;
        }
        var before = takeSnapshot();
        results.forEach(function (x) {
            cols[target][x.row].value = String(x.value);
            setInvalid(cols[target][x.row], false);
        });
        setSortState(target, 'none');
        announce('Formula applied to ' + results.length + (results.length === 1 ? ' row' : ' rows') + ' of ' + NAMES[target] + '.');
        commitChange('the formula', before);
        updateNow();
    }

    formulaForm.addEventListener('submit', function (e) {
        e.preventDefault();
        applyFormula();
    });

    // ------------------------------------------------------------------ start

    addRows(INITIAL_ROWS);
    loadSaved();
    updateCounts();
    refreshUndoButton();
    try { togetherBox.checked = sessionStorage.getItem(TOGETHER_KEY) === '1'; } catch (err) { /* not remembered */ }
    togetherBox.addEventListener('change', function () {
        try { sessionStorage.setItem(TOGETHER_KEY, togetherBox.checked ? '1' : '0'); } catch (err) { /* ignore */ }
    });
    window.addEventListener('pagehide', saveNow);
})();
