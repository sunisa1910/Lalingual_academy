import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";
import ActionButton from "@/components/ActionButton";
import StatusSelect from "@/components/StatusSelect";
import {
  updateCourse, deleteCourse, createLesson, setLessonStatus, setLessonVisible, moveLesson,
  inviteStudent, removeEnrollment, createUnit, updateUnit, deleteUnit, moveUnit, setLessonUnit,
} from "../../actions";
import CourseTags from "@/components/CourseTags";
import { AGE_BANDS, FORMATS, LEVELS, SKILLS, TRACKS } from "@/lib/course-catalog";

type L = { id: string; title: string; status: string; visible_to_students: boolean; scheduled_at: string | null; position: number; unit_id: string | null };

export default async function CoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requireProfile("teacher");

  const [{ data: course }, { data: lessons }, { data: enrolled }, { data: students }, { data: units }] = await Promise.all([
    supabase.from("courses").select("id, title, subtitle, level, description, price_thb, is_published, track, age_min, age_max, level_from, level_to, skills, format, minutes_per_lesson, duration_weeks, outcomes").eq("id", id).single(),
    supabase.from("lessons").select("id, title, status, visible_to_students, scheduled_at, position, unit_id").eq("course_id", id).order("position"),
    supabase.from("enrollments").select("student_id, status, profiles(full_name, email)").eq("course_id", id),
    supabase.from("profiles").select("id, full_name, email").eq("role", "student").eq("status", "approved").order("full_name"),
    supabase.from("course_units").select("id, title, goal, position").eq("course_id", id).order("position"),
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
        <div>
          <h1>{course.title}</h1>
          <p>{course.subtitle ? `${course.subtitle} · ` : ""}{course.is_published ? `เปิดขาย ฿${course.price_thb.toLocaleString("th-TH")}` : "ยังไม่เปิดขาย"}</p>
          <div style={{ marginTop: 8 }}><CourseTags c={course} /></div>
        </div>
        <ActionButton className="btn btn-danger btn-sm" confirmText="ลบหลักสูตรนี้ พร้อมบทเรียนและไฟล์ทั้งหมด?" action={deleteCourse.bind(null, id)}>ลบหลักสูตร</ActionButton>
      </div>

      <div className="cols">
        <div>
          {sp.new && <p className="note" style={{ marginBottom: 14 }}>สร้างคอร์สจากแม่แบบแล้ว ใส่ราคาแนะนำไว้ให้แล้ว ปรับชื่อ ราคา และบทเรียนได้ตามต้องการ แล้วติ๊ก “เปิดขาย” เมื่อพร้อม</p>}
          <section className="card">
            <h2>หน่วยและบทเรียน ({lessons?.length ?? 0} บท)</h2>
            {(() => {
              const all = (lessons ?? []) as L[];
              const groups = [
                ...(units ?? []).map((u) => ({ u, items: all.filter((l) => l.unit_id === u.id) })),
                { u: null, items: all.filter((l) => !l.unit_id || !units?.some((u) => u.id === l.unit_id)) },
              ].filter((g) => g.u || g.items.length);
              if (!groups.length) return <p className="empty">ยังไม่มีบทเรียน เพิ่มหน่วยและบทเรียนด้านล่าง หรือ <Link href="/teacher/courses/templates">เริ่มจากแม่แบบ</Link></p>;
              let n = 0;
              return groups.map(({ u, items }, gi) => (
                <div key={u?.id ?? "none"} className="unit">
                  {u ? (
                    <details>
                      <summary className="unit-h" style={{ cursor: "pointer" }}>
                        <span className="n">Unit {gi + 1}</span><b>{u.title}</b>{u.goal && <span className="small muted">— {u.goal}</span>}
                      </summary>
                      <form className="row" action={updateUnit} style={{ margin: "10px 0" }}>
                        <input type="hidden" name="id" value={u.id} /><input type="hidden" name="course_id" value={id} />
                        <input name="title" defaultValue={u.title} required style={{ flex: 2 }} />
                        <input name="goal" defaultValue={u.goal} placeholder="เป้าหมายของหน่วย" style={{ flex: 3 }} />
                        <button className="btn btn-navy btn-sm">บันทึก</button>
                        <ActionButton action={moveUnit.bind(null, u.id, id, -1)}>↑</ActionButton>
                        <ActionButton action={moveUnit.bind(null, u.id, id, 1)}>↓</ActionButton>
                        <ActionButton className="btn btn-danger btn-sm" confirmText="ลบหน่วยนี้? (บทเรียนยังอยู่ ย้ายไป 'ยังไม่จัดหน่วย')" action={deleteUnit.bind(null, u.id, id)}>ลบหน่วย</ActionButton>
                      </form>
                    </details>
                  ) : <div className="unit-h"><b className="muted">ยังไม่จัดหน่วย</b></div>}
                  <ol className="list">
                    {items.map((l) => (
                      <li key={l.id}>
                        <span className="badge" style={{ minWidth: 34, textAlign: "center" }}>{++n}</span>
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
                          {!!units?.length && (
                            <form action={async (f: FormData) => { "use server"; await setLessonUnit(l.id, id, String(f.get("unit_id") ?? "")); }} className="row" style={{ gap: 4 }}>
                              <select name="unit_id" defaultValue={l.unit_id ?? ""} aria-label="ย้ายไปหน่วย" style={{ width: "auto", padding: "5px 8px", fontSize: ".85rem" }}>
                                <option value="">ไม่จัดหน่วย</option>
                                {units.map((x, i) => <option key={x.id} value={x.id}>Unit {i + 1}</option>)}
                              </select>
                              <button className="btn btn-line btn-sm">ย้าย</button>
                            </form>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                  {!items.length && <p className="small muted">ยังไม่มีบทเรียนในหน่วยนี้</p>}
                </div>
              ));
            })()}
            <form className="row" action={createLesson} style={{ marginTop: 16 }}>
              <input type="hidden" name="course_id" value={id} />
              <input name="title" required placeholder="ชื่อบทเรียนใหม่ เช่น Present Perfect" style={{ flex: 2, minWidth: 180 }} />
              {!!units?.length && (
                <select name="unit_id" defaultValue={units.at(-1)!.id} style={{ flex: 1, minWidth: 120 }} aria-label="หน่วย">
                  {units.map((u, i) => <option key={u.id} value={u.id}>Unit {i + 1}: {u.title}</option>)}
                  <option value="">ไม่จัดหน่วย</option>
                </select>
              )}
              <button className="btn btn-pink">+ เพิ่มบทเรียน</button>
            </form>
            <form className="row" action={createUnit} style={{ marginTop: 10 }}>
              <input type="hidden" name="course_id" value={id} />
              <input name="title" required placeholder="หน่วยใหม่ เช่น Unit: Daily life" style={{ flex: 2, minWidth: 160 }} />
              <input name="goal" placeholder="เป้าหมาย (ไม่บังคับ)" style={{ flex: 2, minWidth: 160 }} />
              <button className="btn btn-line">+ เพิ่มหน่วย</button>
            </form>
          </section>

          <form className="card stack" action={updateCourse}>
            <h2>ข้อมูลหลักสูตร</h2>
            <input type="hidden" name="id" value={id} />
            <label>ชื่อหลักสูตร<input name="title" defaultValue={course.title} required /></label>
            <label>คำโปรย (ไม่บังคับ)<input name="subtitle" defaultValue={course.subtitle} placeholder="เช่น Band 5.5 → 6.5" /></label>
            <div className="filters">
              <label>เป้าหมาย / หมวด
                <select name="track" defaultValue={course.track}>
                  <option value="">— เลือก —</option>
                  {TRACKS.map((t) => <option key={t.key} value={t.key}>{t.th}</option>)}
                </select>
              </label>
              <label>รูปแบบการเรียน
                <select name="format" defaultValue={course.format}>{FORMATS.map((x) => <option key={x.key} value={x.key}>{x.th}</option>)}</select>
              </label>
              <label>อายุตั้งแต่ (ปี)<input name="age_min" type="number" min={2} max={99} defaultValue={course.age_min ?? ""} /></label>
              <label>ถึง (ปี) · 99 = ไม่จำกัด<input name="age_max" type="number" min={2} max={99} defaultValue={course.age_max ?? ""} /></label>
              <label>ระดับเริ่ม
                <select name="level_from" defaultValue={course.level_from}><option value="">—</option>{LEVELS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
              </label>
              <label>ระดับเมื่อจบ
                <select name="level_to" defaultValue={course.level_to}><option value="">—</option>{LEVELS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
              </label>
              <label>นาที/บท<input name="minutes_per_lesson" type="number" min={10} max={240} defaultValue={course.minutes_per_lesson} /></label>
              <label>ระยะเวลา (สัปดาห์)<input name="duration_weeks" type="number" min={1} max={104} defaultValue={course.duration_weeks ?? ""} /></label>
            </div>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="small" style={{ fontWeight: 600, marginBottom: 6 }}>ทักษะที่เน้น (เลือก 1–3 ไม่ต้องครบทุกทักษะ)</legend>
              <div className="chips">
                {SKILLS.map((x) => (
                  <label key={x.key} className="check" style={{ fontWeight: 400 }}>
                    <input type="checkbox" name="skills" value={x.key} defaultChecked={course.skills?.includes(x.key)} /> {x.th}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>ชื่อระดับที่แสดง (ไม่บังคับ)<input name="level" defaultValue={course.level} placeholder="เช่น A2–B1" /></label>
            <label>รายละเอียด (แสดงในหน้าขายคอร์ส)<textarea name="description" defaultValue={course.description} /></label>
            <label>เรียนจบแล้วทำอะไรได้ (บรรทัดละข้อ)<textarea name="outcomes" defaultValue={(course.outcomes ?? []).join("\n")} style={{ minHeight: 90 }} /></label>
            <label>ราคา (บาท) · ใส่ 0 = เรียนฟรี<input name="price_thb" type="number" min="0" step="1" defaultValue={course.price_thb} /></label>
            <label className="check"><input type="checkbox" name="is_published" defaultChecked={course.is_published} /> เปิดขายในหน้าคอร์สออนไลน์</label>
            {course.is_published && <p className="small"><a href={`/courses/${id}`} target="_blank">ดูหน้าขายคอร์ส ↗</a></p>}
            <p className="small muted">กลุ่มอายุที่จะแสดงในตัวกรอง: {AGE_BANDS.filter((b) => course.age_min != null && b.min <= (course.age_max ?? 99) && b.max >= course.age_min).map((b) => b.th).join(", ") || "ทุกวัย"}</p>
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
