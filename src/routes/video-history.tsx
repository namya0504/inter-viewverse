import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { readHistory, clearHistory, type QuizResult } from "@/lib/videoQuiz";
import { Youtube, RefreshCw, Trash2, BookOpen } from "lucide-react";

export const Route = createFileRoute("/video-history")({
  head: () => ({
    meta: [
      { title: "Video Quiz History — InterviewVerse" },
      { name: "description", content: "Your past video-generated quizzes." },
    ],
  }),
  component: VideoHistory,
});

function VideoHistory() {
  const [items, setItems] = useState<QuizResult[]>([]);
  useEffect(() => {
    setItems(readHistory());
  }, []);

  function reset() {
    clearHistory();
    setItems([]);
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-rose-400 to-cyan-400 bg-clip-text text-transparent">
            🎬 Video Quiz History
          </h1>
          <p className="text-white/60 mt-1">{items.length} completed quiz{items.length === 1 ? "" : "zes"}.</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/video-quiz"
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-semibold text-sm flex items-center gap-2"
          >
            <Youtube className="size-4" /> New Quiz
          </Link>
          {items.length > 0 && (
            <button
              onClick={reset}
              className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-sm flex items-center gap-2"
            >
              <Trash2 className="size-4" /> Clear
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-20 bg-white/5 border border-white/10 rounded-2xl">
          <div className="text-5xl mb-3">📭</div>
          <div className="font-bold text-lg">No quizzes yet</div>
          <div className="text-white/60 text-sm mt-1">Paste a YouTube URL to generate your first quiz.</div>
          <Link
            to="/video-quiz"
            className="inline-block mt-4 px-5 py-2.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 font-semibold"
          >
            Generate Quiz →
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((it, i) => (
            <motion.div
              key={`${it.videoId}-${it.date}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-white/30 transition"
            >
              <div className="aspect-video bg-black overflow-hidden">
                <img src={it.thumbnail} alt={it.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-4">
                <div className="text-xs text-fuchsia-300 mb-1">{it.topicLabel}</div>
                <div className="font-bold line-clamp-2 mb-2">{it.title}</div>
                <div className="flex items-center justify-between text-sm">
                  <div className="text-white/70">
                    Score: <b className="text-white">{it.score}/{it.total}</b>
                  </div>
                  <div
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      it.accuracy >= 70
                        ? "bg-green-500/20 text-green-300"
                        : it.accuracy >= 40
                        ? "bg-yellow-500/20 text-yellow-300"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {it.accuracy}%
                  </div>
                </div>
                <div className="text-xs text-white/50 mt-1">{new Date(it.date).toLocaleString()}</div>
                {it.weakAreas.length > 0 && (
                  <div className="mt-2 text-xs text-white/60">
                    Weak: {it.weakAreas.slice(0, 2).join(", ")}
                  </div>
                )}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    to="/video-quiz"
                    search={{ url: it.url } as never}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <RefreshCw className="size-3" /> Retake
                  </Link>
                  <a
                    href={it.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <BookOpen className="size-3" /> Watch
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </Layout>
  );
}
