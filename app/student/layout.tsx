import Shell from "@/components/Shell";
import { requireProfile } from "@/lib/auth";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile("student");
  return <Shell profile={profile}>{children}</Shell>;
}
