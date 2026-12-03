import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { fmtDate, fmtSize } from "@/lib/labels";
import CourseOutline from "@/components/CourseOutline";
import ActionButton from "@/components/ActionButton";
import { setComplete } from "../../actions";

export default async function StudentLesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile("student");

  const { data: lesson } = await supabase
    .from("lessons").select("id, course_id, title, content, scheduled_at, courses(title)").eq("id", id).single();
  if (!lesson) notFound();

  const [{ data: lessons }, { data: progress }, { data: files }, { data: enr }] = await Promise.all([
    supabase.from("lessons").select("id, title").eq("course_id", lesson.course_id).order("position"),
    supabase.from("lesson_progress").select("lesson_id").eq("student_id", profile.id),
    supabase.from("lesson_files").select("id, name, size_bytes, storage_path").eq("lesson_id", id).order("created_at"),
    supabase.from("enrollments").select("status").match({ course_id: lesson.course_id, student_id: profile.id }).single(),
  ]);
  const { data: signed } = files?.length
    ? await supabase.storage.from("course-files").createSignedUrls(files.map((f) => f.storage_path), 3600, { download: false })
    : { data: [] };

  const done = new Set(progress?.map((p) => p.lesson_id));
  const outline = (lessons ?? []).map((l) => ({ ...l, done: done.has(l.id) }));
  const idx = outline.findIndex((l) => l.id === id);
  const prev = outline[idx - 1], next = outline[idx + 1];
  const isDone = done.has(id);
  const active = enr?.status === "active";
  const courseTitle = (lesson.courses as unknown as { title: string } | null)?.title ?? "";

  return (
    <>
      <p className="crumb"><Link href="/student">คอร์สของฉัน</Link> / <Link href={`/student/courses/${lesson.course_id}`}>{courseTitle}</Link></p>
      <div className="player">
        <CourseOutline courseId={lesson.course_id} title={courseTitle} lessons={outline} current={id} />
        <div>
          <article className="card stack">
            <p className="small muted">บทที่ {idx + 1} จาก {outline.length}</p>
            <h1>{lesson.title}</h1>
            {lesson.scheduled_at && (
              <div className="note row">
                <span className="grow">คาบเรียนสด: <b>{fmtDate(lesson.scheduled_at)}</b></span>
                <Link className="btn btn-pink btn-sm" href={`/classroom/${id}`}>เข้าห้องเรียนออนไลน์</Link>
              </div>
            )}
            {lesson.content ? <div className="content">{lesson.content}</div> : <p className="muted">ครูยังไม่ได้ใส่เนื้อหาบทนี้</p>}
          </article>

          {!!files?.length && (
            <section className="card">
              <h2>เอกสารประกอบ</h2>
              <ul className="list">
                {files.map((f) => {
                  const url = signed?.find((s) => s.path === f.storage_path)?.signedUrl;
                  return (
                    <li key={f.id}>
                      <div className="grow"><b>{f.name}</b><p className="small muted">{fmtSize(f.size_bytes)}</p></div>
                      {url && <a className="btn btn-line btn-sm" href={url} target="_blank" rel="noopener">เปิดดู</a>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <div className="card row">
            {prev ? <Link className="btn btn-line" href={`/student/lessons/${prev.id}`}>← บทก่อนหน้า</Link> : <span />}
            <div className="grow" style={{ textAlign: "center" }}>
              {active ? (
                <ActionButton className={isDone ? "btn btn-line" : "btn btn-navy"} action={setComplete.bind(null, id, !isDone)}>
                  {isDone ? "✓ เรียนบทนี้แล้ว (กดเพื่อยกเลิก)" : "ทำเครื่องหมายว่าเรียนจบบทนี้"}
                </ActionButton>
              ) : <span className="small muted">กดเข้าร่วมคอร์สก่อน เพื่อบันทึกความคืบหน้า</span>}
            </div>
            {next && <Link className="btn btn-pink" href={`/student/lessons/${next.id}`}>บทถัดไป →</Link>}
          </div>
        </div>
      </div>
    </>
  );
}
