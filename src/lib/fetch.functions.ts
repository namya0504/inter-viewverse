import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const fetchUrlText = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ url: z.string().url() }).parse(i))
  .handler(async ({ data }) => {
    const res = await fetch(data.url, { headers: { "User-Agent": "Mozilla/5.0 InterviewVerse" } });
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    const html = await res.text();
    // strip html
    const noScript = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
    const titleMatch = noScript.match(/<title>([^<]+)<\/title>/i);
    const text = noScript.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return { title: titleMatch?.[1]?.trim() ?? data.url, content: text.slice(0, 200_000) };
  });

export const fetchYouTubeMeta = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ url: z.string().url() }).parse(i))
  .handler(async ({ data }) => {
    const oembed = `https://www.youtube.com/oembed?url=${encodeURIComponent(data.url)}&format=json`;
    const res = await fetch(oembed);
    if (!res.ok) throw new Error("Not a valid YouTube URL");
    const j = (await res.json()) as { title: string; author_name: string; thumbnail_url: string };
    return { title: j.title, author: j.author_name, thumbnail: j.thumbnail_url };
  });
