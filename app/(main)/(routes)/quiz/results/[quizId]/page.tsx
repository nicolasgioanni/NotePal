import { Body } from "./_components/body";
import { NavActions } from "./_components/nav-actions";
import { WandSparkles } from "lucide-react";
import { PageTopbar } from "../../../_components/page-topbar";

export default async function QuizResultsPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;

  return (
    <div className="flex min-h-full w-full flex-col">
      <PageTopbar
        icon={<WandSparkles />}
        title="Results"
      >
        <NavActions quizId={quizId} />
      </PageTopbar>
      <div className="page-container">
        <Body quizId={quizId} />
      </div>
    </div>
  );
}
