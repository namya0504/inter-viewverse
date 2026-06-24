import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/Layout";
import { QuizEngine } from "@/components/QuizEngine";
import { oopQuestions } from "@/data/oop";

export const Route = createFileRoute("/oop")({
  head: () => ({ meta: [{ title: "OOP Zone — InterviewVerse" }, { name: "description", content: "Object-Oriented Programming questions." }] }),
  component: () => (
    <Layout>
      <QuizEngine category="oop" questions={oopQuestions} title="🧩 OOP Zone" accent="from-purple-400 to-indigo-500" limit={10} />
    </Layout>
  ),
});
