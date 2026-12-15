import { Content, todaysQuestion, todaysQuote, todaysLesson } from "../data.js?v=11";
import { Progress, todayKey } from "../progress.js?v=11";
import { auth } from "../firebase.js?v=11";
import { displayNameFor, signOut } from "../auth.js?v=11";
import { domainTint } from "../domains.js?v=11";
import { h, esc, ui, openSheet } from "../ui.js?v=11";
import {
  applyBackground, savedBackground, saveBackground,
  backgroundOptions, sameChoice,
} from "../background.js?v=11";

// Compact month grid for the Calendar card: current month, today highlighted,
// days with a recorded daily question marked complete.
function monthGrid() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const startWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const records = Progress.data.dailyQuestionRecords || {};
  const tKey = todayKey();
  const wd = ["S", "M", "T", "W", "T", "F", "S"].map((w) => `<span class="cg-wd">${w}</span>`).join("");
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(`<span class="cg-cell empty"></span>`);
  for (let d = 1; d <= daysInMonth; d++) {
    const key = todayKey(new Date(year, month, d));
    const isToday = key === tKey;
    const done = !!records[key];
    cells.push(`<span class="cg-cell ${isToday ? "today" : ""} ${done ? "done" : ""}">${d}</span>`);
  }
  return `<div class="cal-grid"><div class="cg-head">${wd}</div><div class="cg-days">${cells.join("")}</div></div>`;
}

export function renderToday(container) {
  const user = auth.currentUser;
  const name = displayNameFor(user);
  const q = todaysQuote();
  const dq = todaysQuestion();
  const dl = todaysLesson();
  const month = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const didDaily = Progress.didDailyQuestionToday();

  container.innerHTML = `
    <div class="home-head">
      <div>
        <div class="hi">Welcome back,</div>
        <div class="name">${esc(name)}</div>
      </div>
      <button class="avatar" id="avatar-btn" aria-label="Profile">${ui("person", { size: 24, color: "#fff" })}</button>
    </div>

    ${q ? `
      <div class="quote-card glass">
        <div class="mark">&ldquo;</div>
        <div class="q">${esc(q.text)}</div>
        <div class="by">— ${esc(q.author || "Unknown")}</div>
      </div>` : ""}

    <div class="today-cards">
      <div class="tcard glass">
        <div class="tc-label">${ui("progress", { size: 16 })} ${esc(month)}</div>
        ${monthGrid()}
      </div>

      ${dq ? `
      <button class="tcard glass" id="daily-q">
        <div class="tc-label ${didDaily ? "done" : ""}">${ui("quiz", { size: 16 })} Daily Question${didDaily ? " ✓" : ""}</div>
        <div class="tc-body">${esc(dq.text)}</div>
        <div class="tc-cta">${didDaily ? "Review" : "Answer"} →</div>
      </button>` : `<div class="tcard glass"><div class="tc-label">${ui("quiz", { size: 16 })} Daily Question</div><div class="tc-body">Check back soon.</div></div>`}

      ${dl ? `
      <button class="tcard glass" id="daily-l">
        <div class="tc-label">${ui("book", { size: 16 })} Daily Lesson</div>
        <div class="tc-title">${esc(dl.title)}</div>
        <div class="tc-body">${esc(dl.preview)}</div>
        <div class="tc-cta">Read →</div>
      </button>` : `<div class="tcard glass"><div class="tc-label">${ui("book", { size: 16 })} Daily Lesson</div><div class="tc-body">Check back soon.</div></div>`}
    </div>
  `;

  container.querySelector("#avatar-btn")?.addEventListener("click", openProfile);
  container.querySelector("#daily-q")?.addEventListener("click", () => openDailyQuestion(dq, () => renderToday(container)));
  container.querySelector("#daily-l")?.addEventListener("click", () => openLesson(dl));
}

