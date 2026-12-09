"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useCreateDocument } from "@/hooks/use-mutations";

export function DefaultContent() {
  const user = useCurrentUser();
  const createDocument = useCreateDocument();

  const handleCreateDocument = () => {
    createDocument();
  };

  return (
    <div className="flex flex-col justify-center items-center h-full gap-y-6">
      <Image
        src="/logo.svg"
        height={300}
        width={300}
        alt="Logo"
        className="dark:hidden"
      />
      <Image
        src="/logo-dark.svg"
        height={300}
        width={300}
        alt="Logo"
        className="hidden dark:block"
      />
      <h2 className="text-lg font-semibold">
        <div>
          Welcome to {user?.name}
          &apos;s NotePal
        </div>
      </h2>
      <Button onClick={handleCreateDocument}>
        <PlusCircle className="h-4 w-4 mr-2" />
        Create a note
      </Button>
    </div>
  );
}
