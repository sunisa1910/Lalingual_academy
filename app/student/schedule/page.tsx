import BookingPage from "@/components/BookingPage";
import { requireProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function StudentSchedule({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { supabase, profile } = await requireProfile("student");
  return <BookingPage supabase={supabase} profile={profile} sp={await searchParams} />;
}
