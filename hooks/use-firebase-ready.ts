import { create } from "zustand";

type FirebaseReadyState = {
  /** The user id Firebase Auth is signed in as, once it matches the session. */
  readyFor: string | null;
  setReadyFor: (userId: string | null) => void;
};

export const useFirebaseReadyStore = create<FirebaseReadyState>((set) => ({
  readyFor: null,
  setReadyFor: (readyFor) => set({ readyFor }),
}));

/** True once Firestore reads for `userId` will pass the security rules. */
export const useFirebaseReady = (userId?: string) =>
  useFirebaseReadyStore((state) => !!userId && state.readyFor === userId);
