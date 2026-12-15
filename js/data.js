// Content data layer — reads the shared Firestore collections and mirrors the
// mappers in MyNCE/Resources/ContentStore.swift (field names, option
// flattening, daily rotation) so web shows identical content to the app.

import { db } from "./firebase.js?v=11";
import {
  collection,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// ---- helpers ----------------------------------------------------------------

function intId(id) {
  const n = parseInt(String(id).replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

function tsToDate(v) {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  if (v.seconds != null) return new Date(v.seconds * 1000);
  const d = new Date(v);
  return isNaN(d) ? null : d;
}

// Flatten Firestore options ([{text,isCorrect}]) to [string] + correctIndex.
function mapOptions(raw, correctIndexField) {
  const opts = Array.isArray(raw) ? raw : [];
  const options = opts.map((o) => (typeof o === "string" ? o : o?.text ?? ""));
  let correctIndex = Number.isInteger(correctIndexField) ? correctIndexField : -1;
  if (correctIndex < 0) correctIndex = opts.findIndex((o) => o && o.isCorrect === true);
  if (correctIndex < 0) correctIndex = 0;
  return { options, correctIndex };
}

async function readAll(name) {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// ---- mappers ----------------------------------------------------------------

function mapQuestion(d, domainKey = "domain") {
  const { options, correctIndex } = mapOptions(d.options, d.correctIndex);
  return {
    id: d.id,
    text: d.text || "",
    options,
    correctIndex,
    domain: d[domainKey] || "",
    explanation: d.explanation || "",
    date: tsToDate(d.day || d.date),
  };
}

function mapQuote(d) {
  return { id: d.id, text: d.quote || d.text || "", author: d.author || "", date: tsToDate(d.date) };
}

function mapLesson(d) {
  const body = d.body || "";
  return {
    id: d.id,
    title: d.name || d.title || "Lesson",
    body,
    domain: d.domain || null,
    preview: body.length > 200 ? body.slice(0, 200) + "…" : body,
    date: tsToDate(d.date),
  };
}

function mapVignette(d) {
  return {
    id: d.id,
    title: d.title || "",
    domain: d.domain || "",
    domainNumber: Number.isInteger(d.domainNumber) ? d.domainNumber : null,
    cards: Array.isArray(d.cards) ? d.cards.filter(Boolean) : [],
    order: Number.isInteger(d.order) ? d.order : 0,
  };
}

function mapBackground(d) {
  return {
    id: d.id,
    name: d.name || "Background",
    url: d.imageURL || d.url || "",
    order: Number.isInteger(d.order) ? d.order : 0,
  };
}

function mapResource(d) {
  const kind = String(d.kind || d.type || "link").toLowerCase();
  return {
    id: d.id,
    title: d.title || "",
    subtitle: d.subtitle || d.description || "",
    url: d.url || d.urlString || "",
    kind: ["podcast", "youtube", "article", "link"].includes(kind) ? kind : "link",
    featured: d.featured === true,
    order: Number.isInteger(d.order) ? d.order : 0,
  };
}

// youtube id + thumbnail (mirrors Resource.swift)
export function youtubeId(url) {
  const s = url || "";
  for (const key of ["watch?v=", "v=", "youtu.be/", "embed/", "shorts/", "live/"]) {
    const i = s.indexOf(key);
    if (i >= 0) {
      const rest = s.slice(i + key.length);
      const id = rest.split(/[?&/#]/)[0];
      if (id) return id;
    }
  }
  return null;
}
export function youtubeThumb(url) {
  const id = youtubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

// ---- daily rotation (identical across clients) ------------------------------
// dayNumber = whole days since 2000-01-01 (local). pick index = dayNumber % count
// over items sorted ascending by integer id, unless an item is dated today.

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
export function dayNumber(date = new Date()) {
  const epoch = new Date(2000, 0, 1).getTime();
  return Math.floor((startOfDay(date) - startOfDay(new Date(epoch))) / 86400000);
}
export function pickDaily(items, today = new Date()) {
  if (!items.length) return null;
  const todayStart = startOfDay(today);
  const dated = items.find((it) => it.date && startOfDay(it.date) === todayStart);
  if (dated) return dated;
  const sorted = [...items].sort((a, b) => intId(a.id) - intId(b.id));
  return sorted[dayNumber(today) % sorted.length];
}

// ---- public API -------------------------------------------------------------

export const Content = {
  quizQuestions: [],
  dailyQuestions: [],
  dailyQuotes: [],
  dailyLessons: [],
  vignettes: [],
  resources: [],
  backgrounds: [],
  loaded: false,
};

export async function loadAllContent() {
  const [qq, dq, quotes, lessons, vigs, res, bgs] = await Promise.all([
    readAll("quizQuestions"),
    readAll("dailyQuestions"),
    readAll("dailyQuotes"),
    readAll("dailyLessons"),
    readAll("vignettes"),
    readAll("resources"),
    readAll("backgrounds").catch(() => []),
  ]);
  Content.quizQuestions = qq.map((d) => mapQuestion(d, "domain"));
  Content.dailyQuestions = dq.map((d) => mapQuestion(d, "category"));
  Content.dailyQuotes = quotes.map(mapQuote);
  Content.dailyLessons = lessons.map(mapLesson);
  Content.vignettes = vigs.map(mapVignette).sort((a, b) => a.order - b.order);
  Content.resources = res.map(mapResource).sort((a, b) => a.order - b.order);
  Content.backgrounds = bgs.map(mapBackground).filter((b) => b.url).sort((a, b) => a.order - b.order);
  Content.loaded = true;
  return Content;
}

export function todaysQuestion() { return pickDaily(Content.dailyQuestions); }
export function todaysQuote() { return pickDaily(Content.dailyQuotes); }
export function todaysLesson() { return pickDaily(Content.dailyLessons); }
