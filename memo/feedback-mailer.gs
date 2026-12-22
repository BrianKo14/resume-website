// Emails me the feedback readers send from the memo. This doesn't run on the website:
// it's a Google Apps Script (script.google.com), deployed as a web app that executes
// as me and is open to anyone. Its URL goes in ENDPOINT in memo/feedback.js.

const TO = "briankovo@gmail.com";

function doPost(e) {
	const data = JSON.parse(e.postData.contents);
	const clean = (value, max) => String(value || "").trim().slice(0, max);

	const version = data.version === "technical" ? "technical" : "generalist";
	const passage = clean(data.passage, 2000);
	const feedback = clean(data.feedback, 5000);
	const from = clean(data.from, 200);
	if (!feedback) return reply({ success: false });

	const message = {
		to: TO,
		subject: `Memo feedback (${version})`,
		body: `“${passage}”\n\n${feedback}\n\nFrom: ${from || "(not given)"}`,
	};

	// If they left an email address, answering this email answers them
	const address = from.match(/[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[a-z]{2,}/i);
	if (address) message.replyTo = address[0];

	MailApp.sendEmail(message);
	return reply({ success: true });
}

function reply(result) {
	return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
