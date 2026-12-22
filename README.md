### This is my portfolio website

A single landing page (`index.html` + `style/index.css`) styled after my resume: same paper texture, title, and fonts (Libre Baskerville, Poppins). It links to [my resume](https://brianko14.github.io/resume-website/resume.pdf) and [the plain-text version](https://brianko14.github.io/resume-website/resume_textual.pdf).

Landing page assets live in `media/home/` (title, brush line, and paper exported from the resume PSD).

The pages for each individual project (`projects/`) are almost done but for a few details. A "scroll down to see my projects" section on the landing page is planned but not built yet.

The memo (`memo/`) has two versions, `memo/g/` (generalist) and `memo/t/` (technical), which differ only in a few passages. Edit `memo/template.html` and run `memo/compile.sh` to rebuild both; don't edit the built pages. Readers can select text to send feedback, which `memo/feedback.js` hands to a Google Apps Script (`memo/feedback-mailer.gs`, deployed separately at script.google.com) that emails it to me.
