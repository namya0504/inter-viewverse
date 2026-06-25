import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import type { Question } from "@/data/dsa";
import { recordAnswer, toggleFavorite, useProgress, type Category } from "@/lib/storage";
import { Confetti } from "./Confetti";
import { LearnModal } from "./LearnModal";
import {
  Heart, Lightbulb, ChevronRight, Eye, Timer, RotateCcw, Home, Target, Trophy,
  BookOpen, Brain, Play, Settings2, Bookmark, BookmarkCheck, Sparkles, Clock,
} from "lucide-react";

interface Props {
  category: Category;
  questions: Question[];
  title: string;
  accent?: string;
  limit?: number; // ignored — user picks in setup
}

interface QuizSettings {
  count: number;
  totalSec: number; // total quiz time
  perQSec: number;  // per-question time
}

interface HistoryEntry {
  date: string;
  count: number;
  correct: number;
  wrong: number;
  accuracy: number;
  xp: number;
  timeSec: number;
  weakTopics: string[];
  settings: QuizSettings;
}

interface Session {
  queue: number[];
  pos: number;
  correctIds: number[];
  wrongIds: number[];
  timedOutIds: number[];
  xpEarned: number;
  mode: "normal" | "review" | "weak";
  settings: QuizSettings;
  startedAt: number;
  unlockedAchievements: string[];
}

// ---- storage keys ----
const K_SETTINGS  = (c: Category) => `interviewverse:settings:${c}`;
const K_SESSION   = (c: Category) => `interviewverse:session:${c}`;
const K_USED      = (c: Category) => `interviewverse:used:${c}`;
const K_COMPLETED = (c: Category) => `interviewverse:completed:${c}`;
const K_WRONG     = (c: Category) => `interviewverse:wrong:${c}`;
const K_HISTORY   = (c: Category) => `interviewverse:history:${c}`;

// ---- defaults ----
const DEFAULT_SETTINGS: QuizSettings = { count: 10, totalSec: 10 * 60, perQSec: 30 };

// ---- storage helpers ----
function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { const r = localStorage.getItem(key); return r ? (JSON.parse(r) as T) : fallback; } catch { return fallback; }
}
function writeJSON(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
}
function clearKey(key: string) { if (typeof window !== "undefined") localStorage.removeItem(key); }

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQueue(allIds: number[], used: number[], count: number): { queue: number[]; resetUsed: boolean } {
  const unseen = allIds.filter((id) => !used.includes(id));
  if (unseen.length >= count) return { queue: shuffle(unseen).slice(0, count), resetUsed: false };
  // Not enough unseen — reset pool and pick fresh randoms
  return { queue: shuffle(allIds).slice(0, Math.min(count, allIds.length)), resetUsed: true };
}

const fmt = (s: number) => {
  const m = Math.floor(s / 60); const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
};

const COUNT_PRESETS = [10, 20, 30, 40, 50];
const TIME_PRESETS = [5, 10, 15, 20, 30, 60]; // minutes
const PERQ_PRESETS = [10, 20, 30, 45, 60, 90]; // seconds

