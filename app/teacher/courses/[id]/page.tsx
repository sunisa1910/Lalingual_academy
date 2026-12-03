import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import ActionButton from "@/components/ActionButton";
import StatusSelect from "@/components/StatusSelect";
import {
  updateCourse, deleteCourse, createLesson, setLessonStatus, setLessonVisible, moveLesson,
  inviteStudent, removeEnrollment,
} from "../../actions";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile("teacher");

  const [{ data: course }, { data: lessons }, { data: enrolled }, { data: students }] = await Promise.all([
    supabase.from("courses").select("id, title, level, description, price_thb, is_published").eq("id", id).single(),
    supabase.from("lessons").select("id, title, status, visible_to_students, scheduled_at, position").eq("course_id", id).order("position"),
    supabase.from("enrollments").select("student_id, status, profiles(full_name, email)").eq("course_id", id),
    supabase.from("profiles").select("id, full_name, email").eq("role", "student").eq("status", "approved").order("full_name"),
  ]);
  if (!course) notFound();

  const lessonIds = (lessons ?? []).filter((l) => l.visible_to_students).map((l) => l.id);
  const { data: progress } = lessonIds.length
    ? await supabase.from("lesson_progress").select("student_id").in("lesson_id", lessonIds)
    : { data: [] as { student_id: string }[] };
  const doneBy = (sid: string) => progress?.filter((p) => p.student_id === sid).length ?? 0;
  const enrolledIds = new Set(enrolled?.map((e) => e.student_id));

  return (
    <>
      <p className="crumb"><Link href="/teacher/courses">หลักสูตร</Link> / {course.title}</p>
      <div className="page-head">
        <div><h1>{course.title}</h1><p>{course.level} · {course.is_published ? `เปิดขาย ฿${course.price_thb.toLocaleString("th-TH")}` : "ยังไม่เปิดขาย"}</p></div>
        <ActionButton className="btn btn-danger btn-sm" confirmText="ลบหลักสูตรนี้ พร้อมบทเรียนและไฟล์ทั้งหมด?" action={deleteCourse.bind(null, id)}>ลบหลักสูตร</ActionButton>
      </div>

      <div className="cols">
        <div>
          <section className="card">
            <h2>บทเรียน</h2>
            {!lessons?.length ? <p className="empty">ยังไม่มีบทเรียน เพิ่มบทแรกด้านล่าง</p> : (
              <ol className="list">
                {lessons.map((l, i) => (
                  <li key={l.id}>
                    <span className="badge" style={{ minWidth: 34, textAlign: "center" }}>{i + 1}</span>
                    <div className="grow">
                      <Link href={`/teacher/lessons/${l.id}`}><b>{l.title}</b></Link>
                      <p className="small muted">
                        {l.visible_to_students ? "นักเรียนมองเห็น" : "ซ่อนจากนักเรียน"}
                        {l.scheduled_at ? ` · ${fmtDate(l.scheduled_at)}` : ""}
                      </p>
                    </div>
                    <StatusSelect value={l.status} onChange={setLessonStatus.bind(null, l.id, id)} />
                    <div className="row">
                      <ActionButton action={setLessonVisible.bind(null, l.id, !l.visible_to_students, id)}>
                        {l.visible_to_students ? "ซ่อน" : "เปิดให้เห็น"}
                      </ActionButton>
                      <ActionButton action={moveLesson.bind(null, l.id, id, -1)}>↑</ActionButton>
                      <ActionButton action={moveLesson.bind(null, l.id, id, 1)}>↓</ActionButton>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <form className="row" action={createLesson} style={{ marginTop: 16 }}>
              <input type="hidden" name="course_id" value={id} />
              <input name="title" required placeholder="ชื่อบทเรียนใหม่ เช่น Present Perfect" style={{ flex: 1 }} />
              <button className="btn btn-pink">+ เพิ่มบทเรียน</button>
            </form>
          </section>

          <form className="card stack" action={updateCourse}>
            <h2>ข้อมูลหลักสูตร</h2>
            <input type="hidden" name="id" value={id} />
            <label>ชื่อหลักสูตร<input name="title" defaultValue={course.title} required /></label>
            <label>ระดับ<input name="level" defaultValue={course.level} /></label>
            <label>รายละเอียด (แสดงในหน้าขายคอร์ส)<textarea name="description" defaultValue={course.description} /></label>
            <label>ราคา (บาท) · ใส่ 0 = เรียนฟรี<input name="price_thb" type="number" min="0" step="1" defaultValue={course.price_thb} /></label>
            <label className="check"><input type="checkbox" name="is_published" defaultChecked={course.is_published} /> เปิดขายในหน้าคอร์สออนไลน์</label>
            {course.is_published && <p className="small"><a href={`/courses/${id}`} target="_blank">ดูหน้าขายคอร์ส ↗</a></p>}
            <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึก</button>
          </form>
        </div>

        <section className="card">
          <h2>นักเรียนในคอร์ส</h2>
          {!enrolled?.length ? <p className="small muted">ยังไม่มีนักเรียน</p> : (
            <ul className="list">
              {enrolled.map((e) => {
                const p = e.profiles as unknown as { full_name: string; email: string };
                const done = doneBy(e.student_id);
                return (
                  <li key={e.student_id}>
                    <div className="grow">
                      <b>{p?.full_name || p?.email}</b>{" "}
                      {e.status === "invited" && <span className="badge b-invited">ส่งคำเชิญแล้ว</span>}
                      <div className="progress" style={{ marginTop: 6 }}><span style={{ width: `${lessonIds.length ? (done / lessonIds.length) * 100 : 0}%` }} /></div>
                      <p className="small muted">เรียนจบ {done}/{lessonIds.length} บท</p>
                    </div>
                    <ActionButton className="btn btn-danger btn-sm" confirmText="นำนักเรียนออกจากคอร์ส?" action={removeEnrollment.bind(null, id, e.student_id)}>นำออก</ActionButton>
                  </li>
                );
              })}
            </ul>
          )}
          <form className="stack" action={inviteStudent} style={{ marginTop: 14 }}>
            <input type="hidden" name="course_id" value={id} />
            <label>เชิญนักเรียนเข้าคอร์ส
              <select name="student_id" required defaultValue="">
                <option value="" disabled>เลือกนักเรียน</option>
                {students?.filter((s) => !enrolledIds.has(s.id)).map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name || s.email}</option>
                ))}
              </select>
            </label>
            <button className="btn btn-pink">ส่งคำเชิญ</button>
            <p className="small muted">นักเรียนต้องสมัครสมาชิกก่อน ถึงจะเลือกได้ (ไม่ต้องจ่ายเงิน)</p>
          </form>
        </section>
      </div>
    </>
  );
}
