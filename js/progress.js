// Per-user progress — mirrors MyNCE/Models/UserProgress.swift and
// Resources/ProgressStore.swift. Reads/writes the same users/{uid} document the
// iOS app uses, so progress syncs across devices for one account.

import { db } from "./firebase.js?v=11";
import { DOMAIN_NAMES_ALPHA } from "./domains.js?v=11";
import {
  doc,
  getDoc,
  setDoc,
  Timestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function emptyProgress() {
  return {
    dailyCorrect: 0,
    dailyTotal: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    domainStats: DOMAIN_NAMES_ALPHA.map((domainName) => ({ domainName, correct: 0, totalAnswered: 0 })),
    lastActiveDate: todayKey(),
    dailyQuestionRecords: {},
    completedVignetteIds: [],
    savedLessonIds: [],
  };
}

// Backfill any missing fields/domains on a decoded remote progress object.
function normalize(p) {
  const base = emptyProgress();
  const out = { ...base, ...(p || {}) };
  out.dailyQuestionRecords = out.dailyQuestionRecords || {};
  out.completedVignetteIds = out.completedVignetteIds || [];
  out.savedLessonIds = out.savedLessonIds || [];
  out.domainStats = Array.isArray(out.domainStats) ? out.domainStats : [];
  for (const name of DOMAIN_NAMES_ALPHA) {
    if (!out.domainStats.some((d) => d.domainName === name)) {
      out.domainStats.push({ domainName: name, correct: 0, totalAnswered: 0 });
    }
  }
  return ensureDailyReset(out);
}

function ensureDailyReset(p) {
  const t = todayKey();
  if (p.lastActiveDate !== t) {
    p.dailyCorrect = 0;
    p.dailyTotal = 0;
    p.lastActiveDate = t;
  }
  return p;
}

export const Progress = {
  uid: null,
  email: null,
  examDate: null, // Date | null
  data: emptyProgress(),
  _listeners: new Set(),
  _saveTimer: null,

  subscribe(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); },
  _notify() { this._listeners.forEach((fn) => fn(this.data)); },

  // --- derived getters ---
  dailyScorePercent() { return this.data.dailyTotal ? Math.round((this.data.dailyCorrect / this.data.dailyTotal) * 100) : 0; },
  totalScorePercent() { return this.data.totalAnswered ? Math.round((this.data.totalCorrect / this.data.totalAnswered) * 100) : 0; },
  domainStat(name) { return this.data.domainStats.find((d) => d.domainName === name) || { domainName: name, correct: 0, totalAnswered: 0 }; },
  isSavedLesson(id) { return this.data.savedLessonIds.includes(id); },
  isVignetteComplete(id) { return this.data.completedVignetteIds.includes(id); },
  didDailyQuestionToday() { return !!this.data.dailyQuestionRecords[todayKey()]; },
  dailyRecord(key = todayKey()) { return this.data.dailyQuestionRecords[key] || null; },

  // --- mutations ---
  recordAnswer(domain, correct) {
    ensureDailyReset(this.data);
    this.data.dailyTotal += 1;
    this.data.totalAnswered += 1;
    if (correct) { this.data.dailyCorrect += 1; this.data.totalCorrect += 1; }
    let stat = this.data.domainStats.find((d) => d.domainName === domain);
    if (!stat) { stat = { domainName: domain, correct: 0, totalAnswered: 0 }; this.data.domainStats.push(stat); }
    stat.totalAnswered += 1;
    if (correct) stat.correct += 1;
    this._changed();
  },

  recordDailyQuestion(question, selectedIndex) {
    const key = todayKey();
    if (this.data.dailyQuestionRecords[key]) return; // once per day
    const wasCorrect = selectedIndex === question.correctIndex;
    this.data.dailyQuestionRecords[key] = { questionId: question.id, selectedIndex, wasCorrect };
    this.recordAnswer(question.domain, wasCorrect); // also persists
  },

  toggleSavedLesson(id) {
    const i = this.data.savedLessonIds.indexOf(id);
    if (i >= 0) this.data.savedLessonIds.splice(i, 1);
    else this.data.savedLessonIds.push(id);
    this._changed();
  },

  markVignetteComplete(id) {
    if (!this.data.completedVignetteIds.includes(id)) {
      this.data.completedVignetteIds.push(id);
      this._changed();
    }
  },

  setExamDate(date) {
    this.examDate = date;
    this._scheduleSave();
    this._notify();
  },

  _changed() { this._notify(); this._scheduleSave(); },

  // --- sync ---
  async attach(uid, email) {
    this.uid = uid;
    this.email = email;
    try {
      const ref = doc(db, "users", uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const d = snap.data() || {};
        this.data = normalize(d.progress); // remote authoritative
        this.examDate = d.examDate?.toDate ? d.examDate.toDate() : null;
        await this._save(); // write back any daily-reset/backfill
      } else {
        this.data = emptyProgress();
        this.examDate = null;
        await this._save(); // seed remote
      }
    } catch (e) {
      console.warn("progress attach failed", e);
      this.data = emptyProgress();
    }
    this._notify();
  },

  detach() {
    if (this._saveTimer) { clearTimeout(this._saveTimer); this._saveTimer = null; }
    this.uid = null;
    this.email = null;
    this.examDate = null;
    this.data = emptyProgress();
    this._notify();
  },

  _scheduleSave() {
    if (!this.uid) return;
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._save(), 800); // debounce like iOS
  },

  async _save() {
    if (!this.uid) return;
    const payload = {
      email: this.email || null,
      progress: this.data,
      updatedAt: Timestamp.now(),
    };
    if (this.examDate) payload.examDate = Timestamp.fromDate(this.examDate);
    try {
      await setDoc(doc(db, "users", this.uid), payload, { merge: true });
    } catch (e) {
      console.warn("progress save failed", e);
    }
  },
};
