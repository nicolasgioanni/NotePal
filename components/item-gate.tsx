"use client";

import { ErrorPage } from "@/components/error-page";
import { useItemPresence } from "@/hooks/use-open-item";

interface ItemGateProps {
  id: string;
  found: boolean;
  isLoading: boolean;
  children: React.ReactNode;
}

/**
 * Wraps a note, deck or quiz page. If the item is deleted while it's open,
 * the user is sent back to the dashboard; if it was never there, they get
 * the not-found page.
 */
export const ItemGate = ({ id, found, isLoading, children }: ItemGateProps) => {
  const presence = useItemPresence(id, found, isLoading);

  if (presence === "deleted") return null;
  if (presence === "missing") return <ErrorPage />;
  return children;
};
