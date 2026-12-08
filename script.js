// News ticker: fill one group until it's wider than the ticker, then duplicate it.
// The CSS animation shifts the track by -50% (exactly one group), so the loop is
// seamless at any screen width. Speed is kept constant regardless of length.

(function () {
	const ticker = document.querySelector(".ticker");
	if (!ticker) return;

	const track = ticker.querySelector(".ticker-track");
	const group = track.querySelector(".ticker-group");
	const items = Array.from(group.children).map((el) => el.cloneNode(true));

	const SPEED = 1.7; // in font-sizes per second

	function build() {
		// Reset to a single group holding one set of items
		track.querySelectorAll(".ticker-group").forEach((g, i) => i && g.remove());
		group.replaceChildren(...items.map((el) => el.cloneNode(true)));

		const target = ticker.clientWidth;
		if (!target) return; // hidden (mobile)

		const setWidth = group.scrollWidth;
		const sets = Math.max(1, Math.ceil(target / setWidth));
		for (let i = 1; i < sets; i++) {
			group.append(...items.map((el) => el.cloneNode(true)));
		}

		track.append(group.cloneNode(true));

		const fontSize = parseFloat(getComputedStyle(ticker).fontSize);
		track.style.animationDuration = group.scrollWidth / (fontSize * SPEED) + "s";
		ticker.classList.add("is-ready");
	}

	let resizeTimer;
	window.addEventListener("resize", () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(build, 150);
	});

	// Measure only after the web fonts have loaded, otherwise widths are off
	(document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
})();


// Floatiness: feed the cursor position (-1…1) into --mx / --my, eased so elements
// drift after it instead of snapping. The CSS turns these into a small 3D tilt and
// parallax. A faint idle sway keeps it alive when the cursor is still (or absent,
// e.g. on phones).

(function () {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

	const root = document.documentElement.style;
	const EASE = 0.05; // lower = floatier
	const SWAY = 0.12; // idle sway amplitude

	let targetX = 0, targetY = 0, x = 0, y = 0;

	window.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse") return;
		targetX = (e.clientX / window.innerWidth) * 2 - 1;
		targetY = (e.clientY / window.innerHeight) * 2 - 1;
	});

	// Cursor left the window: settle back to the centre
	document.addEventListener("mouseout", (e) => {
		if (!e.relatedTarget) targetX = targetY = 0;
	});

	function frame(t) {
		x += (targetX - x) * EASE;
		y += (targetY - y) * EASE;
		root.setProperty("--mx", (x + SWAY * Math.sin(t / 2300)).toFixed(4));
		root.setProperty("--my", (y + SWAY * Math.cos(t / 2900)).toFixed(4));
		requestAnimationFrame(frame);
	}
	requestAnimationFrame(frame);
})();


// Resume menu: the button opens a small box above it with the two resume
// versions. Closes on a second click, a click elsewhere, Escape, or after
// picking one.

(function () {
	const menu = document.querySelector(".resume-menu");
	if (!menu) return;

	const toggle = menu.querySelector(".resume-toggle");
	const options = menu.querySelector(".resume-options");

	function setOpen(open) {
		menu.classList.toggle("is-open", open);
		toggle.setAttribute("aria-expanded", String(open));
	}

	toggle.addEventListener("click", () => {
		setOpen(!menu.classList.contains("is-open"));
	});

	options.addEventListener("click", (e) => {
		if (e.target.closest("a")) setOpen(false);
	});

	document.addEventListener("click", (e) => {
		if (!menu.contains(e.target)) setOpen(false);
	});

	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && menu.classList.contains("is-open")) {
			setOpen(false);
			toggle.focus();
		}
	});
})();
