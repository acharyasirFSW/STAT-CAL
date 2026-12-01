//////////////////////////////////////////////////////////////////////////////
// Navigation: keyboard-accessible disclosure menus, tool switching, and
// deep links (index.html#tool=t-test opens the T Test directly).
//
// Pattern: W3C ARIA Authoring Practices "Disclosure Navigation Menu".
//   - Each menu name is a <button aria-expanded="true|false"> that shows or
//     hides its list of tools.  Nothing depends on mouse hover.
//   - Tab / Shift+Tab move through the controls; Enter or Space opens a menu.
//   - Escape closes the open menu and returns focus to its button.
//   - Up / Down / Home / End move between items inside an open menu.
//   - Choosing a tool closes the menu, shows the tool, marks it with
//     aria-current, and moves keyboard focus to the tool's (visually hidden)
//     heading, so the next Tab continues from inside the new tool.
//   - Alt+M (Option+M on a Mac) jumps to the menu from anywhere on the page;
//     pressing it again returns to where you were.
//////////////////////////////////////////////////////////////////////////////

(function () {
	'use strict';

	var DEFAULT_TOOL = 'calculation';

	var nav     = document.querySelector('nav.tab');
	var heading = document.getElementById('tool-heading');
	var status  = document.getElementById('tool-status');
	var skip    = document.querySelector('.skip-link');
	// Tool panels are either JSXGraph boards (.jxgbox) or plain HTML sections (.tool-panel).
	var panels  = Array.prototype.slice.call(document.querySelectorAll('.jxgbox, .tool-panel'));
	var toolButtons = Array.prototype.slice.call(nav.querySelectorAll('[data-tool]'));
	var menuButtons = Array.prototype.slice.call(nav.querySelectorAll('.dropbtn'));

	var currentTool = null;
	var returnFocusTo = null;     // where Alt+M should send focus back to

	// Links look like  #tool=t-test.  The "tool=" prefix is deliberate: a bare
	// #t-test would match the panel's element id, and browsers then scroll to it
	// and start Tab navigation from it, which skips the menu for keyboard users.
	var HASH_PREFIX = '#tool=';

	function toolFromHash() {
		var h = location.hash;
		return h.indexOf(HASH_PREFIX) === 0 ? h.slice(HASH_PREFIX.length) : '';
	}

	// ---------------------------------------------------------------- helpers

	function findButton(id) {
		for (var i = 0; i < toolButtons.length; i++) {
			if (toolButtons[i].getAttribute('data-tool') === id) { return toolButtons[i]; }
		}
		return null;
	}

	function labelFor(btn) {
		return btn.getAttribute('data-title') || btn.textContent.replace(/\s+/g, ' ').trim();
	}

	// ------------------------------------------------------------ show a tool

	// source: 'initial' (page load), 'user' (picked from the menu),
	//         'history' (Back/Forward button or edited address bar)
	function showTool(id, source) {
		var btn = findButton(id);
		if (!btn) { return false; }

		panels.forEach(function (panel) {
			if (panel.id === id) {
				panel.style.display = 'block';
				panel.setAttribute('role', 'region');
				panel.setAttribute('aria-labelledby', 'tool-heading');
			} else {
				panel.style.display = 'none';
				panel.removeAttribute('role');
				panel.removeAttribute('aria-labelledby');
			}
		});

		toolButtons.forEach(function (b) {
			b.classList.remove('active');
			b.removeAttribute('aria-current');
		});
		menuButtons.forEach(function (b) { b.classList.remove('has-current'); });

		btn.classList.add('active');
		btn.setAttribute('aria-current', 'page');
		var group = btn.closest('.dropdown');
		if (group) { group.querySelector('.dropbtn').classList.add('has-current'); }

		var label = labelFor(btn);
		heading.textContent = label;
		document.title = label + ' \u2013 Statistics Calculator';
		currentTool = id;

		// Let pages that share entries with other pages refresh what they show.
		document.dispatchEvent(new CustomEvent('statscalc:toolshown', { detail: { id: id } }));

		if (source === 'user') {
			heading.focus();                       // screen readers announce the new tool
		} else if (source === 'history') {
			status.textContent = label + ' shown';  // announce without moving focus
		}
		return true;
	}

	// Change tool and add a history entry so Back/Forward and bookmarks work.
	function goToTool(id) {
		if (location.hash !== HASH_PREFIX + id) {
			try {
				history.pushState(null, '', HASH_PREFIX + id);   // no scroll jump
			} catch (err) {
				location.hash = HASH_PREFIX + id;                 // e.g. restricted file:// pages
			}
		}
		showTool(id, 'user');
	}

	// ------------------------------------------------------------------ menus

	function menuFor(btn) { return document.getElementById(btn.getAttribute('aria-controls')); }

	function openMenu(btn) {
		closeMenus(btn);
		btn.setAttribute('aria-expanded', 'true');
		menuFor(btn).hidden = false;
	}

	function closeMenu(btn) {
		btn.setAttribute('aria-expanded', 'false');
		menuFor(btn).hidden = true;
	}

	function closeMenus(except) {
		menuButtons.forEach(function (b) { if (b !== except) { closeMenu(b); } });
	}

	function itemsIn(dropdown) {
		return Array.prototype.slice.call(dropdown.querySelectorAll('.dropdown-content button'));
	}

	// ----------------------------------------------------------------- events

	nav.addEventListener('click', function (e) {
		var item = e.target.closest('button');
		if (!item || !nav.contains(item)) { return; }

		if (item.classList.contains('dropbtn')) {
			if (item.getAttribute('aria-expanded') === 'true') { closeMenu(item); }
			else { openMenu(item); }
			return;
		}

		var id = item.getAttribute('data-tool');
		if (id) {
			closeMenus();
			returnFocusTo = null;
			goToTool(id);
		}
	});

	nav.addEventListener('keydown', function (e) {
		var dropdown = e.target.closest('.dropdown');

		if (e.key === 'Escape') {
			if (dropdown) {
				var btn = dropdown.querySelector('.dropbtn');
				if (btn.getAttribute('aria-expanded') === 'true') {
					closeMenu(btn);
					btn.focus();
					e.preventDefault();
				}
			}
			return;
		}

		if (!dropdown) { return; }
		var menuBtn = dropdown.querySelector('.dropbtn');
		var items = itemsIn(dropdown);

		if (e.target === menuBtn) {
			if (e.key === 'ArrowDown') {
				openMenu(menuBtn);
				items[0].focus();
				e.preventDefault();
			}
			return;
		}

		var i = items.indexOf(e.target);
		if (i < 0) { return; }
		var next = null;
		if (e.key === 'ArrowDown') { next = items[(i + 1) % items.length]; }
		else if (e.key === 'ArrowUp') { next = items[(i - 1 + items.length) % items.length]; }
		else if (e.key === 'Home') { next = items[0]; }
		else if (e.key === 'End') { next = items[items.length - 1]; }
		if (next) { next.focus(); e.preventDefault(); }
	});

	// Close a menu when keyboard focus moves to something outside of it.
	// (relatedTarget is null when a mouse click lands on a non-focusable spot,
	// e.g. Safari buttons, so only close when focus really went elsewhere.)
	nav.addEventListener('focusout', function (e) {
		var dropdown = e.target.closest('.dropdown');
		if (dropdown && e.relatedTarget && !dropdown.contains(e.relatedTarget)) {
			closeMenu(dropdown.querySelector('.dropbtn'));
		}
	});

	// Close menus when clicking or tapping anywhere else on the page.
	document.addEventListener('click', function (e) {
		if (!nav.contains(e.target)) { closeMenus(); }
	});

	// Back / Forward buttons, or the person edits the #fragment by hand.
	// An empty fragment means the page's starting view, i.e. the default tool.
	// Any other fragment that isn't a #tool=... link is ignored.
	window.addEventListener('hashchange', function () {
		var id = (location.hash === '' || location.hash === '#') ? DEFAULT_TOOL : toolFromHash();
		if (id !== currentTool && findButton(id)) { showTool(id, 'history'); }
	});

	// Links inside a tool that point to another tool: <a data-tool-link="list-editor">
	document.addEventListener('click', function (e) {
		var link = e.target.closest('[data-tool-link]');
		if (link && findButton(link.getAttribute('data-tool-link'))) {
			e.preventDefault();
			goToTool(link.getAttribute('data-tool-link'));
		}
	});

	// Lets other scripts (e.g. the Calc screen) switch tools.
	window.statsNav = { goToTool: goToTool };

	// "Skip to calculator" link: jump to the tool heading without touching the URL.
	skip.addEventListener('click', function (e) {
		e.preventDefault();
		heading.focus();
	});

	// ------------------------------------------------ Alt+M: jump to the menu

	// The top-level menu control for the tool being shown: its own button, or
	// the menu button that contains it.
	function menuStop() {
		var current = findButton(currentTool);
		var group = current && current.closest('.dropdown');
		return group ? group.querySelector('.dropbtn') : current;
	}

	// Uses e.code (the physical M key) because on a Mac, Option+M produces a
	// different character in e.key.  Ctrl, Cmd and Shift must NOT be held, so
	// screen-reader commands (VoiceOver is Ctrl+Option) and AltGr (Ctrl+Alt on
	// some keyboards) are left alone.
	document.addEventListener('keydown', function (e) {
		if (e.code !== 'KeyM' || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) {
			return;
		}
		e.preventDefault();      // also stops Option+M from typing a character into a box

		if (nav.contains(document.activeElement)) {
			// Already in the menu: close it and go back to where we came from.
			closeMenus();
			var back = returnFocusTo;
			if (!back || back === document.body || !document.contains(back)) { back = heading; }
			returnFocusTo = null;
			back.focus();
		} else {
			returnFocusTo = document.activeElement;
			menuStop().focus();
		}
	});

	// ------------------------------------------------------------------ start

	var start = toolFromHash();
	showTool(findButton(start) ? start : DEFAULT_TOOL, 'initial');
})();
