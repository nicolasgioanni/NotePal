import { Suspense } from "react";
import { WandSparkles } from "lucide-react";
import { PageTopbar } from "../../_components/page-topbar";
import { Body } from "./_components/body";
import { Title } from "./_components/title";

export default function QuizCreatePage() {
  return (
    <div className="flex min-h-full w-full flex-col">
      <PageTopbar
        icon={<WandSparkles />}
        title="New quiz"
      />
      <div className="page-container">
        <Title />
        {/* Body reads ?note= or ?folder= from the URL, which isn't known at build time. */}
        <Suspense>
          <Body />
        </Suspense>
      </div>
    </div>
  );
}
