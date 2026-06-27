import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { useProgress, resetProgress } from "@/lib/storage";
import { useState } from "react";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
  head: () => ({ meta: [{ title: "Settings | InterviewVerse" }, { name: "description", content: "Manage your InterviewVerse preferences and data." }] }),
});

function SettingsPage() {
  const s = useProgress();
  const [cleared, setCleared] = useState(false);
  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-black">⚙️ Settings</h1>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-5 space-y-3">
          <h2 className="font-bold">Your Stats</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3"><div className="text-white/60">XP</div><div className="text-xl font-bold">{s.xp}</div></div>
            <div className="rounded-xl bg-white/5 p-3"><div className="text-white/60">Streak</div><div className="text-xl font-bold">{s.streak}</div></div>
          </div>
        </div>
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 space-y-3">
          <h2 className="font-bold text-red-200">Danger Zone</h2>
          <p className="text-sm text-white/70">Clear all local progress, XP, achievements, and history. This cannot be undone.</p>
          <button
            onClick={() => {
              if (confirm("Reset all progress? This cannot be undone.")) {
                resetProgress();
                Object.keys(localStorage).filter(k => k.startsWith("interviewverse:")).forEach(k => localStorage.removeItem(k));
                setCleared(true);
              }
            }}
            className="px-4 py-2 rounded-lg bg-red-500/30 border border-red-400/50 hover:bg-red-500/40 text-sm font-semibold"
          >
            Reset All Data
          </button>
          {cleared && <div className="text-sm text-green-300">✓ Cleared. Refresh to see updates.</div>}
        </div>
      </div>
    </Layout>
  );
}
