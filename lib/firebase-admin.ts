import "server-only";

import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

// All server reads and writes go through the Admin SDK. It authenticates as
// the service account, so it is not limited by firestore.rules, which only
// let the browser read the signed-in user's own data.
//
// Initialised lazily so `next build` does not need the credentials (cert()
// throws when they are missing).
function adminApp() {
  if (getApps().length) return getApp();
  return initializeApp({
    credential: cert({
      projectId: process.env.AUTH_FIREBASE_PROJECT_ID,
      clientEmail: process.env.AUTH_FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.AUTH_FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

export const adminDb = () => getFirestore(adminApp());
export const adminAuth = () => getAuth(adminApp());

/** The signed-in user's document, under which all their data lives. */
export const userRef = (userId: string) =>
  adminDb().collection("users").doc(userId);

// Client-generated ids let the UI show a new note before the server has
// saved it. Only accept ids shaped like Firestore's own auto ids.
const CLIENT_ID = /^[A-Za-z0-9]{20}$/;

export const newDocId = (clientId?: string) => {
  if (clientId === undefined) return adminDb().collection("_").doc().id;
  if (!CLIENT_ID.test(clientId)) throw new Error("Invalid id");
  return clientId;
};
