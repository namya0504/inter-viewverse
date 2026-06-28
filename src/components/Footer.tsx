import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Github, Linkedin, Mail } from "lucide-react";

const links = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/dsa", label: "DSA" },
  { to: "/resources", label: "Resources" },
  { to: "/settings", label: "Contact" },
];

const socials = [
  { href: "https://github.com", label: "GitHub", Icon: Github },
  { href: "https://linkedin.com", label: "LinkedIn", Icon: Linkedin },
  { href: "mailto:hello@interviewverse.app", label: "Email", Icon: Mail },
];

export function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="mt-12 border-t border-white/10 bg-black/30 backdrop-blur-xl"
    >
      <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col gap-3 max-h-[180px]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2 font-bold shrink-0">
              <span className="text-xl">🚀</span>
              <span className="bg-gradient-to-r from-fuchsia-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
                InterviewVerse
              </span>
            </Link>
            <span className="hidden md:inline text-white/20">•</span>
            <p className="text-xs text-white/60 truncate">
              Master Interviews with AI-Powered Learning.
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="relative text-white/70 hover:text-white transition-colors after:content-[''] after:absolute after:left-0 after:-bottom-0.5 after:h-px after:w-full after:bg-gradient-to-r after:from-fuchsia-400 after:to-cyan-400 after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {socials.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="p-1.5 rounded-full bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 hover:scale-110 transition-all duration-200"
              >
                <Icon className="size-3.5" />
              </a>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] text-white/40 text-center">
          <span>© 2026 InterviewVerse</span>
          <span className="hidden sm:inline">Version 1.0.0</span>
          <span>Built with ❤️ using React, Tailwind CSS & Framer Motion</span>
        </div>
      </div>
    </motion.footer>
  );
}
