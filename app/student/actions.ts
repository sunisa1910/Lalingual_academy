"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";

export async function acceptInvite(courseId: string) {
  const { supabase, profile } = await requireProfile("student");
  const { error } = await supabase.from("enrollments").update({ status: "active" })
    .match({ course_id: courseId, student_id: profile.id });
  if (error) throw new Error(error.message);
  revalidatePath("/student", "layout");
}

export async function setComplete(lessonId: string, done: boolean) {
  const { supabase, profile } = await requireProfile("student");
  const { error } = done
    ? await supabase.from("lesson_progress").upsert({ lesson_id: lessonId, student_id: profile.id })
    : await supabase.from("lesson_progress").delete().match({ lesson_id: lessonId, student_id: profile.id });
  if (error) throw new Error(error.message);
  revalidatePath("/student", "layout");
}

export async function enrollFree(courseId: string) {
  const { supabase } = await requireProfile("student");
  const { error } = await supabase.rpc("enroll_free", { course: courseId });
  if (error) throw new Error(error.message);
  revalidatePath("/student", "layout");
}
