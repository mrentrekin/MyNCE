import { Content } from "../data.js?v=11";
import { Progress } from "../progress.js?v=11";
import { DOMAIN_ORDER, domainFor, domainGradient, domainTint, iconSvg } from "../domains.js?v=11";
import { esc, ui, ringSvg, fmtTime } from "../ui.js?v=11";

const LETTERS = ["A", "B", "C", "D", "E"];

const settings = {
  mode: "questions",       // questions | timed | categories | custom
  count: 10,               // number or null (All)
  timeSec: 300,            // null = none
  domains: new Set(),      // empty = all
};

function shuffle(a) { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; }

function availableCount() {
  const pool = settings.domains.size ? Content.quizQuestions.filter((q) => settings.domains.has(q.domain)) : Content.quizQuestions;
  return pool.length;
}

function buildPool() {
  let pool = settings.domains.size
    ? Content.quizQuestions.filter((q) => settings.domains.has(q.domain))
    : Content.quizQuestions;
  pool = shuffle(pool);
  if (settings.mode === "timed") return pool;
  if (settings.mode === "categories") return pool.slice(0, 25);
  const n = settings.count == null ? pool.length : settings.count;
  return pool.slice(0, n);
}

// ---------------- setup ----------------
export function renderQuiz(container) {
  const bank = Content.quizQuestions.length;
  const modes = [
    { id: "questions", t: "Questions", ic: "quiz" },
    { id: "timed", t: "Timed", ic: "progress" },
    { id: "categories", t: "Categories", ic: "quiz" },
    { id: "custom", t: "Custom", ic: "progress" },
  ];

  container.innerHTML = `
    <div class="scroll-pad" style="padding-bottom:210px">
      <h1 class="title">Quiz</h1>
      <p class="sub">Pick a mode and begin. Bank: ${bank} questions.</p>

      <div class="section-label">Mode</div>
      <div class="grid c2" id="mode-grid">
        ${modes.map((m) => `
          <button class="sq ${settings.mode === m.id ? "sel" : ""}" data-mode="${m.id}">
            <span class="sq-ic">${ui(m.ic, { size: 24 })}</span>
            <span class="sq-t">${m.t}</span>
          </button>`).join("")}
      </div>
      <div id="mode-opts"></div>
    </div>
    <div class="bottom-bar">
      <div class="summary" id="q-summary"></div>
      <button class="btn-primary" id="begin-btn">Begin →</button>
    </div>
  `;

  container.querySelectorAll("#mode-grid .sq").forEach((b) =>
    b.addEventListener("click", () => { settings.mode = b.dataset.mode; renderQuiz(container); }));
  container.querySelector("#begin-btn").addEventListener("click", () => startSession(container));

  renderModeOptions(container.querySelector("#mode-opts"));
  updateSummary(container);
}

function countGrid() {
  const opts = [{ v: 10, l: "10" }, { v: 25, l: "25" }, { v: 50, l: "50" }, { v: null, l: "All" }];
  return `<div class="section-label">Questions</div><div class="grid c3">
    ${opts.map((o) => `<button class="sq small ${settings.count === o.v ? "sel" : ""}" data-count="${o.v}"><span class="sq-t">${o.l}</span></button>`).join("")}
  </div>`;
}
function timeGrid(includeNone) {
  const opts = [...(includeNone ? [{ v: null, l: "None" }] : []), { v: 60, l: "1 min" }, { v: 300, l: "5 min" }, { v: 600, l: "10 min" }];
  return `<div class="section-label">Time</div><div class="grid c3">
    ${opts.map((o) => `<button class="sq small ${settings.timeSec === o.v ? "sel" : ""}" data-time="${o.v}"><span class="sq-t">${o.l}</span></button>`).join("")}
  </div>`;
}
function categoryGrid() {
  return `<div class="section-label">Categories</div><div class="grid c2">
    ${DOMAIN_ORDER.map((name) => {
      const d = domainFor(name);
      const sel = settings.domains.has(name);
      return `<button class="sq dom ${sel ? "sel" : ""}" data-dom="${esc(name)}" style="--dom-grad:${domainGradient(name)};${sel ? "" : `border:1px solid ${d.c1}33`}">
        <span class="sq-ic">${iconSvg(d.icon, { size: 22, color: sel ? "#fff" : d.c1 })}</span>
        <span class="sq-t">${esc(d.short)}</span>
      </button>`;
    }).join("")}
  </div><p class="sub" style="margin-top:8px">${availableCount()} questions available</p>`;
}

