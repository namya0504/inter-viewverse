import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { useProgress } from "@/lib/storage";
import { supabase } from "@/integrations/supabase/client";
import { Zap, Flame, Trophy, Home, LayoutDashboard, BarChart3, Youtube, Network, Map, MessageSquare, FolderOpen, LogOut, LogIn } from "lucide-react";

const navItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "AI Chat", icon: MessageSquare },
  { to: "/resources", label: "Resources", icon: FolderOpen },
  { to: "/knowledge-graph", label: "Graph", icon: Network },
  { to: "/roadmap", label: "Roadmap", icon: Map },
  { to: "/video-quiz", label: "Video Quiz", icon: Youtube },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/achievements", label: "Achievements", icon: Trophy },
];

export function Layout({ children }: { children: ReactNode }) {
  const s = useProgress();
  const nav = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => setEmail(sess?.user?.email ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b0b1f] via-[#0f0a2b] to-[#06061a] text-white">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-black/30 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <span className="text-2xl">🚀</span>
            <span className="bg-gradient-to-r from-fuchsia-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              InterviewVerse
            </span>
          </Link>
          <nav className="hidden lg:flex gap-0.5 ml-2 overflow-x-auto">
            {navItems.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="px-2.5 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/10 hover:text-white transition flex items-center gap-1 whitespace-nowrap"
                activeProps={{ className: "px-2.5 py-1.5 rounded-lg text-xs bg-white/10 text-white flex items-center gap-1 whitespace-nowrap" }}
                activeOptions={{ exact: n.to === "/" }}
              >
                <n.icon className="size-3.5" />
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <div className="flex items-center gap-1.5 bg-yellow-500/10 border border-yellow-500/30 px-2.5 py-1 rounded-full">
              <Zap className="size-3.5 text-yellow-400" />
              <span className="font-semibold text-yellow-200">{s.xp} XP</span>
            </div>
            <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/30 px-2.5 py-1 rounded-full">
              <Flame className="size-3.5 text-orange-400" />
              <span className="font-semibold text-orange-200">{s.streak}</span>
            </div>
            {email ? (
              <button onClick={async () => { await supabase.auth.signOut(); nav({ to: "/" }); }} title={email} className="p-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"><LogOut className="size-3.5" /></button>
            ) : (
              <Link to="/auth" className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-xs"><LogIn className="size-3.5" /> Sign in</Link>
            )}
          </div>
        </div>
      </header>
      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-7xl mx-auto px-4 py-6"
      >
        {children}
      </motion.main>
    </div>
  );
}
