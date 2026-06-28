import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { useProgress } from "@/lib/storage";
import { Footer } from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import {
  Zap, Flame, Trophy, Home, LayoutDashboard, BarChart3, Youtube, Network, Map,
  FolderOpen, LogOut, LogIn, Menu, X, Code2, BookOpen, Database, Cpu, Brain,
  Briefcase, Globe, Smartphone, Settings as SettingsIcon,
} from "lucide-react";

const desktopNav = [
  { to: "/", label: "Home", icon: Home },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/resources", label: "Resources", icon: FolderOpen },
  { to: "/knowledge-graph", label: "Graph", icon: Network },
  { to: "/roadmap", label: "Roadmap", icon: Map },
  { to: "/video-quiz", label: "Video Quiz", icon: Youtube },
  { to: "/progress", label: "Progress", icon: BarChart3 },
  { to: "/achievements", label: "Achievements", icon: Trophy },
];

const mobileNav = [
  { to: "/", label: "Home", icon: Home, emoji: "🏠" },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, emoji: "📊" },
  { to: "/dsa", label: "DSA Arena", icon: Code2, emoji: "💻" },
  { to: "/oop", label: "OOP Zone", icon: BookOpen, emoji: "📘" },
  { to: "/dbms", label: "DBMS Visualizer", icon: Database, emoji: "🗄" },
  { to: "/os", label: "OS Simulator", icon: Cpu, emoji: "⚙" },
  { to: "/aptitude", label: "Aptitude Battle", icon: Brain, emoji: "🧠" },
  { to: "/hr", label: "HR Interview", icon: Briefcase, emoji: "💼" },
  { to: "/web", label: "Web Development", icon: Globe, emoji: "🌐" },
  { to: "/app-dev", label: "App Development", icon: Smartphone, emoji: "📱" },
  { to: "/video-quiz", label: "Video Quiz", icon: Youtube, emoji: "🎥" },
  { to: "/knowledge-graph", label: "Knowledge Graph", icon: Network, emoji: "🕸" },
  { to: "/roadmap", label: "Roadmap", icon: Map, emoji: "🛣" },
  { to: "/progress", label: "Progress", icon: BarChart3, emoji: "📈" },
  { to: "/achievements", label: "Achievements", icon: Trophy, emoji: "🏆" },
  { to: "/resources", label: "Resources", icon: FolderOpen, emoji: "📚" },
];

export function Layout({ children }: { children: ReactNode }) {
  const s = useProgress();
  const nav = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const SRC = "https://www.noupe.com/embed/019f0dd2c9117228b73dcc4d89612d32c598.js";
    if (typeof document === "undefined") return;
    if (document.querySelector(`script[data-noupe-chat="1"]`)) return;
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.defer = true;
    s.dataset.noupeChat = "1";
    s.onerror = () => { s.remove(); };
    document.body.appendChild(s);
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => setEmail(sess?.user?.email ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const xp = mounted ? s.xp : 0;
  const streak = mounted ? s.streak : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b0b1f] via-[#0f0a2b] to-[#06061a] text-white">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-black/30 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg shrink-0">
            <span className="text-2xl">🚀</span>
            <span className="bg-gradient-to-r from-fuchsia-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              InterviewVerse
            </span>
          </Link>
          <nav className="hidden lg:flex gap-0.5 ml-2 overflow-x-auto">
            {desktopNav.map((n) => (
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
              <span className="font-semibold text-yellow-200">{xp}<span className="hidden sm:inline"> XP</span></span>
            </div>
            <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/30 px-2.5 py-1 rounded-full">
              <Flame className="size-3.5 text-orange-400" />
              <span className="font-semibold text-orange-200">{streak}</span>
            </div>
            <div className="hidden md:flex items-center gap-2">
              {email ? (
                <button onClick={async () => { await supabase.auth.signOut(); nav({ to: "/" }); }} title={email} className="p-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"><LogOut className="size-3.5" /></button>
              ) : (
                <Link to="/auth" className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-xs"><LogIn className="size-3.5" /> Sign in</Link>
              )}
            </div>
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10"
            >
              <Menu className="size-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              key="drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
              className="fixed top-0 right-0 z-50 h-[100dvh] w-[85%] max-w-sm bg-gradient-to-b from-[#120a2e] to-[#06061a] border-l border-white/10 shadow-2xl flex flex-col lg:hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2 font-bold">
                  <span className="text-xl">🚀</span>
                  <span className="bg-gradient-to-r from-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">InterviewVerse</span>
                </div>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                  className="p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10"
                >
                  <X className="size-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {mobileNav.map((n) => {
                  const active = n.to === "/" ? currentPath === "/" : currentPath === n.to || currentPath.startsWith(n.to + "/");
                  return (
                    <Link
                      key={n.to}
                      to={n.to}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition ${
                        active
                          ? "bg-gradient-to-r from-fuchsia-500/20 to-cyan-500/20 border border-fuchsia-400/40 text-white"
                          : "text-white/80 hover:bg-white/10 border border-transparent"
                      }`}
                    >
                      <span className="text-lg w-6 text-center">{n.emoji}</span>
                      <span className="font-medium">{n.label}</span>
                    </Link>
                  );
                })}
                <div className="my-2 border-t border-white/10" />
                <Link
                  to="/settings"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-white/80 hover:bg-white/10"
                >
                  <SettingsIcon className="size-5" />
                  <span className="font-medium">Settings</span>
                </Link>
                {email ? (
                  <button
                    onClick={async () => { setOpen(false); await supabase.auth.signOut(); nav({ to: "/" }); }}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-white/80 hover:bg-white/10"
                  >
                    <LogOut className="size-5" />
                    <span className="font-medium">Sign out</span>
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm bg-fuchsia-500/20 border border-fuchsia-400/40 text-white"
                  >
                    <LogIn className="size-5" />
                    <span className="font-medium">Sign In</span>
                  </Link>
                )}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-7xl mx-auto px-4 py-6"
      >
        {children}
      </motion.main>
      <Footer />
    </div>
  );
}
