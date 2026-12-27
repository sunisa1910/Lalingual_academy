import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayRange, type TodayItem } from "@/components/TodaySchedule";
import { googleEvents } from "@/lib/google-calendar";

type Slot = { id: string; starts_at: string; ends_at: string; topic: string; student_id: string;
  profiles: { full_name: string; nickname: string; email: string } | null; c: { title: string } | null };

/** Today's classes, lessons with a set time, and the teacher's own Google events. RLS decides what is visible. */
export async function todayItems(supabase: SupabaseClient, staff: boolean): Promise<TodayItem[]> {
  const { from, to } = todayRange();
  const [{ data: slots }, { data: lessons }, own] = await Promise.all([
    supabase.from("class_slots")
      .select("id, starts_at, ends_at, topic, student_id, profiles!class_slots_student_id_fkey(full_name, nickname, email), c:courses!class_slots_for_course_fkey(title)")
      .eq("status", "booked").gte("starts_at", from.toISOString()).lt("starts_at", to.toISOString()),
    supabase.from("lessons").select("id, title, scheduled_at, courses(title, minutes_per_lesson)")
      .gte("scheduled_at", from.toISOString()).lt("scheduled_at", to.toISOString()),
    staff ? googleEvents(supabase, from, to) : Promise.resolve([]),
  ]);
  return [
    ...((slots ?? []) as unknown as Slot[]).map((s) => ({
      id: s.id, starts_at: s.starts_at, ends_at: s.ends_at, join: `/classroom/slot/${s.id}`,
      title: staff ? s.profiles?.nickname || s.profiles?.full_name || s.profiles?.email || "นักเรียน" : s.c?.title ?? "คาบเรียนกับครูหลิน",
      sub: [staff && s.c?.title, s.topic && `อยากฝึก: ${s.topic}`].filter(Boolean).join(" · "),
      href: staff ? `/teacher/schedule?slot=${s.id}` : "/student/schedule",
    })),
    ...(lessons ?? []).map((l) => {
      const c = l.courses as unknown as { title: string; minutes_per_lesson: number } | null;
      return { id: l.id, starts_at: l.scheduled_at, ends_at: new Date(+new Date(l.scheduled_at) + (c?.minutes_per_lesson ?? 60) * 60_000).toISOString(),
        title: l.title, sub: c?.title, join: `/classroom/${l.id}`, href: `/${staff ? "teacher" : "student"}/lessons/${l.id}` };
    }),
    ...own.filter((e) => !e.allDay).map((e) => ({ ...e, own: true })),
  ];
}
