import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { studentCourses } from "@/lib/courses";
import { baht } from "@/lib/labels";
import { thRange } from "@/lib/time";
import ActionButton from "@/components/ActionButton";
import { saveStudentNotes, issueCertificate, revokeCertificate } from "../actions";

export const dynamic = "force-dynamic";

const PAY: Record<string, string> = { pending: "รอตรวจ", approved: "ยืนยันแล้ว", rejected: "ไม่ผ่าน" };

/** Teacher's dashboard for one student. */
export default async function StudentDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile("teacher");

  const [{ data: s }, courses, { data: slots }, { data: pays }, { data: certs }, { data: note }, { data: links }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, nickname, email, phone, line_id, school_level, learning_goal, status, role, created_at").eq("id", id).single(),
    studentCourses(supabase, id),
    supabase.from("class_slots").select("id, starts_at, ends_at, topic, report, attended").eq("student_id", id).eq("status", "booked").order("starts_at", { ascending: false }),
    supabase.from("payments").select("id, amount_thb, status, created_at, courses(title)").eq("student_id", id).order("created_at", { ascending: false }),
    supabase.from("certificates").select("id, code, course_id, course_title, issued_on").eq("student_id", id),
    supabase.from("student_notes").select("notes, updated_at").eq("student_id", id).maybeSingle(),
    supabase.from("parent_links").select("parent_id, profiles!parent_links_parent_id_fkey(full_name, email, phone)").eq("student_id", id),
  ]);
  if (!s || s.role !== "student") notFound();

  const now = new Date();
  const all = slots ?? [];
  const upcoming = all.filter((x) => new Date(x.ends_at) > now).reverse();
  const past = all.filter((x) => new Date(x.ends_at) <= now);
  const attended = past.filter((x) => x.attended === true).length;
  const missed = past.filter((x) => x.attended === false).length;
  const paid = (pays ?? []).filter((p) => p.status === "approved").reduce((n, p) => n + p.amount_thb, 0);
  const certFor = new Set(certs?.map((c) => c.course_id));
  const eligible = courses.filter((c) => c.status === "active" && !certFor.has(c.id));

  return (
    <>
      <p className="crumb"><Link href="/teacher/people">นักเรียน</Link> / {s.nickname || s.full_name || s.email}</p>
      <div className="page-head">
        <div>
          <h1>{s.full_name || s.email}{s.nickname ? ` (${s.nickname})` : ""}</h1>
          <p>{[s.school_level, s.email, s.phone, s.line_id && `LINE ${s.line_id}`].filter(Boolean).join(" · ")}</p>
        </div>
        <Link className="btn btn-pink" href="/teacher/schedule">จองคาบให้</Link>
      </div>
      {s.learning_goal && <p className="note" style={{ marginBottom: 18 }}>เป้าหมาย: {s.learning_goal}</p>}

      <div className="stats">
        <div className="stat"><b>{courses.filter((c) => c.status === "active").length}</b><span>คอร์สที่เรียนอยู่</span></div>
        <div className="stat"><b>{upcoming.length}</b><span>คาบที่จองไว้</span></div>
        <div className="stat"><b>{attended}</b><span>มาเรียน</span></div>
        <div className="stat"><b>{missed}</b><span>ขาดเรียน</span></div>
        <div className="stat"><b>{baht(paid)}</b><span>ชำระแล้ว</span></div>
      </div>

      <div className="cols">
        <div>
          <section className="card">
            <h2>คอร์สและความคืบหน้า</h2>
            {!courses.length ? <p className="small muted">ยังไม่ได้ลงคอร์ส</p> : (
              <ul className="list">
                {courses.map((c) => {
                  const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
                  return (
                    <li key={c.id}>
                      <div className="grow">
                        <Link href={`/teacher/courses/${c.id}`}><b>{c.title}</b></Link>
                        {c.status === "invited" && <span className="badge b-invited" style={{ marginLeft: 8 }}>รอตอบรับ</span>}
                        <div className="progress" style={{ marginTop: 6 }}><span style={{ width: `${pct}%` }} /></div>
                        <p className="small muted">เรียนจบ {c.done}/{c.total} บท ({pct}%)</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>คาบเรียน</h2>
            {!all.length ? <p className="small muted">ยังไม่มีการจอง</p> : (
              <ul className="list">
                {[...upcoming, ...past].map((x) => (
                  <li key={x.id} style={{ display: "block" }}>
                    <Link href={`/teacher/schedule?slot=${x.id}`}><b>{thRange(x.starts_at, x.ends_at)}</b></Link>
                    {new Date(x.ends_at) > now ? <span className="badge b-ready" style={{ marginLeft: 8 }}>กำลังจะถึง</span>
                      : x.attended === null ? <span className="badge" style={{ marginLeft: 8 }}>ยังไม่บันทึก</span>
                      : <span className={`badge ${x.attended ? "b-taught" : "b-pending"}`} style={{ marginLeft: 8 }}>{x.attended ? "มาเรียน" : "ขาด"}</span>}
                    {x.topic && <p className="small muted">อยากฝึก: {x.topic}</p>}
                    {x.report && <p className="small content">{x.report}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>การชำระเงิน</h2>
            {!pays?.length ? <p className="small muted">ยังไม่มีรายการ</p> : (
              <ul className="list">
                {pays.map((p) => (
                  <li key={p.id}>
                    <span className="grow">{(p.courses as unknown as { title: string } | null)?.title} · {baht(p.amount_thb)}</span>
                    <span className={`badge ${p.status === "approved" ? "b-taught" : "b-pending"}`}>{PAY[p.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div>
          <form className="card stack" action={saveStudentNotes}>
            <h2>บันทึกของครู</h2>
            <input type="hidden" name="student_id" value={id} />
            <textarea name="notes" defaultValue={note?.notes ?? ""} placeholder="จุดแข็ง จุดที่ต้องฝึก สไตล์การเรียน… (นักเรียนไม่เห็น)" />
            <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึก</button>
          </form>

          <section className="card stack">
            <h2>ใบประกาศนียบัตร</h2>
            {certs?.map((c) => (
              <div key={c.id} className="row">
                <Link className="grow" href={`/certificates/${c.code}`}>🎓 {c.course_title}</Link>
                <ActionButton className="btn btn-danger btn-sm" confirmText="ยกเลิกใบประกาศนี้?" action={revokeCertificate.bind(null, c.id, id)}>ยกเลิก</ActionButton>
              </div>
            ))}
            {eligible.length ? (
              <form className="stack" action={issueCertificate}>
                <input type="hidden" name="student_id" value={id} />
                <label>คอร์ส
                  <select name="course_id" required>
                    {eligible.map((c) => <option key={c.id} value={c.id}>{c.title} ({c.done}/{c.total})</option>)}
                  </select>
                </label>
                <label>ชื่อบนใบประกาศ (ภาษาอังกฤษ)<input name="student_name" required defaultValue={s.full_name} /></label>
                <button className="btn btn-pink">ออกใบประกาศ</button>
              </form>
            ) : <p className="small muted">ออกใบประกาศได้เมื่อมีคอร์สที่เรียนอยู่</p>}
          </section>

          <section className="card">
            <h2>ผู้ปกครอง</h2>
            {!links?.length ? <p className="small muted">ยังไม่ได้เชื่อม</p> : links.map((l) => {
              const p = l.profiles as unknown as { full_name: string; email: string; phone: string } | null;
              return <p key={l.parent_id} className="small"><b>{p?.full_name || p?.email}</b> {p?.phone}</p>;
            })}
          </section>
        </div>
      </div>
    </>
  );
}
