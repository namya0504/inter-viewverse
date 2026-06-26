import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Layout } from "@/components/Layout";
import { generateRoadmap } from "@/lib/knowledge.functions";
import { Check, Loader2, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/roadmap")({
  head: () => ({ meta: [{ title: "Learning Roadmap — InterviewVerse" }] }),
  component: RoadmapPage,
});

interface Step { title: string; description: string; topics: string[]; duration: string }
interface Roadmap { goal: string; steps: Step[] }

const KEY = "interviewverse:roadmap";
const DONE = "interviewverse:roadmap:done";

function RoadmapPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user)); }, []);
  const gen = useServerFn(generateRoadmap);
  const [goal, setGoal] = useState("");
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [done, setDone] = useState<Record<string, true>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const r = localStorage.getItem(KEY); if (r) setRoadmap(JSON.parse(r));
    const d = localStorage.getItem(DONE); if (d) setDone(JSON.parse(d));
  }, []);

  function toggle(i: number) {
    const k = String(i);
    const next = { ...done }; if (next[k]) delete next[k]; else next[k] = true;
    setDone(next); localStorage.setItem(DONE, JSON.stringify(next));
  }

  async function generate() {
    if (!goal.trim()) return;
    setLoading(true);
    try {
      const r = await gen({ data: { goal } });
      setRoadmap(r); setDone({});
      localStorage.setItem(KEY, JSON.stringify(r));
      localStorage.setItem(DONE, "{}");
    } finally { setLoading(false); }
  }

  const pct = roadmap ? Math.round((Object.keys(done).length / roadmap.steps.length) * 100) : 0;

  return (
    <Layout>
      <h1 className="text-3xl font-extrabold bg-gradient-to-r from-fuchsia-400 to-cyan-400 bg-clip-text text-transparent mb-2">🗺️ Learning Roadmap</h1>
      <p className="text-white/60 text-sm mb-6">Personalized, step-by-step path to any topic.</p>

      <div className="flex gap-2 mb-6 max-w-2xl">
        <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g. Become a React + System Design ready engineer" className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm" />
        <button disabled={loading || !authed} onClick={generate} className="bg-gradient-to-r from-fuchsia-500 to-cyan-500 px-4 rounded-lg text-sm font-medium flex items-center gap-1.5 disabled:opacity-50">
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Generate
        </button>
      </div>
      {authed === false && <p className="text-white/60 text-sm">Sign in to generate AI roadmaps.</p>}

      {roadmap && (
        <div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <div><h2 className="font-bold">{roadmap.goal}</h2><p className="text-xs text-white/50">{Object.keys(done).length}/{roadmap.steps.length} steps complete</p></div>
              <div className="text-2xl font-bold text-cyan-300">{pct}%</div>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden"><motion.div className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-500" initial={{ width: 0 }} animate={{ width: `${pct}%` }} /></div>
          </div>

          <div className="space-y-3">
            {roadmap.steps.map((s, i) => {
              const isDone = !!done[String(i)];
              return (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className={`flex gap-3 bg-white/5 border ${isDone ? "border-emerald-500/40" : "border-white/10"} rounded-2xl p-4`}>
                  <button onClick={() => toggle(i)} className={`size-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold ${isDone ? "bg-emerald-500 text-black" : "bg-white/10"}`}>{isDone ? <Check className="size-5" /> : i + 1}</button>
                  <div className="flex-1">
                    <div className="flex items-center justify-between"><h3 className="font-semibold">{s.title}</h3><span className="text-xs text-white/40">{s.duration}</span></div>
                    <p className="text-sm text-white/70 mt-1">{s.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1">{s.topics.map((t) => <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-200">{t}</span>)}</div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </Layout>
  );
}
