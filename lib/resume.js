// The resume model, shaped after a classic one-page CV:
//
//   header   — centred name, a location line and a contact line ("a | b | c")
//   sections — an uppercase heading with a rule under it, holding blocks:
//     entry  — bold organisation (left) + bold location (right), then one or
//              more roles: italic title (left) + dates (right), an optional
//              paragraph, and bullets
//     list   — an optional bold sub-heading ("Awards:") and bullets
//   bullets  — text with an optional bold label ("Languages: English")

import { t, translateResume } from "@/lib/i18n";

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export const newBullet = (lead = "", text = "") => ({ id: uid(), lead, text });

export const newRole = (fields = {}) => ({
  id: uid(),
  title: "",
  start: "",
  end: "",
  details: "",
  bullets: [],
  ...fields,
});

export const newEntry = (fields = {}) => ({
  id: uid(),
  type: "entry",
  org: "",
  location: "",
  roles: [newRole()],
  ...fields,
});

export const newList = (fields = {}) => ({
  id: uid(),
  type: "list",
  heading: "",
  indent: false,
  plain: false, // true: lines without bullet dots
  bullets: [newBullet()],
  ...fields,
});

export const newSection = (title, blocks, fields = {}) => ({
  id: uid(),
  title,
  rule: true,
  blocks,
  ...fields,
});

// Starting points offered by "Add section". Headings follow the resume language.
const withBullet = () => newEntry({ roles: [newRole({ bullets: [newBullet()] })] });
const skillsList = (lang) =>
  newList({
    plain: true,
    bullets: [newBullet(t("languages", lang)), newBullet(t("skillsLead", lang)), newBullet(t("interests", lang))],
  });

export const sectionPresets = [
  { label: "Experience", make: (lang) => newSection(t("experience", lang), [withBullet()]) },
  { label: "Education", make: (lang) => newSection(t("education", lang), [newEntry()]) },
  {
    label: "Certificates & Awards",
    make: (lang) => newSection(t("certificates", lang), [newList()]),
  },
  { label: "Skills & interests", make: (lang) => newSection(t("skills", lang), [skillsList(lang)]) },
  { label: "Projects", make: (lang) => newSection(t("projects", lang), [withBullet()]) },
  { label: "Volunteering", make: (lang) => newSection(t("volunteering", lang), [withBullet()]) },
  { label: "Blank (entries)", make: (lang) => newSection(t("newSection", lang), [newEntry()]) },
  { label: "Blank (bullet list)", make: (lang) => newSection(t("newSection", lang), [newList()]) },
];

export function blankResume(lang = "en") {
  return {
    lang,
    name: "",
    location: "",
    contacts: [{ id: uid(), value: "" }, { id: uid(), value: "" }],
    sections: [
      newSection(t("experience", lang), [withBullet()]),
      newSection(t("education", lang), [newEntry()]),
      newSection(t("certificates", lang), [newList()]),
      newSection(t("skills", lang), [skillsList(lang)]),
    ],
  };
}

// A fictional, fully filled-in resume that shows off every part of the format.
export function exampleResume(lang = "en") {
  return translateResume(exampleEn(), lang);
}

function exampleEn() {
  return {
    lang: "en",
    name: "Alex Lindqvist",
    location: "Stockholm, Sweden",
    contacts: [
      { id: uid(), value: "alex.lindqvist@example.com" },
      { id: uid(), value: "(+46) 70-123 45 67" },
    ],
    sections: [
      newSection("EXPERIENCE", [
        newEntry({
          org: "Nordic Insurance AB",
          location: "Head office, Stockholm",
          roles: [
            newRole({
              title: "Corporate Property and Liability, Student associate",
              start: "June 2025",
              end: "now",
              bullets: [
                newBullet("", "Part of the global insurance department"),
                newBullet("", "Daily work in internal systems and Microsoft 365 (Excel, PowerPoint)"),
              ],
            }),
            newRole({
              title: "Intern",
              start: "November 2024",
              end: "November 2024",
              bullets: [newBullet("", "Shadowed directors and team leads as part of the programme.")],
            }),
          ],
        }),
      ]),
      newSection("EDUCATION", [
        newEntry({
          org: "Uppsala University",
          location: "Uppsala, Sweden",
          roles: [
            newRole({
              title: "Master of Laws (LL.M.), Faculty of Law",
              start: "August 2026",
              end: "June 2031",
              details: "Thesis: Legal and compliance procedure for leveraged buyouts and bilateral debt structures.",
            }),
          ],
        }),
        newEntry({
          org: "Stockholm Upper Secondary School",
          location: "Stockholm",
          roles: [newRole({ title: "Economics programme", start: "August 2023", end: "June 2026" })],
        }),
        newEntry({
          org: "Cambridge IGCSE",
          roles: [
            newRole({
              bullets: [newBullet("Score:", "B+"), newBullet("Certificate ID:", "SE000/0000")],
            }),
          ],
        }),
      ]),
      newSection("CERTIFICATES & AWARDS", [
        newList({
          bullets: [
            newBullet(
              "Cambridge IGCSE",
              "course and certificate in advanced written and spoken English."
            ),
            newBullet(
              "Principal's Award for Academic Performance",
              "given to one student per year for outstanding academic results."
            ),
          ],
        }),
      ]),
      newSection("INTERESTS & SKILLS", [
        newList({
          plain: true,
          bullets: [
            newBullet("Languages:", "English and Swedish"),
            newBullet("Analytical skills:", "Excel modelling, financial statements"),
            newBullet("Activities:", "Student union board member"),
            newBullet("Interests:", "Golf"),
          ],
        }),
      ]),
    ],
  };
}

export function dateRange(role) {
  const start = role.start?.trim();
  const end = role.end?.trim();
  if (start && end) return `${start} – ${end}`;
  return start || end || "";
}

// "Languages:" + "English" → "Languages: English"; "Award" + "for…" → "Award – for…"
export function bulletSeparator(lead) {
  return /[:–—-]$/.test(lead.trim()) ? " " : " – ";
}

// Text used to label a resume tab and the PDF file name.
export function resumeLabel(resume) {
  return resume.name?.trim() || "Untitled resume";
}
