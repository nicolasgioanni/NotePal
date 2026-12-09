import { Suspense } from "react";
import { SearchCommand } from "@/components/search-command";
import { ImportDialog } from "@/components/import-dialog";
import { LectureBanner } from "@/components/lecture-banner";
import { LectureDialog } from "@/components/lecture-dialog";
import { GettingStarted } from "@/components/getting-started/getting-started";
import { AuthSessionProvider } from "@/components/providers/auth-session-provider";
import { FirebaseAuthSync } from "@/components/providers/firebase-auth-sync";
import { QueryProvider } from "@/components/providers/query-provider";
import { SettingsDialog } from "@/components/settings/settings-dialog";
import { StartPage } from "@/components/settings/start-page";
import { MainView } from "./_components/main-view";

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <AuthSessionProvider>
      <QueryProvider>
        <FirebaseAuthSync />
        <div className="h-full">
          <main className="flex h-full flex-col">
            <SearchCommand />
            <StartPage />
            {/* Reads ?settings= from the URL, which needs a Suspense boundary. */}
            <Suspense>
              <SettingsDialog />
            </Suspense>
            <ImportDialog />
            <LectureDialog />
            <GettingStarted />
            {/* Shown across the top while a lecture is being recorded. */}
            <LectureBanner />
            <div className="min-h-0 flex-1">
              <MainView navCollapsedSize={4}>{children}</MainView>
            </div>
          </main>
        </div>
      </QueryProvider>
    </AuthSessionProvider>
  );
};

export default MainLayout;
