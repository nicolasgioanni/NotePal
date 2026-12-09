import { auth } from "@/auth";
import {
  byokAvailable,
  InvalidKeyError,
  removeUserKey,
  saveUserKey,
} from "@/lib/ai/byok";
import {
  BYOK_PROVIDER_IDS,
  BYOK_PROVIDERS,
  type ByokProvider,
} from "@/lib/ai/models";
import { rateLimit } from "@/lib/ratelimit";

// The signed-in user's own OpenAI, Anthropic and Google API keys (Settings
// > Your own keys). A route rather than a server action, because Next.js logs
// the arguments of server actions in development and a key must never be
// written to a log.

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

const providerOf = (value: unknown): ByokProvider | null =>
  BYOK_PROVIDER_IDS.find((id) => id === value) ?? null;

/**
 * Saves a key after checking with its provider that it works. Answers with
 * its last 4 characters and the model it starts on; the key itself never
 * goes back to the browser.
 */
export async function POST(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return fail("Unauthorized", 401);
  if (!byokAvailable()) {
    return fail("Saving keys isn't set up on this deployment.", 503);
  }
  // Each attempt asks the provider about the key, so don't allow many.
  const limited = await rateLimit("byokKey", req.headers);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const provider = providerOf(body?.provider);
  if (!provider) return fail("Unknown provider.", 400);
  const { name, keyPattern, placeholder } = BYOK_PROVIDERS[provider];

  const apiKey = typeof body?.key === "string" ? body.key.trim() : "";
  if (!keyPattern.test(apiKey)) {
    return fail(`That doesn't look like a ${name} key. They look like ${placeholder}`, 400);
  }
  try {
    return Response.json(await saveUserKey(userId, provider, apiKey));
  } catch (error) {
    if (error instanceof InvalidKeyError) {
      return fail(`${name} didn't accept this key. Check it and try again.`, 400);
    }
    console.error(`Checking a ${name} key failed:`, (error as Error).message);
    return fail(`Couldn't reach ${name} to check the key. Try again.`, 502);
  }
}

/** Removes the key for `?provider=`. */
export async function DELETE(req: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return fail("Unauthorized", 401);
  const provider = providerOf(new URL(req.url).searchParams.get("provider"));
  if (!provider) return fail("Unknown provider.", 400);
  await removeUserKey(userId, provider);
  return Response.json({ removed: true });
}