// ---- Daily question flow ----
export function openDailyQuestion(q, onClose) {
  if (!q) return;
  const existing = Progress.dailyRecord();
  let selected = existing ? existing.selectedIndex : null;
  let revealed = !!existing;

  const { el, close } = openSheet(`
    <div class="sheet-head">
      <button class="pill red" id="dq-close">Close</button>
      <span class="sheet-title">Daily Question</span>
      <span style="width:54px"></span>
    </div>
    <div class="sheet-body" id="dq-body"></div>
  `);
  el.querySelector("#dq-close").addEventListener("click", () => { close(); onClose && onClose(); });

  const body = el.querySelector("#dq-body");
  function paint() {
    const letters = ["A", "B", "C", "D", "E"];
    const opts = q.options.map((o, i) => {
      let cls = "opt glass";
      if (revealed) {
        if (i === q.correctIndex) cls += " correct";
        else if (i === selected) cls += " wrong";
      } else if (i === selected) cls += " sel";
      return `<button class="${cls}" data-i="${i}" ${revealed ? "disabled" : ""}><span class="letter">${letters[i]}</span><span>${esc(o)}</span></button>`;
    }).join("");

    const banner = revealed ? (() => {
      const ok = selected === q.correctIndex;
      return `<div class="row" style="padding:12px 14px;margin-bottom:14px;border-radius:14px;background:${ok ? "rgba(47,158,88,.1)" : "rgba(230,64,71,.1)"};color:${ok ? "var(--ok-green)" : "var(--end-red)"};font-weight:600">${ok ? "Correct" : "Not quite"}</div>`;
    })() : "";

    body.innerHTML = `
      <p style="font-size:14px;color:var(--text-2);margin:8px 0 6px">Today's question</p>
      <h2 class="q-stem">${esc(q.text)}</h2>
      ${banner}
      ${opts}
      ${revealed
        ? `<div class="glass row" style="padding:16px;border-radius:16px;margin-top:8px"><b>Explanation</b><p style="margin-top:8px;line-height:1.55;color:var(--text)">${esc(q.explanation || "")}</p></div>
           <p style="color:var(--text-3);font-size:13px;margin-top:12px">${esc(q.domain)}</p>`
        : `<button class="btn-primary" id="dq-submit" ${selected === null ? "disabled" : ""} style="margin-top:8px">See Explanation →</button>`}
    `;
    if (!revealed) {
      body.querySelectorAll(".opt").forEach((o) => o.addEventListener("click", () => { selected = +o.dataset.i; paint(); }));
      body.querySelector("#dq-submit")?.addEventListener("click", () => {
        revealed = true;
        Progress.recordDailyQuestion(q, selected);
        paint();
      });
    }
  }
  paint();
}

// ---- Lesson viewer ----
export function openLesson(lesson) {
  if (!lesson) return;
  const saved = Progress.isSavedLesson(lesson.id);
  const { el, close } = openSheet(`
    <div class="sheet-head">
      <button class="pill" id="l-close">Done</button>
      <span class="sheet-title">Daily Lesson</span>
      <button class="pill" id="l-save">${saved ? "★ Saved" : "☆ Save"}</button>
    </div>
    <div class="sheet-body">
      <h1 style="font-size:26px;font-weight:800;margin:8px 0 16px">${esc(lesson.title)}</h1>
      <div class="glass" style="border-radius:26px;padding:20px"><div class="lesson-body">${esc(lesson.body)}</div></div>
    </div>
  `);
  el.querySelector("#l-close").addEventListener("click", close);
  const saveBtn = el.querySelector("#l-save");
  saveBtn.addEventListener("click", () => {
    Progress.toggleSavedLesson(lesson.id);
    saveBtn.textContent = Progress.isSavedLesson(lesson.id) ? "★ Saved" : "☆ Save";
  });
}