export function QuizEngine({ category, questions, title, accent = "from-fuchsia-500 to-cyan-500" }: Props) {
  const progress = useProgress();
  const allIds = useMemo(() => questions.map((q) => q.id), [questions]);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const maxCount = Math.min(50, questions.length);

  const [phase, setPhase] = useState<"setup" | "quiz" | "complete">(() => {
    const existing = readJSON<Session | null>(K_SESSION(category), null);
    return existing && existing.pos < existing.queue.length ? "quiz" : "setup";
  });
  const [session, setSession] = useState<Session | null>(() => readJSON<Session | null>(K_SESSION(category), null));

  // setup form state
  const savedSettings = readJSON<QuizSettings>(K_SETTINGS(category), DEFAULT_SETTINGS);
  const [countMode, setCountMode] = useState<number | "custom">(
    COUNT_PRESETS.includes(savedSettings.count) ? savedSettings.count : "custom"
  );
  const [customCount, setCustomCount] = useState<number>(savedSettings.count);
  const [timeMode, setTimeMode] = useState<number | "custom">(
    TIME_PRESETS.includes(savedSettings.totalSec / 60) ? savedSettings.totalSec / 60 : "custom"
  );
  const [customTime, setCustomTime] = useState<number>(Math.max(1, Math.round(savedSettings.totalSec / 60)));
  const [perQMode, setPerQMode] = useState<number | "custom">(
    PERQ_PRESETS.includes(savedSettings.perQSec) ? savedSettings.perQSec : "custom"
  );
  const [customPerQ, setCustomPerQ] = useState<number>(savedSettings.perQSec);
  const [setupError, setSetupError] = useState<string | null>(null);

  // active quiz state
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<null | "correct" | "wrong" | "timeout">(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const [popup, setPopup] = useState<string | null>(null);
  const [learnOpen, setLearnOpen] = useState(false);
  const [learnQuestion, setLearnQuestion] = useState<Question | null>(null);
  const [learnUserAnswer, setLearnUserAnswer] = useState<number | null>(null);
  const [practiceOpen, setPracticeOpen] = useState(false);

  // timers
  const [totalLeft, setTotalLeft] = useState<number>(session?.settings.totalSec ?? 0);
  const [perQLeft, setPerQLeft] = useState<number>(session?.settings.perQSec ?? 0);

  const isComplete = phase === "complete";
  const currentId = session && phase === "quiz" && session.pos < session.queue.length ? session.queue[session.pos] : null;
  const current = currentId != null ? byId.get(currentId) ?? null : null;

  // ----- starting / finishing -----
  const finishQuiz = useCallback((finalSession: Session) => {
    // persist completion stats
    if (finalSession.mode === "normal") {
      const used = readJSON<number[]>(K_USED(category), []);
      writeJSON(K_USED(category), Array.from(new Set([...used, ...finalSession.queue])));
    }
    const completed = readJSON<number[]>(K_COMPLETED(category), []);
    writeJSON(K_COMPLETED(category), Array.from(new Set([...completed, ...finalSession.correctIds])));
    const wrongStore = readJSON<number[]>(K_WRONG(category), []);
    const wrongMerged = Array.from(new Set([...wrongStore, ...finalSession.wrongIds, ...finalSession.timedOutIds]));
    // remove ids the user has now gotten right
    const finalWrong = wrongMerged.filter((id) => !finalSession.correctIds.includes(id));
    writeJSON(K_WRONG(category), finalWrong);

    const elapsed = Math.max(1, Math.round((Date.now() - finalSession.startedAt) / 1000));
    const total = finalSession.queue.length;
    const correct = finalSession.correctIds.length;
    const wrong = total - correct;
    const weakMap: Record<string, number> = {};
    [...finalSession.wrongIds, ...finalSession.timedOutIds].forEach((id) => {
      const q = byId.get(id);
      if (q) weakMap[q.category] = (weakMap[q.category] || 0) + 1;
    });
    const weakTopics = Object.entries(weakMap).sort((a, b) => b[1] - a[1]).map(([t]) => t);
    const entry: HistoryEntry = {
      date: new Date().toISOString(),
      count: total, correct, wrong,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
      xp: finalSession.xpEarned, timeSec: elapsed,
      weakTopics, settings: finalSession.settings,
    };
    const hist = readJSON<HistoryEntry[]>(K_HISTORY(category), []);
    hist.unshift(entry);
    writeJSON(K_HISTORY(category), hist.slice(0, 50));

    clearKey(K_SESSION(category));
    setPhase("complete");
  }, [category, byId]);

  const startQuiz = useCallback((settings: QuizSettings, mode: Session["mode"] = "normal", seedIds?: number[]) => {
    let queueIds: number[];
    if (seedIds && seedIds.length > 0) {
      queueIds = shuffle(seedIds).slice(0, Math.min(settings.count, seedIds.length));
      if (queueIds.length < settings.count) settings = { ...settings, count: queueIds.length };
    } else {
      const used = readJSON<number[]>(K_USED(category), []);
      const { queue, resetUsed } = buildQueue(allIds, used, settings.count);
      if (resetUsed) writeJSON(K_USED(category), []);
      queueIds = queue;
    }
    const s: Session = {
      queue: queueIds, pos: 0,
      correctIds: [], wrongIds: [], timedOutIds: [],
      xpEarned: 0, mode, settings, startedAt: Date.now(),
      unlockedAchievements: [],
    };
    writeJSON(K_SESSION(category), s);
    writeJSON(K_SETTINGS(category), settings);
    setSession(s);
    setTotalLeft(settings.totalSec);
    setPerQLeft(settings.perQSec);
    setSelected(null); setFeedback(null); setShowHint(false); setShowSolution(false);
    setPhase("quiz");
  }, [allIds, category]);

  // restart for completion buttons
  function restartSame()        { startQuiz(session?.settings ?? savedSettings, "normal"); }
  function gotoSetup()          { setPhase("setup"); }
  function practiceWrongFromHistory() {
    const wrongStore = readJSON<number[]>(K_WRONG(category), []);
    if (wrongStore.length === 0) return;
    startQuiz({ ...(session?.settings ?? savedSettings), count: Math.min(wrongStore.length, 50) }, "review", wrongStore);
  }
  function practiceWeakAreas() {
    if (!session) return;
    const weakCats = new Set<string>();
    [...session.wrongIds, ...session.timedOutIds].forEach((id) => {
      const q = byId.get(id); if (q) weakCats.add(q.category);
    });
    if (weakCats.size === 0) return;
    const pool = questions.filter((q) => weakCats.has(q.category)).map((q) => q.id);
    startQuiz({ ...session.settings, count: Math.min(10, pool.length) }, "weak", pool);
  }

  // ----- per-question reset on question change -----
  const sessionRef = useRef(session); sessionRef.current = session;
  useEffect(() => {
    if (phase !== "quiz" || !currentId) return;
    setSelected(null); setFeedback(null); setShowHint(false); setShowSolution(false); setPracticeOpen(false);
    setPerQLeft(sessionRef.current?.settings.perQSec ?? 30);
  }, [currentId, phase]);

  // ----- timers -----
  // total time
  useEffect(() => {
    if (phase !== "quiz" || !session) return;
    if (totalLeft <= 0) { finishQuiz(session); return; }
    const t = setInterval(() => setTotalLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [phase, totalLeft, session, finishQuiz]);

  // per-question timer
  useEffect(() => {
    if (phase !== "quiz" || !current || feedback) return;
    if (perQLeft <= 0) { handleTimeout(); return; }
    const t = setInterval(() => setPerQLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, current, feedback, perQLeft]);

  const advance = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextPos = prev.pos + 1;
      const next: Session = { ...prev, pos: nextPos };
      if (nextPos >= prev.queue.length) {
        finishQuiz(next);
      } else {
        writeJSON(K_SESSION(category), next);
      }
      return next;
    });
  }, [category, finishQuiz]);

  function handleTimeout() {
    if (!current || !session || feedback) return;
    setFeedback("timeout");
    const xpDelta = 5;
    recordAnswer({ category, id: current.id, correct: false, xpDelta });
    setSession((prev) => prev ? ({
      ...prev,
      xpEarned: prev.xpEarned + xpDelta,
      timedOutIds: Array.from(new Set([...prev.timedOutIds, current.id])),
      wrongIds: Array.from(new Set([...prev.wrongIds, current.id])),
    }) : prev);
    setTimeout(() => advance(), 1800);
  }

  function onAnswer(optionIdx: number) {
    if (feedback || !current || !session) return;
    setSelected(optionIdx);
    const correct = optionIdx === current.correctAnswer;
    setFeedback(correct ? "correct" : "wrong");
    if (correct) setConfetti((c) => c + 1);
    const xpDelta = correct ? 100 : 10;
    const { newAchievements } = recordAnswer({ category, id: current.id, correct, xpDelta });
    if (newAchievements.length) setPopup(newAchievements[0]);

    setSession((prev) => {
      if (!prev) return prev;
      const updated: Session = {
        ...prev,
        xpEarned: prev.xpEarned + xpDelta,
        correctIds: correct ? [...prev.correctIds, current.id] : prev.correctIds,
        wrongIds: !correct ? Array.from(new Set([...prev.wrongIds, current.id])) : prev.wrongIds,
        unlockedAchievements: newAchievements.length
          ? [...prev.unlockedAchievements, ...newAchievements]
          : prev.unlockedAchievements,
      };
      writeJSON(K_SESSION(category), updated);
      return updated;
    });

    if (correct) setTimeout(() => { setPopup(null); advance(); }, 1500);
  }

  function bookmarkCurrent() {
    if (!current) return;
    toggleFavorite(category, current.id);
  }

  function injectSimilarQuestions() {
    if (!session || !current) return;
    const sameCat = questions.filter((q) => q.category === current.category && q.id !== current.id);
    const easy = shuffle(sameCat.filter((q) => q.difficulty === "Easy")).slice(0, 3);
    const med = shuffle(sameCat.filter((q) => q.difficulty === "Medium")).slice(0, 2);
    const hard = shuffle(sameCat.filter((q) => q.difficulty === "Hard")).slice(0, 1);
    const extras = [...easy, ...med, ...hard].map((q) => q.id).filter((id) => !session.queue.includes(id));
    if (extras.length === 0) { setPracticeOpen(false); return; }
    setSession((prev) => {
      if (!prev) return prev;
      const newQueue = [...prev.queue.slice(0, prev.pos + 1), ...extras, ...prev.queue.slice(prev.pos + 1)];
      const updated = { ...prev, queue: newQueue };
      writeJSON(K_SESSION(category), updated);
      return updated;
    });
    setPracticeOpen(false);
  }

  // ============ SETUP PHASE ============
  if (phase === "setup") {
    const resolvedCount = countMode === "custom" ? customCount : countMode;
    const resolvedTotal = (timeMode === "custom" ? customTime : timeMode) * 60;
    const resolvedPerQ = perQMode === "custom" ? customPerQ : perQMode;

    function handleStart() {
      setSetupError(null);
      if (countMode === "custom") {
        if (!Number.isFinite(customCount) || customCount < 1) return setSetupError("Question count must be at least 1.");
        if (customCount > 50) return setSetupError("Question count cannot exceed 50.");
      }
      if (timeMode === "custom") {
        if (!Number.isFinite(customTime) || customTime < 1) return setSetupError("Total time must be at least 1 minute.");
        if (customTime > 240) return setSetupError("Total time cannot exceed 240 minutes.");
      }
      if (perQMode === "custom") {
        if (!Number.isFinite(customPerQ) || customPerQ < 5) return setSetupError("Per-question time must be at least 5 seconds.");
        if (customPerQ > 600) return setSetupError("Per-question time cannot exceed 600 seconds.");
      }
      if (resolvedCount > maxCount) return setSetupError(`Only ${maxCount} questions available in this bank.`);
      startQuiz({ count: resolvedCount, totalSec: resolvedTotal, perQSec: resolvedPerQ }, "normal");
    }

    const wrongCount = readJSON<number[]>(K_WRONG(category), []).length;
    const history = readJSON<HistoryEntry[]>(K_HISTORY(category), []);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={`text-3xl md:text-4xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent`}>{title}</h1>
          <span className="ml-auto text-xs px-2 py-1 rounded-full bg-white/5 border border-white/10 text-white/60">{questions.length} questions in bank</span>
        </div>

        <div className="bg-gradient-to-br from-white/10 to-white/5 border border-white/15 rounded-3xl p-6 md:p-8 backdrop-blur-xl">
          <div className="flex items-center gap-2 mb-5">
            <Settings2 className="size-5 text-cyan-300" />
            <h2 className="text-xl font-bold">Configure Your Quiz</h2>
          </div>

          {/* Question count */}
          <div className="mb-6">
            <div className="text-sm font-semibold text-white/80 mb-2">Number of Questions</div>
            <div className="flex flex-wrap gap-2">
              {COUNT_PRESETS.filter((n) => n <= maxCount).map((n) => (
                <button key={n} onClick={() => setCountMode(n)}
                  className={`px-4 py-2 rounded-xl font-semibold text-sm transition ${countMode === n ? `bg-gradient-to-r ${accent} text-white shadow-lg` : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>
                  {n}
                </button>
              ))}
              <button onClick={() => setCountMode("custom")}
                className={`px-4 py-2 rounded-xl font-semibold text-sm transition ${countMode === "custom" ? `bg-gradient-to-r ${accent} text-white shadow-lg` : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>
                Custom
              </button>
              {countMode === "custom" && (
                <input type="number" min={1} max={50} value={customCount}
                  onChange={(e) => setCustomCount(Number(e.target.value))}
                  className="w-24 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm" placeholder="1–50" />
              )}
            </div>
          </div>

          {/* Total quiz time */}
          <div className="mb-6">
            <div className="text-sm font-semibold text-white/80 mb-2">Total Quiz Time</div>
            <div className="flex flex-wrap gap-2">
              {TIME_PRESETS.map((m) => (
                <button key={m} onClick={() => setTimeMode(m)}
                  className={`px-4 py-2 rounded-xl font-semibold text-sm transition ${timeMode === m ? `bg-gradient-to-r ${accent} text-white shadow-lg` : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>
                  {m} min
                </button>
              ))}
              <button onClick={() => setTimeMode("custom")}
                className={`px-4 py-2 rounded-xl font-semibold text-sm transition ${timeMode === "custom" ? `bg-gradient-to-r ${accent} text-white shadow-lg` : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>
                Custom
              </button>
              {timeMode === "custom" && (
                <div className="flex items-center gap-1">
                  <input type="number" min={1} max={240} value={customTime}
                    onChange={(e) => setCustomTime(Number(e.target.value))}
                    className="w-24 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm" />
                  <span className="text-sm text-white/60">min</span>
                </div>
              )}
            </div>
          </div>

          {/* Per-question time */}
          <div className="mb-6">
            <div className="text-sm font-semibold text-white/80 mb-2">Time Per Question</div>
            <div className="flex flex-wrap gap-2">
              {PERQ_PRESETS.map((s) => (
                <button key={s} onClick={() => setPerQMode(s)}
                  className={`px-4 py-2 rounded-xl font-semibold text-sm transition ${perQMode === s ? `bg-gradient-to-r ${accent} text-white shadow-lg` : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>
                  {s} sec
                </button>
              ))}
              <button onClick={() => setPerQMode("custom")}
                className={`px-4 py-2 rounded-xl font-semibold text-sm transition ${perQMode === "custom" ? `bg-gradient-to-r ${accent} text-white shadow-lg` : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>
                Custom
              </button>
              {perQMode === "custom" && (
                <div className="flex items-center gap-1">
                  <input type="number" min={5} max={600} value={customPerQ}
                    onChange={(e) => setCustomPerQ(Number(e.target.value))}
                    className="w-24 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm" />
                  <span className="text-sm text-white/60">sec</span>
                </div>
              )}
            </div>
          </div>

          {setupError && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200">{setupError}</div>
          )}

          <div className="flex flex-wrap gap-2">
            <button onClick={handleStart}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r ${accent} text-white font-bold shadow-lg hover:opacity-90`}>
              <Play className="size-5" /> Start Quiz
            </button>
            <button onClick={practiceWrongFromHistory} disabled={wrongCount === 0}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-rose-500/15 border border-rose-500/40 hover:bg-rose-500/25 font-semibold disabled:opacity-40 disabled:cursor-not-allowed">
              <Target className="size-4" /> Practice Wrong ({wrongCount})
            </button>
          </div>
        </div>

        {history.length > 0 && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3"><Sparkles className="size-4 text-yellow-300" /><h3 className="font-semibold">Recent Attempts</h3></div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {history.slice(0, 6).map((h, i) => (
                <div key={i} className="p-3 rounded-xl bg-white/5 border border-white/10 text-sm">
                  <div className="text-xs text-white/50">{new Date(h.date).toLocaleString()}</div>
                  <div className="mt-1 flex justify-between"><span>{h.count} Qs</span><span className="text-cyan-300 font-semibold">{h.accuracy}%</span></div>
                  <div className="text-xs text-white/60 mt-1">+{h.xp} XP · {fmt(h.timeSec)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============ COMPLETION ============
  if (phase === "complete" && session) {
    const total = session.queue.length;
    const correct = session.correctIds.length;
    const wrong = total - correct;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    const elapsed = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
    const weakMap: Record<string, number> = {};
    [...session.wrongIds, ...session.timedOutIds].forEach((id) => {
      const q = byId.get(id); if (q) weakMap[q.category] = (weakMap[q.category] || 0) + 1;
    });
    const weakAreas = Object.entries(weakMap).sort((a, b) => b[1] - a[1]);
    const wrongQuestions = Array.from(new Set([...session.wrongIds, ...session.timedOutIds])).map((id) => byId.get(id)).filter(Boolean) as Question[];

    return (
      <div className="space-y-6">
        <Confetti trigger={1} />
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-br from-white/10 to-white/5 border border-white/15 rounded-3xl p-8 backdrop-blur-xl text-center">
          <div className="text-6xl mb-3">🎉</div>
          <h1 className={`text-4xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent mb-2`}>Quiz Completed</h1>
          <p className="text-white/70 mb-6">{title}{session.mode !== "normal" ? ` · ${session.mode === "review" ? "Review" : "Weak Areas"}` : ""}</p>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            <Stat label="Attempted" value={total} />
            <Stat label="Correct" value={correct} color="text-green-300" />
            <Stat label="Wrong" value={wrong} color="text-red-300" />
            <Stat label="Accuracy" value={`${accuracy}%`} color="text-cyan-300" />
            <Stat label="Time" value={fmt(elapsed)} color="text-amber-300" />
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6 inline-flex items-center gap-3">
            <Trophy className="size-6 text-yellow-400" />
            <span className="text-2xl font-bold text-yellow-300">+{session.xpEarned} XP</span>
          </div>

          {weakAreas.length > 0 && (
            <div className="mb-6 text-left max-w-xl mx-auto">
              <div className="text-sm font-semibold text-white/80 mb-2 text-center">🎯 Weak Topics</div>
              <div className="flex flex-wrap justify-center gap-2">
                {weakAreas.map(([cat, n]) => (
                  <span key={cat} className="px-3 py-1.5 bg-rose-500/15 border border-rose-500/40 rounded-full text-sm">{cat} <span className="text-rose-300 font-bold">×{n}</span></span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={restartSame} className={`flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r ${accent} text-white font-semibold rounded-xl hover:opacity-90`}>
              <RotateCcw className="size-4" /> Retake Quiz
            </button>
            <button onClick={gotoSetup} className="flex items-center gap-2 px-5 py-2.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-xl font-semibold">
              <Settings2 className="size-4" /> New Settings
            </button>
            <button onClick={practiceWeakAreas} disabled={weakAreas.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed">
              <Target className="size-4" /> Practice Weak Areas
            </button>
            <Link to="/dashboard" className="flex items-center gap-2 px-5 py-2.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-xl font-semibold">
              <Home className="size-4" /> Dashboard
            </Link>
          </div>
        </motion.div>

        {wrongQuestions.length > 0 && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3"><Brain className="size-5 text-fuchsia-300" /><h3 className="text-lg font-bold">Understand Wrong Questions</h3></div>
            <div className="space-y-3">
              {wrongQuestions.map((q) => (
                <div key={q.id} className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-start gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${q.difficulty === "Easy" ? "bg-green-500/20 text-green-300" : q.difficulty === "Medium" ? "bg-yellow-500/20 text-yellow-300" : "bg-red-500/20 text-red-300"}`}>{q.difficulty}</span>
                    <span className="text-xs text-white/50">{q.category}</span>
                    {session.timedOutIds.includes(q.id) && <span className="ml-auto text-xs text-amber-300">⏱ Timed Out</span>}
                  </div>
                  <div className="font-semibold mb-1">{q.title}</div>
                  <div className="text-sm text-white/80 mb-2">{q.question}</div>
                  <div className="text-sm grid sm:grid-cols-2 gap-2 mb-2">
                    <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30">
                      <div className="text-xs text-green-300">Correct</div>
                      <div>{String.fromCharCode(65 + q.correctAnswer)}. {q.options[q.correctAnswer]}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white/5 border border-white/10">
                      <div className="text-xs text-white/50">Explanation</div>
                      <div>{q.explanation}</div>
                    </div>
                  </div>
                  <button onClick={() => { setLearnQuestion(q); setLearnUserAnswer(null); setLearnOpen(true); }}
                    className="text-xs px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-semibold">
                    📖 Deep Dive
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {learnQuestion && (
          <LearnModal open={learnOpen} onClose={() => setLearnOpen(false)} question={learnQuestion} userAnswer={learnUserAnswer} pool={questions} />
        )}
      </div>
    );
  }

  // ============ ACTIVE QUIZ ============
  if (!session || !current) {
    return <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center text-white/70">No question available.</div>;
  }

  const progressPct = Math.round(((session.pos) / session.queue.length) * 100);
  const isFav = !!progress.favorites[`${category}:${current.id}`];
  const perQPct = session.settings.perQSec > 0 ? (perQLeft / session.settings.perQSec) * 100 : 0;
  const perQTone = perQLeft <= 5 ? "from-red-500 to-rose-500" : perQLeft <= 10 ? "from-amber-400 to-orange-500" : "from-cyan-400 to-emerald-500";

  return (
    <div className="space-y-4">
      <Confetti trigger={confetti} />

      <div className="flex flex-wrap items-center gap-3">
        <h1 className={`text-2xl md:text-3xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent`}>{title}</h1>
        {session.mode !== "normal" && (
          <span className="px-2 py-0.5 text-xs rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-200 capitalize">{session.mode} Mode</span>
        )}
        <div className="ml-auto flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-sm bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
            <Clock className="size-4 text-cyan-300" /><span className="font-mono">{fmt(totalLeft)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
            <Trophy className="size-4 text-yellow-400" /><span className="font-mono">{progress.xp} XP</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
            🔥<span className="font-mono">{progress.streak}</span>
          </div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-white/60 mb-1">
          <span>Question {session.pos + 1} / {session.queue.length}</span>
          <span>{session.correctIds.length} correct · {session.wrongIds.length} wrong</span>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <motion.div className={`h-full bg-gradient-to-r ${accent}`} animate={{ width: `${progressPct}%` }} transition={{ duration: 0.4 }} />
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-white/60 mb-1">
          <span className="flex items-center gap-1"><Timer className="size-3" /> Question Timer</span>
          <span className="font-mono">{String(perQLeft).padStart(2, "0")}s</span>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <motion.div className={`h-full bg-gradient-to-r ${perQTone}`} animate={{ width: `${perQPct}%` }} transition={{ duration: 0.4, ease: "linear" }} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={current.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3 }}
          className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl">
          <div className="flex items-start gap-3 mb-4">
            <div>
              <div className="text-xs text-white/50">{current.category} · #{current.id}</div>
              <h2 className="text-xl font-semibold mt-1">{current.title}</h2>
            </div>
            <span className={`ml-auto text-xs px-2 py-1 rounded-full ${current.difficulty === "Easy" ? "bg-green-500/20 text-green-300" : current.difficulty === "Medium" ? "bg-yellow-500/20 text-yellow-300" : "bg-red-500/20 text-red-300"}`}>{current.difficulty}</span>
            <button onClick={bookmarkCurrent} title="Bookmark" className="p-1.5 rounded-md hover:bg-white/10">
              {isFav ? <BookmarkCheck className="size-5 fill-yellow-400 text-yellow-400" /> : <Bookmark className="size-5 text-white/40" />}
            </button>
            <button onClick={() => toggleFavorite(category, current.id)} title="Favorite" className="p-1.5 rounded-md hover:bg-white/10">
              <Heart className={`size-5 ${isFav ? "fill-rose-500 text-rose-500" : "text-white/40"}`} />
            </button>
          </div>

          <p className="text-white/90 mb-5">{current.question}</p>

          <div className="space-y-2">
            {current.options.map((opt, i) => {
              const isCorrect = i === current.correctAnswer;
              const isPicked = i === selected;
              let cls = "border-white/10 bg-white/5 hover:bg-white/10";
              if (feedback) {
                if (isCorrect) cls = "border-green-500/50 bg-green-500/20";
                else if (isPicked) cls = "border-red-500/50 bg-red-500/20";
                else cls = "border-white/10 bg-white/5 opacity-50";
              }
              return (
                <motion.button key={i}
                  whileHover={!feedback ? { scale: 1.01 } : {}}
                  whileTap={!feedback ? { scale: 0.99 } : {}}
                  disabled={!!feedback}
                  onClick={() => onAnswer(i)}
                  className={`w-full text-left p-3 rounded-lg border transition ${cls}`}>
                  <span className="font-mono text-white/50 mr-2">{String.fromCharCode(65 + i)}.</span>
                  {opt}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={`mt-4 p-4 rounded-xl border ${feedback === "correct" ? "bg-green-500/10 border-green-500/30" : feedback === "timeout" ? "bg-amber-500/10 border-amber-500/30" : "bg-red-500/10 border-red-500/30"}`}>
                <div className="font-bold text-lg mb-1">
                  {feedback === "correct" ? "✓ Correct! +100 XP"
                    : feedback === "timeout" ? "⏱ Time Expired (+5 XP)"
                    : "❌ Incorrect (+10 XP)"}
                </div>
                {feedback !== "correct" && (
                  <div className="grid sm:grid-cols-2 gap-2 my-3">
                    <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-sm">
                      <div className="text-xs text-red-300 uppercase tracking-wide">Your Answer</div>
                      <div className="font-medium">{selected !== null ? `${String.fromCharCode(65 + selected)}. ${current.options[selected]}` : "— (no answer)"}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30 text-sm">
                      <div className="text-xs text-green-300 uppercase tracking-wide">Correct Answer</div>
                      <div className="font-medium">{String.fromCharCode(65 + current.correctAnswer)}. {current.options[current.correctAnswer]}</div>
                    </div>
                  </div>
                )}
                <div className="text-sm text-white/80">{current.explanation}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => { setLearnQuestion(current); setLearnUserAnswer(selected); setLearnOpen(true); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-fuchsia-500 to-cyan-500 rounded-lg text-sm font-semibold">
                    <BookOpen className="size-4" /> Understand This Question
                  </button>
                  <button onClick={() => setPracticeOpen((x) => !x)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-lg text-sm font-semibold">
                    <Sparkles className="size-4" /> Practice Similar
                  </button>
                  <button onClick={bookmarkCurrent}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-lg text-sm font-semibold">
                    {isFav ? <BookmarkCheck className="size-4 text-yellow-400" /> : <Bookmark className="size-4" />} Bookmark
                  </button>
                  {feedback !== "correct" && (
                    <button onClick={advance} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-lg text-sm font-semibold ml-auto">
                      Next <ChevronRight className="size-4" />
                    </button>
                  )}
                </div>
                {practiceOpen && (
                  <div className="mt-3 p-3 rounded-lg bg-white/5 border border-white/10 text-sm">
                    Add <b>6 similar questions</b> (3 Easy · 2 Medium · 1 Hard) from <b>{current.category}</b> to the end of this quiz?
                    <div className="mt-2 flex gap-2">
                      <button onClick={injectSimilarQuestions} className="px-3 py-1 rounded bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-semibold">Yes, add them</button>
                      <button onClick={() => setPracticeOpen(false)} className="px-3 py-1 rounded bg-white/10 border border-white/20">Cancel</button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {showHint && !feedback && (
            <div className="mt-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-sm text-yellow-100">💡 {current.hint}</div>
          )}
          {showSolution && !feedback && (
            <div className="mt-3 p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-sm text-cyan-100">
              <div className="font-semibold mb-1">Solution: {String.fromCharCode(65 + current.correctAnswer)}</div>
              <div>{current.explanation}</div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button onClick={() => setShowHint((x) => !x)} disabled={!!feedback} className="flex items-center gap-1 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 rounded-lg text-sm disabled:opacity-40"><Lightbulb className="size-4" /> Hint</button>
            <button onClick={() => setShowSolution((x) => !x)} disabled={!!feedback} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 rounded-lg text-sm disabled:opacity-40"><Eye className="size-4" /> Reveal</button>
            <button onClick={() => { clearKey(K_SESSION(category)); setPhase("setup"); }} className="ml-auto flex items-center gap-1 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-sm">
              <RotateCcw className="size-4" /> Quit & Reconfigure
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {popup && (
          <motion.div initial={{ opacity: 0, y: 50, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 50, scale: 0.8 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold px-6 py-3 rounded-2xl shadow-2xl">
            🏆 Achievement Unlocked: {popup}
          </motion.div>
        )}
      </AnimatePresence>

      {learnQuestion && (
        <LearnModal open={learnOpen} onClose={() => setLearnOpen(false)} question={learnQuestion} userAnswer={learnUserAnswer} pool={questions} />
      )}
    </div>
  );
}

function Stat({ label, value, color = "text-white" }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4">
      <div className="text-xs text-white/50 mb-1">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
