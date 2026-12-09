import { createZip } from "@/lib/zip";
import { Document, FlashcardDeck, Folder, Quiz } from "@/models/types";

// Builds the "export everything" download: one markdown file per note (in
// its folders), per flashcard deck and per quiz.

/** A file name that's safe on every OS. */
const safeName = (title: string) =>
  title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 80) || "Untitled";

const deckMarkdown = (deck: FlashcardDeck) =>
  `# ${deck.title}\n\n` +
  (deck.flashcards ?? [])
    .map((card) => `## ${card.front}\n\n${card.back}\n`)
    .join("\n");

const quizMarkdown = (quiz: Quiz) =>
  `# ${quiz.title}\n\n` +
  (quiz.questions ?? [])
    .map(
      (q, index) =>
        `## ${index + 1}. ${q.question}\n\n` +
        [`- **${q.answer}** (correct)`, ...q.false_answers.map((a) => `- ${a}`)]
          .join("\n") +
        "\n"
    )
    .join("\n");

export function buildExport(data: {
  documents: Document[];
  folders: Folder[];
  flashcardDecks: FlashcardDeck[];
  quizzes: Quiz[];
}) {
  const folders = new Map(data.folders.map((folder) => [folder.id, folder]));

  /** "Biology 101/Week 2/" for an item inside nested folders. */
  const folderPath = (folderId?: string | null) => {
    const parts: string[] = [];
    const seen = new Set<string>();
    let folder = folderId ? folders.get(folderId) : undefined;
    while (folder?.id && !seen.has(folder.id)) {
      seen.add(folder.id);
      parts.unshift(safeName(folder.title));
      folder = folder.parentFolderId
        ? folders.get(folder.parentFolderId)
        : undefined;
    }
    return parts.map((part) => `${part}/`).join("");
  };

  const used = new Set<string>();
  /** Two notes can share a title, so number the duplicates. */
  const unique = (directory: string, title: string) => {
    const name = safeName(title);
    let path = `${directory}${name}.md`;
    for (let n = 2; used.has(path.toLowerCase()); n++) {
      path = `${directory}${name} (${n}).md`;
    }
    used.add(path.toLowerCase());
    return path;
  };

  const files = [
    ...data.documents.map((note) => ({
      path: unique(`Notes/${folderPath(note.parentFolderId)}`, note.title),
      content: `# ${note.title}\n\n${note.markdown ?? ""}\n`,
    })),
    ...data.flashcardDecks.map((deck) => ({
      path: unique(`Flashcards/${folderPath(deck.parentFolderId)}`, deck.title),
      content: deckMarkdown(deck),
    })),
    ...data.quizzes.map((quiz) => ({
      path: unique(`Quizzes/${folderPath(quiz.parentFolderId)}`, quiz.title),
      content: quizMarkdown(quiz),
    })),
  ];

  return createZip(files);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Give the browser a moment to start the download before freeing it.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
