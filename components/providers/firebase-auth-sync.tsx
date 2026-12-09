"use client";

import { useEffect } from "react";
import { onAuthStateChanged, signInWithCustomToken } from "firebase/auth";
import { auth } from "@/db/firebase/config";
import { getFirebaseToken } from "@/db/firebase/token";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useFirebaseReadyStore } from "@/hooks/use-firebase-ready";
import { isSigningOut } from "@/lib/sign-out";

/**
 * Keeps Firebase Auth signed in as the same user as the Auth.js session, so
 * Firestore listeners pass the security rules. The Firebase sign-in is
 * persisted in IndexedDB, so after the first visit this is ready almost
 * immediately and no token request is needed.
 */
export function FirebaseAuthSync() {
  const userId = useCurrentUser()?.id;
  const setReadyFor = useFirebaseReadyStore((state) => state.setReadyFor);

  useEffect(() => {
    if (!auth || !userId) return;
    const firebaseAuth = auth;
    let active = true;
    let signingIn = false;

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (!active) return;
      if (firebaseUser?.uid === userId) {
        setReadyFor(userId);
        return;
      }

      // Signed out, or still signed in as a previous user.
      setReadyFor(null);
      if (signingIn || isSigningOut()) return;
      signingIn = true;
      try {
        const token = await getFirebaseToken();
        // Fires onAuthStateChanged again, which marks us ready.
        if (active) await signInWithCustomToken(firebaseAuth, token);
      } catch (error) {
        // Most likely Firebase Authentication isn't enabled for the project.
        // Let reads go ahead anyway: they work until the locked-down rules
        // are deployed, which beats loading forever.
        console.error("Firebase sign-in failed:", error);
        if (active) setReadyFor(userId);
      } finally {
        signingIn = false;
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, setReadyFor]);

  return null;
}
