import Link from "next/link";
import { Button } from "./ui/button";
import Image from "next/image";

export const ErrorPage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] h-2/3">
      <div
        className="relative
            w-[200px] h-[200px]
            sm:w-[250px] sm:h-[250px]
            md:w-[300px] md:h-[300px]
            -my-10"
      >
        <Image
          src="/logo-light.svg"
          fill
          alt="Logo"
          className="dark:hidden"
        />
        <Image
          src="/logo-dark.svg"
          fill
          alt="Logo"
          className="hidden dark:block"
        />
      </div>
      <h1 className="mb-1 text-xl font-semibold">Page not found</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        This page doesn&apos;t exist or was deleted.
      </p>
      <Button asChild>
        <Link href="/dashboard">Back to home</Link>
      </Button>
    </div>
  );
};
