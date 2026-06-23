import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { useProgress, type Category } from "@/lib/storage";
import { Code2, Boxes, Database, Cpu, Calculator, MessagesSquare, Globe, Smartphone } from "lucide-react";
import { dsaQuestions } from "@/data/dsa";
import { aptitudeQuestions } from "@/data/aptitude";
import { oopQuestions } from "@/data/oop";
import { webLessons, appLessons } from "@/data/lessons";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — InterviewVerse" }, { name: "description", content: "Pick a track and start earning XP." }] }),
  component: Dashboard,
});

interface Track {
  cat: Category;
  to: string;
  title: string;
  desc: string;
  total: number;
  icon: typeof Code2;
  gradient: string;
}

function Dashboard() {
  const p = useProgress();
  const tracks: Track[] = [
    { cat: "dsa", to: "/dsa", title: "DSA Arena", desc: "Arrays, Trees, Graphs, DP", total: dsaQuestions.length, icon: Code2, gradient: "from-fuchsia-500 to-pink-600" },
    { cat: "oop", to: "/oop", title: "OOP Zone", desc: "Pillars, SOLID, Patterns", total: oopQuestions.length, icon: Boxes, gradient: "from-purple-500 to-indigo-600" },
    { cat: "dbms", to: "/dbms", title: "DBMS Visualizer", desc: "Joins, Normalization", total: 4, icon: Database, gradient: "from-emerald-500 to-teal-600" },
    { cat: "os", to: "/os", title: "OS Simulator", desc: "FCFS, RR, SJF, Priority", total: 4, icon: Cpu, gradient: "from-amber-500 to-orange-600" },
    { cat: "aptitude", to: "/aptitude", title: "Aptitude Battle", desc: "100 quantitative questions", total: aptitudeQuestions.length, icon: Calculator, gradient: "from-cyan-500 to-blue-600" },
    { cat: "hr", to: "/hr", title: "HR Interview Room", desc: "Behavioral practice", total: 5, icon: MessagesSquare, gradient: "from-rose-500 to-red-600" },
    { cat: "web", to: "/web", title: "Web Development Hub", desc: "HTML → Deployment", total: webLessons.length, icon: Globe, gradient: "from-sky-500 to-indigo-600" },
    { cat: "appdev", to: "/app-dev", title: "App Development Hub", desc: "Mobile from UI to publish", total: appLessons.length, icon: Smartphone, gradient: "from-lime-500 to-green-600" },
  ];

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold bg-gradient-to-r from-fuchsia-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">Choose your path</h1>
        <p className="text-white/60 mt-1">8 tracks. Endless practice. Earn XP and level up.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {tracks.map((t, i) => {
          const done = p.perCategory[t.cat].solved;
          const xp = p.perCategory[t.cat].xp;
          const pct = Math.min(100, Math.round((done / t.total) * 100));
          return (
            <motion.div
              key={t.cat}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4 }}
            >
              <Link to={t.to} className="group block bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-xl hover:border-white/30 transition relative overflow-hidden">
                <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br ${t.gradient} opacity-20 group-hover:opacity-40 blur-2xl transition`} />
                <div className={`size-12 rounded-xl bg-gradient-to-br ${t.gradient} flex items-center justify-center mb-3 shadow-lg`}>
                  <t.icon className="size-6 text-white" />
                </div>
                <h3 className="font-bold text-lg">{t.title}</h3>
                <p className="text-xs text-white/60">{t.desc}</p>

                <div className="mt-4 flex items-center gap-3">
                  <ProgressRing pct={pct} />
                  <div className="text-xs">
                    <div className="text-white/80 font-semibold">{done}/{t.total} done</div>
                    <div className="text-yellow-300">{xp} XP</div>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </Layout>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 22, c = 2 * Math.PI * r;
  return (
    <svg width="56" height="56" className="-rotate-90">
      <circle cx="28" cy="28" r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="5" fill="none" />
      <motion.circle
        cx="28" cy="28" r={r} stroke="url(#g)" strokeWidth="5" fill="none" strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c - (c * pct) / 100 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <text x="28" y="32" textAnchor="middle" fill="white" fontSize="11" fontWeight="700" transform="rotate(90 28 28)">{pct}%</text>
    </svg>
  );
}
