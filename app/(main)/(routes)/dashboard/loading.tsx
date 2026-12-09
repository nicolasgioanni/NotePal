import { Home } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTopbar } from "../_components/page-topbar";
import { AiMark } from "../ai/_components/ai-mark";

// Shown while Home is on its way: Home's own outline, each piece the size
// of what replaces it, so nothing moves when the page arrives.
export default function Loading() {
  return (
    <div className="h-full w-full overflow-y-auto">
      <PageTopbar
        icon={<Home />}
        title="Home"
      />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 pb-20 sm:px-6">
        <section className="flex flex-col items-center gap-5 pt-8 sm:gap-6 sm:pt-[9vh]">
          <AiMark />
          <div className="flex h-[30px] items-center sm:h-[35px]">
            <Skeleton className="h-6 w-64 rounded" />
          </div>
          <div className="h-[97px] w-full rounded-[20px] border bg-background shadow-card dark:bg-card" />
          <div className="flex flex-wrap justify-center gap-2">
            {[
              "w-[174px]",
              "w-[108px]",
              "w-[164px]",
              "w-[124px]",
              "w-[172px]",
            ].map((width, chip) => (
              <Skeleton
                key={chip}
                className={`h-9 rounded-full ${width}`}
              />
            ))}
          </div>
        </section>
        <section>
          <Skeleton className="mb-3 h-4 w-28 rounded" />
          <div className="flex gap-3 overflow-hidden pt-1">
            {[0, 1, 2, 3].map((card) => (
              <Skeleton
                key={card}
                className="h-[134px] w-36 shrink-0 rounded-xl"
              />
            ))}
          </div>
        </section>
        <section>
          <Skeleton className="mb-2 h-4 w-24 rounded" />
          <div className="-mx-2 flex flex-col gap-y-px">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex h-[30px] items-center px-2"
              >
                <Skeleton className="h-3.5 w-full rounded" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
