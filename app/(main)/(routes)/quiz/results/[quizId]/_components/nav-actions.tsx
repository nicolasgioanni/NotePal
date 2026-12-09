"use client";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";

type NavActionsProps = {
  quizId: string;
};

export const NavActions = ({ quizId }: NavActionsProps) => {
  const router = useRouter();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-muted-foreground"
          onClick={() => router.push(`/quiz/${quizId}`)}
        >
          <X className="h-[18px] w-[18px]" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Exit</p>
      </TooltipContent>
    </Tooltip>
  );
};
