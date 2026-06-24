import { useEffect, useMemo, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import type { Question } from "@/data/dsa";
import { recordAnswer, toggleFavorite, useProgress, type Category } from "@/lib/storage";
import { Confetti } from "./Confetti";
import { LearnModal } from "./LearnModal";
import { Heart, Lightbulb, Shuffle, ChevronRight, Eye, Timer, RotateCcw, Home, Target, Trophy, BookOpen, Brain } from "lucide-react";

interface Props {
  category: Category;
  questions: Question[];
  title: string;
  accent?: string;
  limit?: number;
}

interface Session {
  queue: number[];           // ordered question ids for this run
  pos: number;               // index into queue (questions answered)
  correctIds: number[];
  wrongIds: number[];
  xpEarned: number;
  mode: "normal" | "review";
  unlockedAchievements: string[];
}

const SESSION_KEY = (c: Category) => `interviewverse:session:${c}`;
const USED_KEY = (c: Category) => `interviewverse:used:${c}`;

function readSession(c: Category): Session | null {
  if (typeof window === "undefined") return null;
  try { const r = localStorage.getItem(SESSION_KEY(c)); return r ? JSON.parse(r) : null; } catch { return null; }
}
function writeSession(c: Category, s: Session) {
  localStorage.setItem(SESSION_KEY(c), JSON.stringify(s));
}
function clearSession(c: Category) { localStorage.removeItem(SESSION_KEY(c)); }
function readUsed(c: Category): number[] {
  if (typeof window === "undefined") return [];
  try { const r = localStorage.getItem(USED_KEY(c)); return r ? JSON.parse(r) : []; } catch { return []; }
}
function writeUsed(c: Category, ids: number[]) {
  localStorage.setItem(USED_KEY(c), JSON.stringify(ids));
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildFreshQueue(allIds: number[], used: number[], limit: number): { queue: number[]; resetUsed: boolean } {
  const remaining = allIds.filter((id) => !used.includes(id));
  if (remaining.length >= limit) {
    return { queue: shuffle(remaining).slice(0, limit), resetUsed: false };
  }
  // Not enough unseen — reset and reshuffle
  return { queue: shuffle(allIds).slice(0, Math.min(limit, allIds.length)), resetUsed: true };
}

export function QuizEngine({ category, questions, title, accent = "from-fuchsia-500 to-cyan-500", limit }: Props) {
  const progress = useProgress();
  const effectiveLimit = Math.min(limit ?? questions.length, questions.length);
  const allIds = useMemo(() => questions.map((q) => q.id), [questions]);
  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  const [session, setSession] = useState<Session | null>(() => {
    const existing = readSession(category);
    if (existing && existing.queue.every((id) => byId.has(id))) return existing;
    const { queue, resetUsed } = buildFreshQueue(allIds, readUsed(category), effectiveLimit);
    if (resetUsed) writeUsed(category, []);
    const s: Session = { queue, pos: 0, correctIds: [], wrongIds: [], xpEarned: 0, mode: "normal", unlockedAchievements: [] };
    writeSession(category, s);
    return s;
  });

  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<null | "correct" | "wrong">(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [timer, setTimer] = useState(0);
  const [confetti, setConfetti] = useState(0);
  const [popup, setPopup] = useState<string | null>(null);
  const [learnOpen, setLearnOpen] = useState(false);
  const [learnQuestion, setLearnQuestion] = useState<Question | null>(null);
  const [learnUserAnswer, setLearnUserAnswer] = useState<number | null>(null);

  const isComplete = !!session && session.pos >= session.queue.length;
  const currentId = session && !isComplete ? session.queue[session.pos] : null;
  const current = currentId != null ? byId.get(currentId) ?? null : null;

  function resetQuestionUI() {
    setSelected(null); setFeedback(null); setShowHint(false); setShowSolution(false); setTimer(0);
  }

  useEffect(() => { resetQuestionUI(); }, [currentId]);

  useEffect(() => {
    if (feedback || isComplete || !current) return;
    const t = setInterval(() => setTimer((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [feedback, isComplete, current]);

  const advance = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextPos = prev.pos + 1;
      const next = { ...prev, pos: nextPos };
      writeSession(category, next);
      if (nextPos >= prev.queue.length) {
        // Mark these ids as used (only in normal mode)
        if (prev.mode === "normal") {
          const used = readUsed(category);
          const merged = Array.from(new Set([...used, ...prev.queue]));
          writeUsed(category, merged);
        }
      }
      return next;
    });
  }, [category]);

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
        wrongIds: !correct ? Array.from(new Set([...prev.wrongIds, current.id])) : prev.wrongIds.filter((id) => prev.mode === "review" && correct ? id !== current.id : true),
        unlockedAchievements: newAchievements.length ? [...prev.unlockedAchievements, ...newAchievements] : prev.unlockedAchievements,
      };
      writeSession(category, updated);
      return updated;
    });

    if (correct) {
      setTimeout(() => { setPopup(null); advance(); }, 1500);
    }
    // On wrong: do NOT auto-advance. User must click Next or Understand This Question.
  }

  function restartFresh() {
    const { queue, resetUsed } = buildFreshQueue(allIds, readUsed(category), effectiveLimit);
    if (resetUsed) writeUsed(category, []);
    const s: Session = { queue, pos: 0, correctIds: [], wrongIds: [], xpEarned: 0, mode: "normal", unlockedAchievements: [] };
    writeSession(category, s);
    setSession(s);
    resetQuestionUI();
  }

  function practiceWrong() {
    if (!session || session.wrongIds.length === 0) return;
    const s: Session = { queue: shuffle(session.wrongIds), pos: 0, correctIds: [], wrongIds: [], xpEarned: 0, mode: "review", unlockedAchievements: [] };
    writeSession(category, s);
    setSession(s);
    resetQuestionUI();
  }

  function skipCurrent() {
    if (isComplete || !current) return;
    advance();
  }
  function randomJump() {
    // Jump to a random unanswered position within remaining queue
    if (!session || isComplete) return;
    const remaining = session.queue.length - session.pos;
    if (remaining <= 1) return;
    const offset = Math.floor(Math.random() * remaining);
    setSession((prev) => {
      if (!prev) return prev;
      // Swap current with random remaining
      const newQueue = [...prev.queue];
      const target = prev.pos + offset;
      [newQueue[prev.pos], newQueue[target]] = [newQueue[target], newQueue[prev.pos]];
      const updated = { ...prev, queue: newQueue };
      writeSession(category, updated);
      return updated;
    });
    resetQuestionUI();
  }

  const isFav = current ? !!progress.favorites[`${category}:${current.id}`] : false;

  // ---------- COMPLETION SCREEN ----------
  if (session && isComplete) {
    const total = session.queue.length;
    const correct = session.correctIds.length;
    const wrong = total - correct;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    return (
      <div className="space-y-6">
        <Confetti trigger={1} />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-br from-white/10 to-white/5 border border-white/15 rounded-3xl p-8 md:p-10 backdrop-blur-xl text-center"
        >
          <div className="text-6xl mb-3">🎉</div>
          <h1 className={`text-4xl md:text-5xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent mb-2`}>
            Congratulations!
          </h1>
          <p className="text-white/70 mb-8">You completed <span className="font-semibold text-white">{title}</span>{session.mode === "review" ? " (Review)" : ""}</p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <Stat label="Total" value={total} />
            <Stat label="Correct" value={correct} color="text-green-300" />
            <Stat label="Wrong" value={wrong} color="text-red-300" />
            <Stat label="Accuracy" value={`${accuracy}%`} color="text-cyan-300" />
          </div>

          <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6 inline-flex items-center gap-3">
            <Trophy className="size-6 text-yellow-400" />
            <span className="text-2xl font-bold text-yellow-300">+{session.xpEarned} XP</span>
          </div>

          {session.unlockedAchievements.length > 0 && (
            <div className="mb-8">
              <div className="text-sm text-white/60 mb-2">Achievements Unlocked</div>
              <div className="flex flex-wrap justify-center gap-2">
                {Array.from(new Set(session.unlockedAchievements)).map((a) => (
                  <span key={a} className="px-3 py-1.5 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/40 rounded-full text-sm">🏆 {a}</span>
                ))}
              </div>
            </div>
          )}

          {(() => {
            const weakMap: Record<string, number> = {};
            session.wrongIds.forEach((id) => {
              const q = byId.get(id);
              if (q) weakMap[q.category] = (weakMap[q.category] || 0) + 1;
            });
            const weakAreas = Object.entries(weakMap).sort((a, b) => b[1] - a[1]);
            if (weakAreas.length === 0) return null;
            return (
              <div className="mb-8 text-left max-w-xl mx-auto">
                <div className="text-sm font-semibold text-white/80 mb-2 text-center">🎯 Areas To Improve</div>
                <div className="flex flex-wrap justify-center gap-2 mb-3">
                  {weakAreas.map(([cat, n]) => (
                    <span key={cat} className="px-3 py-1.5 bg-rose-500/15 border border-rose-500/40 rounded-full text-sm">
                      {cat} <span className="text-rose-300 font-bold">×{n}</span>
                    </span>
                  ))}
                </div>
                <div className="text-xs text-white/60 text-center">Use "Practice Wrong Answers" below to revisit these and master the concepts.</div>
              </div>
            );
          })()}

          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={restartFresh} className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-fuchsia-500 to-cyan-500 text-white font-semibold rounded-xl hover:opacity-90">
              <RotateCcw className="size-4" /> Restart Quiz
            </button>
            <Link to="/dashboard" className="flex items-center gap-2 px-5 py-2.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-xl font-semibold">
              <Home className="size-4" /> Go To Dashboard
            </Link>
            <button
              onClick={practiceWrong}
              disabled={session.wrongIds.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Target className="size-4" /> Retry Wrong Questions ({session.wrongIds.length})
            </button>
            <button
              onClick={() => {
                const wrongQ = session.wrongIds[0] ? byId.get(session.wrongIds[0]) : null;
                if (wrongQ) { setLearnQuestion(wrongQ); setLearnUserAnswer(null); setLearnOpen(true); }
              }}
              disabled={session.wrongIds.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500/20 border border-cyan-500/40 hover:bg-cyan-500/30 rounded-xl font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Brain className="size-4" /> Understand Concepts
            </button>
          </div>
        </motion.div>
        {learnQuestion && (
          <LearnModal open={learnOpen} onClose={() => setLearnOpen(false)} question={learnQuestion} userAnswer={learnUserAnswer} pool={questions} />
        )}
      </div>
    );
  }

  // ---------- ACTIVE QUIZ ----------
  if (!session || !current) {
    return <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center text-white/70">No questions available.</div>;
  }

  const progressPct = Math.round((session.pos / session.queue.length) * 100);

  return (
    <div className="space-y-4">
      <Confetti trigger={confetti} />

      <div className="flex flex-wrap items-center gap-3">
        <h1 className={`text-3xl md:text-4xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent`}>{title}</h1>
        {session.mode === "review" && <span className="px-2 py-0.5 text-xs rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-200">Review Mode</span>}
        <div className="ml-auto flex items-center gap-2 text-sm bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
          <Timer className="size-4 text-cyan-300" />
          <span className="font-mono">{Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}</span>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-white/60 mb-1">
          <span>Question {session.pos + 1} of {session.queue.length}</span>
          <span>{session.correctIds.length} correct • {session.wrongIds.length} wrong</span>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <motion.div className={`h-full bg-gradient-to-r ${accent}`} animate={{ width: `${progressPct}%` }} transition={{ duration: 0.4 }} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={randomJump} className="ml-auto flex items-center gap-1.5 bg-white/5 border border-white/10 hover:bg-white/10 px-3 py-1.5 rounded-lg text-sm">
          <Shuffle className="size-4" /> Shuffle Remaining
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-xl"
        >
          <div className="flex items-start gap-3 mb-4">
            <div>
              <div className="text-xs text-white/50">{current.category} • #{current.id}</div>
              <h2 className="text-xl font-semibold mt-1">{current.title}</h2>
            </div>
            <span className={`ml-auto text-xs px-2 py-1 rounded-full ${current.difficulty === "Easy" ? "bg-green-500/20 text-green-300" : current.difficulty === "Medium" ? "bg-yellow-500/20 text-yellow-300" : "bg-red-500/20 text-red-300"}`}>{current.difficulty}</span>
            <button onClick={() => toggleFavorite(category, current.id)} className="p-1.5 rounded-md hover:bg-white/10">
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
                <motion.button
                  key={i}
                  whileHover={!feedback ? { scale: 1.01 } : {}}
                  whileTap={!feedback ? { scale: 0.99 } : {}}
                  disabled={!!feedback}
                  onClick={() => onAnswer(i)}
                  className={`w-full text-left p-3 rounded-lg border transition ${cls}`}
                >
                  <span className="font-mono text-white/50 mr-2">{String.fromCharCode(65 + i)}.</span>
                  {opt}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`mt-4 p-4 rounded-xl border ${feedback === "correct" ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"}`}
              >
                <div className="font-bold text-lg mb-1">
                  {feedback === "correct" ? "✓ Correct! +100 XP" : "❌ Incorrect (+10 XP)"}
                </div>
                {feedback === "wrong" && (
                  <div className="grid sm:grid-cols-2 gap-2 my-3">
                    <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30 text-sm">
                      <div className="text-xs text-red-300 uppercase tracking-wide">Your Answer</div>
                      <div className="font-medium">{selected !== null ? `${String.fromCharCode(65 + selected)}. ${current.options[selected]}` : "—"}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30 text-sm">
                      <div className="text-xs text-green-300 uppercase tracking-wide">Correct Answer</div>
                      <div className="font-medium">{String.fromCharCode(65 + current.correctAnswer)}. {current.options[current.correctAnswer]}</div>
                    </div>
                  </div>
                )}
                <div className="text-sm text-white/80">{current.explanation}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => { setLearnQuestion(current); setLearnUserAnswer(selected); setLearnOpen(true); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-fuchsia-500 to-cyan-500 rounded-lg text-sm font-semibold"
                  >
                    <BookOpen className="size-4" /> 📖 Understand This Question
                  </button>
                  {feedback === "wrong" && (
                    <button onClick={advance} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 border border-white/20 hover:bg-white/15 rounded-lg text-sm font-semibold">
                      Next Question <ChevronRight className="size-4" />
                    </button>
                  )}
                </div>
                {feedback === "correct" && (
                  <div className="text-xs text-white/50 mt-2">
                    {session.pos + 1 >= session.queue.length ? "Showing results..." : "Loading next question..."}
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
            <button onClick={skipCurrent} disabled={!!feedback} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-sm disabled:opacity-40">
              Skip <ChevronRight className="size-4" />
            </button>
            <button onClick={() => setShowHint((x) => !x)} className="flex items-center gap-1 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 rounded-lg text-sm"><Lightbulb className="size-4" /> Hint</button>
            <button onClick={() => setShowSolution((x) => !x)} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 rounded-lg text-sm"><Eye className="size-4" /> Reveal</button>
            <button onClick={restartFresh} className="ml-auto flex items-center gap-1 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-sm">
              <RotateCcw className="size-4" /> Restart
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.8 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold px-6 py-3 rounded-2xl shadow-2xl"
          >
            🏆 Achievement Unlocked: {popup}
          </motion.div>
        )}
      </AnimatePresence>

      {learnQuestion && (
        <LearnModal
          open={learnOpen}
          onClose={() => setLearnOpen(false)}
          question={learnQuestion}
          userAnswer={learnUserAnswer}
          pool={questions}
        />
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
