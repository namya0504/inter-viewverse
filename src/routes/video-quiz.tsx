import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { Confetti } from "@/components/Confetti";
import {
  fetchVideoMeta,
  generateQuiz,
  practiceMore,
  detectTopic,
  saveHistory,
  type VideoMeta,
  type QuizResult,
} from "@/lib/videoQuiz";
import type { AnyQ } from "@/data/videoTopics";
import type { TopicBank } from "@/data/videoTopics";
import { recordAnswer } from "@/lib/storage";
import {
  Youtube,
  PlayCircle,
  Sparkles,
  CheckCircle2,
  XCircle,
  BookOpen,
  Lightbulb,
  Rocket,
  RefreshCw,
  History,
  X,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/video-quiz")({
  head: () => ({
    meta: [
      { title: "Video → Quiz Generator — InterviewVerse" },
      { name: "description", content: "Paste a YouTube URL and get an instant 15-question quiz with explanations." },
    ],
  }),
  component: VideoQuizPage,
});

type Phase = "input" | "loading" | "preview" | "quiz" | "done";

function VideoQuizPage() {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("input");
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [topic, setTopic] = useState<TopicBank | null>(null);
  const [quiz, setQuiz] = useState<AnyQ[]>([]);

  async function handleGenerate(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!url.trim()) {
      setError("Please enter a valid video URL.");
      return;
    }
    setPhase("loading");
    try {
      const m = await fetchVideoMeta(url);
      const t = detectTopic(m.title);
      setMeta(m);
      setTopic(t);
      setQuiz(generateQuiz(t));
      setPhase("preview");
    } catch (err) {
      setError((err as Error).message || "Please enter a valid video URL.");
      setPhase("input");
    }
  }

  function startQuiz() {
    setPhase("quiz");
  }

  function reset() {
    setPhase("input");
    setUrl("");
    setMeta(null);
    setTopic(null);
    setQuiz([]);
    setError(null);
  }

  return (
    <Layout>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-4xl font-extrabold bg-gradient-to-r from-rose-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-3">
            <Youtube className="size-9 text-red-500" /> Video → Quiz
          </h1>
          <p className="text-white/60 mt-1">Paste a YouTube link. Get 15 instant questions with explanations.</p>
        </div>
        <Link
          to="/video-history"
          className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm flex items-center gap-2"
        >
          <History className="size-4" /> History
        </Link>
      </div>

      <AnimatePresence mode="wait">
        {phase === "input" && (
          <motion.div key="input" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <form
              onSubmit={handleGenerate}
              className="bg-white/5 border border-white/10 rounded-2xl p-6 max-w-3xl mx-auto"
            >
              <label className="text-sm text-white/70">YouTube video URL</label>
              <div className="flex gap-2 mt-2">
                <input
                  autoFocus
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2.5 text-white placeholder:text-white/30 focus:outline-none focus:border-fuchsia-400"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-semibold flex items-center gap-2 hover:opacity-90"
                >
                  <Sparkles className="size-4" /> Generate
                </button>
              </div>
              {error && <div className="mt-3 text-sm text-red-300">⚠ {error}</div>}
              <div className="mt-5 text-xs text-white/50 space-y-1">
                <div>Supports youtube.com/watch?v=…, youtu.be/…, and /shorts/… URLs.</div>
                <div>Try a video about React, JavaScript, Python, SQL, ML or DSA to see a tailored quiz.</div>
              </div>
            </form>
          </motion.div>
        )}

        {phase === "loading" && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center py-20 gap-4"
          >
            <div className="size-14 rounded-full border-4 border-fuchsia-400/30 border-t-fuchsia-400 animate-spin" />
            <div className="text-white/70">Fetching video and generating your quiz…</div>
          </motion.div>
        )}

        {phase === "preview" && meta && topic && (
          <motion.div key="preview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <VideoCard meta={meta} topic={topic} />
            <div className="mt-6 flex justify-center gap-3">
              <button
                onClick={startQuiz}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-bold flex items-center gap-2 hover:scale-[1.02] transition"
              >
                <PlayCircle className="size-5" /> Start 15-Question Quiz
              </button>
              <button onClick={reset} className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10">
                Try another video
              </button>
            </div>
          </motion.div>
        )}

        {phase === "quiz" && meta && topic && (
          <QuizRunner
            key="quiz"
            meta={meta}
            topic={topic}
            quiz={quiz}
            onFinish={() => setPhase("done")}
            onReset={reset}
          />
        )}
      </AnimatePresence>
    </Layout>
  );
}

