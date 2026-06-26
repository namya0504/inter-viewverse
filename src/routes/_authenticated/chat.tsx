import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Layout } from "@/components/Layout";
import { createThread, listThreads } from "@/lib/threads.functions";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({ meta: [{ title: "AI Study Assistant — InterviewVerse" }] }),
  component: ChatIndex,
});

function ChatIndex() {
  const nav = useNavigate();
  const list = useServerFn(listThreads);
  const create = useServerFn(createThread);
  const { data, isLoading } = useQuery({ queryKey: ["threads"], queryFn: () => list() });

  useEffect(() => {
    if (isLoading) return;
    const first = data?.[0];
    if (first) nav({ to: "/chat/$threadId", params: { threadId: first.id }, replace: true });
    else create({ data: {} }).then((t) => nav({ to: "/chat/$threadId", params: { threadId: t.id }, replace: true }));
  }, [isLoading, data, nav, create]);

  return (
    <Layout>
      <div className="min-h-[60vh] flex items-center justify-center text-white/60"><Loader2 className="size-5 animate-spin mr-2" /> Loading your chats…</div>
    </Layout>
  );
}
