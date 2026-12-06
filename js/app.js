// App shell: boot, auth gate, tab routing, content loading.

import { onAuth, signIn, signUp, friendlyAuthError } from "./auth.js";
import { loadAllContent, Content } from "./data.js";
import { ui } from "./ui.js";
import { renderToday } from "./views/today.js";
import { renderQuiz } from "./views/quiz.js";
import { renderLearn } from "./views/learn.js";
import { renderProgress } from "./views/progress.js";
import { renderResources } from "./views/resources.js";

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

// ---- auth gate UI ----
let authMode = "signin";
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
  el("bg").classList.add("photo");
  el("welcome").classList.remove("hidden");
  el("app").classList.add("hidden");
}

async function showApp(user) {
  el("welcome").classList.add("hidden");
  el("app").classList.remove("hidden");
  el("bg").classList.remove("photo"); // mesh gradient inside the app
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
