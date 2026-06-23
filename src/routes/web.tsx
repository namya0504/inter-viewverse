import { createFileRoute } from "@tanstack/react-router";
import { LessonHub } from "@/components/LessonHub";
import { webLessons } from "@/data/lessons";

export const Route = createFileRoute("/web")({
  head: () => ({ meta: [{ title: "Web Dev Hub — InterviewVerse" }, { name: "description", content: "HTML, CSS, JS, React roadmap with quizzes." }] }),
  component: () => <LessonHub category="web" lessons={webLessons} title="🌐 Web Development Hub" accent="from-sky-400 to-indigo-500" />,
});
