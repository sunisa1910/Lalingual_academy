import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import CourseOutline from "@/components/CourseOutline";
import ActionButton from "@/components/ActionButton";
import { acceptInvite } from "../../actions";

export default async function StudentCourse({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile("student");
  const [{ data: course }, { data: lessons }, { data: enr }, { data: progress }] = await Promise.all([
    supabase.from("courses").select("id, title, level, description").eq("id", id).single(),
    supabase.from("lessons").select("id, title").eq("course_id", id).order("position"),
    supabase.from("enrollments").select("status").match({ course_id: id, student_id: profile.id }).single(),
    supabase.from("lesson_progress").select("lesson_id").eq("student_id", profile.id),
  ]);
  if (!course) notFound();
  const done = new Set(progress?.map((p) => p.lesson_id));
  const outline = (lessons ?? []).map((l) => ({ ...l, done: done.has(l.id) }));
  const next = outline.find((l) => !l.done) ?? outline[0];

  return (
    <>
      <p className="crumb"><Link href="/student">คอร์สของฉัน</Link> / {course.title}</p>
      <div className="player">
        <CourseOutline courseId={id} title={course.title} lessons={outline} />
        <section className="card stack">
          <span className="badge" style={{ justifySelf: "start" }}>{course.level || "ทุกระดับ"}</span>
          <h1>{course.title}</h1>
          <p className="content">{course.description}</p>
          {enr?.status === "invited" ? (
            <div className="note row"><span className="grow">ครูเชิญคุณเข้าคอร์สนี้ กดเข้าร่วมเพื่อเริ่มเรียนและบันทึกความคืบหน้า</span>
              <ActionButton className="btn btn-pink" action={acceptInvite.bind(null, id)}>เข้าร่วมคอร์ส</ActionButton></div>
          ) : next && (
            <Link className="btn btn-pink" style={{ justifySelf: "start" }} href={`/student/lessons/${next.id}`}>
              {outline.some((l) => l.done) ? "เรียนต่อ" : "เริ่มบทแรก"}
            </Link>
          )}
        </section>
      </div>
    </>
  );
}
