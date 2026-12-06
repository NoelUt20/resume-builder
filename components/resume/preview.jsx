"use client";

import { useEffect, useRef, useState } from "react";

import { bulletSeparator, dateRange } from "@/lib/resume";

const MM = 96 / 25.4; // CSS px per mm
const PAGE_CONTENT_MM = 297 - 30; // A4 minus 15mm top and bottom

// Shows a field's value, or grey placeholder text on screen (never printed).
function Text({ value, placeholder }) {
  if (value?.trim()) return value;
  return placeholder ? <span className="ph">{placeholder}</span> : null;
}

function Bullets({ bullets, indent, focusPrefix }) {
  if (!bullets.length) return null;
  return (
    <ul className={indent ? "cv-bullets indent" : "cv-bullets"}>
      {bullets.map((b) => {
        const lead = b.lead?.trim();
        const text = b.text?.trim();
        const empty = !lead && !text;
        return (
          <li key={b.id} data-focus={`${focusPrefix}-${b.id}`} className={empty ? "print-empty" : undefined}>
            {lead && <span className="cv-bold">{lead}</span>}
            {lead && text && bulletSeparator(lead)}
            {text}
            {empty && <span className="ph">Bullet point</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Role({ role, entryId }) {
  const dates = dateRange(role);
  const hasLine = role.title?.trim() || dates;
  const hasBody = role.details?.trim() || role.bullets.length > 0;
  return (
    <div className="cv-role">
      {(hasLine || !hasBody) && (
        <div className={hasLine ? "cv-row" : "cv-row print-empty"} data-focus={`f-${entryId}-${role.id}-title`}>
          <span className="cv-italic">
            <Text value={role.title} placeholder="Role / degree" />
          </span>
          <span>{dates || (!hasLine && <span className="ph">Start – End</span>)}</span>
        </div>
      )}
      {role.details?.trim() && (
        <div className="cv-details" data-focus={`f-${entryId}-${role.id}-details`}>
          {role.details.trim()}
        </div>
      )}
      <Bullets bullets={role.bullets} focusPrefix={`f-${entryId}-${role.id}-b`} />
    </div>
  );
}

function Block({ block }) {
  if (block.type === "list") {
    return (
      <div className="cv-block">
        {block.heading?.trim() && (
          <div className="cv-bold" data-focus={`f-${block.id}-heading`}>
            {block.heading.trim()}
          </div>
        )}
        <Bullets bullets={block.bullets} indent={block.indent} focusPrefix={`f-${block.id}-b`} />
      </div>
    );
  }
  return (
    <div className="cv-block">
      {/* The organisation line never ends a page without its first role. */}
      <div className="cv-keep">
        <div className="cv-row cv-bold" data-focus={`f-${block.id}-org`}>
          <span>
            <Text value={block.org} placeholder="Organisation / school" />
          </span>
          <span>{block.location?.trim()}</span>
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
  const [pageCount, setPageCount] = useState(1);

  // Estimate where the printed pages will break, to draw guides on screen.
  useEffect(() => {
    const content = ref.current?.querySelector(".sheet-content");
    if (!content) return;
    const observer = new ResizeObserver(() => {
      setPageCount(Math.max(1, Math.ceil(content.offsetHeight / (PAGE_CONTENT_MM * MM))));
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const contacts = resume.contacts.map((c) => c.value.trim()).filter(Boolean);

  return (
    <div
      ref={ref}
      id="resume-sheet"
      className="sheet shadow-[0_1px_3px_rgb(0_0_0/0.2),0_12px_40px_rgb(0_0_0/0.25)]"
      onClick={(e) => {
        const target = e.target.closest("[data-focus]");
        if (target) onFocusField?.(target.dataset.focus);
      }}
    >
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
                  <div className="cv-name" data-focus="f-name">
                    <Text value={resume.name} placeholder="Your Name" />
                  </div>
                  <div data-focus="f-location" className={resume.location?.trim() ? undefined : "print-empty"}>
                    <Text value={resume.location} placeholder="City, Country" />
                  </div>
                  <div data-focus="f-contacts" className={contacts.length ? undefined : "print-empty"}>
                    {contacts.length ? contacts.join(" | ") : <span className="ph">email@example.com | phone</span>}
                  </div>
                </header>
                {resume.sections.map((section) => (
                  <section key={section.id} className="cv-section">
                    <div
                      className={section.rule ? "cv-heading ruled" : "cv-heading"}
                      data-focus={`f-${section.id}-title`}
                    >
                      <Text value={section.title} placeholder="SECTION" />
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
      {Array.from({ length: pageCount - 1 }, (_, i) => (
        <div key={i} className="page-guide" style={{ top: `${15 + PAGE_CONTENT_MM * (i + 1)}mm` }}>
          <span>≈ page {i + 2}</span>
        </div>
      ))}
    </div>
  );
}

// Scales the A4 sheet down to fit its column.
export function ScaledSheet({ children }) {
  const ref = useRef(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setZoom(Math.min(1, entry.contentRect.width / (210 * MM)));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="w-full print:w-auto">
      <div style={{ zoom }} className="sheet-zoom mx-auto w-fit">
        {children}
      </div>
    </div>
  );
}
