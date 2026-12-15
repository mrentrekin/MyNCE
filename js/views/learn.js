import { Content } from "../data.js?v=11";
import { Progress } from "../progress.js?v=11";
import { DOMAIN_ORDER, domainFor, domainTint, iconSvg } from "../domains.js?v=11";
import { esc, ui, openSheet } from "../ui.js?v=11";
import { openLesson } from "./today.js?v=11";

let selectedDomain = null; // null = all
let searchTerm = "";

function vignettesForDomain(name) {
  return Content.vignettes.filter((v) => v.domain === name);
}

export function renderLearn(container) {
  const total = Content.vignettes.length;

  const rail = DOMAIN_ORDER.map((name) => {
    const d = domainFor(name);
    const items = vignettesForDomain(name);
    const done = items.filter((v) => Progress.isVignetteComplete(v.id)).length;
    const sel = selectedDomain === name;
    const frac = items.length ? done / items.length : 0;
    return `
      <button class="dom-card glass ${sel ? "sel" : ""}" data-dom="${esc(name)}"
        style="${sel ? `box-shadow:0 10px 26px ${d.c1}44;border:2px solid ${d.c1}` : ""}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="dom-ic" style="background:${d.c1}22">${iconSvg(d.icon, { size: 20, color: d.c1 })}</span>
          <span class="dom-pct">${d.examPercent}%</span>
        </div>
        <div class="dt">${esc(d.short)}</div>
        <div class="dpbar" style="height:5px"><i style="width:${frac * 100}%;background:${d.c1}"></i></div>
        <div class="dmeta">${items.length ? `${done}/${items.length} done` : "No lessons yet"}</div>
      </button>`;
  }).join("");

  let list = Content.vignettes;
  if (selectedDomain) list = list.filter((v) => v.domain === selectedDomain);
  if (searchTerm) list = list.filter((v) => v.title.toLowerCase().includes(searchTerm.toLowerCase()));

  const rows = list.map((v) => {
    const d = domainFor(v.domain);
    const done = Progress.isVignetteComplete(v.id);
    return `
      <button class="lesson-row glass" data-vig="${esc(v.id)}">
        <span class="lesson-bar" style="background:linear-gradient(${d.c1},${d.c2})"></span>
        <span class="dom-ic" style="width:30px;height:30px;background:${d.c1}22">${iconSvg(d.icon, { size: 16, color: d.c1 })}</span>
        <span style="min-width:0">
          <span class="llabel" style="color:${d.c1}">${esc(d.short)}</span>
          <span class="ltitle" style="display:block">${esc(v.title)}</span>
        </span>
        ${done ? `<span class="check">${ui("quiz", { size: 18, color: "var(--ok-green)" })}</span>` : ""}
      </button>`;
  }).join("") || `<p class="sub" style="text-align:center;padding:30px 0">No lessons found.</p>`;

  container.innerHTML = `
    <div style="display:flex;align-items:flex-start;justify-content:space-between">
      <div>
        <h1 class="title">Learn</h1>
        <p class="sub">${total} lessons across 6 domains</p>
      </div>
      <button class="avatar" id="saved-btn" style="background:rgba(0,0,0,.05);width:44px;height:44px" aria-label="Saved lessons">${ui("bookmark", { size: 20, color: "#0a0a09" })}</button>
    </div>
    <div class="dom-rail" style="margin-top:14px">${rail}</div>
    <input class="search" id="learn-search" placeholder="Search lessons…" value="${esc(searchTerm)}" />
    ${selectedDomain ? `<div style="display:flex;align-items:center;justify-content:space-between;margin:4px 0 10px"><b>${esc(domainFor(selectedDomain).short)}</b><button class="pill" id="clear-dom">Show all</button></div>` : ""}
    <div>${rows}</div>
  `;

  container.querySelectorAll("[data-dom]").forEach((b) => b.addEventListener("click", () => {
    selectedDomain = selectedDomain === b.dataset.dom ? null : b.dataset.dom;
    renderLearn(container);
  }));
  container.querySelector("#clear-dom")?.addEventListener("click", () => { selectedDomain = null; renderLearn(container); });
  const search = container.querySelector("#learn-search");
  search.addEventListener("input", () => {
    searchTerm = search.value;
    // light re-render preserving focus
    const pos = search.selectionStart;
    renderLearn(container);
    const s2 = container.querySelector("#learn-search"); s2.focus(); s2.setSelectionRange(pos, pos);
  });
  container.querySelectorAll("[data-vig]").forEach((b) => b.addEventListener("click", () => {
    const v = Content.vignettes.find((x) => x.id === b.dataset.vig);
    openVignette(v, () => renderLearn(container));
  }));
  container.querySelector("#saved-btn").addEventListener("click", () => openSavedLibrary());
}

