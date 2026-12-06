"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

import { PLACEHOLDERS } from "@/lib/i18n";
import { paginate } from "@/lib/paginate";
import { bulletSeparator, dateRange } from "@/lib/resume";

// Placeholder wording follows the resume language.
const Ph = createContext(PLACEHOLDERS.en);

const MM = 96 / 25.4; // CSS px per mm

// Shows a field's value, or grey placeholder text on screen (never printed).
function Text({ value, placeholder }) {
  if (value?.trim()) return value;
  return placeholder ? <span className="ph">{placeholder}</span> : null;
}

function Bullets({ bullets, indent, plain, focusPrefix }) {
  const ph = useContext(Ph);
  if (!bullets.length) return null;
  return (
    <ul className={plain ? "cv-bullets plain" : indent ? "cv-bullets indent" : "cv-bullets"}>
      {bullets.map((b) => {
        const lead = b.lead?.trim();
        const text = b.text?.trim();
        const empty = !lead && !text;
        return (
          <li key={b.id} data-pdf={b.id} data-focus={`${focusPrefix}-${b.id}`} className={empty ? "print-empty" : undefined}>
            {lead && <span className="cv-bold">{lead}</span>}
            {lead && text && bulletSeparator(lead)}
            {text}
            {empty && <span className="ph">{ph.bullet}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Role({ role, entryId }) {
  const ph = useContext(Ph);
  const dates = dateRange(role);
  const hasLine = role.title?.trim() || dates;
  const hasBody = role.details?.trim() || role.bullets.length > 0;
  return (
    <div className="cv-role">
      {(hasLine || !hasBody) && (
        <div className={hasLine ? "cv-row" : "cv-row print-empty"} data-focus={`f-${entryId}-${role.id}-title`}>
          <span className="cv-italic" data-pdf={`${role.id}-title`}>
            <Text value={role.title} placeholder={ph.role} />
          </span>
          <span className="cv-italic" data-pdf={`${role.id}-dates`}>{dates || (!hasLine && <span className="ph">{ph.dates}</span>)}</span>
        </div>
      )}
      {role.details?.trim() && (
        <div className="cv-details" data-pdf={`${role.id}-details`} data-focus={`f-${entryId}-${role.id}-details`}>
          {role.details.trim()}
        </div>
      )}
      <Bullets bullets={role.bullets} focusPrefix={`f-${entryId}-${role.id}-b`} />
    </div>
  );
}

function Block({ block }) {
  const ph = useContext(Ph);
  if (block.type === "list") {
    return (
      <div className="cv-block">
        {block.heading?.trim() && (
          <div className="cv-bold" data-pdf={`${block.id}-heading`} data-focus={`f-${block.id}-heading`}>
            {block.heading.trim()}
          </div>
        )}
        <Bullets bullets={block.bullets} indent={block.indent} plain={block.plain} focusPrefix={`f-${block.id}-b`} />
      </div>
    );
  }
  return (
    <div className="cv-block">
      {/* The organisation line never ends a page without its first role. */}
      <div className="cv-keep">
        <div className="cv-row cv-bold" data-focus={`f-${block.id}-org`}>
          <span data-pdf={`${block.id}-org`}>
            <Text value={block.org} placeholder={ph.org} />
          </span>
          <span data-pdf={`${block.id}-location`}>{block.location?.trim()}</span>
        </div>
        {block.roles[0] && <Role role={block.roles[0]} entryId={block.id} />}
      </div>
      {block.roles.slice(1).map((role) => (
        <Role key={role.id} role={role} entryId={block.id} />
      ))}
    </div>
  );
}

export function ResumeSheet({ resume, onFocusField }) {
  const ref = useRef(null);
  const [pageTops, setPageTops] = useState([]);

  // Mark where the PDF’s pages will break — the same calculation the PDF uses.
  useEffect(() => {
    const content = ref.current?.querySelector(".sheet-content");
    if (!content) return;
    let live = true;
    const update = () => {
      if (!live) return;
      const { tops } = paginate(content, resume);
      setPageTops((prev) => (prev.join() === tops.join() ? prev : tops));
    };
    update();
    document.fonts.ready.then(update);
    const observer = new ResizeObserver(update);
    observer.observe(content);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [resume]);

  const lang = resume.lang === "sv" ? "sv" : "en";
  const ph = PLACEHOLDERS[lang];
  const contacts = resume.contacts.map((c) => c.value.trim()).filter(Boolean);

  return (
    <div
      ref={ref}
      id="resume-sheet"
      lang={lang}
      className="sheet"
      onClick={(e) => {
        const target = e.target.closest("[data-focus]");
        if (target) onFocusField?.(target.dataset.focus);
      }}
    >
      <Ph.Provider value={ph}>
      <table className="sheet-table">
        <thead>
          <tr>
            <td>
              <div className="sheet-spacer" />
            </td>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div className="sheet-content">
                <header className="cv-header">
                  <div className="cv-name" data-pdf="name" data-focus="f-name">
                    <Text value={resume.name} placeholder={ph.name} />
                  </div>
                  <div data-pdf="location" data-focus="f-location" className={resume.location?.trim() ? undefined : "print-empty"}>
                    <Text value={resume.location} placeholder={ph.location} />
                  </div>
                  <div data-pdf="contacts" data-focus="f-contacts" className={contacts.length ? undefined : "print-empty"}>
                    {contacts.length ? contacts.join(" | ") : <span className="ph">{ph.contacts}</span>}
                  </div>
                </header>
                {resume.sections.map((section) => (
                  <section key={section.id} className="cv-section">
                    <div
                      className={section.rule ? "cv-heading ruled" : "cv-heading"}
                      data-pdf={`${section.id}-title`}
                      data-focus={`f-${section.id}-title`}
                    >
                      <Text value={section.title} placeholder={ph.section} />
                    </div>
                    {section.blocks.map((block) => (
                      <Block key={block.id} block={block} />
                    ))}
                  </section>
                ))}
              </div>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td>
              <div className="sheet-spacer" />
            </td>
          </tr>
        </tfoot>
      </table>
      </Ph.Provider>
      {pageTops.map((top, i) => (
        <div key={i} className="page-guide" style={{ top: `calc(15mm + ${top}px)` }}>
          <span>Page {i + 2}</span>
        </div>
      ))}
    </div>
  );
}

const SHEET_WIDTH = 210 * MM;

// Scales the A4 sheet down to fit its column, like a picture of the page:
// the sheet is always laid out at its real A4 width and then shrunk with a
// transform, so a phone shows exactly what a desktop does — same line breaks,
// same margins, same proportions. (CSS zoom is handled differently by mobile
// browsers, and their text autosizing would enlarge the type.)
export function ScaledSheet({ children }) {
  const outer = useRef(null);
  const inner = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      const width = outer.current?.clientWidth ?? 0;
      if (width > 0) setScale(Math.min(1, width / SHEET_WIDTH));
      if (inner.current) setHeight(inner.current.offsetHeight);
    });
    observer.observe(outer.current);
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={outer} className="sheet-scaler w-full">
      <div
        className="sheet-frame mx-auto overflow-hidden shadow-[0_1px_3px_rgb(0_0_0/0.2),0_12px_40px_rgb(0_0_0/0.25)]"
        style={{ width: SHEET_WIDTH * scale, height: height == null ? undefined : height * scale }}
      >
        <div
          ref={inner}
          className="sheet-scaled"
          style={{ width: SHEET_WIDTH, transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
