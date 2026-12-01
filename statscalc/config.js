//////////////////////////////////////////////////////////////////////////////
// Shared constants and JSXGraph attribute presets
//////////////////////////////////////////////////////////////////////////////

	// Define global variables

	var shadeParam = {
		color: '#0000FF',
		fillOpacity: 0.4,
		withLabel: false,
		fixed: true,
		highlight: false,
		curveLeft: { visible: false },
		curveRight: { visible: false },
	};

	var textParam = {
		fontSize: 18,
		frozen: true,
		fixed: true,
		highlight: false,
		anchorY: 'top'
	};

	var inputParam = {
		fontSize: 18,
		cssStyle: 'width: 100px',
		frozen: true,
		fixed: true,
		anchorY: 'top'
	}

    let integerInputParam = {
        fontSize: 18,
		cssStyle: 'width: 50px',
		frozen: true,
		fixed: true,
		anchorY: 'top'     
    }

	var buttonParam = {
		frozen: true,
		anchorY: 'top'
	}

	var curveParam = { 
		strokeWidth: 3, 
		fixed: true, 	
		highlight: false, 
		strokeColor: '#0000FF',
	}

	var PTYPE = 'between';

	var BETWEEN = 0;
	var LEFT = 1;
	var RIGHT = 2;
	var EQUAL = 3;

	var LEFTTAIL = 0;
	var RIGHTTAIL = 1;
	var TWOTAIL = 2;

	var MAXLISTSIZE = 999;   // most rows a list can have (same as the TI-84)

	var PRECISION = 9;
	var DEC_PREC = Math.pow(10, -PRECISION)
