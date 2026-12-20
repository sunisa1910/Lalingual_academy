import BookingPage from "@/components/BookingPage";
import { requireProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ParentSchedule({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { supabase, profile } = await requireProfile("parent");
  const { data: links } = await supabase.from("parent_links")
    .select("student_id, profiles!parent_links_student_id_fkey(full_name, nickname, email)").eq("parent_id", profile.id);
  const kids = (links ?? []).map((l) => {
    const p = l.profiles as unknown as { full_name: string; nickname: string; email: string } | null;
    return { id: l.student_id, name: p?.nickname || p?.full_name || p?.email || "" };
  });
  return <BookingPage supabase={supabase} profile={profile} sp={await searchParams} kids={kids} />;
}
