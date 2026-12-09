/**
 * Turns a stream of text from a model (`ai.stream(...)`) into a plain-text
 * streaming Response. The client reads it with `readTextStream` from
 * lib/read-text-stream.
 *
 * Waits for the first piece before answering, so a request the provider
 * rejects (a bad key, an unknown model) throws here, where the route can
 * still answer with an error and take the usage back.
 */
export async function textStreamResponse(stream: AsyncIterable<string>) {
  const iterator = stream[Symbol.asyncIterator]();
  const first = await iterator.next();

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (let next = first; !next.done; next = await iterator.next()) {
          if (next.value) controller.enqueue(encoder.encode(next.value));
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    cancel: () => void iterator.return?.(),
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