function openVignette(v, onClose) {
  if (!v || !v.cards.length) return;
  let i = 0;
  const d = domainFor(v.domain);
  const { el, close } = openSheet(`
    <div class="sheet-head">
      <button class="pill" id="v-close">Close</button>
      <span class="sheet-title">${esc(d.short)}</span>
      <span style="width:54px"></span>
    </div>
    <div class="sheet-body" style="display:flex;flex-direction:column">
      <p class="llabel" style="color:${d.c1};margin:6px 0">${esc(d.short)}</p>
      <h1 style="font-size:22px;font-weight:800;margin-bottom:16px">${esc(v.title)}</h1>
      <div class="vig-card" id="v-card" style="flex:1"></div>
      <div class="dots" id="v-dots"></div>
      <button class="btn-primary" id="v-next"></button>
    </div>
  `);
  const cardEl = el.querySelector("#v-card");
  const dotsEl = el.querySelector("#v-dots");
  const nextBtn = el.querySelector("#v-next");
  function paint() {
    cardEl.textContent = v.cards[i];
    dotsEl.innerHTML = v.cards.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
    nextBtn.textContent = i === v.cards.length - 1 ? "Finish →" : "Next →";
  }
  nextBtn.addEventListener("click", () => {
    if (i === v.cards.length - 1) { Progress.markVignetteComplete(v.id); close(); onClose && onClose(); }
    else { i++; paint(); }
  });
  el.querySelector("#v-close").addEventListener("click", () => { close(); onClose && onClose(); });
  paint();
}

function openSavedLibrary() {
  let showSaved = false;
  const { el, close } = openSheet(`
    <div class="sheet-head">
      <button class="pill" id="sl-close">Done</button>
      <span class="sheet-title">Lessons</span>
      <button class="pill" id="sl-filter">All</button>
    </div>
    <div class="sheet-body"><input class="search" id="sl-search" placeholder="Search lessons…" /><div id="sl-list"></div></div>
  `);
  const listEl = el.querySelector("#sl-list");
  const searchEl = el.querySelector("#sl-search");
  const filterBtn = el.querySelector("#sl-filter");
  function paint() {
    let items = Content.dailyLessons;
    if (showSaved) items = items.filter((l) => Progress.isSavedLesson(l.id));
    const term = searchEl.value.toLowerCase();
    if (term) items = items.filter((l) => l.title.toLowerCase().includes(term) || l.body.toLowerCase().includes(term));
    listEl.innerHTML = items.map((l) => `
      <button class="lesson-row glass" data-lesson="${esc(l.id)}">
        <span class="dom-ic" style="width:30px;height:30px;background:rgba(0,0,0,.05)">${ui("book", { size: 16, color: "#0a0a09" })}</span>
        <span style="min-width:0"><span class="ltitle" style="display:block">${esc(l.title)}</span><span class="sub" style="display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden">${esc(l.preview)}</span></span>
        ${Progress.isSavedLesson(l.id) ? `<span class="check">★</span>` : ""}
      </button>`).join("") || `<p class="sub" style="text-align:center;padding:30px">${showSaved ? "No saved lessons yet." : "No lessons found."}</p>`;
    listEl.querySelectorAll("[data-lesson]").forEach((b) => b.addEventListener("click", () => {
      const l = Content.dailyLessons.find((x) => x.id === b.dataset.lesson);
      openLesson(l);
    }));
  }
  filterBtn.addEventListener("click", () => { showSaved = !showSaved; filterBtn.textContent = showSaved ? "Saved" : "All"; paint(); });
  searchEl.addEventListener("input", paint);
  el.querySelector("#sl-close").addEventListener("click", close);
  paint();
}
