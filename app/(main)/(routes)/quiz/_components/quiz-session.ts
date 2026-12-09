// A session that was just started is handed to the practice page, so it can
// show the first question without asking the server for it again.
const started = new Map<string, string>();

export const handOffSession = (quizId: string, session: string) =>
  started.set(quizId, session);
export const peekSession = (quizId: string) => started.get(quizId);
export const clearSession = (quizId: string) => started.delete(quizId);
