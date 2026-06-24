import { TOPIC_BANKS, detectTopic, type AnyQ, type TopicBank } from "@/data/videoTopics";

export interface VideoMeta {
  videoId: string;
  url: string;
  title: string;
  author: string;
  thumbnail: string;
  duration?: string;
}

export interface QuizResult {
  videoId: string;
  url: string;
  title: string;
  thumbnail: string;
  topicId: string;
  topicLabel: string;
  score: number;
  total: number;
  correct: number;
  wrong: number;
  accuracy: number;
  xp: number;
  timeSec: number;
  weakAreas: string[];
  date: string;
}

const HISTORY_KEY = "interviewverse:videoquiz:history";

export function extractYouTubeId(input: string): string | null {
  if (!input) return null;
  const s = input.trim();
  // raw id
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{11})/);
      if (m) return m[2];
    }
  } catch {
    // not a URL
  }
  return null;
}

export async function fetchVideoMeta(url: string): Promise<VideoMeta> {
  const videoId = extractYouTubeId(url);
  if (!videoId) throw new Error("Please enter a valid YouTube video URL.");
  const canonical = `https://www.youtube.com/watch?v=${videoId}`;
  const oembed = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`;
  try {
    const res = await fetch(oembed);
    if (!res.ok) throw new Error("oembed failed");
    const json = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    return {
      videoId,
      url: canonical,
      title: json.title ?? "Untitled Video",
      author: json.author_name ?? "Unknown",
      thumbnail: json.thumbnail_url ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    // Fallback metadata if oembed is unreachable
    return {
      videoId,
      url: canonical,
      title: "YouTube Video",
      author: "Unknown",
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  }
}

// Fisher-Yates
function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function take<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, Math.min(n, arr.length));
}

export function generateQuiz(topic: TopicBank): AnyQ[] {
  const mcq = take(topic.mcqs, 5).map((q) => ({ type: "mcq" as const, ...q }));
  const tf = take(topic.tfs, 5).map((q) => ({ type: "tf" as const, ...q }));
  const fib = take(topic.fibs, 3).map((q) => ({ type: "fib" as const, ...q }));
  const sa = take(topic.sas, 2).map((q) => ({ type: "sa" as const, ...q }));
  return [...mcq, ...tf, ...fib, ...sa];
}

export function practiceMore(topic: TopicBank): AnyQ[] {
  // 3 easy (TF), 2 medium (MCQ), 1 hard (SA)
  const easy = take(topic.tfs, 3).map((q) => ({ type: "tf" as const, ...q }));
  const med = take(topic.mcqs, 2).map((q) => ({ type: "mcq" as const, ...q }));
  const hard = take(topic.sas, 1).map((q) => ({ type: "sa" as const, ...q }));
  return [...easy, ...med, ...hard];
}

export function getRelatedTopic(currentId: string): TopicBank {
  const others = TOPIC_BANKS.filter((t) => t.id !== currentId);
  return others[Math.floor(Math.random() * others.length)];
}

// ---------------- history ----------------
export function saveHistory(entry: QuizResult) {
  if (typeof window === "undefined") return;
  const list = readHistory();
  list.unshift(entry);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
}

export function readHistory(): QuizResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as QuizResult[]) : [];
  } catch {
    return [];
  }
}

export function clearHistory() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(HISTORY_KEY);
}

export { detectTopic };
