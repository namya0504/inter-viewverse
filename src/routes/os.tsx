import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { markLesson } from "@/lib/storage";

export const Route = createFileRoute("/os")({
  head: () => ({ meta: [{ title: "OS Simulator — InterviewVerse" }, { name: "description", content: "CPU scheduling simulator: FCFS, SJF, RR, Priority." }] }),
  component: OS,
});

type Algo = "FCFS" | "SJF" | "RR" | "Priority";
interface Proc { id: string; arrival: number; burst: number; priority: number }
interface RRProc extends Proc { remaining: number }
interface GanttSeg { id: string; start: number; end: number }

function schedule(algo: Algo, ps: Proc[], quantum = 2): { gantt: GanttSeg[]; stats: { id: string; ct: number; tat: number; wt: number }[] } {
  const procs = ps.map((p) => ({ ...p, remaining: p.burst, completed: 0 }));
  const gantt: GanttSeg[] = [];
  let t = 0;
  const stats: Record<string, { ct: number }> = {};

  if (algo === "FCFS" || algo === "SJF" || algo === "Priority") {
    const done = new Set<string>();
    while (done.size < procs.length) {
      const ready = procs.filter((p) => p.arrival <= t && !done.has(p.id));
      if (!ready.length) { t++; continue; }
      let pick: Proc;
      if (algo === "FCFS") pick = ready.sort((a, b) => a.arrival - b.arrival)[0];
      else if (algo === "SJF") pick = ready.sort((a, b) => a.burst - b.burst)[0];
      else pick = ready.sort((a, b) => a.priority - b.priority)[0];
      gantt.push({ id: pick.id, start: t, end: t + pick.burst });
      t += pick.burst;
      stats[pick.id] = { ct: t };
      done.add(pick.id);
    }
  } else {
    // Round Robin
    const q: RRProc[] = [];
    const arrived = new Set<string>();
    const enqueueArrived = () => {
      for (const p of procs.sort((a, b) => a.arrival - b.arrival)) {
        if (p.arrival <= t && !arrived.has(p.id) && p.remaining > 0) { q.push(p); arrived.add(p.id); }
      }
    };
    enqueueArrived();
    while (procs.some((p) => p.remaining > 0)) {
      if (!q.length) { t++; enqueueArrived(); continue; }
      const p = q.shift()!;
      const slice = Math.min(quantum, p.remaining);
      gantt.push({ id: p.id, start: t, end: t + slice });
      t += slice;
      p.remaining -= slice;
      enqueueArrived();
      if (p.remaining > 0) q.push(p);
      else stats[p.id] = { ct: t };
    }
  }
  return {
    gantt,
    stats: ps.map((p) => {
      const ct = stats[p.id].ct;
      const tat = ct - p.arrival;
      const wt = tat - p.burst;
      return { id: p.id, ct, tat, wt };
    }),
  };
}

