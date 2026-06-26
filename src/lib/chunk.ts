export function chunkText(text: string, target = 900, overlap = 150): string[] {
  const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.length <= target) return clean ? [clean] : [];
  const parts: string[] = [];
  let i = 0;
  while (i < clean.length) {
    let end = Math.min(clean.length, i + target);
    if (end < clean.length) {
      // try to break on paragraph or sentence boundary
      const slice = clean.slice(i, end);
      const lastPara = slice.lastIndexOf("\n\n");
      const lastDot = slice.lastIndexOf(". ");
      const cut = lastPara > target * 0.5 ? lastPara : lastDot > target * 0.5 ? lastDot + 1 : -1;
      if (cut > 0) end = i + cut;
    }
    parts.push(clean.slice(i, end).trim());
    if (end >= clean.length) break;
    i = Math.max(i + 1, end - overlap);
  }
  return parts.filter(Boolean);
}