function VideoCard({ meta, topic }: { meta: VideoMeta; topic: TopicBank }) {
  return (
    <div className="grid md:grid-cols-2 gap-5 bg-white/5 border border-white/10 rounded-2xl p-5">
      <div className="aspect-video rounded-xl overflow-hidden bg-black relative">
        <iframe
          src={`https://www.youtube.com/embed/${meta.videoId}`}
          title={meta.title}
          allowFullScreen
          className="w-full h-full"
        />
      </div>
      <div>
        <div className="text-xs uppercase tracking-wide text-fuchsia-300 mb-1">Detected topic: {topic.label}</div>
        <h2 className="text-2xl font-bold leading-tight">{meta.title}</h2>
        <div className="text-white/60 mt-1">{meta.author}</div>
        <div className="mt-4 p-3 rounded-lg bg-black/30 border border-white/10 text-sm text-white/80">
          {topic.summary}
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
          <Stat n="5" l="MCQ" />
          <Stat n="5" l="True/False" />
          <Stat n="3" l="Fill blank" />
          <Stat n="2" l="Short" />
        </div>
      </div>
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="p-2 rounded-lg bg-white/5 border border-white/10">
      <div className="text-lg font-bold text-fuchsia-300">{n}</div>
      <div className="text-white/60">{l}</div>
    </div>
  );
}

// ---------------- Quiz Runner ----------------

interface AnswerRecord {
  q: AnyQ;
  userAnswer: string | number | boolean | null;
  correct: boolean;
}

