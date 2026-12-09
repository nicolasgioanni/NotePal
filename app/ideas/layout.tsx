import { QueryProvider } from "@/components/providers/query-provider";

/**
 * Frame around the public feature requests page: no sidebar. The list is
 * kept in a TanStack Query cache so votes can be optimistic, as in the app.
 */
export default function IdeasLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <QueryProvider>
      <div className="flex min-h-screen flex-col bg-background">{children}</div>
    </QueryProvider>
  );
}
