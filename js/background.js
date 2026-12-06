// Changeable background. The iOS app stores the choice in local UserDefaults
// (not Firestore), so the web uses its own per-account localStorage preference —
// no collision with the app.

const KEY = (uid) => `mynce.bg.${uid || "anon"}`;

// Built-in choices always available (no Firestore needed).
export const BUILTIN_BACKGROUNDS = [
  { id: "gradient", name: "Aurora", type: "gradient" },
  { id: "welcome", name: "Calm", type: "photo", url: "assets/welcome-bg.jpg" },
];

export const DEFAULT_BACKGROUND = BUILTIN_BACKGROUNDS[0];

export function savedBackground(uid) {
  try {
    const raw = localStorage.getItem(KEY(uid));
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_BACKGROUND;
}

export function saveBackground(uid, choice) {
  try { localStorage.setItem(KEY(uid), JSON.stringify(choice)); } catch {}
}

// Apply a choice to the #bg layer. Gradient = CSS default (clear inline image);
// photo = inline cover image.
export function applyBackground(choice) {
  const bg = document.getElementById("bg");
  if (!bg) return;
  bg.classList.remove("photo");
  if (choice && choice.type === "photo" && choice.url) {
    bg.style.backgroundImage = `url("${choice.url}")`;
    bg.style.backgroundSize = "cover";
    bg.style.backgroundPosition = "center";
  } else {
    bg.style.backgroundImage = "";
    bg.style.backgroundSize = "";
    bg.style.backgroundPosition = "";
  }
}

// Full option list = built-ins + remote backgrounds from Firestore.
export function backgroundOptions(remote = []) {
  return [
    ...BUILTIN_BACKGROUNDS,
    ...remote.map((b) => ({ id: b.id, name: b.name, type: "photo", url: b.url })),
  ];
}

export function sameChoice(a, b) {
  if (!a || !b) return false;
  if (a.type !== b.type) return false;
  if (a.type === "gradient") return true;
  return a.url === b.url;
}
