import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, BookOpen, AlertCircle, Lightbulb, Dumbbell, Gauge, Sparkles } from "lucide-react";
import type { Question } from "@/data/dsa";

interface Props {
  open: boolean;
  onClose: () => void;
  question: Question;
  userAnswer: number | null;
  pool: Question[]; // full bank for related practice
  onPracticeQuestion?: (q: Question) => void;
}

type TabId = "concept" | "wrong" | "tips" | "practice" | "mastery";

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: "concept", label: "Learn The Concept", icon: BookOpen },
  { id: "wrong", label: "Why You Were Wrong", icon: AlertCircle },
  { id: "tips", label: "Interview Tips", icon: Lightbulb },
  { id: "practice", label: "Prepare More", icon: Dumbbell },
  { id: "mastery", label: "Mastery Meter", icon: Gauge },
];

function conceptFor(q: Question) {
  const cat = q.category;
  const generic = {
    definition: `${cat} problems test your understanding of ${cat.toLowerCase()} structures, patterns, and trade-offs typically asked in technical interviews.`,
    analogy: `Think of ${cat.toLowerCase()} like a real-world organisation system — choosing the right tool depends on how often you read, write, or search.`,
    properties: ["Has well-defined operations", "Comes with time/space trade-offs", "Often combined with other techniques"],
    pros: ["Widely applicable", "Strong interview signal", "Optimised algorithms exist"],
    cons: ["Edge cases matter", "Wrong choice = poor complexity", "Easy to over-engineer"],
    complexity: "Best/Average/Worst varies — always state assumptions before answering.",
  };
  const map: Record<string, Partial<typeof generic>> = {
    Arrays: { analogy: "An array is like a row of numbered lockers — O(1) access by index, but inserting in the middle shifts everyone.", complexity: "Access O(1) · Search O(n) · Insert/Delete O(n)" },
    Strings: { analogy: "Strings are arrays of characters — most array techniques (two pointers, sliding window) carry over.", complexity: "Most ops O(n); pattern matching O(n+m) with KMP/Z." },
    "Linked List": { analogy: "Like a treasure hunt — each node points to the next clue. Great for inserts, bad for random access.", complexity: "Access O(n) · Insert/Delete at head O(1)" },
    Trees: { analogy: "A family tree — each parent has children. Balanced trees keep operations fast.", complexity: "Balanced BST ops O(log n); skewed degrades to O(n)." },
    Graphs: { analogy: "Cities connected by roads. BFS = expanding ripples; DFS = following one path until dead-end.", complexity: "BFS/DFS O(V+E)" },
    DP: { analogy: "Solving a jigsaw — remember sub-pieces so you don't redo work.", complexity: "Typically O(states × transition)" },
    OOP: { analogy: "OOP models the real world as objects with state (data) and behaviour (methods).", complexity: "Design quality matters more than Big-O here." },
  };
  const cat0 = cat.split(" ")[0];
  return { ...generic, ...(map[cat] ?? map[cat0] ?? {}) };
}

function tipsFor(q: Question) {
  const map: Record<string, string[]> = {
    Arrays: ["Ask if the array is sorted before optimising.", "Two-pointer + sliding window solve 60% of array problems.", "Watch for off-by-one and empty-array edge cases."],
    Strings: ["Clarify ASCII vs Unicode.", "Sliding window for substring problems.", "Sorting characters is the universal anagram trick."],
    "Linked List": ["Draw the pointers on paper.", "Use a dummy head to simplify edge cases.", "Slow/fast pointers solve cycle and middle-node problems."],
    Trees: ["Recursion is your friend — always define the base case.", "Know inorder/preorder/postorder cold.", "Balanced ≠ complete — be precise."],
    Graphs: ["BFS for shortest path in unweighted graphs.", "DFS for connectivity and cycles.", "Always state directed vs undirected, weighted vs unweighted."],
    DP: ["Identify state, transition, base case.", "Try recursion + memoization first, then tabulation.", "Space optimisation often reduces 2D → 1D."],
    OOP: ["Favour composition over inheritance.", "SOLID principles come up constantly.", "Be ready to design a parking lot / library / elevator."],
  };
  return map[q.category] ?? map[q.category.split(" ")[0]] ?? [
    "Restate the question in your own words.",
    "Discuss brute force first, then optimise.",
    "Always mention time AND space complexity.",
  ];
}

