/** One original icon set. Each glyph is used for a single control. */

const PATHS: Record<string, string> = {
  gold: `<circle cx="12" cy="12" r="7" fill="#e6c56a" stroke="#6b4e16" stroke-width="1.4"/><path d="M12 8v8M9.5 10.5h5" stroke="#6b4e16" stroke-width="1.2"/>`,
  science: `<path d="M9 4h6v3a4 4 0 0 1-2 3.4V16h3v2H8v-2h3v-5.6A4 4 0 0 1 9 7V4z" fill="#9fd0ff"/>`,
  culture: `<path d="M5 17c2-7 5-10 7-10s5 3 7 10" fill="none" stroke="#e7c2d4" stroke-width="1.6"/><circle cx="12" cy="7" r="2" fill="#e7c2d4"/>`,
  faith: `<path d="M12 3v18M7 8h10" stroke="#f0e2b0" stroke-width="1.8"/>`,
  mood: `<circle cx="12" cy="12" r="7" fill="none" stroke="#e6c56a" stroke-width="1.5"/><path d="M8.5 13.5c1.2 1.6 5.8 1.6 7 0" fill="none" stroke="#e6c56a" stroke-width="1.4"/><circle cx="9.2" cy="10" r="0.9" fill="#e6c56a"/><circle cx="14.8" cy="10" r="0.9" fill="#e6c56a"/>`,
  law: `<path d="M12 4v14M6 8h12M8 8l-2 6h4L8 8zm8 0l-2 6h4l-2-6z" fill="none" stroke="#f0e2b0" stroke-width="1.4"/>`,
  domestic: `<path d="M4 11l8-6 8 6v8H4z" fill="none" stroke="#f0e2b0" stroke-width="1.5"/><path d="M10 19v-5h4v5" fill="none" stroke="#f0e2b0" stroke-width="1.4"/>`,
  trade: `<path d="M4 15h16M7 15V9h4v6M13 15V7h4v8" fill="none" stroke="#e6c56a" stroke-width="1.5"/><circle cx="8" cy="18" r="1.4" fill="#e6c56a"/><circle cx="16" cy="18" r="1.4" fill="#e6c56a"/>`,
  military: `<path d="M5 19l6-6M13 5l6 6-8 8-6-6zM19 19l-6-6M11 5L5 11l8 8 6-6z" fill="none" stroke="#f0e2b0" stroke-width="1.5"/>`,
  foreign: `<circle cx="12" cy="12" r="8" fill="none" stroke="#d7c4a2" stroke-width="1.5"/><path d="M4 12h16M12 4c2.4 2.6 2.4 13.4 0 16M12 4c-2.4 2.6-2.4 13.4 0 16" fill="none" stroke="#d7c4a2" stroke-width="1.2"/>`,
  creed: `<path d="M6 5h12v14H6z" fill="none" stroke="#e7c2d4" stroke-width="1.5"/><path d="M9 9h6M9 12h6M9 15h4" stroke="#e7c2d4" stroke-width="1.2"/>`,
  research: `<circle cx="11" cy="11" r="5.5" fill="none" stroke="#9fd0ff" stroke-width="1.6"/><path d="M15 15l4 4" stroke="#9fd0ff" stroke-width="1.8"/>`,
  rite: `<path d="M12 3l2.2 6.2H21l-5.2 3.8 2 6.2L12 15.8 6.2 19.2l2-6.2L3 9.2h6.8z" fill="#f0e2b0"/>`,
  institutions: `<path d="M3 19h18M5 19V9M9.5 19V9M14.5 19V9M19 19V9M4 9h16M12 4l8 5H4z" fill="none" stroke="#d7c4a2" stroke-width="1.4"/>`,
  people: `<circle cx="9" cy="9" r="2.4" fill="#f0e2b0"/><circle cx="15.5" cy="10" r="2" fill="#f0e2b0"/><path d="M4.5 18c.6-3 2.4-4.5 4.5-4.5S13 15 13.6 18M13 18c.4-2.2 1.6-3.4 3.2-3.4 1.5 0 2.6 1 3 3.4" fill="none" stroke="#f0e2b0" stroke-width="1.3"/>`,
  menu: `<path d="M5 7h14M5 12h14M5 17h14" stroke="#f0e2b0" stroke-width="1.7"/>`,
  food: `<path d="M12 4c3 4 5 6 5 9a5 5 0 1 1-10 0c0-3 2-5 5-9z" fill="#d7c46a"/>`,
  prod: `<path d="M5 16l4-8 3 4 3-6 4 10H5z" fill="#c4a36a"/>`,
  city: `<path d="M4 19V10h5v9M10 19V6h5v13M16 19v-7h4v7" fill="#e6c56a"/>`,
  grow: `<path d="M12 19V8M12 8c-3 0-5-2-5-4 3 0 5 2 5 4zm0 3c3 0 5-2 5-4-3 0-5 2-5 4z" fill="none" stroke="#8fbf6a" stroke-width="1.5"/>`,
  techdone: `<path d="M5 12l4 4 10-10" fill="none" stroke="#9fd0ff" stroke-width="2"/>`,
  orders: `<path d="M6 5h9l3 3v11H6z" fill="none" stroke="#f0e2b0" stroke-width="1.5"/><path d="M9 11h6M9 14h4" stroke="#f0e2b0" stroke-width="1.3"/>`,
  enemy: `<path d="M12 4l8 14H4z" fill="none" stroke="#e07a62" stroke-width="1.6"/><path d="M12 9v4M12 15.5v.5" stroke="#e07a62" stroke-width="1.6"/>`,
  diplo: `<path d="M4 8h7v8H4zM13 8h7v8h-7z" fill="none" stroke="#d7c4a2" stroke-width="1.4"/><path d="M11 12h2" stroke="#d7c4a2" stroke-width="1.4"/>`,
  built: `<path d="M4 18h16M7 18V9l5-4 5 4v9" fill="none" stroke="#e6c56a" stroke-width="1.5"/>`,
  found: `<path d="M4 18V9l8-5 8 5v9H4z" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  job: `<path d="M4 16l6-6 2 2-6 6H4v-2zm8-8l2-2 3 3-2 2" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  fortify: `<path d="M5 18V8h3V5h3v3h2V5h3v3h3v10z" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  move: `<path d="M5 12h12M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.7"/>`,
  sleep: `<path d="M16 6a6 6 0 1 1-8 8 5 5 0 0 0 8-8z" fill="currentColor"/>`,
  skip: `<path d="M7 6v12l8-6z" fill="currentColor"/>`,
  wake: `<circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2" stroke="currentColor"/>`,
  raid: `<circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8l8 8" stroke="currentColor"/>`,
  pillage: `<path d="M12 4c2 3 4 4 4 7a4 4 0 1 1-8 0c0-3 2-4 4-7z" fill="currentColor"/>`,
  embark: `<path d="M3 14c2 2 4 2 6 0s4-2 6 0 4 2 6 0" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  disband: `<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="1.7"/>`,
  "auto-explore": `<circle cx="11" cy="11" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M15 15l4 4" stroke="currentColor" stroke-width="1.6"/>`,
  promo: `<path d="M12 4l2 5h5l-4 3 1.5 5L12 14l-4.5 3L9 12 5 9h5z" fill="none" stroke="#e6c56a" stroke-width="1.4"/>`,
  wheat: `<path d="M12 20V6M12 8c-2-1-3-3-3-5 2 1 3 3 3 5zm0 3c2-1 3-3 3-5-2 1-3 3-3 5z" fill="none" stroke="#e6c56a" stroke-width="1.3"/>`,
  horses: `<path d="M5 16c2-6 5-8 9-7l3-3 1 3-2 2c1 3-1 6-4 7H7z" fill="none" stroke="#e6c56a" stroke-width="1.4"/>`,
  iron: `<path d="M6 16l6-10 6 10H6z" fill="#9aa3ad"/>`,
  fish: `<path d="M4 12c4-4 10-4 14 0-4 4-10 4-14 0z" fill="#d8e6ee"/><path d="M18 12l3-2v4z" fill="#d8e6ee"/>`,
};

export function icon(name: string) {
  const body = PATHS[name] ?? PATHS.job;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

export function noteKind(text: string) {
  const t = text.toLowerCase();
  if (/found|grows to|grew/.test(t)) return "city";
  if (/research|discovered|known/.test(t)) return "techdone";
  if (/order|needs/.test(t)) return "orders";
  if (/war|sighted|attack|brigand|enemy/.test(t)) return "enemy";
  if (/peace|met |diplom|treaty|union/.test(t)) return "diplo";
  if (/built|complete|finished|produced/.test(t)) return "built";
  if (/disband|treasury|gold/.test(t)) return "gold";
  return "orders";
}
