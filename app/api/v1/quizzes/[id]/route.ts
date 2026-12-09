import { apiRoute, notFound, validQuestions } from "@/lib/api/http";
import { quizUpdate } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import { getQuiz, trashItemFor, updateQuizFor } from "@/lib/workspace";

export const GET = apiRoute({}, async ({ userId, params }) => {
  const quiz = await getQuiz(userId, params.id);
  if (!quiz) throw notFound("quiz");
  return serialize.quiz(quiz);
});

export const PATCH = apiRoute(
  { body: quizUpdate },
  async ({ userId, params, body }) => {
    const updated = await updateQuizFor(userId, params.id, {
      title: body.title,
      questions: body.questions && validQuestions(body.questions),
      parentFolderId: body.folder_id,
      favorite: body.favorite,
      icon: body.icon,
    });
    if (!updated) throw notFound("quiz");
    return serialize.quiz((await getQuiz(userId, params.id))!);
  }
);

/** Moves the quiz to the trash. It can be restored in the app for 30 days. */
export const DELETE = apiRoute({}, async ({ userId, params }) => {
  if (!(await getQuiz(userId, params.id))) throw notFound("quiz");
  await trashItemFor(userId, "quizzes", params.id);
  return { id: params.id, deleted: true };
});