export function LearnModal({ open, onClose, question, userAnswer, pool, onPracticeQuestion }: Props) {
  const [tab, setTab] = useState<TabId>("concept");
  const concept = useMemo(() => conceptFor(question), [question]);
  const tips = useMemo(() => tipsFor(question), [question]);
  const related = useMemo(
    () => pool.filter((q) => q.category === question.category && q.id !== question.id).slice(0, 5),
    [pool, question]
  );

  // Mastery meter (heuristic based on whether user got it right)
  const correctness = userAnswer === question.correctAnswer ? 1 : 0;
  const understanding = 40 + correctness * 45;
  const practice = 30 + correctness * 40;
  const speed = 25 + correctness * 50;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/15 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-white/10 flex items-start gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-cyan-500 flex items-center justify-center">
                <Sparkles className="size-5" />
              </div>
              <div className="flex-1">
                <div className="text-xs text-white/50">{question.category} • {question.difficulty}</div>
                <h2 className="text-lg font-bold">📖 Understand This Question</h2>
                <div className="text-sm text-white/70 mt-0.5 line-clamp-2">{question.title}</div>
              </div>
              <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10"><X className="size-5" /></button>
            </div>

            <div className="px-3 pt-3 border-b border-white/10 overflow-x-auto">
              <div className="flex gap-1 min-w-max">
                {TABS.map((t) => {
                  const Icon = t.icon;
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-sm font-medium transition ${active ? "bg-white/10 text-white border-b-2 border-fuchsia-400" : "text-white/60 hover:text-white hover:bg-white/5"}`}
                    >
                      <Icon className="size-4" /> {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {tab === "concept" && (
                    <div className="space-y-4">
                      <Card title="📘 Definition" body={concept.definition} />
                      <Card title="🌍 Real-life Analogy" body={concept.analogy!} />
                      <div className="grid md:grid-cols-2 gap-3">
                        <ListCard title="✨ Key Properties" items={concept.properties!} tone="cyan" />
                        <ListCard title="⏱ Time / Space" items={[concept.complexity!]} tone="fuchsia" />
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        <ListCard title="✅ Advantages" items={concept.pros!} tone="green" />
                        <ListCard title="⚠️ Disadvantages" items={concept.cons!} tone="amber" />
                      </div>
                    </div>
                  )}

                  {tab === "wrong" && (
                    <div className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-3">
                        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30">
                          <div className="text-xs uppercase tracking-wide text-red-300 mb-1">Your Answer</div>
                          <div className="text-lg font-semibold">{userAnswer !== null ? `${String.fromCharCode(65 + userAnswer)}. ${question.options[userAnswer]}` : "—"}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30">
                          <div className="text-xs uppercase tracking-wide text-green-300 mb-1">Correct Answer</div>
                          <div className="text-lg font-semibold">{String.fromCharCode(65 + question.correctAnswer)}. {question.options[question.correctAnswer]}</div>
                        </div>
                      </div>
                      <Card title="🧩 Why The Correct Answer Works" body={question.explanation} />
                      <div>
                        <div className="text-sm font-semibold mb-2 text-white/80">🔍 Option-by-Option Breakdown</div>
                        <div className="space-y-2">
                          {question.options.map((opt, i) => {
                            const isCorrect = i === question.correctAnswer;
                            const isPicked = i === userAnswer;
                            return (
                              <div key={i} className={`p-3 rounded-lg border text-sm ${isCorrect ? "bg-green-500/10 border-green-500/40" : isPicked ? "bg-red-500/10 border-red-500/40" : "bg-white/5 border-white/10"}`}>
                                <div className="font-medium">
                                  <span className="font-mono mr-2">{String.fromCharCode(65 + i)}.</span>{opt}
                                  {isCorrect && <span className="ml-2 text-green-300 text-xs">✓ Correct</span>}
                                  {isPicked && !isCorrect && <span className="ml-2 text-red-300 text-xs">✗ Your pick</span>}
                                </div>
                                <div className="text-white/60 text-xs mt-1">
                                  {isCorrect ? "This is the most precise and complete answer." : isPicked ? "Close, but it misses the key insight described in the explanation above." : "Not the strongest answer for this scenario."}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {tab === "tips" && (
                    <div className="space-y-3">
                      <Card title="💡 Hint For This Question" body={question.hint} />
                      <ListCard title="🎯 How Interviewers Ask This Topic" items={tips} tone="cyan" />
                      <Card title="🧠 Pattern To Remember" body={`When you see a problem about "${question.title.toLowerCase()}", default to the technique described in the explanation — it generalises to most variants of this pattern.`} />
                    </div>
                  )}

                  {tab === "practice" && (
                    <div className="space-y-3">
                      <div className="text-sm text-white/70 mb-2">5 related questions from <b>{question.category}</b>:</div>
                      {related.length === 0 && <div className="text-white/50 text-sm">No related questions available right now.</div>}
                      {related.map((q) => (
                        <div key={q.id} className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${q.difficulty === "Easy" ? "bg-green-500/20 text-green-300" : q.difficulty === "Medium" ? "bg-yellow-500/20 text-yellow-300" : "bg-red-500/20 text-red-300"}`}>{q.difficulty}</span>
                            <span className="font-semibold">{q.title}</span>
                          </div>
                          <div className="text-sm text-white/70 mb-2">{q.question}</div>
                          {onPracticeQuestion && (
                            <button onClick={() => { onPracticeQuestion(q); onClose(); }} className="text-xs px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-semibold">Solve Now →</button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === "mastery" && (
                    <div className="space-y-4">
                      <Meter label="Understanding" value={understanding} color="from-cyan-400 to-blue-500" />
                      <Meter label="Practice" value={practice} color="from-fuchsia-400 to-pink-500" />
                      <Meter label="Speed" value={speed} color="from-amber-400 to-orange-500" />
                      <div className="p-4 rounded-xl bg-gradient-to-br from-fuchsia-500/10 to-cyan-500/10 border border-white/10">
                        <div className="font-semibold mb-1">📌 Recommended Next Step</div>
                        <div className="text-sm text-white/80">
                          {correctness ? "You're on track — try a harder question on this topic to push your mastery." : `Practice 3 more ${question.category} questions, then revisit this one in review mode.`}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Card({ title, body }: { title: string; body: string }) {
  return (
    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
      <div className="font-semibold mb-1">{title}</div>
      <div className="text-sm text-white/80 leading-relaxed">{body}</div>
    </div>
  );
}

function ListCard({ title, items, tone }: { title: string; items: string[]; tone: "cyan" | "fuchsia" | "green" | "amber" }) {
  const toneCls = {
    cyan: "bg-cyan-500/10 border-cyan-500/30",
    fuchsia: "bg-fuchsia-500/10 border-fuchsia-500/30",
    green: "bg-green-500/10 border-green-500/30",
    amber: "bg-amber-500/10 border-amber-500/30",
  }[tone];
  return (
    <div className={`p-4 rounded-xl border ${toneCls}`}>
      <div className="font-semibold mb-2">{title}</div>
      <ul className="space-y-1 text-sm text-white/85">
        {items.map((it, i) => <li key={i} className="flex gap-2"><span className="text-white/40">•</span><span>{it}</span></li>)}
      </ul>
    </div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="font-medium">{label}</span>
        <span className="text-white/60">{value}%</span>
      </div>
      <div className="h-3 rounded-full bg-white/10 overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.6 }} className={`h-full bg-gradient-to-r ${color}`} />
      </div>
    </div>
  );
}
