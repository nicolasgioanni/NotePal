import { auth } from "@/auth";

export const currentUser = async () => {
  const session = await auth();
  return session?.user;
};

/** The signed-in user's id. Throws if nobody is signed in. */
export const requireUserId = async () => {
  const user = await currentUser();
  if (!user?.id) {
    throw new Error("Authentication required.");
  }
  return user.id;
};
