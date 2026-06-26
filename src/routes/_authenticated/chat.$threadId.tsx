import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { createThread, deleteThread, getMessages, listThreads, pinThread, renameThread } from "@/lib/threads.functions";
import { supabase } from "@/integrations/supabase/client";
import { Bot, Download, Loader2, Pin, PinOff, Plus, Search, Send, Sparkles, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface UISource { resource_id?: string; title: string; excerpt: string; similarity?: number; kind?: string }
interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: UISource[];
  suggestions?: string[];
  related?: string[];
  streaming?: boolean;
}

export const Route = createFileRoute("/_authenticated/chat/$threadId")({
  head: () => ({ meta: [{ title: "AI Study Assistant — InterviewVerse" }] }),
  component: ChatThread,
});

function ChatThread() {
  const { threadId } = Route.useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const list = useServerFn(listThreads);
  const create = useServerFn(createThread);
  const del = useServerFn(deleteThread);
  const pin = useServerFn(pinThread);
  const rename = useServerFn(renameThread);
  const fetchMsgs = useServerFn(getMessages);

  const threads = useQuery({ queryKey: ["threads"], queryFn: () => list() });
  const messagesQuery = useQuery({
    queryKey: ["messages", threadId],
    queryFn: () => fetchMsgs({ data: { threadId } }),
  });

  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesQuery.data) {
      setMessages(
        messagesQuery.data.map((m) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
          sources: (m.sources as unknown as UISource[]) ?? [],
          suggestions: (m.suggestions as unknown as string[]) ?? [],
          related: m.related_concepts ?? [],
        })),
      );
    }
  }, [messagesQuery.data]);

  useEffect(() => { taRef.current?.focus(); }, [threadId]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    const userMsg: UIMessage = { id: `u-${Date.now()}`, role: "user", content: text };
    const assistantMsg: UIMessage = { id: `a-${Date.now()}`, role: "assistant", content: "", streaming: true };
    setMessages((m) => [...m, userMsg, assistantMsg]);

    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess.session?.access_token;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ threadId, message: text }),
      });
      if (!res.ok || !res.body) {
        const t = await res.text();
        throw new Error(t || "Chat failed");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let accText = "";
      let meta: { sources?: UISource[]; suggestions?: string[]; related?: string[] } = {};
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (!line.trim()) continue;
          try {
            const evt = JSON.parse(line) as
              | { type: "text"; delta: string }
              | { type: "meta"; sources?: UISource[]; suggestions?: string[]; related?: string[] }
              | { type: "done" };
            if (evt.type === "text") {
              accText += evt.delta;
              setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, content: accText } : mm)));
            } else if (evt.type === "meta") {
              meta = evt;
              setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, sources: meta.sources, suggestions: meta.suggestions, related: meta.related } : mm)));
            }
          } catch {/* ignore */}
        }
      }
      setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, streaming: false } : mm)));
      qc.invalidateQueries({ queryKey: ["messages", threadId] });
      qc.invalidateQueries({ queryKey: ["threads"] });
    } catch (e) {
      setMessages((m) => m.map((mm) => (mm.id === assistantMsg.id ? { ...mm, content: `Error: ${(e as Error).message}`, streaming: false } : mm)));
    } finally {
      setSending(false);
      taRef.current?.focus();
    }
  }

  const filteredThreads = (threads.data ?? []).filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase()));

  function exportChat() {
    const text = messages.map((m) => `### ${m.role.toUpperCase()}\n${m.content}`).join("\n\n");
    const blob = new Blob([text], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chat-${threadId}.md`;
    a.click();
  }

  return (
    <Layout>
      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 h-[calc(100vh-140px)]">
        <aside className="bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col gap-2 overflow-hidden">
          <button
            onClick={async () => { const t = await create({ data: {} }); qc.invalidateQueries({ queryKey: ["threads"] }); nav({ to: "/chat/$threadId", params: { threadId: t.id } }); }}
            className="flex items-center gap-2 bg-gradient-to-r from-fuchsia-500 to-cyan-500 rounded-lg py-2 px-3 text-sm font-medium justify-center">
            <Plus className="size-4" /> New chat
          </button>
          <div className="relative">
            <Search className="size-4 absolute left-2.5 top-2.5 text-white/40" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-sm outline-none" />
          </div>
          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {filteredThreads.map((t) => (
              <div key={t.id} className={`group rounded-lg p-2 text-sm border ${t.id === threadId ? "bg-white/10 border-white/20" : "border-transparent hover:bg-white/5"}`}>
                <div className="flex items-center gap-1">
                  <button onClick={() => nav({ to: "/chat/$threadId", params: { threadId: t.id } })} className="flex-1 text-left truncate">{t.pinned && "📌 "}{t.title}</button>
                  <button title={t.pinned ? "Unpin" : "Pin"} onClick={() => pin({ data: { id: t.id, pinned: !t.pinned } }).then(() => qc.invalidateQueries({ queryKey: ["threads"] }))} className="opacity-0 group-hover:opacity-100 p-1 hover:text-fuchsia-300">
                    {t.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                  </button>
                  <button title="Rename" onClick={() => { const n = prompt("Rename chat", t.title); if (n) rename({ data: { id: t.id, title: n } }).then(() => qc.invalidateQueries({ queryKey: ["threads"] })); }} className="opacity-0 group-hover:opacity-100 p-1 text-xs">✎</button>
                  <button title="Delete" onClick={() => { if (confirm("Delete chat?")) del({ data: { id: t.id } }).then(() => { qc.invalidateQueries({ queryKey: ["threads"] }); if (t.id === threadId) nav({ to: "/chat" }); }); }} className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-300">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {!filteredThreads.length && <div className="text-xs text-white/40 p-2">No chats yet.</div>}
          </div>
        </aside>

        <section className="bg-white/5 border border-white/10 rounded-2xl flex flex-col overflow-hidden">
          <header className="flex items-center justify-between p-3 border-b border-white/10">
            <div className="flex items-center gap-2 text-sm"><Sparkles className="size-4 text-fuchsia-400" /> AI Study Assistant <span className="text-white/40">— Agentic RAG</span></div>
            <button onClick={exportChat} className="text-xs flex items-center gap-1 text-white/60 hover:text-white"><Download className="size-3.5" /> Export</button>
          </header>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-white/60 mt-12">
                <Bot className="size-12 mx-auto mb-3 text-fuchsia-400" />
                <p className="font-semibold text-white">Ask me anything about your resources.</p>
                <p className="text-sm">I'll search your library, your knowledge graph, and reason step-by-step.</p>
              </div>
            )}
            {messages.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] ${m.role === "user" ? "bg-gradient-to-r from-fuchsia-500/30 to-cyan-500/30 border border-white/10" : "bg-white/5 border border-white/10"} rounded-2xl p-4 text-sm`}>
                  <div className="whitespace-pre-wrap leading-relaxed">{m.content || (m.streaming ? "Thinking…" : "")}</div>
                  {m.role === "assistant" && !m.streaming && (m.sources?.length || m.related?.length || m.suggestions?.length) ? (
                    <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                      {m.sources?.length ? (
                        <div>
                          <div className="text-xs uppercase tracking-wider text-white/40 mb-1">Sources</div>
                          <div className="space-y-1">
                            {m.sources.map((s, i) => (
                              <div key={i} className="text-xs bg-black/30 rounded-lg p-2">
                                <div className="flex justify-between gap-2"><span className="font-medium text-fuchsia-300">📄 {s.title}</span>{s.similarity != null && <span className="text-white/40">{Math.round(s.similarity * 100)}%</span>}</div>
                                <div className="text-white/60 mt-0.5 line-clamp-2">{s.excerpt}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      {m.related?.length ? (
                        <div>
                          <div className="text-xs uppercase tracking-wider text-white/40 mb-1">Knowledge Graph</div>
                          <div className="flex flex-wrap gap-1">{m.related.map((r) => <span key={r} className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-200">{r}</span>)}</div>
                        </div>
                      ) : null}
                      {m.suggestions?.length ? (
                        <div>
                          <div className="text-xs uppercase tracking-wider text-white/40 mb-1">Suggested next</div>
                          <div className="space-y-1">
                            {m.suggestions.map((s, i) => (
                              <button key={i} onClick={() => setInput(s)} className="block text-left text-xs w-full bg-white/5 hover:bg-white/10 rounded-lg p-2">→ {s}</button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </motion.div>
            ))}
          </div>
          <div className="p-3 border-t border-white/10 flex gap-2 items-end">
            <textarea ref={taRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask your knowledge base…" rows={2} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none resize-none focus:border-fuchsia-400/50" />
            <button onClick={send} disabled={sending || !input.trim()} className="bg-gradient-to-r from-fuchsia-500 to-cyan-500 rounded-xl px-4 py-2.5 disabled:opacity-50 flex items-center gap-1.5 text-sm font-medium">
              {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}Send
            </button>
          </div>
        </section>
      </div>
    </Layout>
  );
}
