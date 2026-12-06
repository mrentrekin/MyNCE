import { Content, todaysQuestion, todaysQuote, todaysLesson } from "../data.js";
import { Progress, todayKey } from "../progress.js";
import { auth } from "../firebase.js";
import { displayNameFor, signOut } from "../auth.js";
import { domainTint } from "../domains.js";
import { h, esc, ui, openSheet } from "../ui.js";

function calendarStrip() {
  const days = [];
  const base = new Date();
  base.setDate(base.getDate() - 3);
  const records = Progress.data.dailyQuestionRecords || {};
  for (let i = 0; i < 14; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const key = todayKey(d);
    const isToday = key === todayKey();
    const wd = d.toLocaleDateString("en-US", { weekday: "narrow" });
    days.push(`
      <div class="cal-day ${isToday ? "today glass" : ""}" data-key="${key}">
        <span class="wd">${wd}</span>
        <span class="dn">${d.getDate()}</span>
        <span class="dot ${records[key] ? "on" : ""}"></span>
      </div>`);
  }
  return `<div class="cal-strip">${days.join("")}</div>`;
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
    <div class="month">${month}</div>
    ${calendarStrip()}
    ${q ? `
      <div class="quote-card glass">
        <div class="mark">&ldquo;</div>
        <div class="q">${esc(q.text)}</div>
        <div class="by">— ${esc(q.author || "Unknown")}</div>
      </div>` : ""}
    ${dq ? `
      <button class="daily-card glass" id="daily-q">
        <span class="daily-badge ${didDaily ? "done" : ""}">${ui("quiz", { size: 16 })} Daily Question${didDaily ? " ✓" : ""}</span>
        <div class="daily-preview">${esc(dq.text.slice(0, 170))}${dq.text.length > 170 ? "…" : ""}</div>
      </button>` : ""}
    ${dl ? `
      <button class="daily-card glass" id="daily-l">
        <span class="daily-badge">${ui("book", { size: 16 })} Daily Lesson</span>
        <div class="daily-preview">${esc(dl.preview)}</div>
      </button>` : ""}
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
  el.querySelector("#p-signout").addEventListener("click", async () => { close(); await signOut(); });
}
