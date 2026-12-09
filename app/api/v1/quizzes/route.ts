import { apiRoute, paginate, validQuestions } from "@/lib/api/http";
import { listQuery, quizCreate } from "@/lib/api/schemas";
import * as serialize from "@/lib/api/serialize";
import {
  createQuizFor,
  folderOrNull,
  getQuiz,
  listQuizzes,
} from "@/lib/workspace";

export const GET = apiRoute({ query: listQuery }, async ({ userId, query }) => {
  const quizzes = await listQuizzes(userId);
  return paginate(quizzes.map(serialize.quizSummary), query);
});

export const POST = apiRoute(
  { body: quizCreate, status: 201 },
  async ({ userId, body }) => {
    const questions = validQuestions(body.questions);
    const id = await createQuizFor(userId, {
      title: body.title,
      questions,
      parentFolderId: await folderOrNull(userId, body.folder_id),
    });
    return serialize.quiz((await getQuiz(userId, id))!);
  }
);
