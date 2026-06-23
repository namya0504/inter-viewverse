import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { recordAnswer } from "@/lib/storage";

export const Route = createFileRoute("/hr")({
  head: () => ({ meta: [{ title: "HR Interview Room — InterviewVerse" }, { name: "description", content: "Practice behavioral interview questions." }] }),
  component: HR,
});

const questions = [
  "Tell me about yourself.",
  "What are your strengths?",
  "What are your weaknesses?",
  "Describe a leadership experience.",
  "Why should we hire you?",
];

function HR() {
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<null | {
    words: number; sentences: number; readingTime: number; score: number; confidence: number; tips: string[];
  }>(null);

  function analyze() {
    const text = answer.trim();
    if (!text) return;
    const words = text.split(/\s+/).filter(Boolean).length;
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim()).length || 1;
    const readingTime = Math.max(1, Math.round((words / 200) * 60));
    const avgLen = words / sentences;
    const examples = /(example|instance|when i|once|in my)/i.test(text);
    const numbers = /\d/.test(text);
    let score = 40;
    if (words >= 60) score += 20;
    if (words >= 120) score += 10;
    if (examples) score += 15;
    if (numbers) score += 5;
    if (avgLen <= 22) score += 10;
    score = Math.min(100, score);
    const confidence = Math.min(100, Math.round(score * 0.7 + (examples ? 20 : 5) + (numbers ? 10 : 0)));
    const tips: string[] = [];
    if (!examples) tips.push("Add a concrete example (STAR format).");
    if (avgLen > 22) tips.push("Use shorter sentences for clarity.");
    if (words < 60) tips.push("Expand — aim for 80–150 words.");
    if (!numbers) tips.push("Quantify your impact with numbers.");
    if (!tips.length) tips.push("Great answer! Practice delivery aloud.");
    setResult({ words, sentences, readingTime, score, confidence, tips });
    recordAnswer({ category: "hr", id: idx, correct: score >= 60, xpDelta: Math.round(score / 2) });
  }

  function next() {
    setIdx((i) => (i + 1) % questions.length);
    setAnswer("");
    setResult(null);
  }

  return (
    <Layout>
      <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-rose-400 to-red-500 bg-clip-text text-transparent mb-6">🎤 HR Interview Room</h1>
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
        <div className="text-xs text-white/50">Question {idx + 1}/{questions.length}</div>
        <h2 className="text-xl font-semibold">{questions[idx]}</h2>
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          rows={6}
          placeholder="Type your answer..."
          className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder:text-white/40 focus:outline-none focus:border-rose-500/50"
        />
        <div className="flex gap-3">
          <button onClick={analyze} className="px-5 py-2 bg-gradient-to-r from-rose-500 to-red-500 rounded-lg font-semibold">Submit Answer</button>
          <button onClick={next} className="px-5 py-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg">Next Question</button>
        </div>

        {result && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 grid md:grid-cols-2 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2">
              <Stat label="Words" value={result.words} />
              <Stat label="Sentences" value={result.sentences} />
              <Stat label="Reading time" value={`${result.readingTime}s`} />
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
              <Meter label="Communication" value={result.score} color="from-emerald-500 to-cyan-500" />
              <Meter label="Confidence" value={result.confidence} color="from-fuchsia-500 to-rose-500" />
            </div>
            <div className="md:col-span-2 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
              <div className="font-semibold mb-2">💡 Tips</div>
              <ul className="text-sm text-white/80 list-disc list-inside space-y-1">
                {result.tips.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-white/60">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1"><span>{label}</span><span className="font-semibold">{value}%</span></div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8 }} className={`h-full bg-gradient-to-r ${color}`} />
      </div>
    </div>
  );
}
