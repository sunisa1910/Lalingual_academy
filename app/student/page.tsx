import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { studentCourses } from "@/lib/courses";
import ActionButton from "@/components/ActionButton";
import { acceptInvite } from "./actions";
import { thRange } from "@/lib/time";

export default async function StudentHome() {
  const { supabase, profile } = await requireProfile("student");
  const courses = await studentCourses(supabase, profile.id);
  const invites = courses.filter((c) => c.status === "invited");
  const active = courses.filter((c) => c.status === "active");
  const [{ data: pendingPays }, { data: next }, { data: certs }] = await Promise.all([
    supabase.from("orders").select("id, status, courses(title)").eq("student_id", profile.id).in("status", ["awaiting", "review"]).gt("hold_until", new Date().toISOString()),
    supabase.from("class_slots").select("id, starts_at, ends_at, topic").eq("student_id", profile.id).eq("status", "booked")
      .gt("ends_at", new Date().toISOString()).order("starts_at").limit(3),
    supabase.from("certificates").select("code, course_title").eq("student_id", profile.id),
  ]);
  const totalLessons = courses.reduce((n, c) => n + (c.status === "active" ? c.total : 0), 0);
  const doneLessons = courses.reduce((n, c) => n + (c.status === "active" ? c.done : 0), 0);

  return (
    <>
      <div className="page-head">
        <div><h1>สวัสดี {profile.full_name}</h1><p>เรียนต่อจากที่ค้างไว้ได้เลย</p></div>
        <div className="row">
          <Link className="btn btn-pink" href="/student/schedule">จองคาบเรียน</Link>
          <Link className="btn btn-line" href="/courses">ดูคอร์สทั้งหมด</Link>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><b>{active.length}</b><span>คอร์สที่เรียนอยู่</span></div>
        <div className="stat"><b>{doneLessons}/{totalLessons}</b><span>บทเรียนที่เรียนจบ</span></div>
        <div className="stat"><b>{next?.length ?? 0}</b><span>คาบที่จองไว้</span></div>
        <div className="stat"><b>{certs?.length ?? 0}</b><span>ใบประกาศ</span></div>
      </div>

      {!!next?.length && (
        <section className="card" style={{ marginBottom: 18 }}>
          <h2>คาบเรียนที่จะถึง</h2>
          <ul className="list">
            {next.map((s) => (
              <li key={s.id}>
                <div className="grow"><b>{thRange(s.starts_at, s.ends_at)}</b><p className="small muted">{s.topic || "คาบเรียนส่วนตัวกับครูหลิน"}</p></div>
                <Link className="btn btn-pink btn-sm" href={`/classroom/slot/${s.id}`}>เข้าห้องเรียน</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pendingPays?.map((p) => (
        <p key={p.id} className="note" style={{ marginBottom: 14 }}>
          <Link href={`/student/orders/${p.id}`}>{p.status === "review" ? "รอครูตรวจสลิป" : "รอชำระเงิน"}: <b>{(p.courses as unknown as { title: string } | null)?.title}</b></Link>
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
