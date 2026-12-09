import { auth } from "@/auth";
import { rateLimit } from "@/lib/ratelimit";
import { languageInstruction } from "@/lib/user-settings";
import { startAi, type AiAccess } from "@/lib/ai/access";
import type { AiMessage } from "@/lib/ai/calls";
import { getDocumentById } from "@/db/firebase/document";
import { Document } from "@/models/types";
import { createFlashcardDeck } from "@/db/firebase/flashcards";
import { Flashcard } from "@/models/types";
import { loadNotesSource, spreadInstruction } from "@/lib/study-source";

// Plain handler + auth() inside. The auth(handler) wrapper does not work
// with the lazy Auth.js config (it returns a Promise, not a handler).
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = await rateLimit("study", req.headers);
  if (limited) return limited;

  const ai = await startAi(session.user.id);
  if (ai instanceof Response) return ai;

  try {
    const body = await req.json();
    // The user's "Answer language" setting, if they chose one.
    const language = await languageInstruction(session.user.id);
    let flashcardDeck;
    // Set when the deck is made from several notes or a folder.
    let shortened = false;
    let folder: { id: string; title: string } | null = null;

    if (body.type === "notes") {
      const source = await loadNotesSource(
        session.user.id,
        body.noteIds,
        body.folderId
      );
      if ("error" in source) {
        await ai.refund();
        return Response.json({ error: source.error }, { status: 400 });
      }
      ({ shortened, folder } = source);
      flashcardDeck = await generateFlashcards(
        ai,
        source.material,
        body.cardQuantity,
        // Spreads the cards across the notes.
        " " + spreadInstruction(source.noteCount, "flashcards") + language
      );
    } else if (body.type === "note") {
      // handle generation from note content
      flashcardDeck = await generateFlashcardsFromNote(
        ai,
        body.noteId,
        body.cardQuantity, language
      );
    } else if (body.type === "custom") {
      // handle generation from custom topic
      flashcardDeck = await generateFlashcardsFromTopic(
        ai,
        body.topic,
        body.cardQuantity, language
      );
    } else {
      await ai.refund();
      return Response.json({ error: "Invalid request type" }, { status: 400 });
    }

    if (!Array.isArray(flashcardDeck?.flashcards)) {
      await ai.refund();
      return Response.json(
        { error: "Failed to generate flashcards" },
        { status: 500 }
      );
    }

    const flashcards = flashcardDeck.flashcards.map(
      (flashcard: { back: string; front: string }) => {
        // turn each flashcard into a Flashcard model
        return {
          id: crypto.randomUUID(),
          front: flashcard.front,
          back: flashcard.back,
        };
      }
    ) as Flashcard[];

    const deckId = await createFlashcardDeck({
      // A deck made from a folder is named after it and saved inside it.
      title: folder ? `${folder.title} flashcards` : flashcardDeck.title,
      parentFolderId: folder?.id,
      flashcards: flashcards,
    });

    return Response.json({ success: true, deckId, shortened }, { status: 200 });
  } catch (error) {
    console.error("Generation error:", error);
    await ai.refund();
    return Response.json(
      { error: "Failed to generate flashcards" },
      { status: 500 }
    );
  }
}

async function generateFlashcardsFromNote(
  ai: AiAccess,
  noteId: string,
  cardQuantity: number, language: string
) {
  console.log("Generating flashcards from note", noteId, cardQuantity);

  const noteString = await getDocumentById(noteId);
  const note = JSON.parse(noteString) as Document;
  return generateFlashcards(ai, note.markdown, cardQuantity, language);
}

/** `markdownContent` is one note, or several joined under their titles. */
async function generateFlashcards(
  ai: AiAccess,
  markdownContent: string,
  cardQuantity: number,
  language: string
) {
  const messages = [
    {
      role: "system",
      content:
        "You are an AI flashcard generator. Based on the provided markdown content, generate valid JSON output that represents flashcards for the markdown content" +
        "The response should have a title relevant to the content of the flashcards" +
        "Each flashcard should consist of a front and an back. " +
        "The front and back should be concise, with the front ideally not exceeding 75 characters, and the back ideally not exceeding 50 characters. " +
        "Use concise and clear language suitable for educational purposes. " +
        "You MUST generate the exact quantity of flashcards requested. " +
        "If the quantity of flashcards requested is 0, automatically determine the appropriate number of flashcards to create, up to a maximum of 20." +
        "Provide output in valid JSON format. The data schema should be like this: " +
        JSON.stringify(example_json) +
        language,
    },
    {
      role: "user",
      content: `The markdown content is is\n: ${markdownContent}\n\n. The quantity of flashcards is: ${cardQuantity}.`,
    },
  ] as AiMessage[];

  return (await ai.json(messages, {
    name: "flashcards",
    schema: flashcardSchema,
  })) as { title: string; flashcards: { front: string; back: string }[] } | null;
}

async function generateFlashcardsFromTopic(
  ai: AiAccess,
  topic: string,
  cardQuantity: number, language: string
) {
  const messages = [
    {
      role: "system",
      content:
        "You are an AI flashcard generator. Based on the provided topic, generate valid JSON output that represents flashcards" +
        "The response should have a title relevant to the content of the flashcards" +
        "Each flashcard should consist of a front and an back. " +
        "The front and back should be concise, with the front ideally not exceeding 75 characters, and the back ideally not exceeding 50 characters. " +
        "Use concise and clear language suitable for educational purposes. " +
        "You MUST generate the exact quantity of flashcards requested. " +
        "If the quantity of flashcards requested is 0, automatically determine the appropriate number of flashcards to create, up to a maximum of 20." +
        "Provide output in valid JSON format. The data schema should be like this: " +
        JSON.stringify(example_json) +
        language,
    },
    {
      role: "user",
      content: `The topic is: "${topic}\n\n". The quantity of flashcards is: ${cardQuantity}.`,
    },
  ] as AiMessage[];

  return (await ai.json(messages, {
    name: "flashcards",
    schema: flashcardSchema,
  })) as { title: string; flashcards: { front: string; back: string }[] } | null;
}

const flashcardSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "flashcards"],
  properties: {
    title: { type: "string" },
    flashcards: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["front", "back"],
        properties: { front: { type: "string" }, back: { type: "string" } },
      },
    },
  },
};

const example_json = {
  title: "Country Capitals",
  flashcards: [
    {
      front: "What is the capital of France?",
      back: "Paris",
    },
    {
      front: "What is the capital of Spain?",
      back: "Madrid",
    },
  ],
};
