import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { addResource, deleteResource, generateQuizFromResource, listResources } from "@/lib/resources.functions";
import { fetchUrlText, fetchYouTubeMeta } from "@/lib/fetch.functions";
import { FileText, Globe, Loader2, MessageSquare, Plus, Sparkles, Trash2, Upload, Youtube } from "lucide-react";

export const Route = createFileRoute("/_authenticated/resources")({
  head: () => ({ meta: [{ title: "Resources — InterviewVerse" }] }),
  component: ResourcesPage,
});

type Mode = "text" | "url" | "youtube" | "file";

function ResourcesPage() {
  const qc = useQueryClient();
  const list = useServerFn(listResources);
  const add = useServerFn(addResource);
  const del = useServerFn(deleteResource);
  const fetchUrl = useServerFn(fetchUrlText);
  const fetchYt = useServerFn(fetchYouTubeMeta);
  const genQuiz = useServerFn(generateQuizFromResource);

  const { data, isLoading } = useQuery({ queryKey: ["resources"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("text");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<{ resource: string; questions: { q: string; options: string[]; answerIndex: number; explanation: string }[]; chosen: number[] } | null>(null);

  const addMut = useMutation({
    mutationFn: async () => {
      setError(null);
      let finalTitle = title;
      let finalContent = content;
      let source_url: string | null = null;
      let type: "pdf" | "docx" | "txt" | "md" | "note" | "youtube" | "url" | "doc" = "note";
      if (mode === "url") {
        if (!url) throw new Error("Enter a URL");
        const r = await fetchUrl({ data: { url } });
        finalTitle = title || r.title;
        finalContent = r.content;
        source_url = url;
        type = "url";
      } else if (mode === "youtube") {
        if (!url) throw new Error("Enter a YouTube URL");
        const m = await fetchYt({ data: { url } });
        finalTitle = title || m.title;
        finalContent = `YouTube video: ${m.title} by ${m.author}.\n\n${content || "(paste transcript or notes here)"}`;
        source_url = url;
        type = "youtube";
      } else if (mode === "text") {
        if (!content.trim()) throw new Error("Paste some content");
        type = "note";
      } else if (mode === "file") {
        if (!content.trim()) throw new Error("Pick a .txt/.md file or paste content");
        type = "txt";
      }
      if (!finalTitle) throw new Error("Add a title");
      const tagArr = tags.split(",").map((t) => t.trim()).filter(Boolean);
      await add({ data: { title: finalTitle, resource_type: type, source_url, content: finalContent, tags: tagArr } });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["resources"] }); setOpen(false); setTitle(""); setContent(""); setUrl(""); setTags(""); },
    onError: (e: Error) => setError(e.message),
  });

  async function handleFile(f: File) {
    if (f.size > 5_000_000) { setError("Max 5MB. Use Paste Text for big files."); return; }
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (ext === "txt" || ext === "md") {
      const text = await f.text();
      setTitle((t) => t || f.name.replace(/\.[^.]+$/, ""));
      setContent(text);
    } else {
      setError("PDF/DOCX parsing not supported in-browser yet — copy & paste the text into 'Paste Text' mode.");
    }
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">📚 Resource Library</h1>
          <p className="text-white/60 text-sm mt-1">Upload notes, articles, and videos. They power your AI chat and knowledge graph.</p>
        </div>
        <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 bg-gradient-to-r from-fuchsia-500 to-cyan-500 px-4 py-2 rounded-lg font-medium text-sm">
          <Plus className="size-4" /> Add resource
        </button>
      </div>

      {isLoading && <div className="text-white/60"><Loader2 className="size-4 animate-spin inline mr-2" />Loading…</div>}
      {!isLoading && !data?.length && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center text-white/60">
          <FileText className="size-12 mx-auto mb-3 text-fuchsia-400" />
          <p className="font-semibold text-white">No resources yet.</p>
          <p className="text-sm">Add a note, a URL, or paste a transcript to get started.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.map((r) => (
          <div key={r.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs text-white/40 uppercase tracking-wider">
                  {r.resource_type === "youtube" ? <Youtube className="size-3.5" /> : r.resource_type === "url" ? <Globe className="size-3.5" /> : <FileText className="size-3.5" />}
                  {r.resource_type} {r.topic && `· ${r.topic}`}
                </div>
                <h3 className="font-semibold mt-1 line-clamp-2">{r.title}</h3>
              </div>
              <button onClick={() => { if (confirm("Delete resource?")) del({ data: { id: r.id } }).then(() => qc.invalidateQueries({ queryKey: ["resources"] })); }} className="text-white/40 hover:text-rose-300"><Trash2 className="size-4" /></button>
            </div>
            {r.summary && <p className="text-sm text-white/70 mt-2 line-clamp-3">{r.summary}</p>}
            {r.key_concepts?.length ? (
              <div className="mt-2 flex flex-wrap gap-1">{r.key_concepts.slice(0, 5).map((c) => <span key={c} className="text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-200">{c}</span>)}</div>
            ) : null}
            <div className="mt-auto pt-3 flex gap-2">
              <Link to="/chat" className="flex-1 text-xs bg-white/5 hover:bg-white/10 rounded-lg py-1.5 text-center flex items-center justify-center gap-1"><MessageSquare className="size-3" /> Chat</Link>
              <button onClick={async () => { const q = await genQuiz({ data: { id: r.id, count: 6 } }); setQuiz({ resource: r.title, questions: q.questions, chosen: [] }); }} className="flex-1 text-xs bg-gradient-to-r from-fuchsia-500/30 to-cyan-500/30 hover:opacity-90 rounded-lg py-1.5 flex items-center justify-center gap-1"><Sparkles className="size-3" /> Quiz</button>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-[#13102a] border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">Add resource</h2>
            <div className="flex gap-2 mb-4">
              {(["text", "url", "youtube", "file"] as Mode[]).map((m) => (
                <button key={m} onClick={() => setMode(m)} className={`px-3 py-1.5 rounded-lg text-sm ${mode === m ? "bg-fuchsia-500/30 border border-fuchsia-400/50" : "bg-white/5 border border-white/10"}`}>{m === "text" ? "Paste text" : m === "url" ? "Web URL" : m === "youtube" ? "YouTube" : "File (.txt/.md)"}</button>
              ))}
            </div>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional, auto-filled for URLs)" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm mb-2" />
            {(mode === "url" || mode === "youtube") && (
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={mode === "youtube" ? "https://youtube.com/watch?v=…" : "https://…"} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm mb-2" />
            )}
            {mode === "file" && (
              <input type="file" accept=".txt,.md" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} className="w-full text-sm mb-2" />
            )}
            {(mode === "text" || mode === "file" || mode === "youtube") && (
              <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder={mode === "youtube" ? "Paste video transcript or notes (optional)" : "Paste your content here…"} rows={10} className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm mb-2 font-mono" />
            )}
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (comma-separated)" className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm mb-2" />
            {error && <p className="text-sm text-rose-300 mb-2">{error}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg bg-white/5 text-sm">Cancel</button>
              <button onClick={() => addMut.mutate()} disabled={addMut.isPending} className="px-4 py-2 rounded-lg bg-gradient-to-r from-fuchsia-500 to-cyan-500 text-sm font-medium flex items-center gap-1.5">
                {addMut.isPending && <Loader2 className="size-4 animate-spin" />} <Upload className="size-4" /> Add & analyze
              </button>
            </div>
          </div>
        </div>
      )}

      {quiz && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setQuiz(null)}>
          <div className="bg-[#13102a] border border-white/10 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-1">Quiz · {quiz.resource}</h2>
            <p className="text-xs text-white/50 mb-4">Generated from your resource.</p>
            <div className="space-y-4">
              {quiz.questions.map((q, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-3">
                  <div className="font-medium text-sm mb-2">{i + 1}. {q.q}</div>
                  <div className="grid grid-cols-1 gap-1">
                    {q.options.map((opt, oi) => {
                      const chosen = quiz.chosen[i];
                      const isChosen = chosen === oi;
                      const isCorrect = q.answerIndex === oi;
                      const cls = chosen == null ? "bg-white/5 hover:bg-white/10" : isCorrect ? "bg-emerald-500/20 border-emerald-400/50" : isChosen ? "bg-rose-500/20 border-rose-400/50" : "bg-white/5 opacity-50";
                      return (
                        <button key={oi} disabled={chosen != null} onClick={() => setQuiz({ ...quiz, chosen: quiz.chosen.map((c, idx) => idx === i ? oi : c).concat(Array(Math.max(0, i + 1 - quiz.chosen.length)).fill(undefined as unknown as number)).slice(0, quiz.questions.length) })} className={`text-left text-sm rounded-lg px-3 py-1.5 border border-white/10 ${cls}`}>
                          {String.fromCharCode(65 + oi)}. {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quiz.chosen[i] != null && <div className="text-xs text-white/60 mt-2">💡 {q.explanation}</div>}
                </div>
              ))}
            </div>
            <button onClick={() => setQuiz(null)} className="mt-4 w-full bg-white/5 rounded-lg py-2 text-sm">Close</button>
          </div>
        </div>
      )}
    </Layout>
  );
}
