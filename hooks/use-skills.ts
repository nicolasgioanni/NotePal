"use client";

import { collection, onSnapshot } from "firebase/firestore";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { db } from "@/db/firebase/config";
import { deleteSkill } from "@/db/firebase/skills";
import { useLiveQuery } from "@/lib/live-query";
import { queryKeys } from "@/lib/query-keys";
import type { Skill } from "@/lib/skills";
import { useCurrentUser } from "./use-current-user";
import { useFirebaseReady } from "./use-firebase-ready";

/**
 * The user's own skills, by name, live from users/{uid}/skills through the
 * query cache. Undefined until they've loaded.
 */
export const useSkills = () => {
  const userId = useCurrentUser()?.id;
  const ready = useFirebaseReady(userId);

  return useLiveQuery<Skill[]>(
    queryKeys.skills(userId),
    (set) =>
      onSnapshot(
        collection(db, "users", userId!, "skills"),
        (snapshot) =>
          set(
            snapshot.docs
              .map((doc) => ({ id: doc.id, ...doc.data() }) as Skill)
              .sort((a, b) => a.name.localeCompare(b.name))
          ),
        (error) => {
          console.error("Error listening to skills:", error);
          set([]);
        }
      ),
    ready
  );
};

/** Deletes a skill: gone from the list at once, back if the server fails. */
export const useDeleteSkill = () => {
  const queryClient = useQueryClient();
  const key = queryKeys.skills(useCurrentUser()?.id);

  return async (id: string) => {
    const before = queryClient.getQueryData<Skill[]>(key);
    queryClient.setQueryData<Skill[]>(key, (list) =>
      list?.filter((skill) => skill.id !== id)
    );
    try {
      await deleteSkill(id);
    } catch (error) {
      console.error("Couldn't delete the skill.", error);
      queryClient.setQueryData(key, before);
      toast.error("Couldn't delete the skill.");
    }
  };
};
