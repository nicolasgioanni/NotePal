import { useSession } from "next-auth/react";

export const useCurrentUser = () => {
  const session = useSession();

  return session.data?.user;
};

export const NOT_AUTHENTICATED = new Error("User not authenticated");
