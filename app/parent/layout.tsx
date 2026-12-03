import Shell from "@/components/Shell";
import { requireProfile } from "@/lib/auth";

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile("parent");
  return <Shell profile={profile}>{children}</Shell>;
}
