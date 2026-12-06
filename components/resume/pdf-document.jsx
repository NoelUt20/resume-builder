// Builds the resume PDF directly, instead of going through the browser's
// print dialog — so the file is the same on every browser and phone, with
// real (selectable) text. It mirrors the on-screen sheet in globals.css:
// the same font files, 11pt, line height 1.22, A4 with 15mm margins — and
// it breaks every line exactly where the preview does (see measure-lines.js).
//
// Loaded only when someone presses "Download PDF".

import { createContext, useContext } from "react";
import { Document, Font, Page, pdf, Text, View } from "@react-pdf/renderer";

import { RESUME_FONT, RESUME_FONT_FILES } from "@/lib/fonts";
import { measureLayout } from "@/lib/measure-lines";
import { bulletSeparator, dateRange, resumeLabel } from "@/lib/resume";

const MM = 72 / 25.4; // pt per mm
const MARGIN = 15 * MM;
const FONT = 11;
const LEADING = 1.22;
const LINE = FONT * LEADING;

// The same font files as the preview (see lib/fonts.js), as absolute URLs.
Font.register({
  family: RESUME_FONT,
  fonts: RESUME_FONT_FILES.map((f) => ({ ...f, src: new URL(f.src, window.location.href).href })),
});
// Never hyphenate: lines break only where the preview breaks them.
Font.registerHyphenationCallback((word) => [word]);

const BODY = { fontFamily: RESUME_FONT };
const BOLD = { fontFamily: RESUME_FONT, fontWeight: 700 };
const ITALIC = { fontFamily: RESUME_FONT, fontStyle: "italic" };

// Bullet layout, as in the CSS: [text inset, bullet offset] in pt.
const LIST_LAYOUT = { normal: [21, 3], indent: [38, 22] };

const filled = (v) => Boolean(v?.trim());

// Line-start positions measured in the preview, by data-pdf key.
const Breaks = createContext({});
// Units that start a new page (keys from paginate.js). Pages break only
// there — react-pdf’s own "keep together" handling misdraws content.
const PageBreaks = createContext(new Set());
const usePageBreak = (key) => useContext(PageBreaks).has(key);

// Text made of styled runs, with a hard line break wherever the preview
// starts a new line. `runs` is [{ text, style? }].
function Lines({ id, runs, style }) {
  const starts = useContext(Breaks)[id] ?? [];
  const chars = [];
  runs.forEach((run, r) => {
    for (const ch of run.text) chars.push({ ch, r });
  });
  for (const start of [...starts].reverse()) {
    if (start <= 0 || start > chars.length) continue;
    const before = chars[start - 1];
    if (/\s/.test(before.ch)) before.ch = "\n";
    else chars.splice(start, 0, { ch: "\n", r: before.r });
  }
  const merged = [];
  for (const c of chars) {
    const last = merged[merged.length - 1];
    if (last && last.r === c.r) last.text += c.ch;
    else merged.push({ r: c.r, text: c.ch });
  }
  return (
    <Text style={style}>
      {merged.map((m, i) =>
        runs[m.r].style ? (
          <Text key={i} style={runs[m.r].style}>
            {m.text}
          </Text>
        ) : (
          m.text
        )
      )}
    </Text>
  );
}

const hasText = (b) => filled(b.lead) || filled(b.text);

function Bullet({ bullet, indent, plain }) {
  const keep = { break: usePageBreak(`b:${bullet.id}`) };
  const lead = bullet.lead?.trim();
  const text = bullet.text?.trim();
  const runs = [lead && { text: lead, style: BOLD }, lead && text && { text: bulletSeparator(lead) }, text && { text }].filter(
    Boolean
  );
  if (plain) {
    return (
      <View {...keep}>
        <Lines id={bullet.id} runs={runs} />
      </View>
    );
  }
  const [inset, offset] = LIST_LAYOUT[indent ? "indent" : "normal"];
  return (
    <View {...keep} style={{ flexDirection: "row" }}>
      <Text style={{ width: inset, paddingLeft: offset }}>•</Text>
      <Lines id={bullet.id} runs={runs} style={{ flex: 1 }} />
    </View>
  );
}

function Bullets({ bullets, indent, plain }) {
  return bullets.filter(hasText).map((b) => <Bullet key={b.id} bullet={b} indent={indent} plain={plain} />);
}

// Left text, and right-aligned text on the same line.
function Row({ left, right, ids, style }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Lines id={ids[0]} runs={[{ text: left }]} style={{ flexShrink: 1, paddingRight: 12, ...style }} />
      {right ? (
        <Lines
          id={ids[1]}
          runs={[{ text: right }]}
          style={{ maxWidth: "55%", textAlign: "right", flexShrink: 0, ...style }}
        />
      ) : null}
    </View>
  );
}

