# Paperwink

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Paperwink-4552ED?style=for-the-badge&logo=vercel&logoColor=white)](https://paperwink.vercel.app/)

A browser-based resume editor with a guided builder and an importer. It creates single-column resumes with standard section titles and real text. The app runs without a database or API key.

## Run on Windows

1. Install Python 3.9 or later if needed.
2. Extract the ZIP and open the extracted folder.
3. Double-click **Start-Paperwink.bat**. Leave the terminal open while editing.
4. If the browser stays closed, open [Paperwink locally](http://127.0.0.1:8100/). Press Ctrl+C in the terminal when finished.

On macOS or Linux, run `python3 run.py` from this folder. On Windows you can also run `py -3 run.py`. A local HTTP server allows the PDF worker and JavaScript modules to load. Opening the HTML file directly from the file manager will prevent those features from working.

## Use Paperwink

Choose System, Light or Dark in the header. System follows your device automatically, and your choice is remembered in this browser. Resume previews and downloads keep their original document colors.

- **Upload resume** accepts a text-based PDF, DOCX or UTF-8 TXT file up to 10 MB. Paste text if your resume is a scan. The importer recognizes common English headings, links and contact details. It normalizes the section order and preserves the source text for review. Fill in the optional questions or choose **Skip all**.
- **Start building** asks for a name and email, then walks through profile, work, education, projects and extra sections. Leave sections blank to omit them. Use one line per accomplishment for work and projects.
- **Review** offers two text styles and a compact spacing option. Compare an actual job description, correct your sections and inspect the plain-text order before downloading. The comparison shows up to 26 frequent terms using case-insensitive word matching. It does not predict hiring outcomes.
- **Download** produces searchable A4 PDF, editable DOCX or plain text. Word pagination can vary with fonts and print settings. For writing systems outside the embedded PDF font, use Word or plain text.
- **My resumes** lets you reopen, rename, duplicate and delete drafts. Try **View sample resume** to see a fictional example before entering anything.

## Limits and privacy

The app parses documents locally. It has no analytics, document upload endpoint or remote font service. Drafts and extracted text are stored in localStorage for the current browser profile and origin. They are accessible to others using the same browser profile. Download a separate copy before clearing site data, switching computers or changing your server address. When storage is unavailable, drafts remain in memory until the tab closes. Job descriptions stay in memory during editing.

PDFs are limited to 20 pages and imported text to 80,000 characters. Image-only files need text transcription or OCR elsewhere. Complex tables, columns, nonstandard headings, embedded icons and wrapped lines may require manual corrections. The parser uses rules and does not invent achievements or rewrite claims. No format can guarantee acceptance by every employer.

## Source

| Path | Purpose |
| --- | --- |
| `dist/index.html`, `dist/style.css`, `dist/art/` | Layout, visual styles and custom illustrations |
| `dist/app.js` | Forms, editor, preview controls and draft management |
| `dist/resume.js` | Resume model, parsing, checks and keyword matching |
| `dist/files.js` | Text extraction, pagination and document generation |
| `dist/lib/`, `dist/fonts/` | Bundled browser libraries, fonts and license notices |
| `run.py` | Optional loopback server for local use |
| `tests/resume.test.mjs` | Automated tests for document logic |

The app is plain HTML, CSS and JavaScript. Publish the contents of `dist/` on an HTTPS static host. There is no build step. Serve `.mjs` as a JavaScript MIME type and keep PDF workers and fonts on the same origin.

Run `node --test tests/resume.test.mjs` with Node 22.12+ to check the core logic. Node is optional for running the app.

## Third-party components

- PDF.js 5.6.205 from Mozilla, Apache-2.0, with its standard font notices.
- JSZip 3.10.1, used under MIT, and jsPDF 4.2.1, MIT.
- DM Sans, Manrope, Lora and Liberation Sans under the SIL Open Font License.

See the adjacent license files in the relevant folders.

