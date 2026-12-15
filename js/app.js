// App shell: boot, auth gate, tab routing, content loading.

import { onAuth, signIn, signUp, friendlyAuthError } from "./auth.js?v=11";
import { loadAllContent, Content } from "./data.js?v=11";
import { ui } from "./ui.js?v=11";
import { applyBackground, savedBackground } from "./background.js?v=11";
import { renderToday } from "./views/today.js?v=11";
import { renderQuiz } from "./views/quiz.js?v=11";
import { renderLearn } from "./views/learn.js?v=11";
import { renderProgress } from "./views/progress.js?v=11";
import { renderResources } from "./views/resources.js?v=11";

const TABS = [
  { id: "today", label: "Today", icon: "home", render: renderToday },
  { id: "learn", label: "Learn", icon: "book", render: renderLearn },
  { id: "quiz", label: "Quiz", icon: "quiz", render: renderQuiz },
  { id: "progress", label: "Progress", icon: "progress", render: renderProgress },
  { id: "resources", label: "Resources", icon: "resources", render: renderResources },
];

let currentTab = "today";
let contentReady = false;

function el(id) { return document.getElementById(id); }

function buildTabBar() {
  const bar = el("tabbar");
  bar.innerHTML = TABS.map((t) => `
    <button class="tab-btn ${t.id === currentTab ? "sel" : ""}" data-tab="${t.id}">
      <span class="tab-chip">${ui(t.icon, { size: 22 })}</span>
      <span>${t.label}</span>
    </button>`).join("");
  bar.querySelectorAll("[data-tab]").forEach((b) =>
    b.addEventListener("click", () => switchTab(b.dataset.tab)));
}

export function switchTab(id) {
  currentTab = id;
  TABS.forEach((t) => {
    el(`view-${t.id}`).classList.toggle("active", t.id === id);
  });
  document.querySelectorAll("#tabbar .tab-btn").forEach((b) =>
    b.classList.toggle("sel", b.dataset.tab === id));
  const tab = TABS.find((t) => t.id === id);
  const container = el(`view-${id}`);
  if (contentReady) tab.render(container);
}

function renderAllTabs() {
  TABS.forEach((t) => t.render(el(`view-${t.id}`)));
}

// re-render the currently visible tab (used after progress changes)
export function refreshCurrent() {
  const tab = TABS.find((t) => t.id === currentTab);
  if (contentReady && tab) tab.render(el(`view-${currentTab}`));
}

// ---- landing (About / Features / Sign in) ----
const FEATURES = [
  { icon: "quiz", title: "Daily Question", desc: "A fresh board-style question every day to build your streak." },
  { icon: "home", title: "Practice Quizzes", desc: "Timed or untimed sets by domain, with instant rationales." },
  { icon: "book", title: "Clinical Vignettes", desc: "Work through realistic cases card by card." },
  { icon: "book", title: "Lessons", desc: "Concise lessons across all six NCE domains — save your favorites." },
  { icon: "progress", title: "Progress", desc: "Track accuracy overall and per domain as you go." },
  { icon: "resources", title: "Resources", desc: "Curated videos and podcasts to reinforce the material." },
];

function showLandingPane(name) {
  document.querySelectorAll(".lpane").forEach((p) => p.classList.toggle("hidden", p.dataset.pane !== name));
  document.querySelectorAll(".ltab").forEach((t) => t.classList.toggle("sel", t.dataset.ltab === name));
}

function setupLanding() {
  // feature cards
  const grid = el("feat-grid");
  if (grid) {
    grid.innerHTML = FEATURES.map((f) => `
      <div class="feat">
        <span class="feat-ic">${ui(f.icon, { size: 22 })}</span>
        <div class="feat-t">${f.title}</div>
        <div class="feat-d">${f.desc}</div>
      </div>`).join("");
  }
  // top tabs
  document.querySelectorAll(".ltab").forEach((t) =>
    t.addEventListener("click", () => showLandingPane(t.dataset.ltab)));
  // CTAs that jump to the sign-in pane (optionally in signup mode)
  document.querySelectorAll("[data-goto]").forEach((b) =>
    b.addEventListener("click", () => {
      const target = b.dataset.goto; // "signin" | "signup"
      showLandingPane("signin");
      setAuthMode(target === "signup" ? "signup" : "signin");
    }));
}

// ---- auth gate UI ----
let authMode = "signin";
let applyAuthMode = () => {};
function setAuthMode(mode) { authMode = mode; applyAuthMode(); }

function setupAuthGate() {
  const form = el("auth-form");
  const nameField = el("auth-name");
  const emailField = el("auth-email");
  const passField = el("auth-pass");
  const submit = el("auth-submit");
  const errEl = el("auth-err");
  const alt = el("auth-alt");

  function applyMode() {
    const signup = authMode === "signup";
    document.querySelectorAll(".auth-tab").forEach((t) => t.classList.toggle("sel", t.dataset.mode === authMode));
    nameField.style.display = signup ? "" : "none";
    passField.autocomplete = signup ? "new-password" : "current-password";
    submit.textContent = signup ? "Create account" : "Sign in";
    alt.innerHTML = signup
      ? `Already have an account? <b data-mode="signin">Sign in</b>`
      : `New here? <b data-mode="signup">Create an account</b>`;
    errEl.textContent = "";
  }
  applyAuthMode = applyMode;

  document.querySelectorAll(".auth-tab").forEach((t) =>
    t.addEventListener("click", () => { authMode = t.dataset.mode; applyMode(); }));
  alt.addEventListener("click", (e) => {
    const b = e.target.closest("[data-mode]");
    if (b) { authMode = b.dataset.mode; applyMode(); }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errEl.textContent = "";
    submit.disabled = true;
    const prev = submit.textContent;
    submit.textContent = "…";
    try {
      if (authMode === "signup") await signUp(emailField.value, passField.value, nameField.value);
      else await signIn(emailField.value, passField.value);
      // onAuth handles the transition
    } catch (err) {
      errEl.textContent = friendlyAuthError(err.code);
      submit.disabled = false;
      submit.textContent = prev;
    }
  });

  applyMode();
}

function showWelcome() {
  applyBackground({ type: "photo", url: "assets/welcome-bg.jpg" });
  el("welcome").classList.remove("hidden");
  el("app").classList.add("hidden");
  showLandingPane("about");
}

async function showApp(user) {
  el("welcome").classList.add("hidden");
  el("app").classList.remove("hidden");
  applyBackground(savedBackground(user?.uid)); // user's chosen background (or default gradient)
  window.__user = user;
  if (!contentReady) {
    try {
      await loadAllContent();
      contentReady = true;
    } catch (e) {
      console.error("content load failed", e);
    }
  }
  renderAllTabs();
  switchTab(currentTab);
}

function boot() {
  buildTabBar();
  setupLanding();
  setupAuthGate();
  let first = true;
  onAuth(async (user) => {
    el("boot").classList.add("hidden");
    if (user) {
      await showApp(user);
    } else {
      showWelcome();
      // reset password field
      const p = el("auth-pass"); if (p) p.value = "";
    }
    first = false;
  });
}

boot();
