import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "InterviewVerse — Master interviews one challenge at a time" },
      { name: "description", content: "Practice DSA, Aptitude, OOP, DBMS, OS, HR, Web & App Dev with gamified quizzes, XP and streaks." },
      { property: "og:title", content: "InterviewVerse" },
      { property: "og:description", content: "Master interviews one challenge at a time." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const parts = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2 + 0.5,
    }));
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach((p) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.fillStyle = "rgba(180,160,255,0.6)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0a0820] via-[#120a30] to-[#06061a] text-white">
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />
      {/* Floating blobs */}
      <motion.div
        animate={{ x: [0, 60, -30, 0], y: [0, -40, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-32 -left-32 w-[28rem] h-[28rem] rounded-full blur-3xl bg-fuchsia-600/40"
      />
      <motion.div
        animate={{ x: [0, -50, 40, 0], y: [0, 60, -30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-40 -right-32 w-[32rem] h-[32rem] rounded-full blur-3xl bg-cyan-500/30"
      />
      <motion.div
        animate={{ x: [0, 30, -50, 0], y: [0, -30, 50, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-0 left-1/3 w-[26rem] h-[26rem] rounded-full blur-3xl bg-purple-700/40"
      />

      <nav className="relative z-10 max-w-7xl mx-auto flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 font-bold text-xl">
          <span className="text-2xl">🚀</span>
          <span className="bg-gradient-to-r from-fuchsia-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">InterviewVerse</span>
        </div>
        <Link to="/dashboard" className="text-sm text-white/70 hover:text-white">Dashboard →</Link>
      </nav>

      <main className="relative z-10 max-w-5xl mx-auto px-6 pt-20 pb-32 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-white/5 border border-white/10 backdrop-blur-xl px-4 py-1.5 rounded-full text-sm text-white/80 mb-8"
        >
          <Sparkles className="size-4 text-fuchsia-400" />
          Gamified interview prep for the modern dev
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold leading-[1.05] tracking-tight"
        >
          Master interviews
          <br />
          <span className="bg-gradient-to-r from-fuchsia-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
            one challenge at a time.
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-6 text-lg text-white/70 max-w-2xl mx-auto"
        >
          DSA, Aptitude, OOP, DBMS, OS, HR, Web and App Dev — all in one universe. Earn XP,
          unlock achievements, and keep your streak alive.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <Link
            to="/dashboard"
            className="group relative px-7 py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-fuchsia-500 via-purple-500 to-cyan-500 shadow-[0_0_40px_-10px_rgba(217,70,239,0.7)] hover:shadow-[0_0_60px_-10px_rgba(217,70,239,0.9)] transition flex items-center gap-2"
          >
            START LEARNING <ArrowRight className="size-5 group-hover:translate-x-1 transition" />
          </Link>
          <Link
            to="/dashboard"
            className="px-7 py-3.5 rounded-xl font-semibold text-white/90 bg-white/5 border border-white/15 backdrop-blur-xl hover:bg-white/10 transition"
          >
            EXPLORE PATHS
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto"
        >
          {[
            { v: "8", l: "Tracks" },
            { v: "150+", l: "Questions" },
            { v: "10", l: "Achievements" },
            { v: "∞", l: "Practice" },
          ].map((s) => (
            <div key={s.l} className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-2xl p-5">
              <div className="text-3xl font-extrabold bg-gradient-to-r from-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">{s.v}</div>
              <div className="text-xs text-white/60 mt-1 uppercase tracking-wider">{s.l}</div>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
