// src/services/codeService.ts
export interface LogEntry {
  stage: string;
  message?: string;
  language?: string;
  total_chunks?: number;
  chunk_index?: number;
  content?: string;
}

export async function explainCode(
  code: string,
  responseLanguage: string,
  onMessage: (log: LogEntry) => void
) {
  const response = await fetch("http://localhost:8000/explain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, response_language: responseLanguage }),
  });

  if (!response.body) return;

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");

  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (!line.trim()) continue;
      try { onMessage(JSON.parse(line)); }
      catch (err) { console.error("JSON parse error:", err, line); }
    }
  }

  if (buffer.trim()) {
    try { onMessage(JSON.parse(buffer)); }
    catch (err) { console.error("JSON parse final error:", err, buffer); }
  }
}