function OS() {
  const [algo, setAlgo] = useState<Algo>("FCFS");
  const [quantum, setQuantum] = useState(2);
  const [procs, setProcs] = useState<Proc[]>([
    { id: "P1", arrival: 0, burst: 5, priority: 2 },
    { id: "P2", arrival: 1, burst: 3, priority: 1 },
    { id: "P3", arrival: 2, burst: 4, priority: 3 },
  ]);

  const { gantt, stats } = useMemo(() => schedule(algo, procs, quantum), [algo, procs, quantum]);
  const total = gantt[gantt.length - 1]?.end ?? 1;
  const avgWt = stats.reduce((s, x) => s + x.wt, 0) / stats.length;
  const avgTat = stats.reduce((s, x) => s + x.tat, 0) / stats.length;
  const colors = ["#f43f5e", "#a855f7", "#06b6d4", "#facc15", "#10b981", "#3b82f6", "#ec4899"];
  const colorOf = (id: string) => colors[procs.findIndex((p) => p.id === id) % colors.length];

  function update(i: number, key: keyof Proc, value: string) {
    const next = [...procs];
    (next[i] as unknown as Record<string, string | number>)[key] = key === "id" ? value : Number(value);
    setProcs(next);
  }
  function addProc() {
    setProcs([...procs, { id: `P${procs.length + 1}`, arrival: 0, burst: 3, priority: 1 }]);
  }
  function removeProc(i: number) { setProcs(procs.filter((_, idx) => idx !== i)); }

  return (
    <Layout>
      <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent mb-6">⚙️ OS Scheduling Simulator</h1>

      <div className="flex flex-wrap gap-2 mb-4">
        {(["FCFS", "SJF", "RR", "Priority"] as const).map((a) => (
          <button key={a} onClick={() => { setAlgo(a); markLesson("os", `algo-${a}`, 25); }} className={`px-4 py-2 rounded-lg font-semibold transition ${algo === a ? "bg-gradient-to-r from-amber-500 to-orange-500" : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>{a}</button>
        ))}
        {algo === "RR" && (
          <label className="flex items-center gap-2 ml-2 text-sm">Quantum:
            <input type="number" min={1} value={quantum} onChange={(e) => setQuantum(Math.max(1, Number(e.target.value) || 1))} className="w-16 bg-white/5 border border-white/10 rounded-lg px-2 py-1" />
          </label>
        )}
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-4 overflow-x-auto">
        <table className="w-full text-sm min-w-[500px]">
          <thead className="text-white/50"><tr><th className="text-left p-2">ID</th><th className="text-left p-2">Arrival</th><th className="text-left p-2">Burst</th><th className="text-left p-2">Priority</th><th></th></tr></thead>
          <tbody>
            {procs.map((p, i) => (
              <tr key={i} className="border-t border-white/10">
                <td className="p-2"><input value={p.id} onChange={(e) => update(i, "id", e.target.value)} className="w-20 bg-white/5 rounded px-2 py-1" /></td>
                <td className="p-2"><input type="number" value={p.arrival} onChange={(e) => update(i, "arrival", e.target.value)} className="w-20 bg-white/5 rounded px-2 py-1" /></td>
                <td className="p-2"><input type="number" min={1} value={p.burst} onChange={(e) => update(i, "burst", e.target.value)} className="w-20 bg-white/5 rounded px-2 py-1" /></td>
                <td className="p-2"><input type="number" value={p.priority} onChange={(e) => update(i, "priority", e.target.value)} className="w-20 bg-white/5 rounded px-2 py-1" /></td>
                <td className="p-2"><button onClick={() => removeProc(i)} className="text-rose-300 hover:text-rose-500">✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={addProc} className="mt-3 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 rounded-lg text-sm">+ Add Process</button>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-4">
        <h3 className="font-semibold mb-3">Gantt Chart</h3>
        <div className="flex h-12 rounded-lg overflow-hidden border border-white/10">
          {gantt.map((g, i) => (
            <motion.div
              key={i}
              initial={{ width: 0 }}
              animate={{ width: `${((g.end - g.start) / total) * 100}%` }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="flex items-center justify-center text-xs font-semibold text-black/90"
              style={{ backgroundColor: colorOf(g.id) }}
            >{g.id}</motion.div>
          ))}
        </div>
        <div className="flex text-[10px] text-white/50 mt-1">
          {gantt.map((g, i) => (
            <div key={i} style={{ width: `${((g.end - g.start) / total) * 100}%` }} className="relative">
              <span className="absolute left-0">{g.start}</span>
              {i === gantt.length - 1 && <span className="absolute right-0">{g.end}</span>}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
        <h3 className="font-semibold mb-3">Results</h3>
        <table className="w-full text-sm">
          <thead className="text-white/50"><tr><th className="text-left p-2">ID</th><th className="text-left p-2">CT</th><th className="text-left p-2">TAT</th><th className="text-left p-2">WT</th></tr></thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.id} className="border-t border-white/10">
                <td className="p-2 font-semibold" style={{ color: colorOf(s.id) }}>{s.id}</td>
                <td className="p-2">{s.ct}</td><td className="p-2">{s.tat}</td><td className="p-2">{s.wt}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 text-sm text-white/80 flex gap-6">
          <span>Avg Waiting Time: <b className="text-amber-300">{avgWt.toFixed(2)}</b></span>
          <span>Avg Turnaround: <b className="text-amber-300">{avgTat.toFixed(2)}</b></span>
        </div>
      </div>
    </Layout>
  );
}