function Role({ role }) {
  const dates = dateRange(role);
  const pageBreak = usePageBreak(`role:${role.id}`);
  return (
    <View break={pageBreak}>
      {(filled(role.title) || dates) && (
        <Row
          left={role.title?.trim() ?? ""}
          right={dates}
          ids={[`${role.id}-title`, `${role.id}-dates`]}
          style={ITALIC}
        />
      )}
      {filled(role.details) && <Lines id={`${role.id}-details`} runs={[{ text: role.details.trim() }]} />}
      <Bullets bullets={role.bullets} />
    </View>
  );
}

// `head`: the section heading, drawn with a section’s first block.
function Block({ block, head = null }) {
  const pageBreak = usePageBreak(`block:${block.id}`);
  if (block.type === "list") {
    const [first, ...rest] = block.bullets.filter(hasText);
    return (
      <View break={pageBreak}>
        <View>
          {head}
          {filled(block.heading) && (
            <Lines id={`${block.id}-heading`} runs={[{ text: block.heading.trim() }]} style={BOLD} />
          )}
          {first && <Bullet bullet={first} indent={block.indent} plain={block.plain} />}
        </View>
        <Bullets bullets={rest} indent={block.indent} plain={block.plain} />
      </View>
    );
  }
  const [first, ...rest] = block.roles;
  return (
    <View break={pageBreak}>
      <View>
        {head}
        {(filled(block.org) || filled(block.location)) && (
          <Row
            left={block.org?.trim() ?? ""}
            right={block.location?.trim()}
            ids={[`${block.id}-org`, `${block.id}-location`]}
            style={BOLD}
          />
        )}
        {first && <Role role={first} />}
      </View>
      {rest.map((role) => (
        <Role key={role.id} role={role} />
      ))}
    </View>
  );
}

function SectionHeading({ section }) {
  return (
    <View
      style={{
        paddingBottom: 0.5,
        marginBottom: 1,
        ...(section.rule ? { borderBottomWidth: 1.5, borderBottomColor: "#000", borderBottomStyle: "solid" } : {}),
      }}
    >
      <Lines id={`${section.id}-title`} runs={[{ text: section.title?.trim() || " " }]} style={BOLD} />
    </View>
  );
}

export function ResumePdf({ resume, breaks = {}, pageBreaks = new Set() }) {
  const contacts = resume.contacts.map((c) => c.value.trim()).filter(Boolean);
  return (
    <Breaks.Provider value={breaks}>
      <PageBreaks.Provider value={pageBreaks}>
      <Document
        title={`${resumeLabel(resume)} – CV`}
        author={resume.name?.trim() || undefined}
        language={resume.lang ?? "en"}
      >
        <Page
          size="A4"
          style={{
            paddingTop: MARGIN,
            paddingBottom: MARGIN,
            paddingHorizontal: MARGIN,
            ...BODY,
            fontSize: FONT,
            lineHeight: LEADING,
            color: "#000",
          }}
        >
          <View style={{ textAlign: "center" }}>
            {filled(resume.name) && (
              <Lines id="name" runs={[{ text: resume.name.trim() }]} style={{ fontSize: 14, lineHeight: 1.3 }} />
            )}
            {filled(resume.location) && <Lines id="location" runs={[{ text: resume.location.trim() }]} />}
            {contacts.length > 0 && <Lines id="contacts" runs={[{ text: contacts.join(" | ") }]} />}
          </View>
          {resume.sections.map((section, i) => (
            <View
              key={section.id}
              break={pageBreaks.has(`sec:${section.id}`)}
              style={i > 0 && !pageBreaks.has(`sec:${section.id}`) ? { marginTop: LINE } : undefined}
            >
              {section.blocks.length === 0 && <SectionHeading section={section} />}
              {section.blocks.map((block, j) => (
                <Block key={block.id} block={block} head={j === 0 ? <SectionHeading section={section} /> : null} />
              ))}
            </View>
          ))}
        </Page>
      </Document>
      </PageBreaks.Provider>
    </Breaks.Provider>
  );
}

export async function downloadResumePdf(resume) {
  const { lines, pageBreaks } = await measureLayout(resume);
  const blob = await pdf(<ResumePdf resume={resume} breaks={lines} pageBreaks={pageBreaks} />).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${resumeLabel(resume)} CV.pdf`.replace(/[\\/:*?"<>|]+/g, "-");
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
