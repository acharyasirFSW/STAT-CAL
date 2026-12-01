//////////////////////////////////////////////////////////////////////////////
// Helpers for reading the data lists (L1, L2, L3) kept by the List Editor.
// Shared by the confidence-interval and test tools and by the HTML pages
// (Calc, 1-Var Stats, Linear Regression).
//////////////////////////////////////////////////////////////////////////////

// Returns the cells (<input> elements) of list L1, L2 or L3, top to bottom, or
// undefined if the name is not one of those.  The List Editor creates them.
function getListByName(listname) {
    listname = listname.trim().toLowerCase();
    var index = ['l1', 'l2', 'l3'].indexOf(listname);
    if (index < 0) {
        return undefined;
    }
    return Array.prototype.slice.call(
        document.querySelectorAll('#le-body .le-cell[data-list="' + index + '"]'));
}

// The numbers in a list's non-blank cells (throws if a cell cannot be evaluated).
function getRawData(list_data) {
    if(list_data == undefined) {
        return undefined;
    } else {
        var raw_data = [];
        for (var i = 0; i < list_data.length; i++) {
            var data = list_data[i].value;
            if (data.trim() !== '') {          // a cell holding only spaces counts as blank
                var val = math.evaluate(data);
                raw_data.push(val);
            }
        }
        return raw_data;
    }
}

// Stricter version used by the HTML pages: returns an array of numbers, or
// throws an Error whose message can be shown directly to the student.
function readListValues(listName) {
    var list = getListByName(listName);
    if (list === undefined) {
        throw new Error('Unknown list "' + listName + '".');
    }
    var values = [];
    for (var i = 0; i < list.length; i++) {
        var text = list[i].value.trim();
        if (text === '') { continue; }
        var v;
        try { v = math.evaluate(text); } catch (err) { v = NaN; }
        if (typeof v !== 'number' || !isFinite(v)) {
            throw new Error('List ' + listName + ' has an entry that is not a number: "' + text + '".');
        }
        values.push(v);
    }
    return values;
}
