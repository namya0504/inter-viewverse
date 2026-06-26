import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { expandConcept, listGraph } from "@/lib/knowledge.functions";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Search, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export const Route = createFileRoute("/knowledge-graph")({
  head: () => ({ meta: [{ title: "Knowledge Graph — InterviewVerse" }] }),
  component: KnowledgeGraphPage,
});

interface NodePos { id: string; label: string; mastery: number; x: number; y: number; cluster: number }
interface EdgeLink { source_id: string; target_id: string; weight: number }

function KnowledgeGraphPage() {
  const qc = useQueryClient();
  const [authed, setAuthed] = useState<boolean | null>(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user)); }, []);

  const list = useServerFn(listGraph);
  const expand = useServerFn(expandConcept);
  const graphQuery = useQuery({ queryKey: ["graph"], queryFn: () => list(), enabled: !!authed });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<Awaited<ReturnType<typeof expand>> | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [seed, setSeed] = useState("");

  const layout = useMemo<{ nodes: NodePos[]; edges: EdgeLink[] }>(() => {
    if (!graphQuery.data) return { nodes: [], edges: [] };
    const { nodes, edges } = graphQuery.data;
    // cluster by category
    const cats = Array.from(new Set(nodes.map((n) => n.category ?? "other")));
    const positioned: NodePos[] = nodes.map((n, i) => {
      const ci = cats.indexOf(n.category ?? "other");
      const inCluster = nodes.filter((x) => (x.category ?? "other") === (n.category ?? "other"));
      const idx = inCluster.findIndex((x) => x.id === n.id);
      const total = inCluster.length;
      const clusterAngle = (ci / Math.max(1, cats.length)) * Math.PI * 2;
      const cx = 400 + Math.cos(clusterAngle) * 200;
      const cy = 320 + Math.sin(clusterAngle) * 200;
      const r = 90 + Math.min(140, total * 8);
      const a = (idx / Math.max(1, total)) * Math.PI * 2 + i * 0.3;
      return {
        id: n.id, label: n.label, mastery: n.mastery,
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        cluster: ci,
      };
    });
    return { nodes: positioned, edges };
  }, [graphQuery.data]);

  const visible = layout.nodes.filter((n) => !search || n.label.toLowerCase().includes(search.toLowerCase()));

  async function openConcept(label: string) {
    setSelected(label); setLoadingDetail(true); setDetail(null);
    try { const d = await expand({ data: { label } }); setDetail(d); qc.invalidateQueries({ queryKey: ["graph"] }); }
    finally { setLoadingDetail(false); }
  }

  if (authed === false) {
    return (
      <Layout>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center">
          <h2 className="text-xl font-bold mb-2">Sign in to build your knowledge graph</h2>
          <p className="text-white/60 mb-4">It grows as you add resources, complete quizzes, and chat with the AI.</p>
          <a href="/auth" className="inline-block bg-gradient-to-r from-fuchsia-500 to-cyan-500 px-4 py-2 rounded-lg">Sign in</a>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-extrabold bg-gradient-to-r from-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">🧠 Knowledge Graph</h1>
        <div className="flex gap-2 items-center">
          <div className="relative"><Search className="size-4 absolute left-2.5 top-2.5 text-white/40" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search concepts…" className="bg-white/5 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-sm" /></div>
          <button onClick={() => setZoom((z) => Math.min(2, z + 0.2))} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-sm">+</button>
          <button onClick={() => setZoom((z) => Math.max(0.4, z - 0.2))} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-sm">−</button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-sm">Reset</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4">
        <div className="bg-[#0a0820] border border-white/10 rounded-2xl overflow-hidden h-[640px] relative">
          {graphQuery.isLoading && <div className="absolute inset-0 flex items-center justify-center text-white/60"><Loader2 className="size-5 animate-spin" /></div>}
          {!graphQuery.isLoading && !layout.nodes.length && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/60 gap-3 px-6 text-center">
              <p>Your knowledge graph is empty.</p>
              <div className="flex gap-2 w-full max-w-md">
                <input value={seed} onChange={(e) => setSeed(e.target.value)} placeholder="Seed a concept (e.g. React Hooks)" className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm" />
                <button onClick={() => seed && openConcept(seed)} className="bg-gradient-to-r from-fuchsia-500 to-cyan-500 px-3 rounded-lg text-sm">Expand</button>
              </div>
            </div>
          )}
          <svg viewBox="0 0 800 640" className="w-full h-full">
            <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
              {layout.edges.map((e, i) => {
                const s = layout.nodes.find((n) => n.id === e.source_id);
                const t = layout.nodes.find((n) => n.id === e.target_id);
                if (!s || !t) return null;
                return <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="rgba(232,121,249,0.25)" strokeWidth={1} />;
              })}
              {visible.map((n) => {
                const r = 16 + n.mastery * 8;
                const isSel = selected && layout.nodes.find((x) => x.label === selected)?.id === n.id;
                return (
                  <motion.g key={n.id} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 100 }} style={{ cursor: "pointer" }} onClick={() => openConcept(n.label)}>
                    <circle cx={n.x} cy={n.y} r={r} fill={`hsl(${(n.cluster * 60) % 360},80%,60%)`} fillOpacity={isSel ? 0.9 : 0.5} stroke="white" strokeOpacity={isSel ? 0.8 : 0.2} strokeWidth={isSel ? 2 : 1} />
                    <text x={n.x} y={n.y + r + 12} textAnchor="middle" fontSize={11} fill="white" fillOpacity={0.85}>{n.label.length > 18 ? n.label.slice(0, 16) + "…" : n.label}</text>
                  </motion.g>
                );
              })}
            </g>
          </svg>
        </div>

        <aside className="bg-white/5 border border-white/10 rounded-2xl p-4 max-h-[640px] overflow-y-auto">
          {!selected && <p className="text-white/60 text-sm">Click any node to explore its definition, related concepts, questions, and resources.</p>}
          {selected && (
            <div>
              <div className="flex items-center gap-2 mb-2"><Sparkles className="size-4 text-fuchsia-400" /><h3 className="font-bold">{selected}</h3></div>
              {loadingDetail && <div className="text-white/60"><Loader2 className="size-4 animate-spin inline" /> Expanding…</div>}
              {detail && (
                <div className="space-y-3 text-sm">
                  <div><div className="text-xs uppercase text-white/40 mb-1">Definition</div><p className="text-white/80">{detail.definition}</p></div>
                  <div><div className="text-xs uppercase text-white/40 mb-1">Related</div><div className="flex flex-wrap gap-1">{detail.related.map((r) => <button key={r} onClick={() => openConcept(r)} className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 hover:bg-cyan-500/20">{r}</button>)}</div></div>
                  <div><div className="text-xs uppercase text-white/40 mb-1">Interview questions</div><ul className="list-disc list-inside space-y-1 text-white/80">{detail.questions.map((q, i) => <li key={i}>{q}</li>)}</ul></div>
                  <div><div className="text-xs uppercase text-white/40 mb-1">Resources</div><ul className="space-y-1">{detail.resources.map((r, i) => <li key={i}><a href={r.url} target="_blank" rel="noreferrer" className="text-fuchsia-300 hover:underline">{r.title}</a></li>)}</ul></div>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </Layout>
  );
}
