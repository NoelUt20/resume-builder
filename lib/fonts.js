// One serif font for both the preview and the PDF, so lines wrap the same
// in both on every device. Tinos is metric-compatible with Times New Roman
// (same letter widths) and is free to ship (SIL Open Font License).
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const RESUME_FONT = "Resume Serif";

export const RESUME_FONT_FILES = [
  { src: `${base}/fonts/Tinos-Regular.woff`, fontWeight: 400, fontStyle: "normal" },
  { src: `${base}/fonts/Tinos-Bold.woff`, fontWeight: 700, fontStyle: "normal" },
  { src: `${base}/fonts/Tinos-Italic.woff`, fontWeight: 400, fontStyle: "italic" },
  { src: `${base}/fonts/Tinos-BoldItalic.woff`, fontWeight: 700, fontStyle: "italic" },
];

export const fontFaceCss = RESUME_FONT_FILES.map(
  (f) =>
    `@font-face{font-family:"${RESUME_FONT}";src:url("${f.src}") format("woff");font-weight:${f.fontWeight};font-style:${f.fontStyle};font-display:block}`
).join("");