function QuizRunner({
  meta,
  topic,
  quiz,
  onFinish,
  onReset,
}: {
  meta: VideoMeta;
  topic: TopicBank;
  quiz: AnyQ[];
  onFinish: () => void;
  onReset: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [reveal, setReveal] = useState<AnswerRecord | null>(null);
  const [learnOpen, setLearnOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [startTime] = useState(() => Date.now());
  const [showConfetti, setShowConfetti] = useState(false);
  const [extraQs, setExtraQs] = useState<AnyQ[]>([]);
  const [reviewMode, setReviewMode] = useState(false);
  const finishedRef = useRef(false);

  const current = quiz[idx];
  const progress = ((idx) / quiz.length) * 100;

  function recordAndReveal(userAnswer: string | number | boolean | null, correct: boolean) {
    const rec: AnswerRecord = { q: current, userAnswer, correct };
    setAnswers((prev) => [...prev, rec]);
    setReveal(rec);
    recordAnswer({ category: "dsa", id: `vq:${meta.videoId}:${idx}`, correct, xpDelta: correct ? 50 : 10 });
    if (correct) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 900);
    }
  }

  function next() {
    setReveal(null);
    setLearnOpen(false);
    if (idx + 1 >= quiz.length) {
      finalize();
    } else {
      setIdx((i) => i + 1);
    }
  }

  function finalize() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const correct = answers.filter((a) => a.correct).length;
    const wrong = answers.length - correct;
    const timeSec = Math.round((Date.now() - startTime) / 1000);
    const acc = answers.length ? Math.round((correct / answers.length) * 100) : 0;
    const xp = correct * 50 + wrong * 10;
    // Weak areas: bucket by question type
    const weak: Record<string, number> = {};
    answers.filter((a) => !a.correct).forEach((a) => {
      const k = typeLabel(a.q.type);
      weak[k] = (weak[k] || 0) + 1;
    });
    const weakAreas = Object.entries(weak)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} (${v})`);
    const result: QuizResult = {
      videoId: meta.videoId,
      url: meta.url,
      title: meta.title,
      thumbnail: meta.thumbnail,
      topicId: topic.id,
      topicLabel: topic.label,
      score: correct,
      total: answers.length,
      correct,
      wrong,
      accuracy: acc,
      xp,
      timeSec,
      weakAreas,
      date: new Date().toISOString(),
    };
    saveHistory(result);
    setDone(true);
    setTimeout(onFinish, 0);
  }

  if (done) {
    const correctCount = answers.filter((a) => a.correct).length;
    const wrongCount = answers.length - correctCount;
    const acc = answers.length ? Math.round((correctCount / answers.length) * 100) : 0;
    const timeSec = Math.round((Date.now() - startTime) / 1000);
    return (
      <CompletionScreen
        meta={meta}
        topic={topic}
        answers={answers}
        correct={correctCount}
        wrong={wrongCount}
        accuracy={acc}
        timeSec={timeSec}
        xp={correctCount * 50 + wrongCount * 10}
        onReset={onReset}
      />
    );
  }

  if (reviewMode) {
    return <ReviewAnswers answers={answers} back={() => setReviewMode(false)} />;
  }

  // Practice More flow: insert extra questions inline if requested
  const activeQ = extraQs.length > 0 && idx >= quiz.length - 1 ? extraQs[0] : current;

  return (
    <div className="max-w-3xl mx-auto">
      {showConfetti && <Confetti trigger={idx + 1} />}
      <div className="flex items-center justify-between text-xs text-white/60 mb-2">
        <span>
          Question {idx + 1} / {quiz.length} • {typeLabel(activeQ.type)}
        </span>
        <button onClick={onReset} className="hover:text-white flex items-center gap-1">
          <X className="size-3.5" /> Exit
        </button>
      </div>
      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-5">
        <motion.div
          animate={{ width: `${progress}%` }}
          className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-500"
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          className="bg-white/5 border border-white/10 rounded-2xl p-6"
        >
          <QuestionView q={activeQ} disabled={!!reveal} onAnswer={recordAndReveal} reveal={reveal} />
        </motion.div>
      </AnimatePresence>

      {reveal && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-3">
          <FeedbackPanel rec={reveal} />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setLearnOpen(true)}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 font-semibold text-sm flex items-center gap-2"
            >
              <BookOpen className="size-4" /> 📚 Understand This Topic
            </button>
            <button
              onClick={() => setExtraQs(practiceMore(topic))}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 font-semibold text-sm flex items-center gap-2"
            >
              <Rocket className="size-4" /> Practice More
            </button>
            <button
              onClick={next}
              className="ml-auto px-5 py-2 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-bold text-sm flex items-center gap-2"
            >
              Next <ArrowRight className="size-4" />
            </button>
          </div>
          {extraQs.length > 0 && (
            <ExtraPractice
              questions={extraQs}
              onClose={() => setExtraQs([])}
              topic={topic}
            />
          )}
        </motion.div>
      )}

      {learnOpen && <LearnPanel topic={topic} onClose={() => setLearnOpen(false)} />}
    </div>
  );
}

function QuestionView({
  q,
  onAnswer,
  disabled,
  reveal,
}: {
  q: AnyQ;
  onAnswer: (v: string | number | boolean | null, correct: boolean) => void;
  disabled: boolean;
  reveal: AnswerRecord | null;
}) {
  const [text, setText] = useState("");
  useEffect(() => {
    setText("");
  }, [q]);

  if (q.type === "mcq") {
    return (
      <div>
        <div className="text-xs text-fuchsia-300 mb-1">Multiple Choice</div>
        <h3 className="text-xl font-bold mb-4">{q.q}</h3>
        <div className="space-y-2">
          {q.options.map((opt, i) => {
            const isCorrect = reveal && i === q.answer;
            const isPicked = reveal && reveal.userAnswer === i;
            const cls = !reveal
              ? "bg-white/5 hover:bg-white/10 border-white/10"
              : isCorrect
              ? "bg-green-500/15 border-green-500/40"
              : isPicked
              ? "bg-red-500/15 border-red-500/40"
              : "bg-white/5 border-white/10 opacity-60";
            return (
              <button
                key={i}
                disabled={disabled}
                onClick={() => onAnswer(i, i === q.answer)}
                className={`w-full text-left p-3 rounded-lg border transition ${cls} disabled:cursor-not-allowed`}
              >
                <span className="font-mono mr-2 text-fuchsia-300">{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (q.type === "tf") {
    return (
      <div>
        <div className="text-xs text-cyan-300 mb-1">True / False</div>
        <h3 className="text-xl font-bold mb-4">{q.q}</h3>
        <div className="grid grid-cols-2 gap-2">
          {[true, false].map((val) => {
            const isCorrect = reveal && val === q.answer;
            const isPicked = reveal && reveal.userAnswer === val;
            const cls = !reveal
              ? "bg-white/5 hover:bg-white/10 border-white/10"
              : isCorrect
              ? "bg-green-500/15 border-green-500/40"
              : isPicked
              ? "bg-red-500/15 border-red-500/40"
              : "bg-white/5 border-white/10 opacity-60";
            return (
              <button
                key={String(val)}
                disabled={disabled}
                onClick={() => onAnswer(val, val === q.answer)}
                className={`p-4 rounded-lg border font-semibold ${cls} disabled:cursor-not-allowed`}
              >
                {val ? "✓ True" : "✗ False"}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  if (q.type === "fib") {
    const submit = () => {
      const ok = text.trim().toLowerCase() === q.answer.trim().toLowerCase();
      onAnswer(text.trim(), ok);
    };
    return (
      <div>
        <div className="text-xs text-amber-300 mb-1">Fill in the blank</div>
        <h3 className="text-xl font-bold mb-4">{q.q}</h3>
        <input
          autoFocus
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !disabled && text.trim() && submit()}
          className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2.5 text-white placeholder:text-white/30 focus:outline-none focus:border-amber-400"
          placeholder="Your answer…"
        />
        {!reveal && (
          <button
            onClick={submit}
            disabled={!text.trim()}
            className="mt-3 px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-50"
          >
            Submit
          </button>
        )}
        {reveal && (
          <div className="mt-3 text-sm">
            Correct answer: <span className="font-bold text-green-300">{q.answer}</span>
          </div>
        )}
      </div>
    );
  }
  // short answer
  const submit = () => {
    const lower = text.trim().toLowerCase();
    const hits = q.keywords.filter((k) => lower.includes(k.toLowerCase())).length;
    const ok = lower.length >= 20 && hits >= Math.max(1, Math.floor(q.keywords.length / 2));
    onAnswer(text.trim(), ok);
  };
  return (
    <div>
      <div className="text-xs text-emerald-300 mb-1">Short Answer</div>
      <h3 className="text-xl font-bold mb-4">{q.q}</h3>
      <textarea
        autoFocus
        rows={4}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2.5 text-white placeholder:text-white/30 focus:outline-none focus:border-emerald-400"
        placeholder="Type your answer (at least 20 characters)…"
      />
      {!reveal && (
        <button
          onClick={submit}
          disabled={text.trim().length < 5}
          className="mt-3 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold disabled:opacity-50"
        >
          Submit
        </button>
      )}
      {reveal && (
        <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm">
          <div className="font-semibold text-emerald-300 mb-1">Model Answer</div>
          <div className="text-white/85">{q.model}</div>
        </div>
      )}
    </div>
  );
}

function FeedbackPanel({ rec }: { rec: AnswerRecord }) {
  const correct = rec.correct;
  const q = rec.q;
  return (
    <div
      className={`p-4 rounded-xl border ${
        correct ? "bg-green-500/10 border-green-500/30" : "bg-red-500/10 border-red-500/30"
      }`}
    >
      <div className="flex items-center gap-2 font-bold mb-2">
        {correct ? (
          <>
            <CheckCircle2 className="size-5 text-green-400" /> Correct ✓
          </>
        ) : (
          <>
            <XCircle className="size-5 text-red-400" /> Incorrect ❌
          </>
        )}
      </div>
      {q.type !== "sa" && (
        <>
          <div className="text-sm text-white/80 mb-2">
            {q.type === "mcq" && (
              <>Correct answer: <b>{String.fromCharCode(65 + q.answer)}. {q.options[q.answer]}</b></>
            )}
            {q.type === "tf" && <>Correct answer: <b>{q.answer ? "True" : "False"}</b></>}
            {q.type === "fib" && <>Correct answer: <b>{q.answer}</b></>}
          </div>
          <div className="text-sm text-white/75">{q.explain}</div>
          {!correct && (
            <div className="mt-3 grid sm:grid-cols-2 gap-2 text-sm">
              <Mini title="Why your answer is wrong" body="Your choice missed the key insight covered in the explanation above. Re-read it and notice the distinguishing detail." />
              <Mini title="Interview Tip" body="When asked about this concept, lead with the definition, then a tiny example, then trade-offs." />
            </div>
          )}
        </>
      )}
      {q.type === "sa" && (
        <div className="text-sm text-white/80">
          {correct
            ? "Solid answer — your response touched the key keywords for this topic."
            : "Your answer didn't cover enough of the key concepts. Compare with the model answer above."}
        </div>
      )}
    </div>
  );
}

function Mini({ title, body }: { title: string; body: string }) {
  return (
    <div className="p-3 rounded-lg bg-black/30 border border-white/10">
      <div className="font-semibold text-white/90 mb-0.5">{title}</div>
      <div className="text-white/70">{body}</div>
    </div>
  );
}

function ExtraPractice({
  questions,
  onClose,
  topic,
}: {
  questions: AnyQ[];
  onClose: () => void;
  topic: TopicBank;
}) {
  return (
    <div className="mt-4 p-4 rounded-xl bg-fuchsia-500/5 border border-fuchsia-500/20">
      <div className="flex items-center justify-between mb-3">
        <div className="font-semibold flex items-center gap-2">
          <Rocket className="size-4 text-fuchsia-300" /> Bonus practice from {topic.label}
        </div>
        <button onClick={onClose} className="text-white/60 hover:text-white">
          <X className="size-4" />
        </button>
      </div>
      <div className="space-y-2 text-sm">
        {questions.map((q, i) => (
          <details key={i} className="p-3 rounded-lg bg-black/30 border border-white/10">
            <summary className="cursor-pointer font-medium">
              <span className="text-xs uppercase mr-2 text-fuchsia-300">{typeLabel(q.type)}</span>
              {"q" in q ? q.q : ""}
            </summary>
            <div className="mt-2 text-white/80">
              {q.type === "mcq" && (
                <>Answer: <b>{q.options[q.answer]}</b> — {q.explain}</>
              )}
              {q.type === "tf" && (
                <>Answer: <b>{q.answer ? "True" : "False"}</b> — {q.explain}</>
              )}
              {q.type === "fib" && (
                <>Answer: <b>{q.answer}</b> — {q.explain}</>
              )}
              {q.type === "sa" && <>Model: {q.model}</>}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function LearnPanel({ topic, onClose }: { topic: TopicBank; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/15 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <div className="p-5 border-b border-white/10 flex items-start gap-3 sticky top-0 bg-slate-950/95 backdrop-blur">
          <Lightbulb className="size-6 text-amber-300" />
          <div className="flex-1">
            <div className="text-xs text-white/50">Topic Deep-Dive</div>
            <h2 className="text-xl font-bold">{topic.label}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-6 space-y-5">
          <Section title="📝 Summary" body={topic.summary} />
          <div>
            <div className="font-bold mb-2">🧩 Key Concepts</div>
            <div className="grid sm:grid-cols-2 gap-2">
              {topic.concepts.map((c, i) => (
                <div key={i} className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <div className="font-semibold text-fuchsia-300">{c.title}</div>
                  <div className="text-sm text-white/80">{c.body}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="font-bold mb-2">💡 Examples</div>
            <div className="space-y-1.5">
              {topic.examples.map((e, i) => (
                <code key={i} className="block p-2 rounded bg-black/40 border border-white/10 text-cyan-200 text-sm">
                  {e}
                </code>
              ))}
            </div>
          </div>
          <div>
            <div className="font-bold mb-2">📌 Important Points</div>
            <ul className="space-y-1 text-sm text-white/85">
              {topic.importantPoints.map((p, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-amber-300">•</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-bold mb-2">🎯 Common Interview Questions</div>
            <ol className="space-y-1 text-sm text-white/85 list-decimal pl-5">
              {topic.interviewQs.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ol>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <div className="font-bold mb-1">{title}</div>
      <div className="text-sm text-white/85">{body}</div>
    </div>
  );
}

function CompletionScreen({
  meta,
  topic,
  answers,
  correct,
  wrong,
  accuracy,
  timeSec,
  xp,
  onReset,
}: {
  meta: VideoMeta;
  topic: TopicBank;
  answers: AnswerRecord[];
  correct: number;
  wrong: number;
  accuracy: number;
  timeSec: number;
  xp: number;
  onReset: () => void;
}) {
  const [view, setView] = useState<"summary" | "review">("summary");
  const [showLearn, setShowLearn] = useState(false);

  const weak = useMemo(() => {
    const map: Record<string, number> = {};
    answers
      .filter((a) => !a.correct)
      .forEach((a) => {
        const k = typeLabel(a.q.type);
        map[k] = (map[k] || 0) + 1;
      });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [answers]);

  if (view === "review") {
    return <ReviewAnswers answers={answers} back={() => setView("summary")} />;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto">
      <Confetti trigger={1} />
      <div className="bg-gradient-to-br from-fuchsia-500/15 to-cyan-500/15 border border-white/15 rounded-3xl p-8 text-center">
        <div className="text-5xl mb-2">🎉</div>
        <h2 className="text-3xl font-extrabold">Quiz Completed!</h2>
        <div className="text-white/70 mt-1">{meta.title}</div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
          <Box label="Score" value={`${correct}/${answers.length}`} />
          <Box label="Correct" value={String(correct)} tone="green" />
          <Box label="Wrong" value={String(wrong)} tone="red" />
          <Box label="Accuracy" value={`${accuracy}%`} />
          <Box label="Time" value={`${Math.floor(timeSec / 60)}m ${timeSec % 60}s`} />
        </div>
        <div className="mt-3 inline-block px-4 py-1.5 rounded-full bg-yellow-500/15 border border-yellow-500/30 text-yellow-200 font-bold">
          +{xp} XP earned
        </div>

        {weak.length > 0 && (
          <div className="mt-6 text-left">
            <div className="font-bold mb-2">🎯 Weak Areas</div>
            <div className="flex flex-wrap gap-2">
              {weak.map(([k, v]) => (
                <div key={k} className="px-3 py-1.5 rounded-full bg-red-500/15 border border-red-500/30 text-sm">
                  {k} — {v} missed
                </div>
              ))}
            </div>
            <div className="mt-3 text-sm text-white/70">
              Recommendation: open the topic deep-dive below and try the same quiz again — questions are reshuffled each run.
            </div>
          </div>
        )}

        <div className="mt-7 grid sm:grid-cols-2 gap-3">
          <button
            onClick={() => setView("review")}
            className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-semibold"
          >
            📖 Review Answers
          </button>
          <button
            onClick={() => setShowLearn(true)}
            className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-semibold"
          >
            🧠 Practice Weak Areas
          </button>
          <button
            onClick={onReset}
            className="px-4 py-3 rounded-xl bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw className="size-4" /> Retake / New Video
          </button>
          <Link
            to="/dashboard"
            className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-semibold text-center"
          >
            🏠 Go to Dashboard
          </Link>
        </div>
      </div>
      {showLearn && <LearnPanel topic={topic} onClose={() => setShowLearn(false)} />}
    </motion.div>
  );
}

function Box({ label, value, tone }: { label: string; value: string; tone?: "green" | "red" }) {
  const cls = tone === "green" ? "text-green-300" : tone === "red" ? "text-red-300" : "text-white";
  return (
    <div className="p-3 rounded-xl bg-black/30 border border-white/10">
      <div className={`text-2xl font-extrabold ${cls}`}>{value}</div>
      <div className="text-xs text-white/60 uppercase tracking-wide">{label}</div>
    </div>
  );
}

function ReviewAnswers({ answers, back }: { answers: AnswerRecord[]; back: () => void }) {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">📖 Review Answers</h2>
        <button onClick={back} className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-sm">
          ← Back
        </button>
      </div>
      <div className="space-y-3">
        {answers.map((a, i) => (
          <div
            key={i}
            className={`p-4 rounded-xl border ${
              a.correct ? "bg-green-500/5 border-green-500/30" : "bg-red-500/5 border-red-500/30"
            }`}
          >
            <div className="flex items-center gap-2 text-xs text-white/60 mb-1">
              <span>Q{i + 1}</span>
              <span>•</span>
              <span>{typeLabel(a.q.type)}</span>
              <span className="ml-auto font-bold">{a.correct ? "✓" : "✗"}</span>
            </div>
            <div className="font-semibold mb-1">{"q" in a.q ? a.q.q : ""}</div>
            {a.q.type === "mcq" && (
              <div className="text-sm">
                Your answer:{" "}
                <b className={a.correct ? "text-green-300" : "text-red-300"}>
                  {typeof a.userAnswer === "number" ? a.q.options[a.userAnswer] : "—"}
                </b>{" "}
                · Correct: <b className="text-green-300">{a.q.options[a.q.answer]}</b>
              </div>
            )}
            {a.q.type === "tf" && (
              <div className="text-sm">
                Your: <b className={a.correct ? "text-green-300" : "text-red-300"}>{a.userAnswer ? "True" : "False"}</b>{" "}
                · Correct: <b className="text-green-300">{a.q.answer ? "True" : "False"}</b>
              </div>
            )}
            {a.q.type === "fib" && (
              <div className="text-sm">
                Your: <b className={a.correct ? "text-green-300" : "text-red-300"}>{String(a.userAnswer ?? "—")}</b> ·
                Correct: <b className="text-green-300">{a.q.answer}</b>
              </div>
            )}
            {a.q.type === "sa" && (
              <div className="text-sm">
                <div className="mb-1">
                  Your answer: <span className="text-white/80">{String(a.userAnswer ?? "—")}</span>
                </div>
                <div className="text-emerald-300">Model: {a.q.model}</div>
              </div>
            )}
            {a.q.type !== "sa" && <div className="text-xs text-white/70 mt-2">{a.q.explain}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function typeLabel(t: AnyQ["type"]): string {
  return t === "mcq" ? "MCQ" : t === "tf" ? "True/False" : t === "fib" ? "Fill in the Blank" : "Short Answer";
}
