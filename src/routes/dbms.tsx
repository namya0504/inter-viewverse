import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layout } from "@/components/Layout";
import { markLesson } from "@/lib/storage";

export const Route = createFileRoute("/dbms")({
  head: () => ({ meta: [{ title: "DBMS Visualizer — InterviewVerse" }, { name: "description", content: "Interactive SQL joins and normalization." }] }),
  component: DBMS,
});

type JoinType = "INNER" | "LEFT" | "RIGHT" | "FULL";

const tableA = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
  { id: 3, name: "Carol" },
];
const tableB = [
  { id: 2, role: "Dev" },
  { id: 3, role: "PM" },
  { id: 4, role: "QA" },
];

function compute(join: JoinType) {
  const out: { id: number | null; name: string | null; role: string | null }[] = [];
  if (join === "INNER" || join === "LEFT" || join === "FULL") {
    for (const a of tableA) {
      const m = tableB.find((b) => b.id === a.id);
      if (m) out.push({ id: a.id, name: a.name, role: m.role });
      else if (join === "LEFT" || join === "FULL") out.push({ id: a.id, name: a.name, role: null });
    }
  }
  if (join === "RIGHT" || join === "FULL") {
    for (const b of tableB) {
      const m = tableA.find((a) => a.id === b.id);
      if (!m) out.push({ id: b.id, name: null, role: b.role });
      else if (join === "RIGHT") out.push({ id: b.id, name: m.name, role: b.role });
    }
  }
  return out;
}

function DBMS() {
  const [join, setJoin] = useState<JoinType>("INNER");
  const [topic, setTopic] = useState<"joins" | "normalization" | "indexes" | "transactions">("joins");
  const result = compute(join);

  return (
    <Layout>
      <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent mb-6">🗄️ DBMS Visualizer</h1>
      <div className="flex gap-2 flex-wrap mb-6">
        {(["joins", "normalization", "indexes", "transactions"] as const).map((t) => (
          <button key={t} onClick={() => setTopic(t)} className={`px-4 py-1.5 rounded-lg text-sm capitalize transition ${topic === t ? "bg-emerald-500/30 border border-emerald-400/50" : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>{t}</button>
        ))}
      </div>

      {topic === "joins" && (
        <div className="space-y-6">
          <div className="flex gap-2 flex-wrap">
            {(["INNER", "LEFT", "RIGHT", "FULL"] as const).map((j) => (
              <button key={j} onClick={() => { setJoin(j); markLesson("dbms", `join-${j}`, 25); }} className={`px-4 py-2 rounded-lg font-semibold transition ${join === j ? "bg-gradient-to-r from-emerald-500 to-teal-500" : "bg-white/5 border border-white/10 hover:bg-white/10"}`}>{j} JOIN</button>
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <Table title="Users (A)" rows={tableA.map((r) => ({ ID: r.id, Name: r.name }))} />
            <Table title="Roles (B)" rows={tableB.map((r) => ({ ID: r.id, Role: r.role }))} />
            <div className="bg-white/5 border border-emerald-500/30 rounded-2xl p-4">
              <h3 className="font-semibold mb-2 text-emerald-300">{join} JOIN Result</h3>
              <AnimatePresence mode="popLayout">
                <table className="w-full text-sm">
                  <thead className="text-white/50"><tr><th className="text-left p-1">ID</th><th className="text-left p-1">Name</th><th className="text-left p-1">Role</th></tr></thead>
                  <tbody>
                    {result.map((r, i) => (
                      <motion.tr key={`${join}-${i}`} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="border-t border-white/10">
                        <td className="p-1">{r.id ?? "—"}</td>
                        <td className="p-1">{r.name ?? <span className="text-white/30 italic">NULL</span>}</td>
                        <td className="p-1">{r.role ?? <span className="text-white/30 italic">NULL</span>}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </AnimatePresence>
            </div>
          </div>
          <Explanation join={join} />
        </div>
      )}

      {topic === "normalization" && (
        <div className="space-y-3 bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="text-xl font-bold">Normalization Forms</h2>
          {[
            ["1NF", "Atomic values, no repeating groups."],
            ["2NF", "1NF + no partial dependency on a composite key."],
            ["3NF", "2NF + no transitive dependencies."],
            ["BCNF", "Stricter 3NF: every determinant is a candidate key."],
          ].map(([f, d]) => (
            <motion.div key={f} whileHover={{ x: 4 }} onClick={() => markLesson("dbms", `norm-${f}`)} className="p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10">
              <span className="font-bold text-emerald-300 mr-2">{f}</span>{d}
            </motion.div>
          ))}
        </div>
      )}
      {topic === "indexes" && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-3" onClick={() => markLesson("dbms", "indexes")}>
          <h2 className="text-xl font-bold">Indexes</h2>
          <p className="text-white/80">Indexes (typically B-Trees) speed up reads at the cost of slower writes and extra space.</p>
          <ul className="list-disc list-inside text-white/70 text-sm space-y-1">
            <li>Clustered: data sorted physically by the index.</li>
            <li>Non-clustered: separate structure pointing to rows.</li>
            <li>Composite: index on multiple columns (order matters).</li>
          </ul>
        </div>
      )}
      {topic === "transactions" && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-3" onClick={() => markLesson("dbms", "transactions")}>
          <h2 className="text-xl font-bold">ACID Transactions</h2>
          <ul className="list-disc list-inside text-white/80 text-sm space-y-1">
            <li><b>Atomicity</b> — all or nothing.</li>
            <li><b>Consistency</b> — DB moves from valid to valid state.</li>
            <li><b>Isolation</b> — concurrent transactions don't interfere.</li>
            <li><b>Durability</b> — committed data survives crashes.</li>
          </ul>
        </div>
      )}
    </Layout>
  );
}

function Table({ title, rows }: { title: string; rows: Record<string, unknown>[] }) {
  const cols = rows[0] ? Object.keys(rows[0]) : [];
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
      <h3 className="font-semibold mb-2">{title}</h3>
      <table className="w-full text-sm">
        <thead className="text-white/50"><tr>{cols.map((c) => <th key={c} className="text-left p-1">{c}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i} className="border-t border-white/10">{cols.map((c) => <td key={c} className="p-1">{String(r[c])}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Explanation({ join }: { join: JoinType }) {
  const map: Record<JoinType, string> = {
    INNER: "Returns rows where the join key exists in BOTH tables.",
    LEFT: "Returns all rows from LEFT table, with NULLs where no match in right.",
    RIGHT: "Returns all rows from RIGHT table, with NULLs where no match in left.",
    FULL: "Returns all rows from both tables, with NULLs where no match.",
  };
  return <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-sm">{map[join]}</div>;
}