function renderModeOptions(host) {
  let html = "";
  if (settings.mode === "questions") html = countGrid();
  else if (settings.mode === "timed") html = `<p class="sub" style="margin-top:16px">Runs the full shuffled bank against the clock.</p>` + timeGrid(false);
  else if (settings.mode === "categories") html = categoryGrid();
  else if (settings.mode === "custom") html = categoryGrid() + countGrid() + timeGrid(true);
  host.innerHTML = html;

  host.querySelectorAll("[data-count]").forEach((b) => b.addEventListener("click", () => {
    settings.count = b.dataset.count === "null" ? null : +b.dataset.count;
    refresh(host);
  }));
  host.querySelectorAll("[data-time]").forEach((b) => b.addEventListener("click", () => {
    settings.timeSec = b.dataset.time === "null" ? null : +b.dataset.time;
    refresh(host);
  }));
  host.querySelectorAll("[data-dom]").forEach((b) => b.addEventListener("click", () => {
    const name = b.dataset.dom;
    if (settings.domains.has(name)) settings.domains.delete(name); else settings.domains.add(name);
    refresh(host);
  }));
}
function refresh(host) { renderModeOptions(host); updateSummary(host.closest("#view-quiz") || document); }

function updateSummary(scope) {
  const el = (scope.querySelector ? scope : document).querySelector("#q-summary");
  if (!el) return;
  let parts = [];
  if (settings.mode === "timed") parts.push(`Timed · ${settings.timeSec ? fmtTime(settings.timeSec) : "no limit"}`);
  else if (settings.mode === "categories") parts.push(`${settings.domains.size || "All"} categories · 25 questions`);
  else {
    parts.push(settings.count == null ? "All questions" : `${settings.count} questions`);
    if (settings.mode === "custom") {
      if (settings.domains.size) parts.push(`${settings.domains.size} categories`);
      if (settings.timeSec) parts.push(fmtTime(settings.timeSec));
    }
  }
  el.textContent = parts.join(" · ");
}

// ---------------- taking ----------------
function startSession(container) {
  const pool = buildPool();
  if (!pool.length) return;
  const timed = settings.mode === "timed" || (settings.mode === "custom" && settings.timeSec);
  const state = {
    pool, i: 0, answers: new Array(pool.length).fill(null),
    timed, remaining: timed ? (settings.timeSec || 300) : null, timer: null, finished: false,
  };
  renderTaking(container, state);
  if (timed) {
    state.timer = setInterval(() => {
      state.remaining -= 1;
      const t = container.querySelector("#q-timer"); if (t) t.textContent = fmtTime(state.remaining);
      const bar = container.querySelector("#q-bar>i");
      if (bar) bar.style.width = `${(1 - state.remaining / (settings.timeSec || 300)) * 100}%`;
      if (state.remaining <= 0) finishSession(container, state);
    }, 1000);
  }
}

