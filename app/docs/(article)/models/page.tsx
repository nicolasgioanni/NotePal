import type { Metadata } from "next";
import Link from "next/link";
import {
  AUTO_MODEL,
  BYOK_PROVIDER_IDS,
  BYOK_PROVIDERS,
  CURATED_MODELS,
  MODEL_PROVIDERS,
} from "@/lib/ai/models";
import { DocPage, H2, H3 } from "@/app/docs/_components/doc-page";
import { docsUrls } from "@/app/docs/_components/urls";

export const metadata: Metadata = { title: "Models and your own keys" };

export default async function Models() {
  const { app } = docsUrls();
  const settings = `${app}/dashboard?settings=ai`;

  return (
    <DocPage
      href="/docs/models"
      title="Models and your own keys"
      lead="Choose which model NotePal AI uses, or add your own OpenAI, Anthropic or Google key and use that provider's models without them counting as AI usage."
    >
      <H2>Choosing a model</H2>
      <p>
        The model menu in the NotePal AI message box, the same menu on the
        pages that create flashcards and quizzes, and{" "}
        <a href={settings}>Settings &gt; NotePal AI</a>, choose which model
        answers. The choice is saved with the account and applies everywhere:
        the chat, Ask AI in the editor, flashcards, quizzes and{" "}
        <code>POST /ask</code>.
      </p>

      <H2>Included models</H2>
      <p>
        These models are included with NotePal and count toward your daily{" "}
        <Link href="/docs/usage">AI usage</Link>. The model menu lists them by
        provider. With <strong>Auto</strong>, which an account starts on,
        NotePal picks a fast, low-cost model for you. Auto always counts as
        ×{AUTO_MODEL.multiplier}, whichever model it picks:
      </p>
      <table>
        <thead>
          <tr>
            <th>Model</th>
            <th>Provider</th>
            <th>Usage multiplier</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Auto (default)</td>
            <td>Picked by NotePal</td>
            <td>×{AUTO_MODEL.multiplier}</td>
          </tr>
          {CURATED_MODELS.map((model) => (
            <tr key={model.id}>
              <td>{model.name}</td>
              <td>{MODEL_PROVIDERS[model.id.split("/")[0]]}</td>
              <td>×{model.multiplier}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        What a request uses of the daily limit follows the tokens it uses
        (see <Link href="/docs/usage">AI usage</Link>), multiplied by the
        model&apos;s multiplier. The multiplier follows what the model costs
        per token, so a more expensive model uses the limit up faster: a
        request that uses 1% of the limit on a ×1 model uses 1.5% on a ×1.5
        model and 0.15% on a ×0.15 model. The included models are the
        low-cost ones. To use a top-tier model such as Claude Opus or GPT-6.2
        Sol, add your own key (below).
      </p>

      <H2>Using your own API key</H2>
      <p>
        You can add a key from any of these providers in{" "}
        <a href={`${app}/dashboard?settings=byok`}>
          Settings &gt; Your own keys
        </a>
        , one key per provider:
      </p>
      <table>
        <thead>
          <tr>
            <th>Provider</th>
            <th>Where to get a key</th>
          </tr>
        </thead>
        <tbody>
          {BYOK_PROVIDER_IDS.map((id) => (
            <tr key={id}>
              <td>{BYOK_PROVIDERS[id].name}</td>
              <td>
                <a
                  href={BYOK_PROVIDERS[id].keysUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {BYOK_PROVIDERS[id].keysUrl.replace("https://", "")}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>When you save a key:</p>
      <ul>
        <li>
          That provider&apos;s chat models are added to the model menu, in
          their own group, and one of them becomes your current model.
        </li>
        <li>
          Requests for those models go straight to the provider with your key
          and are billed to your account there. They don&apos;t count as
          NotePal AI usage.
        </li>
        <li>
          The included models stay in the menu. Choosing one of them counts
          as AI usage again, so you can switch back and forth.
        </li>
        <li>
          Lecture transcription always uses NotePal&apos;s own speech-to-text
          and counts as AI usage.
        </li>
      </ul>
      <p>
        <strong>Remove key</strong> deletes a key. If one of its
        provider&apos;s models was in use, NotePal AI goes back to Auto.
      </p>

      <H3>How a key is handled</H3>
      <ul>
        <li>
          Before it is saved, the key is checked with its provider. A key the
          provider rejects is not stored.
        </li>
        <li>
          It is stored encrypted (AES-256-GCM, with a secret that is only on
          the server) in a part of the database the browser can&apos;t read.
        </li>
        <li>
          It is never sent back. Settings shows its last 4 characters so you
          can tell which key is saved.
        </li>
        <li>
          It is used only to make your own AI requests, and is deleted with
          the account.
        </li>
      </ul>
      <p>
        If the provider refuses a request, for example because the key was
        revoked or its account is out of credit, the AI feature says so. Pick
        an included model, or save a new key.
      </p>
    </DocPage>
  );
}
