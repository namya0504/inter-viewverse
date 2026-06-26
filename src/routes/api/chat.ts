import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { chatComplete, embedTexts } from "@/lib/ai-gateway.server";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const auth = request.headers.get("authorization") ?? "";
          if (!auth.startsWith("Bearer ")) return new Response("Unauthorized", { status: 401 });
          const token = auth.slice(7);
          const url = process.env.SUPABASE_URL!;
          const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
          const supabase = createClient<Database>(url, key, {
            global: { headers: { Authorization: `Bearer ${token}`, apikey: key } },
            auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
          });
          const { data: claims } = await supabase.auth.getClaims(token);
          const userId = claims?.claims?.sub;
          if (!userId) return new Response("Unauthorized", { status: 401 });

          const body = (await request.json()) as { threadId?: string; message?: string };
          if (!body.threadId || !body.message) return new Response("threadId and message required", { status: 400 });

          // 1) save user message
          await supabase.from("chat_messages").insert({
            thread_id: body.threadId, user_id: userId, role: "user", content: body.message,
          });

          // 2) embed query and retrieve top chunks
          let sources: { resource_id: string; title: string; excerpt: string; similarity: number; kind: string }[] = [];
          try {
            const [embedding] = await embedTexts([body.message]);
            const { data: matches } = await supabase.rpc("match_chunks", {
              query_embedding: embedding as unknown as string,
              match_count: 6,
              p_user: userId,
            });
            if (matches) {
              const ids = Array.from(new Set(matches.map((m) => m.resource_id)));
              const { data: titles } = await supabase.from("resources").select("id,title").in("id", ids);
              const titleMap = new Map(titles?.map((t) => [t.id, t.title]) ?? []);
              sources = matches.map((m) => ({
                resource_id: m.resource_id,
                title: titleMap.get(m.resource_id) ?? "Resource",
                excerpt: m.content.slice(0, 240),
                similarity: m.similarity,
                kind: "doc",
              }));
            }
          } catch (e) { console.error("retrieval", e); }

          // 3) recent history
          const { data: history } = await supabase
            .from("chat_messages")
            .select("role,content")
            .eq("thread_id", body.threadId)
            .order("created_at", { ascending: true })
            .limit(20);

          // 4) knowledge graph context
          const { data: nodes } = await supabase
            .from("knowledge_nodes").select("label,category,mastery").eq("user_id", userId).limit(40);
          const related = (nodes ?? []).slice(0, 6).map((n) => n.label);

          // 5) build prompt
          const ctx = sources.map((s, i) => `[Source ${i + 1}: ${s.title}]\n${s.excerpt}`).join("\n\n");
          const graphCtx = (nodes ?? []).map((n) => n.label).join(", ");
          const system = `You are an AI Study Assistant using Agentic RAG.\nRules:\n- Ground your answer in the user's resources when available; cite them inline as [1], [2].\n- If resources are missing or insufficient, say so and use general knowledge.\n- Be concise, structured (use short paragraphs and lists), and pedagogical.\n- The user's knowledge graph topics: ${graphCtx || "(empty)"}.\n\nResource context:\n${ctx || "(no matching resources)"}\n`;

          const messagesForModel = (history ?? []).map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
          if (!messagesForModel.length || messagesForModel[messagesForModel.length - 1]?.content !== body.message) {
            messagesForModel.push({ role: "user", content: body.message });
          }

          // 6) call AI Gateway streaming
          const lovKey = process.env.LOVABLE_API_KEY;
          if (!lovKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });
          const upstream = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Lovable-API-Key": lovKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
            body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              stream: true,
              messages: [{ role: "system", content: system }, ...messagesForModel],
            }),
          });
          if (!upstream.ok || !upstream.body) {
            const t = await upstream.text();
            return new Response(`AI error: ${t}`, { status: 502 });
          }

          // 7) bridge SSE → newline-delimited JSON to client; collect full text
          const encoder = new TextEncoder();
          const reader = upstream.body.getReader();
          const decoder = new TextDecoder();
          let fullText = "";

          const stream = new ReadableStream({
            async start(controller) {
              let buf = "";
              try {
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  buf += decoder.decode(value, { stream: true });
                  let idx;
                  while ((idx = buf.indexOf("\n")) >= 0) {
                    const line = buf.slice(0, idx).trim();
                    buf = buf.slice(idx + 1);
                    if (!line.startsWith("data:")) continue;
                    const payload = line.slice(5).trim();
                    if (payload === "[DONE]") continue;
                    try {
                      const j = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
                      const delta = j.choices?.[0]?.delta?.content;
                      if (delta) {
                        fullText += delta;
                        controller.enqueue(encoder.encode(JSON.stringify({ type: "text", delta }) + "\n"));
                      }
                    } catch {/* ignore */}
                  }
                }

                // suggested follow-ups
                let suggestions: string[] = [];
                try {
                  const s = await chatComplete({
                    system: "Reply strict JSON {\"suggestions\":string[3]} — short follow-up questions the user could ask next.",
                    messages: [{ role: "user", content: `Question: ${body.message}\nAnswer: ${fullText.slice(0, 1200)}` }],
                    json: true,
                  });
                  suggestions = JSON.parse(s).suggestions ?? [];
                } catch {/* ignore */}

                controller.enqueue(encoder.encode(JSON.stringify({ type: "meta", sources, related, suggestions }) + "\n"));
                controller.enqueue(encoder.encode(JSON.stringify({ type: "done" }) + "\n"));

                // persist assistant message
                await supabase.from("chat_messages").insert({
                  thread_id: body.threadId!, user_id: userId, role: "assistant",
                  content: fullText, sources: sources as never, suggestions: suggestions as never, related_concepts: related,
                });
                // bump thread updated_at and auto-title if needed
                const { data: th } = await supabase.from("chat_threads").select("title").eq("id", body.threadId!).single();
                const patch: { updated_at: string; title?: string } = { updated_at: new Date().toISOString() };
                if (th && (th.title === "New Chat" || !th.title)) patch.title = body.message!.slice(0, 60);
                await supabase.from("chat_threads").update(patch).eq("id", body.threadId!);
                await supabase.from("learning_events").insert({ user_id: userId, event_type: "chat_message", payload: { thread_id: body.threadId } as never });
              } catch (e) {
                console.error("stream", e);
              } finally {
                controller.close();
              }
            },
          });

          return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8" } });
        } catch (e) {
          console.error("/api/chat", e);
          return new Response((e as Error).message, { status: 500 });
        }
      },
    },
  },
});
