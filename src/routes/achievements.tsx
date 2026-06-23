import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { ACHIEVEMENT_LIST, useProgress } from "@/lib/storage";
import { Trophy, Lock } from "lucide-react";

export const Route = createFileRoute("/achievements")({
  head: () => ({ meta: [{ title: "Achievements — InterviewVerse" }, { name: "description", content: "Your unlocked achievements." }] }),
  component: Achievements,
});

function Achievements() {
  const s = useProgress();
  const unlocked = Object.keys(s.achievements).length;
  return (
    <Layout>
      <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent mb-1">🏆 Achievements</h1>
      <p className="text-white/60 mb-6">{unlocked}/{ACHIEVEMENT_LIST.length} unlocked</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACHIEVEMENT_LIST.map((a, i) => {
          const got = !!s.achievements[a.id];
          return (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`relative overflow-hidden rounded-2xl p-5 border ${got ? "bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-yellow-500/40" : "bg-white/5 border-white/10"}`}
            >
              <div className={`size-12 rounded-xl flex items-center justify-center mb-3 ${got ? "bg-yellow-500/30" : "bg-white/10"}`}>
                {got ? <Trophy className="size-6 text-yellow-300" /> : <Lock className="size-5 text-white/40" />}
              </div>
              <div className="font-bold">{a.label}</div>
              <div className="text-xs text-white/60 mt-1">{got ? "Unlocked!" : "Keep practicing to unlock."}</div>
            </motion.div>
          );
        })}
      </div>
    </Layout>
  );
}
