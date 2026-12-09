// Helpers shared by the three export formats.

/** A safe file name made from the note's title, e.g. "Cell Structure.pdf". */
export const exportFileName = (title: string, extension?: string) => {
  const name =
    title
      // Characters that Windows, macOS or Linux don't allow in file names.
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/^[. ]+|[. ]+$/g, "")
      .slice(0, 100)
      .trim() || "Untitled";
  return extension ? `${name}.${extension}` : name;
};

/**
 * The note as a standalone Markdown file. The title goes in as the top
 * heading, which is also where the importer looks for it.
 */
export const noteToMarkdown = (title: string, markdown: string) =>
  `# ${title.trim() || "Untitled"}\n\n${markdown.trim()}\n`;

/** Saves a blob through a temporary link, like a normal download. */
export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before freeing it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
