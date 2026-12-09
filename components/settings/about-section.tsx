import { SectionTitle } from "./setting-row";

/** Settings > About: the app's name and version. */
export function AboutSection() {
  return (
    <div>
      <SectionTitle>About</SectionTitle>
      <p className="text-sm font-medium text-foreground">NotePal</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Version {process.env.NEXT_PUBLIC_APP_VERSION}. AI-assisted notes,
        flashcards and quizzes.
      </p>
    </div>
  );
}
