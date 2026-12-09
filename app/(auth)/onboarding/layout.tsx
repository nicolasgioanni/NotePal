import { AuthSessionProvider } from "@/components/providers/auth-session-provider";

const OnboardingLayout = ({ children }: { children: React.ReactNode }) => {
  return <AuthSessionProvider>{children}</AuthSessionProvider>;
};

export default OnboardingLayout;
