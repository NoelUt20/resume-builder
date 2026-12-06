// Reads where the browser wraps each line of the on-screen sheet, so the PDF
// can break its lines in exactly the same places. Every text element the PDF
// draws carries a matching data-pdf key in the preview.
//
// Returns { lines, pageBreaks }:
//   lines      — { [key]: [character index where each new line starts, …] },
//                only for elements that wrap onto more than one line
//   pageBreaks — Set of unit keys that start a new page (see paginate.js)

import { RESUME_FONT, RESUME_FONT_FILES } from "@/lib/fonts";
import { paginate } from "@/lib/paginate";

export async function measureLayout(resume) {
  const source = document.getElementById("resume-sheet");
  if (!source) return { lines: {}, pageBreaks: new Set() };

  // Measure with the real font, not a fallback that is still loading.
  await Promise.all(
    RESUME_FONT_FILES.map((f) => document.fonts.load(`${f.fontStyle} ${f.fontWeight} 11pt "${RESUME_FONT}"`))
  );

  // Work on an unscaled copy laid out off-screen: the visible sheet may be
  // shrunk to fit a phone, or hidden behind the Edit tab.
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;";
  const copy = source.cloneNode(true);
  copy.removeAttribute("id");
  host.appendChild(copy);
  document.body.appendChild(host);

  const lines = {};
  let pageBreaks = new Set();
  try {
    for (const el of copy.querySelectorAll("[data-pdf]")) {
      const starts = lineStarts(el);
      if (starts.length) lines[el.dataset.pdf] = starts;
    }
    pageBreaks = paginate(copy.querySelector(".sheet-content"), resume).breaks;
  } finally {
    host.remove();
  }
  return { lines, pageBreaks };
}

function lineStarts(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const starts = [];
  let index = 0;
  let lastTop = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.data;
    for (let i = 0; i < text.length; i++, index++) {
      // Spaces can hang off the end of a line; judge lines by visible characters.
      if (/\s/.test(text[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      if (!rect) continue;
      if (lastTop !== null && rect.top > lastTop + rect.height / 2) starts.push(index);
      lastTop = rect.top;
    }
  }
  return starts;
}
