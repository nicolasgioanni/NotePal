"use client";

import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAiStatus, listProviderModels } from "@/db/firebase/ai";
import type { AiStatus, ByokProvider } from "@/lib/ai/models";
import { useCurrentUser } from "./use-current-user";

const statusKey = (userId?: string) => ["aiStatus", userId] as const;

/**
 * Whether the model can be chosen and which providers the user has saved
 * their own key for. Undefined until the server has answered.
 */
export const useAiStatus = () => {
  const userId = useCurrentUser()?.id;
  return useQuery({
    queryKey: statusKey(userId),
    queryFn: () => getAiStatus(),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  }).data;
};

/** Updates the cached status after a key is saved or removed. */
export const useSetAiStatus = () => {
  const queryClient = useQueryClient();
  const userId = useCurrentUser()?.id;
  return (edit: (status: AiStatus) => AiStatus) =>
    queryClient.setQueryData<AiStatus>(statusKey(userId), (status) =>
      status ? edit(status) : status
    );
};

/** The models of each of these providers, loaded with the user's key when `enabled`. */
export const useProviderModels = (providers: ByokProvider[], enabled: boolean) => {
  const userId = useCurrentUser()?.id;
  return useQueries({
    queries: providers.map((provider) => ({
      queryKey: ["providerModels", userId, provider],
      queryFn: () => listProviderModels(provider),
      enabled: enabled && !!userId,
      staleTime: 60 * 60 * 1000,
    })),
  });
};
