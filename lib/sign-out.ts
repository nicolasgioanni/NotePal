import { signOut as firebaseSignOut } from "firebase/auth";
import { clearIndexedDbPersistence, terminate } from "firebase/firestore";
import { signOut } from "next-auth/react";
import { auth, db } from "@/db/firebase/config";
import { SIGNED_IN_COOKIE } from "@/lib/signed-in-cookie";

/** Set once a tab has opened its start page; cleared on sign-out. */
export const STARTED_KEY = "notepal:started";

let signingOut = false;

/**
 * True once sign-out has started. FirebaseAuthSync checks it so that it
 * doesn't sign straight back in to Firebase while the Auth.js session still
 * exists (which would also re-create a just-deleted account's Auth record).
 */
export const isSigningOut = () => signingOut;

/**
 * Signs out of Auth.js and Firebase, and wipes the offline copy of the
 * user's notes from this browser. signOut() reloads the page afterwards, so
 * terminating Firestore here is safe.
 */
export async function signOutEverywhere() {
  signingOut = true;
  try {
    // The next sign-in in this tab is a fresh start (see StartPage).
    sessionStorage.removeItem(STARTED_KEY);
    if (auth) await firebaseSignOut(auth);
    await terminate(db);
    // Fails if another tab still has the database open. The cache then
    // stays until a later sign-out succeeds.
    await clearIndexedDbPersistence(db);
  } catch (error) {
    console.error("Could not clear local Firebase state:", error);
  }
  await signOut({ callbackUrl: "/" });
  // signOut() has started the move to the landing page, but this page runs
  // until that page answers. Forget the signed-in cookie here instead of
  // leaving it to proxy.ts: the landing page is usually in the browser's
  // cache, and the host answers that with a 304 that carries no cookies, so
  // the page would still offer "Open NotePal".
  document.cookie = `${SIGNED_IN_COOKIE}=; path=/; max-age=0`;
}
