import type { SupabaseClient } from "@supabase/supabase-js";

export type CourseSummary = {
  id: string; title: string; level: string; description: string;
  status: string; total: number; done: number; nextLessonId: string | null;
};

/** Courses a student is enrolled in, with their progress. RLS limits what is returned. */
export async function studentCourses(supabase: SupabaseClient, studentId: string): Promise<CourseSummary[]> {
  const { data: rows } = await supabase
    .from("enrollments")
    .select("status, courses(id, title, level, description, lessons(id, position, visible_to_students))")
    .eq("student_id", studentId)
    .neq("status", "removed");
  const { data: progress } = await supabase.from("lesson_progress").select("lesson_id").eq("student_id", studentId);
  const done = new Set(progress?.map((p) => p.lesson_id));

  return (rows ?? []).flatMap((r) => {
    const c = r.courses as unknown as {
      id: string; title: string; level: string; description: string;
      lessons: { id: string; position: number }[];
    } | null;
    if (!c) return [];
    const lessons = [...c.lessons].sort((a, b) => a.position - b.position);
    return [{
      id: c.id, title: c.title, level: c.level, description: c.description, status: r.status,
      total: lessons.length,
      done: lessons.filter((l) => done.has(l.id)).length,
      nextLessonId: (lessons.find((l) => !done.has(l.id)) ?? lessons[0])?.id ?? null,
    }];
  });
}
