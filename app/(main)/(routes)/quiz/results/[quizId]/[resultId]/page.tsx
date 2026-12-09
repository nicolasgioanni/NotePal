import { WandSparkles } from "lucide-react";
import { PageTopbar } from "../../../../_components/page-topbar";
import { Body } from "../_components/body";
import { NavActions } from "../_components/nav-actions";

/** The review of one past attempt, at its own URL. */
export default async function QuizAttemptPage({
  params,
}: {
  params: Promise<{ quizId: string; resultId: string }>;
}) {
  const { quizId, resultId } = await params;

  return (
    <div className="flex min-h-full w-full flex-col">
      <PageTopbar
        icon={<WandSparkles />}
        title="Results"
      >
        <NavActions quizId={quizId} />
      </PageTopbar>
      <div className="page-container">
        <Body
          quizId={quizId}
          resultId={resultId}
        />
      </div>
    </div>
  );
}
