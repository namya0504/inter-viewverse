import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { QuizEngine } from "@/components/QuizEngine";
import { aptitudeQuestions } from "@/data/aptitude";

export const Route = createFileRoute("/aptitude")({
  head: () => ({ meta: [{ title: "Aptitude Battle — InterviewVerse" }, { name: "description", content: "100 quantitative aptitude questions." }] }),
  component: () => (
    <Layout>
      <QuizEngine category="aptitude" questions={aptitudeQuestions} title="⚔️ Aptitude Battle" accent="from-cyan-400 to-blue-500" limit={30} />
    </Layout>
  ),
});
