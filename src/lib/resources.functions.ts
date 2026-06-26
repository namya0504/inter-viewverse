import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { chunkText } from "./chunk";
import { chatComplete, embedTexts } from "./ai-gateway.server";

const AddInput = z.object({
  title: z.string().min(1).max(300),
  resource_type: z.enum(["pdf", "docx", "txt", "md", "note", "youtube", "url", "doc"]),
  source_url: z.string().nullable().optional(),
  content: z.string().min(1).max(500_000),
  tags: z.array(z.string()).max(20).optional(),
  topic: z.string().nullable().optional(),
});

export const addResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => AddInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // Generate summary & key concepts
    let summary = "";
    let key_concepts: string[] = [];
    try {
      const out = await chatComplete({
        system:
          "You analyze learning material. Reply with strict JSON {\"summary\": string (<=400 chars), \"key_concepts\": string[] (5-10 short topic names), \"topic\": string (one of: programming, web, mobile, dsa, dbms, os, system-design, ml, math, design, other)}",
        messages: [
          { role: "user", content: `Title: ${data.title}\n\n${data.content.slice(0, 8000)}` },
        ],
        json: true,
      });
      const parsed = JSON.parse(out);
      summary = String(parsed.summary ?? "").slice(0, 500);
      key_concepts = Array.isArray(parsed.key_concepts) ? parsed.key_concepts.slice(0, 12).map(String) : [];
      if (!data.topic && parsed.topic) data.topic = String(parsed.topic);
    } catch (e) {
      console.error("summary failed", e);
    }

    const { data: row, error } = await supabase
      .from("resources")
      .insert({
        user_id: userId,
        title: data.title,
        resource_type: data.resource_type,
        source_url: data.source_url ?? null,
        size_bytes: data.content.length,
        tags: data.tags ?? [],
        topic: data.topic ?? null,
        summary,
        key_concepts,
        content: data.content,
        status: "embedding",
      })
      .select()
      .single();
    if (error || !row) throw new Error(error?.message ?? "insert failed");

    // chunk + embed
    const chunks = chunkText(data.content);
    if (chunks.length > 0) {
      try {
        // batch embeddings in groups of 32
        const all: number[][] = [];
        for (let i = 0; i < chunks.length; i += 32) {
          const batch = chunks.slice(i, i + 32);
          const embs = await embedTexts(batch);
          all.push(...embs);
        }
        const rows = chunks.map((content, idx) => ({
          resource_id: row.id,
          user_id: userId,
          chunk_index: idx,
          content,
          metadata: { title: data.title, resource_type: data.resource_type } as Record<string, unknown>,
          embedding: all[idx] as unknown as string,
        }));
        // supabase-js handles vector via array
        const { error: cErr } = await supabase.from("resource_chunks").insert(rows);
        if (cErr) console.error("chunk insert", cErr);
      } catch (e) {
        console.error("embed failed", e);
      }
    }

    await supabase.from("resources").update({ status: "ready" }).eq("id", row.id);
    await supabase.from("learning_events").insert({
      user_id: userId,
      event_type: "resource_added",
      payload: { resource_id: row.id, title: data.title, key_concepts },
    });

    // upsert knowledge nodes
    if (key_concepts.length) {
      for (const label of key_concepts) {
        await supabase.from("knowledge_nodes").upsert(
          { user_id: userId, label, category: data.topic ?? null },
          { onConflict: "user_id,label" },
        );
      }
    }

    return { id: row.id, summary, key_concepts };
  });

export const listResources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("resources")
      .select("id,title,resource_type,source_url,size_bytes,tags,topic,summary,key_concepts,status,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const deleteResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("resources").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      id: z.string().uuid(),
      title: z.string().optional(),
      tags: z.array(z.string()).optional(),
    }).parse(input))
  .handler(async ({ data, context }) => {
    const patch: Record<string, unknown> = {};
    if (data.title !== undefined) patch.title = data.title;
    if (data.tags !== undefined) patch.tags = data.tags;
    const { error } = await context.supabase.from("resources").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getResource = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("resources")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const generateQuizFromResource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), count: z.number().min(3).max(20).default(8) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("resources")
      .select("title,content")
      .eq("id", data.id)
      .single();
    if (error || !row) throw new Error(error?.message ?? "not found");
    const out = await chatComplete({
      system:
        "Generate a JSON object {\"questions\":[{q,options[4],answerIndex,explanation}]} based on the content. Multiple choice only.",
      messages: [
        { role: "user", content: `Title: ${row.title}\n\nContent:\n${(row.content ?? "").slice(0, 8000)}\n\nGenerate ${data.count} questions.` },
      ],
      json: true,
    });
    return JSON.parse(out) as { questions: { q: string; options: string[]; answerIndex: number; explanation: string }[] };
  });
