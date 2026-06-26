import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { chatComplete } from "./ai-gateway.server";

export const listGraph = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: nodes }, { data: edges }] = await Promise.all([
      context.supabase
        .from("knowledge_nodes")
        .select("id,label,category,mastery,visits")
        .eq("user_id", context.userId),
      context.supabase
        .from("knowledge_edges")
        .select("source_id,target_id,weight")
        .eq("user_id", context.userId),
    ]);
    return { nodes: nodes ?? [], edges: edges ?? [] };
  });

export const expandConcept = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ label: z.string().min(1).max(120) }).parse(input))
  .handler(async ({ data, context }) => {
    const out = await chatComplete({
      system:
        "Reply strict JSON {\"definition\":string,\"related\":string[5-8],\"questions\":string[5],\"resources\":{title:string,url:string}[3]}",
      messages: [{ role: "user", content: `Concept: ${data.label}` }],
      json: true,
    });
    const parsed = JSON.parse(out) as {
      definition: string;
      related: string[];
      questions: string[];
      resources: { title: string; url: string }[];
    };
    // upsert center node and related
    const { data: center } = await context.supabase
      .from("knowledge_nodes")
      .upsert({ user_id: context.userId, label: data.label }, { onConflict: "user_id,label" })
      .select()
      .single();
    if (center) {
      for (const rel of parsed.related ?? []) {
        const { data: tgt } = await context.supabase
          .from("knowledge_nodes")
          .upsert({ user_id: context.userId, label: rel }, { onConflict: "user_id,label" })
          .select()
          .single();
        if (tgt) {
          await context.supabase
            .from("knowledge_edges")
            .upsert(
              { user_id: context.userId, source_id: center.id, target_id: tgt.id, weight: 1 },
              { onConflict: "user_id,source_id,target_id" },
            );
        }
      }
    }
    return parsed;
  });

export const generateRoadmap = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ goal: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data }) => {
    const out = await chatComplete({
      system:
        "Reply strict JSON {\"goal\":string,\"steps\":[{title:string,description:string,topics:string[],duration:string}]} for a learning roadmap with 6-10 steps.",
      messages: [{ role: "user", content: `Goal: ${data.goal}` }],
      json: true,
    });
    return JSON.parse(out) as {
      goal: string;
      steps: { title: string; description: string; topics: string[]; duration: string }[];
    };
  });
