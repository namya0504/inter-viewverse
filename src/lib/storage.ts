import { useEffect, useState, useCallback } from "react";

export type Category =
  | "dsa"
  | "oop"
  | "dbms"
  | "os"
  | "aptitude"
  | "hr"
  | "web"
  | "appdev";

export interface ProgressState {
  xp: number;
  solved: Record<string, true>; // key = `${category}:${id}`
  correct: number;
  wrong: number;
  favorites: Record<string, true>;
  achievements: Record<string, true>;
  streak: number;
  lastActive: string; // ISO date day
  history: { date: string; xp: number; correct: number; wrong: number }[];
  perCategory: Record<Category, { solved: number; xp: number }>;
  lessonsDone: Record<string, true>;
}

const KEY = "interviewverse:v1";

function emptyState(): ProgressState {
  return {
    xp: 0,
    solved: {},
    correct: 0,
    wrong: 0,
    favorites: {},
    achievements: {},
    streak: 0,
    lastActive: "",
    history: [],
    perCategory: {
      dsa: { solved: 0, xp: 0 },
      oop: { solved: 0, xp: 0 },
      dbms: { solved: 0, xp: 0 },
      os: { solved: 0, xp: 0 },
      aptitude: { solved: 0, xp: 0 },
      hr: { solved: 0, xp: 0 },
      web: { solved: 0, xp: 0 },
      appdev: { solved: 0, xp: 0 },
    },
    lessonsDone: {},
  };
}

function read(): ProgressState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return emptyState();
    return { ...emptyState(), ...JSON.parse(raw) };
  } catch {
    return emptyState();
  }
}

function write(s: ProgressState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("iv-progress"));
}

export function getState(): ProgressState {
  return read();
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const ACHIEVEMENTS: { id: string; label: string; check: (s: ProgressState) => boolean }[] = [
  { id: "first", label: "First Question", check: (s) => s.correct + s.wrong >= 1 },
  { id: "ten", label: "10 Questions Solved", check: (s) => Object.keys(s.solved).length >= 10 },
  { id: "fifty", label: "50 Questions Solved", check: (s) => Object.keys(s.solved).length >= 50 },
  { id: "xp100", label: "100 XP", check: (s) => s.xp >= 100 },
  { id: "xp500", label: "500 XP", check: (s) => s.xp >= 500 },
  { id: "dsa", label: "DSA Beginner", check: (s) => s.perCategory.dsa.solved >= 5 },
  { id: "apt", label: "Aptitude Master", check: (s) => s.perCategory.aptitude.solved >= 10 },
  { id: "web", label: "Web Dev Starter", check: (s) => s.perCategory.web.solved >= 3 },
  { id: "app", label: "App Dev Starter", check: (s) => s.perCategory.appdev.solved >= 3 },
  { id: "streak7", label: "7 Day Streak", check: (s) => s.streak >= 7 },
];

export const ACHIEVEMENT_LIST = ACHIEVEMENTS;

export function recordAnswer(opts: {
  category: Category;
  id: string | number;
  correct: boolean;
  xpDelta?: number;
}): { newAchievements: string[] } {
  const s = read();
  const key = `${opts.category}:${opts.id}`;
  const xp = opts.xpDelta ?? (opts.correct ? 100 : 10);
  if (opts.correct && !s.solved[key]) {
    s.solved[key] = true;
    s.perCategory[opts.category].solved += 1;
  }
  s.perCategory[opts.category].xp += xp;
  s.xp += xp;
  if (opts.correct) s.correct += 1;
  else s.wrong += 1;

  // streak
  const today = todayKey();
  if (s.lastActive !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    s.streak = s.lastActive === yesterday ? s.streak + 1 : 1;
    s.lastActive = today;
  }
  // history
  const h = s.history.find((x) => x.date === today);
  if (h) {
    h.xp += xp;
    if (opts.correct) h.correct += 1;
    else h.wrong += 1;
  } else {
    s.history.push({ date: today, xp, correct: opts.correct ? 1 : 0, wrong: opts.correct ? 0 : 1 });
    if (s.history.length > 30) s.history = s.history.slice(-30);
  }

  // achievements
  const newOnes: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements[a.id] && a.check(s)) {
      s.achievements[a.id] = true;
      newOnes.push(a.label);
    }
  }
  write(s);
  return { newAchievements: newOnes };
}

export function toggleFavorite(category: Category, id: string | number) {
  const s = read();
  const key = `${category}:${id}`;
  if (s.favorites[key]) delete s.favorites[key];
  else s.favorites[key] = true;
  write(s);
}

export function markLesson(category: Category, id: string, xpDelta = 50) {
  const s = read();
  const key = `${category}:${id}`;
  if (!s.lessonsDone[key]) {
    s.lessonsDone[key] = true;
    s.xp += xpDelta;
    s.perCategory[category].xp += xpDelta;
    s.perCategory[category].solved += 1;
    // achievements
    for (const a of ACHIEVEMENTS) {
      if (!s.achievements[a.id] && a.check(s)) s.achievements[a.id] = true;
    }
    write(s);
  }
}

export function resetAll() {
  write(emptyState());
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(() => read());
  useEffect(() => {
    const sync = () => setState(read());
    window.addEventListener("iv-progress", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("iv-progress", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}

export function useToggleFavorite() {
  return useCallback(toggleFavorite, []);
}
