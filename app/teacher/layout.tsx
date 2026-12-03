import Shell from "@/components/Shell";
import { requireProfile } from "@/lib/auth";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile("teacher");
  return <Shell profile={profile}>{children}</Shell>;
}
