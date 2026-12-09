"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  editIdea,
  getIdeas,
  mergeIdea,
  seedIdeas,
  setIdeaHidden,
  setIdeaStatus,
  setIdeaVote,
  submitIdea,
} from "@/db/firebase/ideas";
import type { Idea, IdeaInput, IdeaStatus } from "@/lib/ideas";

// The ideas on /ideas, in the TanStack Query cache. There is no Firestore
// listener here (the collection is closed to the browser): the server
// renders the list, and each change updates the cache first and then calls
// its server action. If the action fails, the change is undone and a toast
// says why.

const IDEAS_KEY = ["ideas"] as const;

/** Server actions answer `{ error }` for problems the person can act on. */
const unwrap = async <T>(result: Promise<T>) => {
  const value = await result;
  if (value && typeof value === "object" && "error" in value) {
    throw new Error(String(value.error));
  }
  return value as Exclude<T, { error: string }>;
};

/**
 * The ideas, starting from what the server rendered. A page that comes out
 * of the router cache can be minutes old, so it is loaded again when it is.
 */
export const useIdeas = (initialIdeas: Idea[], loadedAt: number) =>
  useQuery({
    queryKey: IDEAS_KEY,
    queryFn: async () => (await getIdeas()).ideas,
    initialData: initialIdeas,
    initialDataUpdatedAt: loadedAt,
    staleTime: 30 * 1000,
  }).data;

const useIdeaCache = () => {
  const queryClient = useQueryClient();
  return {
    /** Stops a reload in flight from overwriting an optimistic change. */
    hold: () => queryClient.cancelQueries({ queryKey: IDEAS_KEY }),
    find: (id: string) =>
      queryClient.getQueryData<Idea[]>(IDEAS_KEY)?.find((idea) => idea.id === id),
    patch: (id: string, change: (idea: Idea) => Idea) =>
      queryClient.setQueryData<Idea[]>(IDEAS_KEY, (ideas) =>
        ideas?.map((idea) => (idea.id === id ? change(idea) : idea))
      ),
    add: (idea: Idea) =>
      queryClient.setQueryData<Idea[]>(IDEAS_KEY, (ideas) => [
        idea,
        ...(ideas ?? []),
      ]),
    reload: () => queryClient.invalidateQueries({ queryKey: IDEAS_KEY }),
  };
};

const withVote = (idea: Idea, voted: boolean): Idea =>
  idea.voted === voted
    ? idea
    : {
        ...idea,
        voted,
        voteCount: Math.max(0, idea.voteCount + (voted ? 1 : -1)),
      };

/** Adds or removes the viewer's vote, shown before the server answers. */
export const useVote = () => {
  const cache = useIdeaCache();
  return useMutation({
    mutationFn: ({ id, voted }: { id: string; voted: boolean }) =>
      unwrap(setIdeaVote(id, voted)),
    onMutate: async ({ id, voted }) => {
      await cache.hold();
      cache.patch(id, (idea) => withVote(idea, voted));
    },
    onError: (error, { id, voted }) => {
      cache.patch(id, (idea) => withVote(idea, !voted));
      toast.error(error.message || "Couldn't save your vote.");
    },
    // The server's count includes votes other people made meanwhile.
    onSuccess: (result, { id }) =>
      cache.patch(id, (idea) =>
        idea.voted === result.voted ? { ...idea, ...result } : idea
      ),
  });
};

/** Posts an idea. It is added to the list once the server has accepted it. */
export const useSubmitIdea = () => {
  const cache = useIdeaCache();
  return useMutation({
    mutationFn: (input: IdeaInput) => unwrap(submitIdea(input)),
    onSuccess: async ({ idea }) => {
      await cache.hold();
      cache.add(idea);
    },
  });
};

type AdminChange =
  | { id: string; status: IdeaStatus }
  | { id: string; hidden: boolean }
  | { id: string; input: IdeaInput };

/** An admin's change to one idea: its status, whether it's hidden, or its text. */
export const useAdminChange = () => {
  const cache = useIdeaCache();
  return useMutation({
    mutationFn: (change: AdminChange) =>
      unwrap(
        "status" in change
          ? setIdeaStatus(change.id, change.status)
          : "hidden" in change
            ? setIdeaHidden(change.id, change.hidden)
            : editIdea(change.id, change.input)
      ),
    onMutate: async (change) => {
      await cache.hold();
      const previous = cache.find(change.id);
      cache.patch(change.id, (idea) => ({
        ...idea,
        ...("status" in change && { status: change.status }),
        ...("hidden" in change && { hidden: change.hidden }),
        ...("input" in change && change.input),
      }));
      return { previous };
    },
    onError: (error, { id }, context) => {
      const previous = context?.previous;
      if (previous) {
        // Votes may have changed meanwhile; put back only what this changed.
        cache.patch(id, (idea) => ({
          ...idea,
          title: previous.title,
          description: previous.description,
          status: previous.status,
          hidden: previous.hidden,
        }));
      }
      toast.error(error.message || "Couldn't save the change.");
    },
  });
};

/** Merging and seeding change several ideas, so the list is loaded again. */
export const useMergeIdea = () => {
  const cache = useIdeaCache();
  return useMutation({
    mutationFn: ({ id, into }: { id: string; into: string }) =>
      unwrap(mergeIdea(id, into)),
    onSuccess: () => cache.reload(),
    onError: (error) => toast.error(error.message || "Couldn't merge the ideas."),
  });
};

export const useSeedIdeas = () => {
  const cache = useIdeaCache();
  return useMutation({
    mutationFn: () => unwrap(seedIdeas()),
    onSuccess: () => cache.reload(),
    onError: (error) => {
      toast.error(error.message || "Couldn't add the starter ideas.");
      void cache.reload();
    },
  });
};
