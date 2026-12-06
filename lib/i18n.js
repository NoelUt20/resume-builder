// English ⇄ Swedish for the words the builder itself puts on a resume:
// section headings, bullet labels, sub-headings and month names. Anything
// the user typed that isn't one of these is left alone.

export const LANGUAGES = [
  { code: "en", label: "EN", name: "English" },
  { code: "sv", label: "SV", name: "Svenska" },
];

export const TERMS = {
  // section headings
  experience: { en: "EXPERIENCE", sv: "ERFARENHET" },
  education: { en: "EDUCATION", sv: "UTBILDNING" },
  certificates: { en: "CERTIFICATES & AWARDS", sv: "CERTIFIKAT & UTMÄRKELSER" },
  skills: { en: "INTERESTS & SKILLS", sv: "INTRESSEN & FÄRDIGHETER" },
  projects: { en: "PROJECTS", sv: "PROJEKT" },
  volunteering: { en: "VOLUNTEERING", sv: "IDEELLT ENGAGEMANG" },
  newSection: { en: "NEW SECTION", sv: "NY SEKTION" },
  // bullet labels and sub-headings
  languages: { en: "Languages:", sv: "Språk:" },
  skillsLead: { en: "Skills:", sv: "Färdigheter:" },
  analytical: { en: "Analytical skills:", sv: "Analytiska färdigheter:" },
  activities: { en: "Activities:", sv: "Aktiviteter:" },
  interests: { en: "Interests:", sv: "Intressen:" },
  awards: { en: "Awards:", sv: "Utmärkelser:" },
  certificatesLead: { en: "Certificates:", sv: "Certifikat:" },
  score: { en: "Score:", sv: "Betyg:" },
  grade: { en: "Grade:", sv: "Betyg:" },
  certificateId: { en: "Certificate ID:", sv: "Certifikat-ID:" },
};

export const t = (key, lang = "en") => TERMS[key]?.[lang] ?? TERMS[key]?.en ?? key;

// Placeholder text on the preview (screen only).
export const PLACEHOLDERS = {
  en: {
    name: "Your Name",
    location: "City, Country",
    contacts: "email@example.com | phone",
    org: "Organisation / school",
    role: "Role / degree",
    dates: "Start – End",
    bullet: "Bullet point",
    section: "SECTION",
  },
  sv: {
    name: "Ditt namn",
    location: "Ort, Land",
    contacts: "e-post@exempel.se | telefon",
    org: "Organisation / skola",
    role: "Roll / examen",
    dates: "Start – Slut",
    bullet: "Punkt",
    section: "SEKTION",
  },
};

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  sv: ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"],
};
const SHORT = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  sv: ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
};
const NOW = { en: "now", sv: "nu" };

const norm = (s) => s.trim().toLocaleLowerCase("sv");

// Keep the user's capitalisation: "Augusti" → "August", "august" → "august".
function matchCase(source, word) {
  return source[0] === source[0].toLocaleUpperCase("sv")
    ? word[0].toLocaleUpperCase("sv") + word.slice(1)
    : word[0].toLocaleLowerCase("sv") + word.slice(1);
}

// A known term in any language → the same term in `to`; otherwise unchanged.
function translateTerm(text, to) {
  if (!text?.trim()) return text;
  const n = norm(text);
  for (const term of Object.values(TERMS)) {
    if (Object.values(term).some((v) => norm(v) === n)) return term[to];
  }
  return text;
}

function translateDate(text, to) {
  if (!text?.trim()) return text;
  const words = Object.entries({ ...MONTHS }).flatMap(([lang, list]) =>
    list.map((w, i) => ({ w, i, lang, full: true }))
  );
  const shorts = Object.entries(SHORT).flatMap(([lang, list]) => list.map((w, i) => ({ w, i, lang, full: false })));
  return text.replace(/\p{L}+/gu, (token) => {
    const n = token.toLocaleLowerCase("sv");
    if (n === "now" || n === "nu" || n === "present" || n === "pågående") return matchCase(token, NOW[to]);
    const full = words.find((m) => m.w.toLocaleLowerCase("sv") === n);
    if (full) return matchCase(token, MONTHS[to][full.i]);
    const short = shorts.find((m) => m.w.toLocaleLowerCase("sv") === n);
    if (short) return matchCase(token, SHORT[to][short.i]);
    return token;
  });
}

const translateBullets = (bullets, to) => bullets.map((b) => ({ ...b, lead: translateTerm(b.lead, to) }));

export function translateResume(resume, to) {
  return {
    ...resume,
    lang: to,
    sections: resume.sections.map((section) => ({
      ...section,
      title: translateTerm(section.title, to),
      blocks: section.blocks.map((block) =>
        block.type === "list"
          ? { ...block, heading: translateTerm(block.heading, to), bullets: translateBullets(block.bullets, to) }
          : {
              ...block,
              roles: block.roles.map((role) => ({
                ...role,
                start: translateDate(role.start, to),
                end: translateDate(role.end, to),
                bullets: translateBullets(role.bullets, to),
              })),
            }
      ),
    })),
  };
}
