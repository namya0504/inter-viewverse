import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { resetAll, useProgress } from "@/lib/storage";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const Route = createFileRoute("/progress")({
  head: () => ({ meta: [{ title: "Progress — InterviewVerse" }, { name: "description", content: "Track your XP, accuracy, streaks and topic distribution." }] }),
  component: Progress,
});

const COLORS = ["#e879f9", "#22d3ee", "#f59e0b", "#10b981", "#3b82f6", "#f43f5e", "#a855f7", "#84cc16"];

function Progress() {
  const s = useProgress();
  const total = s.correct + s.wrong;
  const accuracy = total ? Math.round((s.correct / total) * 100) : 0;

  const weekly = s.history.slice(-7).map((h) => ({ date: h.date.slice(5), xp: h.xp, correct: h.correct, wrong: h.wrong }));
  const distribution = Object.entries(s.perCategory)
    .filter(([, v]) => v.solved > 0)
    .map(([k, v]) => ({ name: k.toUpperCase(), value: v.solved }));
  const hours = Math.round(((s.correct + s.wrong) * 1.5) / 60 * 10) / 10;

  return (
    <Layout>
      <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-fuchsia-400 to-cyan-400 bg-clip-text text-transparent mb-6">📊 Progress Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Total XP" value={s.xp} color="text-yellow-300" />
        <Stat label="Solved" value={Object.keys(s.solved).length} color="text-emerald-300" />
        <Stat label="Correct" value={s.correct} color="text-green-300" />
        <Stat label="Wrong" value={s.wrong} color="text-rose-300" />
        <Stat label="Accuracy" value={`${accuracy}%`} color="text-cyan-300" />
        <Stat label="Streak" value={`${s.streak}d`} color="text-orange-300" />
        <Stat label="Favorites" value={Object.keys(s.favorites).length} color="text-pink-300" />
        <Stat label="Learning hrs" value={hours} color="text-purple-300" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Weekly XP">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={weekly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
              <XAxis dataKey="date" stroke="#ffffff80" fontSize={11} />
              <YAxis stroke="#ffffff80" fontSize={11} />
              <Tooltip contentStyle={{ background: "#1a1235", border: "1px solid #ffffff20" }} />
              <Line type="monotone" dataKey="xp" stroke="#e879f9" strokeWidth={3} dot={{ fill: "#e879f9" }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Accuracy by Day">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weekly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
              <XAxis dataKey="date" stroke="#ffffff80" fontSize={11} />
              <YAxis stroke="#ffffff80" fontSize={11} />
              <Tooltip contentStyle={{ background: "#1a1235", border: "1px solid #ffffff20" }} />
              <Legend />
              <Bar dataKey="correct" stackId="a" fill="#10b981" />
              <Bar dataKey="wrong" stackId="a" fill="#f43f5e" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Topic Distribution">
          {distribution.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={distribution} dataKey="value" nameKey="name" outerRadius={90} label>
                  {distribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#1a1235", border: "1px solid #ffffff20" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="h-[240px] flex items-center justify-center text-white/50 text-sm">Solve a question to see distribution.</div>}
        </Card>
        <Card title="Per-Category XP">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={Object.entries(s.perCategory).map(([k, v]) => ({ cat: k.toUpperCase(), xp: v.xp }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
              <XAxis dataKey="cat" stroke="#ffffff80" fontSize={10} />
              <YAxis stroke="#ffffff80" fontSize={11} />
              <Tooltip contentStyle={{ background: "#1a1235", border: "1px solid #ffffff20" }} />
              <Bar dataKey="xp" fill="#22d3ee" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <button onClick={() => { if (confirm("Reset all progress?")) resetAll(); }} className="mt-6 px-4 py-2 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 rounded-lg text-sm text-rose-200">Reset all progress</button>
    </Layout>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
      <div className="text-xs text-white/50 uppercase tracking-wider">{label}</div>
      <div className={`text-2xl font-extrabold mt-1 ${color}`}>{value}</div>
    </div>
  );
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
      <h3 className="font-semibold mb-3">{title}</h3>
      {children}
    </div>
  );
}
