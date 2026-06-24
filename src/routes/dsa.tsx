import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { QuizEngine } from "@/components/QuizEngine";
import { dsaQuestions } from "@/data/dsa";

export const Route = createFileRoute("/dsa")({
  head: () => ({ meta: [{ title: "DSA Arena — InterviewVerse" }, { name: "description", content: "50 DSA questions across arrays, trees, graphs, DP." }] }),
  component: () => (
    <Layout>
      <QuizEngine category="dsa" questions={dsaQuestions} title="🧠 DSA Arena" accent="from-fuchsia-400 to-pink-500" limit={10} />
    </Layout>
  ),
});
