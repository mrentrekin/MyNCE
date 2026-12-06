// Small UI helpers shared across views.

export function h(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// SVG progress ring. frac 0..1. Returns markup string.
export function ringSvg({ size = 68, stroke = 7, frac = 0, color = "#0a0a09", center = "", label = "" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, frac)));
  const cx = size / 2;
  return `
  <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
    <div style="position:relative;width:${size}px;height:${size}px">
      <svg class="ring" width="${size}" height="${size}">
        <circle class="bg" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke-width="${stroke}"/>
        <circle class="fg" cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
      </svg>
      ${center ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600">${center}</div>` : ""}
    </div>
    ${label ? `<div class="rl">${label}</div>` : ""}
  </div>`;
}

// Simple icon set for UI chrome (tabs, play, etc.)
export const UI_ICONS = {
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1v-8z"/>',
  book: '<path d="M5 4h9a3 3 0 013 3v13H8a3 3 0 00-3 3V4z"/>',
  quiz: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  progress: '<rect x="4" y="11" width="4" height="9" rx="1.5"/><rect x="10" y="6" width="4" height="14" rx="1.5"/><rect x="16" y="9" width="4" height="11" rx="1.5"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  resources: '<rect x="4" y="5" width="16" height="12" rx="2"/><path d="M10 9l5 3-5 3z" fill="#fff"/>',
  person: '<path d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0z"/>',
  bookmark: '<path d="M7 4h10a1 1 0 011 1v15l-6-4-6 4V5a1 1 0 011-1z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0012 0M12 17v3" fill="none" stroke="#A36BF0" stroke-width="2" stroke-linecap="round"/>',
  search: '<circle cx="11" cy="11" r="6" fill="none" stroke="#000" stroke-width="2"/><path d="M16 16l4 4" stroke="#000" stroke-width="2" stroke-linecap="round"/>',
  playCircle: '<circle cx="12" cy="12" r="11" fill="#fff"/><path d="M10 8v8l6-4z" fill="#F0545F"/>',
};
export function ui(name, { size = 22, color = "currentColor" } = {}) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}" aria-hidden="true">${UI_ICONS[name] || UI_ICONS.book}</svg>`;
}

// Sheet (full-screen modal). Returns a close() fn.
export function openSheet(innerHtml, { full = true } = {}) {
  const host = document.getElementById("sheet-host");
  const backdrop = h(`<div class="sheet-backdrop"><div class="sheet ${full ? "full" : ""}">${innerHtml}</div></div>`);
  host.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
  return { el: backdrop, close };
}

export function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
