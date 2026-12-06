// Decides where the resume's pages break, from the laid-out sheet, so the
// preview's page guides and the PDF break in exactly the same places.
//
// The resume is cut into units that must stay on one page:
//   - an entry's organisation line with its first role
//   - every further role
//   - a list's sub-heading with its first bullet, and every further bullet
//   - a section heading always travels with the first unit under it
// A unit that would cross the bottom of a page starts the next page.
//
// Each unit has a key the PDF uses to place the break:
//   sec:<section id>, block:<block id>, role:<role id>, b:<bullet id>

import { dateRange } from "@/lib/resume";

export const PAGE_CONTENT_PX = ((297 - 30) * 96) / 25.4; // A4 minus 15mm top + bottom

const filled = (v) => Boolean(v?.trim());
const hasText = (b) => filled(b.lead) || filled(b.text);

function roleKeys(role) {
  const keys = [];
  if (filled(role.title) || dateRange(role)) keys.push(`${role.id}-title`, `${role.id}-dates`);
  if (filled(role.details)) keys.push(`${role.id}-details`);
  for (const b of role.bullets) if (hasText(b)) keys.push(b.id);
  return keys;
}

function blockUnits(block) {
  if (block.type === "list") {
    const [first, ...rest] = block.bullets.filter(hasText);
    const head = filled(block.heading) ? [`${block.id}-heading`] : [];
    return [
      { key: `block:${block.id}`, keys: [...head, ...(first ? [first.id] : [])] },
      ...rest.map((b) => ({ key: `b:${b.id}`, keys: [b.id] })),
    ];
  }
  const [first, ...rest] = block.roles;
  const org = filled(block.org) || filled(block.location) ? [`${block.id}-org`, `${block.id}-location`] : [];
  return [
    { key: `block:${block.id}`, keys: [...org, ...(first ? roleKeys(first) : [])] },
    ...rest.map((r) => ({ key: `role:${r.id}`, keys: roleKeys(r) })),
  ];
}

function units(resume) {
  const out = [];
  resume.sections.forEach((section) => {
    const head = [`${section.id}-title`];
    const groups = section.blocks.flatMap(blockUnits);
    if (!groups.length) {
      out.push({ key: `sec:${section.id}`, keys: head });
      return;
    }
    // The heading joins the section's first unit.
    out.push({ key: `sec:${section.id}`, keys: [...head, ...groups[0].keys] });
    out.push(...groups.slice(1));
  });
  return out;
}

// `content` is the sheet's .sheet-content element (possibly scaled on screen).
// Returns { breaks: Set of unit keys that start a new page, tops: [px from
// the top of the content where each new page starts] }.
export function paginate(content, resume) {
  const box = content.getBoundingClientRect();
  if (!box.height) return { breaks: new Set(), tops: [] };
  const scale = box.height / content.offsetHeight; // undo on-screen shrinking
  const find = (key) => content.querySelector(`[data-pdf="${CSS.escape(key)}"]`);

  const breaks = new Set();
  const tops = [];
  let pageStart = 0;
  for (const unit of units(resume)) {
    const rects = unit.keys
      .map(find)
      .filter(Boolean)
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.height > 0);
    if (!rects.length) continue;
    const top = (Math.min(...rects.map((r) => r.top)) - box.top) / scale;
    const bottom = (Math.max(...rects.map((r) => r.bottom)) - box.top) / scale;
    if (bottom - pageStart > PAGE_CONTENT_PX + 0.5 && top > pageStart + 1) {
      breaks.add(unit.key);
      tops.push(top);
      pageStart = top;
    }
  }
  return { breaks, tops };
}
