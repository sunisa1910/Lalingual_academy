import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { STATUS_LABEL, fmtDate } from "@/lib/labels";
import ActionButton from "@/components/ActionButton";
import { setAccountStatus } from "./actions";

const ROLE: Record<string, string> = { student: "นักเรียน", parent: "ผู้ปกครอง", teacher: "ครู" };

export default async function TeacherHome() {
  const { supabase, profile } = await requireProfile("teacher");
  const [{ data: pending }, { data: courses }, { data: upcoming }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role, created_at").eq("status", "pending").order("created_at"),
    supabase.from("courses").select("id, title, level, lessons(status), enrollments(status)").order("created_at", { ascending: false }),
    supabase.from("lessons").select("id, title, scheduled_at, status, courses(title)")
      .gte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(5),
  ]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>สวัสดี {profile.full_name || "คุณครู"}</h1>
          <p>ภาพรวมการสอนวันนี้</p>
        </div>
        <Link className="btn btn-pink" href="/teacher/courses#new">+ สร้างหลักสูตร</Link>
      </div>

      <div className="cols">
        <div>
          <section className="card">
            <h2>หลักสูตรทั้งหมด</h2>
            {!courses?.length ? <p className="empty">ยังไม่มีหลักสูตร เริ่มสร้างหลักสูตรแรกได้เลย</p> : (
              <ul className="list">
                {courses.map((c) => {
                  const total = c.lessons.length;
                  const taught = c.lessons.filter((l) => l.status === "taught").length;
                  const students = c.enrollments.filter((e) => e.status !== "removed").length;
                  return (
                    <li key={c.id}>
                      <div className="grow">
                        <Link href={`/teacher/courses/${c.id}`}><b>{c.title}</b></Link>
                        <p className="small muted">{c.level} · {total} บทเรียน · นักเรียน {students} คน</p>
                      </div>
                      <div style={{ width: 160 }}>
                        <div className="progress"><span style={{ width: `${total ? (taught / total) * 100 : 0}%` }} /></div>
                        <p className="small muted">สอนแล้ว {taught}/{total}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div>
          <section className="card">
            <h2>รออนุมัติ {pending?.length ? `(${pending.length})` : ""}</h2>
            {!pending?.length ? <p className="small muted">ไม่มีบัญชีรออนุมัติ</p> : (
              <ul className="list">
                {pending.map((p) => (
                  <li key={p.id}>
                    <div className="grow">
                      <b>{p.full_name || p.email}</b> <span className="badge">{ROLE[p.role]}</span>
                      <p className="small muted">{p.email}</p>
                    </div>
                    <div className="row">
                      <ActionButton className="btn btn-navy btn-sm" action={setAccountStatus.bind(null, p.id, "approved")}>อนุมัติ</ActionButton>
                      <ActionButton className="btn btn-danger btn-sm" confirmText="ปฏิเสธบัญชีนี้?" action={setAccountStatus.bind(null, p.id, "rejected")}>ปฏิเสธ</ActionButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>คาบเรียนที่จะถึง</h2>
            {!upcoming?.length ? <p className="small muted">ยังไม่มีคาบที่ตั้งเวลาไว้</p> : (
              <ul className="list">
                {upcoming.map((l) => (
                  <li key={l.id}>
                    <div className="grow">
                      <Link href={`/teacher/lessons/${l.id}`}><b>{l.title}</b></Link>
                      <p className="small muted">{(l.courses as unknown as { title: string } | null)?.title} · {fmtDate(l.scheduled_at)}</p>
                    </div>
                    <span className={`badge b-${l.status}`}>{STATUS_LABEL[l.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
