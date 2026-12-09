"use client";

// react imports

// util imports
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// firebase imports

// next imports
import Image from "next/image";

// ui imports
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";

import { signIn } from "next-auth/react";
import { DemoButton } from "@/components/demo-button";

const formSchema = z.object({
  email: z.string().email(),
});

/**
 * Where to go after signing in: the page that sent the visitor here (the
 * proxy passes it as ?next= for an app's consent page), else the dashboard.
 * Only a path on this site is accepted.
 */
const afterLogin = () => {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : "/dashboard";
};

const LogInBody = () => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  return (
    <div className="lg:p-8">
      <div className="mx-auto flex w-full flex-col justify-center space-y-6 md:w-[430px]">
        <div className="space-y-4 flex flex-col text-center">
          <h1 className="text-4xl md:text-5xl font-semibold">Welcome</h1>
          <p className="text-muted-foreground text-sm md:text-lg">
            Enter your email below to continue
          </p>
        </div>
        <div className="space-y-3 flex flex-col w-full text-center">
          <div className="flex flex-col text-left">
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(async (formData) => {
                  await signIn("resend", {
                    ...formData,
                    callbackUrl: afterLogin(),
                  });
                })}
                className="w-full flex flex-col gap-4"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => {
                    return (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="name@example.com"
                          />
                        </FormControl>
                        <FormMessage className="font-semibold" />
                      </FormItem>
                    );
                  }}
                />
                <Button
                  disabled={!form.formState.isValid}
                  type="submit"
                >
                  Continue
                </Button>
              </form>
            </Form>
          </div>
        </div>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t"></span>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or</span>
          </div>
        </div>
        <div className="space-y-3 flex flex-col w-full text-center">
          <Button
            variant="outline"
            onClick={() => signIn("google", { callbackUrl: afterLogin() })}
          >
            <Image
              src="/google-icon-logo.svg"
              height="16"
              width="16"
              alt="Logo"
            />
            <span className="pl-2">Continue with Google</span>
          </Button>
          <DemoButton variant="ghost" className="text-muted-foreground">
            Just looking? Try the demo, no account needed
          </DemoButton>
        </div>
      </div>
    </div>
  );
};

export default LogInBody;
