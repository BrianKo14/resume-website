// Feedback on the memo: selecting text opens a small box above the selection. What
// the reader writes is emailed to me, with the selected passage, by a Google Apps
// Script in my account (feedback-mailer.gs), as the site is static and can't send
// email itself. If that fails, the box offers a pre-filled email instead, so nothing
// the reader wrote is lost.

(function () {
	const EMAIL = "briankovo@gmail.com";
	const ENDPOINT = "https://script.google.com/macros/s/AKfycbwNQ9L22h829t3ITIgjh4p76LCgqzzvCW-yeTd8OLnsPGILWkE12dfsqEJ--NkN4MfRwQ/exec"; // feedback-mailer.gs, deployed
	const MAX_QUOTE = 1500; // characters
	const GAP = 12; // px between the selection and the box
	const MARGIN = 16; // px kept free at the sides of the window

	const memo = document.querySelector(".memo");
	const version = document.body.dataset.version;
	const touch = window.matchMedia("(pointer: coarse)");

	const box = document.createElement("div");
	box.className = "feedback";
	box.hidden = true;
	box.setAttribute("role", "dialog");
	box.setAttribute("aria-label", "Send feedback on the selected text");
	box.innerHTML = `
		<form>
			<textarea name="feedback" placeholder="Feedback on this part…" aria-label="Feedback" maxlength="5000" required></textarea>
			<input name="from" placeholder="Name/email" aria-label="Name/email" maxlength="200">
			<button type="submit">Send</button>
		</form>
		<p class="feedback-status" role="status" hidden></p>`;
	memo.parentElement.append(box);

	const form = box.querySelector("form");
	const text = form.elements.feedback;
	const from = form.elements.from;
	const button = form.querySelector("button");
	const status = box.querySelector(".feedback-status");

	let range = null; // the passage being commented on
	let quote = "";
	let anchor = null; // where the passage was when the box was placed
	let closeTimer;

	// The browser drops its own highlight once the box has focus, so draw one
	function mark(target) {
		if (!window.Highlight || !CSS.highlights) return;
		if (target) CSS.highlights.set("feedback", new Highlight(target));
		else CSS.highlights.delete("feedback");
	}

	function setStatus(...content) {
		status.replaceChildren(...content);
		status.hidden = !content.length;
	}

	function place() {
		if (!range) return;
		const rect = range.getBoundingClientRect();
		const width = document.documentElement.clientWidth;
		const centre = rect.left + rect.width / 2;
		const left = Math.max(MARGIN, Math.min(centre - box.offsetWidth / 2, width - box.offsetWidth - MARGIN));

		// Below when there's no room above, and on phones, where the system's own
		// copy/paste menu sits above the selection
		const below = touch.matches || rect.top < box.offsetHeight + GAP;
		const top = below ? rect.bottom + GAP : rect.top - box.offsetHeight - GAP;

		box.classList.toggle("is-below", below);
		const origin = box.parentElement.getBoundingClientRect();
		box.style.left = left - origin.left + "px";
		box.style.top = top - origin.top + "px";
		box.style.setProperty("--tip-x", Math.max(16, Math.min(centre - left, box.offsetWidth - 16)) + "px");
		box.style.translate = "none";
		anchor = { x: rect.left - origin.left, y: rect.top - origin.top };
	}

	// The passage drifts with its section (see script.js), so move the box along with it
	function follow() {
		if (box.hidden || !range) return;
		const rect = range.getBoundingClientRect();
		const origin = box.parentElement.getBoundingClientRect();
		box.style.translate = `${rect.left - origin.left - anchor.x}px ${rect.top - origin.top - anchor.y}px`;
		requestAnimationFrame(follow);
	}

	function close() {
		clearTimeout(closeTimer);
		box.hidden = true;
		range = null;
		mark(null);
	}

	function openForSelection() {
		const selection = window.getSelection();
		if (!selection.rangeCount || selection.isCollapsed) return;

		const selected = selection.getRangeAt(0);
		const selectedText = selection.toString().trim();
		if (!selectedText || !memo.contains(selected.commonAncestorContainer)) return;
		if (!box.hidden && selectedText === quote) return;

		// What's typed so far is kept, so the passage can be reselected mid-way
		clearTimeout(closeTimer);
		range = selected.cloneRange();
		quote = selectedText;
		form.hidden = false;
		button.disabled = false;
		setStatus();
		mark(range);
		const wasHidden = box.hidden;
		box.hidden = false;
		place();
		if (wasHidden) requestAnimationFrame(follow);
	}

	// Open once the selection is finished: on release with a mouse or keyboard, and
	// after a pause on touch, where dragging the handles only fires selectionchange
	document.addEventListener("pointerup", (e) => {
		if (e.pointerType === "mouse" && !box.contains(e.target)) setTimeout(openForSelection);
	});
	document.addEventListener("keyup", (e) => {
		if (!box.contains(e.target) && (e.shiftKey || e.key === "Shift" || e.key === "a")) openForSelection();
	});
	let selectionTimer;
	document.addEventListener("selectionchange", () => {
		if (!touch.matches || box.contains(document.activeElement)) return;
		clearTimeout(selectionTimer);
		selectionTimer = setTimeout(openForSelection, 400);
	});

	document.addEventListener("pointerdown", (e) => {
		if (!box.hidden && !box.contains(e.target)) close();
	});
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && !box.hidden) close();
	});
	window.addEventListener("resize", place);

	// Cmd/Ctrl + Enter sends
	text.addEventListener("keydown", (e) => {
		if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			form.requestSubmit();
		}
	});

	function emailLink(message) {
		const body = `“${message.passage}”\n\n${message.feedback}` + (message.from ? `\n\n${message.from}` : "");
		const link = document.createElement("a");
		link.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Memo feedback (${version})`)}&body=${encodeURIComponent(body)}`;
		link.target = "_blank";
		link.rel = "noopener";
		link.textContent = "Email it to me instead";
		return link;
	}

	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const feedback = text.value.trim();
		if (!feedback || button.disabled) return;

		const message = {
			version,
			passage: quote.length > MAX_QUOTE ? quote.slice(0, MAX_QUOTE) + "…" : quote,
			feedback,
			from: from.value.trim(),
		};
		const sentRange = range;
		button.disabled = true;
		setStatus("Sending…");
		place();

		let sent = false;
		try {
			if (!ENDPOINT) throw new Error("ENDPOINT isn't set");
			const response = await fetch(ENDPOINT, {
				method: "POST",
				// Sent as plain text (the default for a string): Apps Script can't answer the
				// permission check browsers make before posting JSON to another site
				body: JSON.stringify(message),
				signal: AbortSignal.timeout(20000),
			});
			sent = response.ok && (await response.json()).success === true;
		} catch (error) {
			console.error("Feedback not sent:", error);
		}

		if (sent && text.value.trim() === feedback) text.value = "";
		if (range !== sentRange) return; // closed, or moved on to another passage

		button.disabled = false;
		if (sent) {
			form.hidden = true;
			setStatus("Thank you! I got your feedback.");
			closeTimer = setTimeout(close, 2500);
		} else {
			setStatus("Couldn’t send. ", emailLink(message), ".");
		}
		place();
	});
})();
