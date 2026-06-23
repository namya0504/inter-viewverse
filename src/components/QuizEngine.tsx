import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Question } from "@/data/dsa";
import { recordAnswer, toggleFavorite, useProgress, type Category } from "@/lib/storage";
import { Confetti } from "./Confetti";
import { Heart, Lightbulb, Shuffle, ChevronLeft, ChevronRight, Search, Eye, Timer } from "lucide-react";

interface Props {
  category: Category;
  questions: Question[];
  title: string;
  accent?: string;
}

export function QuizEngine({ category, questions, title, accent = "from-fuchsia-500 to-cyan-500" }: Props) {
  const progress = useProgress();
  const [idx, setIdx] = useState(0);
  const [difficulty, setDifficulty] = useState<"All" | "Easy" | "Medium" | "Hard">("All");
  const [cat, setCat] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<null | "correct" | "wrong">(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [timer, setTimer] = useState(0);
  const [confetti, setConfetti] = useState(0);
  const [popup, setPopup] = useState<string | null>(null);

  const categories = useMemo(() => ["All", ...Array.from(new Set(questions.map((q) => q.category)))], [questions]);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (difficulty !== "All" && q.difficulty !== difficulty) return false;
      if (cat !== "All" && q.category !== cat) return false;
      if (search && !q.question.toLowerCase().includes(search.toLowerCase()) && !q.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [questions, difficulty, cat, search]);

  useEffect(() => { setIdx(0); reset(); }, [difficulty, cat, search]);

  useEffect(() => {
    if (feedback) return;
    const t = setInterval(() => setTimer((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [feedback, idx]);

  function reset() {
    setSelected(null);
    setFeedback(null);
    setShowHint(false);
    setShowSolution(false);
    setTimer(0);
  }

  const current = filtered[idx];

  function next() {
    if (!filtered.length) return;
    setIdx((i) => (i + 1) % filtered.length);
    reset();
  }
  function prev() {
    if (!filtered.length) return;
    setIdx((i) => (i - 1 + filtered.length) % filtered.length);
    reset();
  }
  function random() {
    if (!filtered.length) return;
    setIdx(Math.floor(Math.random() * filtered.length));
    reset();
  }

  function onAnswer(optionIdx: number) {
    if (feedback || !current) return;
    setSelected(optionIdx);
    const correct = optionIdx === current.correctAnswer;
    setFeedback(correct ? "correct" : "wrong");
    if (correct) setConfetti((c) => c + 1);
    const { newAchievements } = recordAnswer({ category, id: current.id, correct });
    if (newAchievements.length) setPopup(newAchievements[0]);
    setTimeout(() => {
      setPopup(null);
      next();
    }, 2000);
  }

  function markSolved() {
    if (!current) return;
    recordAnswer({ category, id: current.id, correct: true, xpDelta: 50 });
    next();
  }

  const isFav = current ? !!progress.favorites[`${category}:${current.id}`] : false;

  return (
    <div className="space-y-4">
      <Confetti trigger={confetti} />

      <div className="flex flex-wrap items-center gap-3">
        <h1 className={`text-3xl md:text-4xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent`}>{title}</h1>
        <div className="ml-auto flex items-center gap-2 text-sm bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
          <Timer className="size-4 text-cyan-300" />
          <span className="font-mono">{Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex gap-1 bg-white/5 border border-white/10 rounded-lg p-1">
          {(["All", "Easy", "Medium", "Hard"] as const).map((d) => (
            <button key={d} onClick={() => setDifficulty(d)} className={`px-3 py-1 rounded-md text-sm transition ${difficulty === d ? "bg-white/15 text-white" : "text-white/60 hover:text-white"}`}>{d}</button>
          ))}
        </div>
        {categories.length > 2 && (
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm">
            {categories.map((c) => <option key={c} value={c} className="bg-[#0b0b1f]">{c}</option>)}
          </select>
        )}
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-white/40" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-sm placeholder:text-white/40" />
        </div>
        <button onClick={random} className="ml-auto flex items-center gap-1.5 bg-white/5 border border-white/10 hover:bg-white/10 px-3 py-1.5 rounded-lg text-sm">
          <Shuffle className="size-4" /> Random
        </button>
      </div>

      {!current ? (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center text-white/70">No questions match your filters.</div>
      ) : (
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
                <div className="text-xs text-white/50">{current.category} • #{current.id} • {idx + 1}/{filtered.length}</div>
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
                    {feedback === "correct" ? "✓ Correct! +100 XP" : "❌ Wrong (+10 XP)"}
                  </div>
                  <div className="text-sm text-white/80">{current.explanation}</div>
                  <div className="text-xs text-white/50 mt-2">Loading next question...</div>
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
              <button onClick={prev} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-sm"><ChevronLeft className="size-4" /> Prev</button>
              <button onClick={next} className="flex items-center gap-1 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-sm">Next <ChevronRight className="size-4" /></button>
              <button onClick={() => setShowHint((x) => !x)} className="flex items-center gap-1 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 rounded-lg text-sm"><Lightbulb className="size-4" /> Hint</button>
              <button onClick={() => setShowSolution((x) => !x)} className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 rounded-lg text-sm"><Eye className="size-4" /> Reveal</button>
              <button onClick={markSolved} className="ml-auto px-3 py-1.5 bg-gradient-to-r from-fuchsia-500 to-cyan-500 text-white font-semibold rounded-lg text-sm hover:opacity-90">Mark Solved (+50 XP)</button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}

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
    </div>
  );
}
