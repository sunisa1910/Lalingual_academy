import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { studentCourses } from "@/lib/courses";
import ActionButton from "@/components/ActionButton";
import { acceptInvite } from "./actions";

export default async function StudentHome() {
  const { supabase, profile } = await requireProfile("student");
  const courses = await studentCourses(supabase, profile.id);
  const invites = courses.filter((c) => c.status === "invited");
  const active = courses.filter((c) => c.status === "active");
  const { data: pendingPays } = await supabase.from("payments").select("id, courses(title)").eq("student_id", profile.id).eq("status", "pending");

  return (
    <>
      <div className="page-head">
        <div><h1>สวัสดี {profile.full_name}</h1><p>เรียนต่อจากที่ค้างไว้ได้เลย</p></div>
        <Link className="btn btn-pink" href="/courses">ดูคอร์สทั้งหมด</Link>
      </div>

      {pendingPays?.map((p) => (
        <p key={p.id} className="note" style={{ marginBottom: 14 }}>
          รอครูยืนยันการชำระเงิน: <b>{(p.courses as unknown as { title: string } | null)?.title}</b>
        </p>
      ))}

      {invites.map((c) => (
        <section key={c.id} className="card" style={{ borderLeft: "5px solid var(--pink)", marginBottom: 18 }}>
          <div className="row">
            <div className="grow">
              <span className="badge b-invited">คำเชิญเข้าคอร์ส</span>
              <h2 style={{ margin: "8px 0 4px" }}>{c.title}</h2>
              <p className="small muted">{c.level} · {c.total} บทเรียน</p>
            </div>
            <ActionButton className="btn btn-pink" action={acceptInvite.bind(null, c.id)}>เข้าร่วมคอร์ส</ActionButton>
          </div>
        </section>
      ))}

      <h2 style={{ margin: "8px 0 14px" }}>คอร์สของฉัน</h2>
      {!active.length ? <p className="empty">ยังไม่มีคอร์ส <Link href="/courses">เลือกซื้อคอร์ส</Link> หรือรอคำเชิญจากครู</p> : (
        <div className="grid">
          {active.map((c) => {
            const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
            return (
              <article key={c.id} className="card stack">
                <span className="badge" style={{ justifySelf: "start" }}>{c.level || "ทุกระดับ"}</span>
                <h2>{c.title}</h2>
                <div>
                  <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                  <p className="small muted">เรียนแล้ว {c.done}/{c.total} บท ({pct}%)</p>
                </div>
                <div className="row">
                  {c.nextLessonId && <Link className="btn btn-pink" href={`/student/lessons/${c.nextLessonId}`}>{c.done ? "เรียนต่อ" : "เริ่มเรียน"}</Link>}
                  <Link className="btn btn-line" href={`/student/courses/${c.id}`}>ดูบทเรียนทั้งหมด</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
