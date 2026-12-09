import { currentUser } from "@/lib/auth";
import { HomeScreen } from "./_components/home-screen";

export default async function DashboardPage() {
  const user = await currentUser();
  const firstName = user?.name?.trim().split(/\s+/)[0];

  return <HomeScreen firstName={firstName} />;
}
