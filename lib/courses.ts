import type { SupabaseClient } from "@supabase/supabase-js";

export type CourseSummary = {
  id: string; title: string; level: string; description: string;
  status: string; total: number; done: number; nextLessonId: string | null;
};

/** Courses a student is enrolled in, with their progress. RLS limits what is returned. */
export async function studentCourses(supabase: SupabaseClient, studentId: string): Promise<CourseSummary[]> {
  const { data: rows } = await supabase
    .from("enrollments")
    .select("status, courses(id, title, level, description, lessons(id, position, visible_to_students, unit_id), course_units(id, position))")
    .eq("student_id", studentId)
    .neq("status", "removed");
  const { data: progress } = await supabase.from("lesson_progress").select("lesson_id").eq("student_id", studentId);
  const done = new Set(progress?.map((p) => p.lesson_id));

  return (rows ?? []).flatMap((r) => {
    const c = r.courses as unknown as {
      id: string; title: string; level: string; description: string;
      lessons: { id: string; position: number; unit_id: string | null }[];
      course_units: { id: string; position: number }[];
    } | null;
    if (!c) return [];
    const lessons = sortLessons(c.lessons, c.course_units ?? []);
    return [{
      id: c.id, title: c.title, level: c.level, description: c.description, status: r.status,
      total: lessons.length,
      done: lessons.filter((l) => done.has(l.id)).length,
      nextLessonId: (lessons.find((l) => !done.has(l.id)) ?? lessons[0])?.id ?? null,
    }];
  });
}

export type OrderedLesson = { id: string; title: string; unit: string | null };

/** Lessons of a course in teaching order: unit by unit, then lesson position. RLS applies. */
export async function orderedLessons(supabase: SupabaseClient, courseId: string): Promise<OrderedLesson[]> {
  const [{ data: lessons }, { data: units }] = await Promise.all([
    supabase.from("lessons").select("id, title, position, unit_id").eq("course_id", courseId),
    supabase.from("course_units").select("id, title, position").eq("course_id", courseId),
  ]);
  return sortLessons(lessons ?? [], units ?? []).map((l) => ({
    id: l.id, title: l.title, unit: units?.find((u) => u.id === l.unit_id)?.title ?? null,
  }));
}

/** Sort by unit position (lessons without a unit last), then lesson position. */
export function sortLessons<T extends { position: number; unit_id?: string | null }>(
  lessons: T[], units: { id: string; position: number }[],
): T[] {
  const up = (l: T) => units.find((u) => u.id === l.unit_id)?.position ?? Number.MAX_SAFE_INTEGER;
  return [...lessons].sort((a, b) => up(a) - up(b) || a.position - b.position);
}