// ---- Profile / settings ----
function openProfile() {
  const user = auth.currentUser;
  const examDate = Progress.examDate ? Progress.examDate.toISOString().slice(0, 10) : "";
  const { el, close } = openSheet(`
    <div class="sheet-head">
      <span style="width:54px"></span>
      <span class="sheet-title">Profile</span>
      <button class="pill" id="p-close">Done</button>
    </div>
    <div class="sheet-body">
      <div style="text-align:center;margin:16px 0 24px">
        <div class="avatar" style="margin:0 auto 10px;width:72px;height:72px">${ui("person", { size: 36, color: "#fff" })}</div>
        <div style="font-weight:700;font-size:18px">${esc(displayNameFor(user))}</div>
        <div style="color:var(--text-2);font-size:14px">${esc(user?.email || "")}</div>
      </div>
      <div class="glass" style="border-radius:20px;padding:0 16px">
        <div class="settings-row">
          <span>Exam date</span>
          <input type="date" id="exam-date" value="${examDate}" style="border:none;background:none;font-size:15px" />
        </div>
        <button class="settings-row" id="bg-row" style="width:100%;text-align:left;background:none">
          <span>Background</span>
          <span id="bg-current" style="color:var(--text-2);font-size:14px;display:inline-flex;align-items:center;gap:8px"></span>
        </button>
        <div class="settings-row" style="border-bottom:none">
          <span>Synced to your account</span>
          <span style="color:var(--text-2);font-size:13px">web & app</span>
        </div>
      </div>
      <button class="btn-primary" id="p-signout" style="margin-top:20px;background:rgba(230,64,71,.1);color:var(--end-red)">Sign out</button>
    </div>
  `, { full: false });
  el.querySelector(".sheet").classList.add("full");
  el.querySelector("#p-close").addEventListener("click", close);
  el.querySelector("#exam-date").addEventListener("change", (e) => {
    Progress.setExamDate(e.target.value ? new Date(e.target.value + "T00:00:00") : null);
  });

  const options = backgroundOptions(Content.backgrounds);
  const bgCurrent = el.querySelector("#bg-current");
  const paintCurrent = () => {
    const cur = savedBackground(user?.uid);
    const match = options.find((o) => sameChoice(o, cur)) || options[0];
    bgCurrent.innerHTML = `${esc(match.name)} <span style="color:var(--text-3)">›</span>`;
  };
  paintCurrent();
  el.querySelector("#bg-row").addEventListener("click", () => openBackgroundPicker(user, paintCurrent));

  el.querySelector("#p-signout").addEventListener("click", async () => { close(); await signOut(); });
}

// ---- Background picker ----
function openBackgroundPicker(user, onChange) {
  const options = backgroundOptions(Content.backgrounds);
  const cur = savedBackground(user?.uid);

  const swatch = (o) => {
    const style = o.type === "photo"
      ? `background-image:url('${o.url}');background-size:cover;background-position:center`
      : `background-image:radial-gradient(60% 60% at 20% 15%,#fde3bf,transparent),radial-gradient(60% 60% at 85% 20%,#d4d4fa,transparent),linear-gradient(160deg,#fde3bf,#d7d6f6 50%,#bfe0f5)`;
    const sel = sameChoice(o, cur);
    return `<button class="bg-swatch ${sel ? "sel" : ""}" data-id="${esc(o.id)}" style="${style}">
      <span class="bg-name">${esc(o.name)}</span>
      ${sel ? `<span class="bg-check">✓</span>` : ""}
    </button>`;
  };

  const { el, close } = openSheet(`
    <div class="sheet-head">
      <span style="width:54px"></span>
      <span class="sheet-title">Background</span>
      <button class="pill" id="bg-close">Done</button>
    </div>
    <div class="sheet-body">
      <p style="color:var(--text-2);font-size:14px;margin:6px 0 14px">Choose a backdrop for your study space. Saved to this browser.</p>
      <div class="bg-grid">${options.map(swatch).join("")}</div>
    </div>
  `);
  el.querySelector(".sheet").classList.add("full");
  el.querySelector("#bg-close").addEventListener("click", close);
  el.querySelectorAll(".bg-swatch").forEach((b) =>
    b.addEventListener("click", () => {
      const choice = options.find((o) => o.id === b.dataset.id);
      if (!choice) return;
      saveBackground(user?.uid, choice);
      applyBackground(choice);
      el.querySelectorAll(".bg-swatch").forEach((x) => {
        x.classList.toggle("sel", x === b);
        const chk = x.querySelector(".bg-check");
        if (x === b && !chk) x.insertAdjacentHTML("beforeend", `<span class="bg-check">✓</span>`);
        if (x !== b && chk) chk.remove();
      });
      onChange && onChange();
    }));
}
