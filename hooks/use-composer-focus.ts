import { create } from "zustand";

/**
 * Lets "New chat" and "Home" anywhere in the app put the caret in Home's
 * message box. Each request bumps the count; Home focuses when it changes
 * (when Home isn't open yet, it focuses as it mounts instead).
 */
export const useComposerFocus = create<{ requests: number }>(() => ({
  requests: 0,
}));

export const focusHomeComposer = () =>
  useComposerFocus.setState((state) => ({ requests: state.requests + 1 }));
