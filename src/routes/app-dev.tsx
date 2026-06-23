import { createFileRoute } from "@tanstack/react-router";
import { LessonHub } from "@/components/LessonHub";
import { appLessons } from "@/data/lessons";

export const Route = createFileRoute("/app-dev")({
  head: () => ({ meta: [{ title: "App Dev Hub — InterviewVerse" }, { name: "description", content: "Mobile app development roadmap with quizzes." }] }),
  component: () => <LessonHub category="appdev" lessons={appLessons} title="📱 App Development Hub" accent="from-lime-400 to-green-500" />,
});