function renderTaking(container, state) {
  const q = state.pool[state.i];
  const selected = state.answers[state.i];
  const last = state.i === state.pool.length - 1;
  const frac = state.timed ? (1 - state.remaining / (settings.timeSec || 300)) : (state.i + 1) / state.pool.length;

  container.innerHTML = `
    <div class="scroll-pad" style="min-height:100%;display:flex;flex-direction:column">
      <div class="q-topbar">
        <button class="pill red" id="q-end">End</button>
        ${state.timed ? `<span class="pill timer-chip">${ui("progress", { size: 14 })}<span id="q-timer">${fmtTime(state.remaining)}</span></span>` : "<span></span>"}
      </div>
      <div class="q-progress" id="q-bar"><i style="width:${frac * 100}%"></i></div>
      <div class="q-count">${state.timed ? `Question ${state.i + 1}` : `Question ${state.i + 1} of ${state.pool.length}`}</div>
      <div class="q-stem">${esc(q.text)}</div>
      <div id="q-opts" style="flex:1"></div>
      <button class="btn-primary" id="q-next" ${selected === null ? "disabled" : ""}>${last ? "Finish →" : "Next →"}</button>
    </div>
  `;
  const optsEl = container.querySelector("#q-opts");
  optsEl.innerHTML = q.options.map((o, idx) =>
    `<button class="opt glass ${selected === idx ? "sel" : ""}" data-i="${idx}"><span class="letter">${LETTERS[idx]}</span><span>${esc(o)}</span></button>`).join("");
  optsEl.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
    state.answers[state.i] = +b.dataset.i;
    renderTaking(container, state);
  }));

  container.querySelector("#q-end").addEventListener("click", () => {
    if (confirm("End quiz? Your answers so far will be scored.")) finishSession(container, state);
  });
  container.querySelector("#q-next").addEventListener("click", () => {
    if (state.answers[state.i] === null) return;
    if (last) finishSession(container, state);
    else { state.i += 1; renderTaking(container, state); }
  });
}

function finishSession(container, state) {
  if (state.finished) return;
  state.finished = true;
  if (state.timer) clearInterval(state.timer);
  // record answered questions
  let correct = 0, answered = 0;
  state.answers.forEach((sel, idx) => {
    if (sel === null) return;
    answered++;
    const q = state.pool[idx];
    const ok = sel === q.correctIndex;
    if (ok) correct++;
    Progress.recordAnswer(q.domain, ok);
  });
  renderResults(container, state, { correct, answered });
}

function renderResults(container, state, { correct, answered }) {
  const total = state.pool.length;
  const incorrect = answered - correct;
  const pct = answered ? Math.round((correct / answered) * 100) : 0;

  const reviews = state.pool.map((q, idx) => {
    const sel = state.answers[idx];
    const ok = sel === q.correctIndex;
    return `<div class="review-item">
      <span class="tag ${ok ? "ok" : "no"}">Q${idx + 1} · ${sel === null ? "Skipped" : ok ? "Correct" : "Incorrect"}</span>
      <p style="margin:6px 0;line-height:1.4">${esc(q.text)}</p>
      ${!ok ? `<p style="font-size:14px;color:var(--text)"><b>Answer:</b> ${esc(q.options[q.correctIndex] || "")}</p>` : ""}
      ${q.explanation ? `<p style="font-size:14px;color:var(--text-3);margin-top:4px">${esc(q.explanation)}</p>` : ""}
    </div>`;
  }).join("");

  container.innerHTML = `
    <div class="scroll-pad results-wrap" style="background:#fff;min-height:100%">
      <h1 style="font-size:28px;font-weight:800;margin:6px 0 4px">Quiz Complete</h1>
      <div class="ring-wrap">${ringSvg({ size: 160, stroke: 10, frac: pct / 100, center: `<div style='text-align:center'><div style='font-size:36px;font-weight:800'>${pct}%</div><div style='font-size:13px;color:var(--text-2)'>Score</div></div>` })}</div>
      <div class="stat-row">
        <div class="stat-box"><div class="v" style="color:var(--ok-green)">${correct}</div><div class="l">Correct</div></div>
        <div class="stat-box"><div class="v" style="color:var(--end-red)">${incorrect}</div><div class="l">Incorrect</div></div>
        <div class="stat-box"><div class="v">${answered}/${total}</div><div class="l">Answered</div></div>
      </div>
      <div class="section-label">Review</div>
      ${reviews}
      <button class="btn-primary" id="q-done" style="margin-top:20px">Done</button>
    </div>
  `;
  container.querySelector("#q-done").addEventListener("click", () => renderQuiz(container));
}
