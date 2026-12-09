import "@auth/core/types";

declare module "@auth/core/types" {
  interface User {
    /** Set for one-click demo accounts (see lib/demo.ts). */
    isDemo?: boolean;
    /** When the demo account is deleted, in ms since the epoch. */
    demoExpiresAt?: number;
  }
}
