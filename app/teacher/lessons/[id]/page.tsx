import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { STATUS_LABEL, fmtSize } from "@/lib/labels";
import ActionButton from "@/components/ActionButton";
import FileUploader from "@/components/FileUploader";
import { setLessonWords } from "../../words/actions";
import { updateLesson, deleteLesson, setFileVisible, deleteFile } from "../../actions";

const toThaiLocal = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 16) : "";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile("teacher");

  const [{ data: lesson }, { data: note }, { data: files }, { data: sets }] = await Promise.all([
    supabase.from("lessons").select("id, course_id, title, content, status, visible_to_students, scheduled_at, word_set_id, courses(title)").eq("id", id).single(),
    supabase.from("lesson_notes").select("notes").eq("lesson_id", id).maybeSingle(),
    supabase.from("lesson_files").select("id, name, mime_type, size_bytes, visible_to_students, storage_path, annotated_from, created_at").eq("lesson_id", id).order("created_at"),
    supabase.from("word_sets").select("id, title").order("title"),
  ]);
  if (!lesson) notFound();

  const { data: signed } = files?.length
    ? await supabase.storage.from("course-files").createSignedUrls(files.map((f) => f.storage_path), 3600)
    : { data: [] };
  const urlOf = (path: string) => signed?.find((s) => s.path === path)?.signedUrl ?? undefined;
  const courseTitle = (lesson.courses as unknown as { title: string } | null)?.title;

  return (
    <>
      <p className="crumb">
        <Link href="/teacher/courses">หลักสูตร</Link> / <Link href={`/teacher/courses/${lesson.course_id}`}>{courseTitle}</Link> / {lesson.title}
      </p>
      <div className="page-head">
        <div><h1>{lesson.title}</h1><p><span className={`badge b-${lesson.status}`}>{STATUS_LABEL[lesson.status]}</span></p></div>
        <div className="row">
          {lesson.word_set_id && <Link className="btn btn-navy" href={`/vocab/${lesson.word_set_id}?lesson=${id}`}>▶ คลาสคำศัพท์</Link>}
          <Link className="btn btn-line" href={`/teacher/lessons/${id}/plan`}>วางแผนการสอน</Link>
          <Link className="btn btn-pink" href={`/classroom/${id}`}>เปิดห้องเรียนออนไลน์</Link>
          <ActionButton className="btn btn-danger btn-sm" confirmText="ลบบทเรียนนี้และไฟล์ทั้งหมด?" action={deleteLesson.bind(null, id, lesson.course_id)}>ลบบทเรียน</ActionButton>
        </div>
      </div>

      <div className="cols">
        <form className="card stack" action={updateLesson}>
          <h2>เตรียมการสอน</h2>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="tz" value="+07:00" />
          <label>ชื่อบทเรียน<input name="title" defaultValue={lesson.title} required /></label>
          <div className="row" style={{ alignItems: "end" }}>
            <label style={{ flex: 1 }}>สถานะ
              <select name="status" defaultValue={lesson.status}>
                {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label style={{ flex: 1 }}>วันเวลาเรียน (เวลาไทย)<input type="datetime-local" name="scheduled_at" defaultValue={toThaiLocal(lesson.scheduled_at)} /></label>
          </div>
          <label>เนื้อหาบทเรียน (นักเรียนเห็น)
            <textarea name="content" defaultValue={lesson.content} style={{ minHeight: 200 }} placeholder="เป้าหมายของบท คำศัพท์ แบบฝึกหัด การบ้าน…" />
          </label>
          <label>บันทึกการสอนของครู (นักเรียนไม่เห็น)
            <textarea name="notes" defaultValue={note?.notes ?? ""} placeholder="แผนการสอน กิจกรรม เวลาแต่ละช่วง สิ่งที่ต้องเตรียม…" />
          </label>
          <label className="check"><input type="checkbox" name="visible" defaultChecked={lesson.visible_to_students} /> เปิดบทเรียนนี้ให้นักเรียนเห็น</label>
          <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึก</button>
        </form>

        <div>
        <form className="card stack" action={setLessonWords}>
          <h2 style={{ margin: 0 }}>ชุดคำศัพท์</h2>
          <input type="hidden" name="lesson_id" value={id} />
          <select name="word_set_id" defaultValue={lesson.word_set_id ?? ""} aria-label="ชุดคำศัพท์">
            <option value="">ไม่ใช้</option>{sets?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <div className="row"><button className="btn btn-line btn-sm">บันทึก</button><Link className="small" href="/teacher/words">จัดการชุดคำ</Link></div>
        </form>
        <section className="card">
          <h2>ไฟล์ประกอบการสอน</h2>
          <FileUploader courseId={lesson.course_id} lessonId={id} />
          {!!files?.length && (
            <ul className="list" style={{ marginTop: 12 }}>
              {files.map((f) => {
                const isPdf = f.mime_type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
                return (
                  <li key={f.id}>
                    <div className="grow">
                      <a href={urlOf(f.storage_path)} target="_blank" rel="noopener"><b>{f.name}</b></a>
                      <p className="small muted">
                        {fmtSize(f.size_bytes)} · {f.visible_to_students ? "นักเรียนเห็น" : "เฉพาะครู"}
                        {f.annotated_from ? " · ฉบับเขียนแล้ว" : ""}
                      </p>
                    </div>
                    <div className="row">
                      {isPdf && <Link className="btn btn-pink btn-sm" href={`/teacher/files/${f.id}/annotate`}>✎ เขียนบน PDF</Link>}
                      <ActionButton action={setFileVisible.bind(null, f.id, !f.visible_to_students, id)}>{f.visible_to_students ? "ซ่อน" : "ให้เห็น"}</ActionButton>
                      <ActionButton className="btn btn-danger btn-sm" confirmText={`ลบ ${f.name}?`} action={deleteFile.bind(null, f.id, id)}>ลบ</ActionButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        </div>
      </div>
    </>
  );
}
