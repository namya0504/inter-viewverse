import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { markLesson, useProgress, type Category } from "@/lib/storage";
import type { Lesson } from "@/data/lessons";
import { Check, Lock } from "lucide-react";

export function LessonHub({ category, lessons, title, accent }: { category: Category; lessons: Lesson[]; title: string; accent: string }) {
  const p = useProgress();
  const [active, setActive] = useState(0);
  const [quizState, setQuizState] = useState<null | "correct" | "wrong">(null);
  const [selected, setSelected] = useState<number | null>(null);

  const done = (i: number) => !!p.lessonsDone[`${category}:${lessons[i].id}`];
  const unlocked = (i: number) => i === 0 || done(i - 1);

  const lesson = lessons[active];

  function answerQuiz(i: number) {
    if (quizState) return;
    setSelected(i);
    const ok = i === lesson.quiz.correctAnswer;
    setQuizState(ok ? "correct" : "wrong");
    if (ok) {
      markLesson(category, lesson.id, 75);
      setTimeout(() => {
        setQuizState(null); setSelected(null);
        if (active < lessons.length - 1) setActive(active + 1);
      }, 1600);
    } else {
      setTimeout(() => { setQuizState(null); setSelected(null); }, 1600);
    }
  }

  return (
    <Layout>
      <h1 className={`text-3xl md:text-4xl font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent mb-6`}>{title}</h1>
      <div className="grid lg:grid-cols-[260px_1fr] gap-5">
        <div className="space-y-2">
          {lessons.map((l, i) => {
            const isDone = done(i);
            const lock = !unlocked(i);
            return (
              <button
                key={l.id}
                disabled={lock}
                onClick={() => setActive(i)}
                className={`w-full text-left p-3 rounded-xl border transition flex items-center gap-3 ${active === i ? "bg-white/10 border-white/30" : "bg-white/5 border-white/10 hover:bg-white/10"} ${lock ? "opacity-40 cursor-not-allowed" : ""}`}
              >
                <div className={`size-7 rounded-full flex items-center justify-center text-xs font-bold ${isDone ? "bg-green-500/30 text-green-300" : "bg-white/10"}`}>
                  {isDone ? <Check className="size-4" /> : lock ? <Lock className="size-3.5" /> : i + 1}
                </div>
                <div>
                  <div className="text-sm font-semibold">{l.title}</div>
                  <div className="text-xs text-white/50">{l.topic}</div>
                </div>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={lesson.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{lesson.title}</h2>
              {done(active) && <span className="text-xs px-2 py-1 bg-green-500/20 text-green-300 rounded-full">Completed</span>}
            </div>
            <p className="text-white/80">{lesson.content}</p>
            <pre className="bg-black/40 border border-white/10 rounded-lg p-4 text-sm overflow-x-auto"><code>{lesson.code}</code></pre>

            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="text-xs uppercase tracking-wider text-white/50 mb-2">Quiz</div>
              <div className="font-semibold mb-3">{lesson.quiz.question}</div>
              <div className="space-y-2">
                {lesson.quiz.options.map((opt, i) => {
                  const isCorrect = i === lesson.quiz.correctAnswer;
                  const isPicked = i === selected;
                  let cls = "border-white/10 bg-white/5 hover:bg-white/10";
                  if (quizState) {
                    if (isCorrect) cls = "border-green-500/50 bg-green-500/20";
                    else if (isPicked) cls = "border-red-500/50 bg-red-500/20";
                    else cls = "opacity-50";
                  }
                  return (
                    <button key={i} disabled={!!quizState} onClick={() => answerQuiz(i)} className={`w-full text-left p-2.5 rounded-lg border text-sm transition ${cls}`}>
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizState === "correct" && <div className="mt-3 text-sm text-green-300">✓ {lesson.quiz.explanation} (+75 XP). Next lesson unlocked!</div>}
              {quizState === "wrong" && <div className="mt-3 text-sm text-red-300">Not quite. {lesson.quiz.explanation}</div>}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </Layout>
  );
}

export const Route = createFileRoute("/_lessonhub")({
  component: () => null,
});
