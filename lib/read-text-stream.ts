/**
 * POSTs JSON to a streaming text endpoint and calls `onText` with the
 * accumulated text as each chunk arrives. Resolves with the full text.
 */
export async function readTextStream(
  url: string,
  body: unknown,
  onText: (text: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    let message = await res.text().catch(() => "");
    try {
      // API routes return { error } JSON; others return plain text.
      message = JSON.parse(message).error ?? message;
    } catch {}
    throw new Error(message || `Request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    onText(text);
  }
  text += decoder.decode();
  onText(text);
  return text;
}
