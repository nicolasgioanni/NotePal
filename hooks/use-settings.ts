"use client";

import { doc, onSnapshot } from "firebase/firestore";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { db } from "@/db/firebase/config";
import { updateSettings } from "@/db/firebase/user";
import { useLiveQuery } from "@/lib/live-query";
import { queryKeys } from "@/lib/query-keys";
import {
  DEFAULT_SETTINGS,
  resolveSettings,
  type UserSettings,
} from "@/lib/settings";
import { useCurrentUser } from "./use-current-user";
import { useFirebaseReady } from "./use-firebase-ready";

/**
 * The user's preferences, live from users/{uid} through the query cache.
 * Until they load (`isLoaded` is false) these are the defaults.
 */
export const useSettings = () => {
  const userId = useCurrentUser()?.id;
  const ready = useFirebaseReady(userId);

  const settings = useLiveQuery<UserSettings>(
    queryKeys.settings(userId),
    (set) =>
      onSnapshot(
        doc(db, "users", userId!),
        (snapshot) => set(resolveSettings(snapshot.data()?.settings)),
        (error) => {
          console.error("Error listening to settings:", error);
          set(DEFAULT_SETTINGS);
        }
      ),
    ready
  );

  return { settings: settings ?? DEFAULT_SETTINGS, isLoaded: !!settings };
};

/** Changes preferences: applied at once, then saved by the server action. */
export const useUpdateSettings = () => {
  const queryClient = useQueryClient();
  const key = queryKeys.settings(useCurrentUser()?.id);

  const mutation = useMutation({
    mutationFn: updateSettings,
    onMutate: (changes) => {
      const before = queryClient.getQueryData<UserSettings>(key);
      queryClient.setQueryData<UserSettings>(key, {
        ...(before ?? DEFAULT_SETTINGS),
        ...changes,
      });
      return before;
    },
    onError: (error, _changes, before) => {
      console.error("Couldn't save settings.", error);
      queryClient.setQueryData(key, before);
      toast.error("Couldn't save your settings.");
    },
  });

  return mutation.mutate;
};
