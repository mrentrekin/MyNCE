// The six NCE domains — mirrors MyNCE/Models/NCEDomain.swift.
// Domain identity is the exact display-name string, matched across
// quizQuestions.domain, dailyQuestions.category, vignettes.domain, and
// UserProgress.domainStats[].domainName.

export const DOMAINS = [
  { name: "Professional Practice and Ethics", short: "Ethics & Practice", examPercent: 12, icon: "shield-check", c1: "#5C6BF0", c2: "#7D8CFF" },
  { name: "Intake, Assessment, and Diagnosis", short: "Assessment & Diagnosis", examPercent: 12, icon: "clipboard", c1: "#17B8A6", c2: "#42D9C2" },
  { name: "Areas of Clinical Focus", short: "Clinical Focus", examPercent: 25, icon: "brain", c1: "#F0708A", c2: "#FF9EAD" },
  { name: "Treatment Planning", short: "Treatment Planning", examPercent: 9, icon: "map", c1: "#F2A354", c2: "#FFC77D" },
  { name: "Counseling Skills and Interventions", short: "Skills & Interventions", examPercent: 30, icon: "chat", c1: "#A36BF0", c2: "#C99EFF" },
  { name: "Core Counseling Attributes", short: "Core Attributes", examPercent: 12, icon: "sparkles", c1: "#DBA329", c2: "#F5CC66" },
];

const FALLBACK = { name: "", short: "General", examPercent: 0, icon: "book", c1: "#737F99", c2: "#99A3B8" };

// Narrative / exam order (Learn rail, Quiz categories).
export const DOMAIN_ORDER = DOMAINS.map((d) => d.name);

// Alphabetical order (Progress list + domainStats seeding) — matches
// SampleData.domainNames in the app.
export const DOMAIN_NAMES_ALPHA = [
  "Areas of Clinical Focus",
  "Core Counseling Attributes",
  "Counseling Skills and Interventions",
  "Intake, Assessment, and Diagnosis",
  "Professional Practice and Ethics",
  "Treatment Planning",
];

export function domainFor(name) {
  return DOMAINS.find((d) => d.name === name) || { ...FALLBACK, name: name || "" };
}

export function domainGradient(name) {
  const d = domainFor(name);
  return `linear-gradient(135deg, ${d.c1}, ${d.c2})`;
}

export function domainTint(name) {
  return domainFor(name).c1;
}

// Simple inline-SVG icon set keyed by the domain icon name (and a few UI icons).
const ICONS = {
  "shield-check": '<path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/><path d="M9 12l2 2 4-4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2.5" width="6" height="3.5" rx="1.2" fill="#fff" opacity="0.9"/><path d="M8 11h8M8 15h5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
  brain: '<path d="M12 5a3 3 0 00-3 3 3 3 0 00-1 5.8V17a2 2 0 002 2h4a2 2 0 002-2v-3.2A3 3 0 0015 8a3 3 0 00-3-3z"/>',
  map: '<path d="M9 4L4 6v14l5-2 6 2 5-2V4l-5 2-6-2z"/><path d="M9 4v14M15 6v14" stroke="#fff" stroke-width="1.3" opacity="0.8"/>',
  chat: '<path d="M4 6a2 2 0 012-2h9a2 2 0 012 2v6a2 2 0 01-2 2H9l-4 3v-3H6a2 2 0 01-2-2V6z"/>',
  sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"/><path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14z"/>',
  book: '<path d="M5 4h9a3 3 0 013 3v13H8a3 3 0 00-3 3V4z"/>',
};

export function iconSvg(name, { size = 20, color = "#fff" } = {}) {
  const body = ICONS[name] || ICONS.book;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" aria-hidden="true">${body}</svg>`;
}
