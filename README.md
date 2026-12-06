# Resume Builder

An editor for a classic one-page resume — centred header, ruled section headings,
organisation/location rows, italic role/date rows and bullet points — with a live
A4 preview. The editor is dark; the resume and the PDF are always black on white.

- Fill in the header, sections, entries (organisation + one or more roles) and bullet lists
- Bold labels on bullets (`Languages: English`), sub-headed lists (`Awards:`), reorder anything
- Click any line on the preview to jump to its field
- Switch the headings between English and Swedish (EN / SV) — section titles, bullet labels and month names follow
- Several resumes in tabs, saved in your browser; import/export as JSON
- **Download PDF** saves an A4 PDF (15 mm margins) that matches the preview line for line — same font (Tinos, metric-compatible with Times New Roman), same line and page breaks — on any device

## Run locally

```bash
npm install
npm run dev
```

## Deploy to GitHub Pages

Push to `main` on GitHub, then in the repo go to **Settings → Pages** and set
**Source** to **GitHub Actions**. The workflow in `.github/workflows` builds a static
export and publishes it at `https://<user>.github.io/<repo>/`.
