import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import TodaySchedule from "@/components/TodaySchedule";
import { todayItems } from "@/lib/today";
import { STATUS_LABEL, fmtDate } from "@/lib/labels";

export default async function TeacherHome() {
  const { supabase, profile } = await requireProfile("teacher");
  const [{ data: pending }, { data: courses }, { data: upcoming }, today] = await Promise.all([
    supabase.from("payments").select("id, amount_thb, courses(title), profiles(full_name, email)").eq("status", "pending").order("created_at"),
    supabase.from("courses").select("id, title, level, lessons(status), enrollments(status)").order("created_at", { ascending: false }),
    supabase.from("lessons").select("id, title, scheduled_at, status, courses(title)")
      .gte("scheduled_at", new Date().toISOString()).order("scheduled_at").limit(5),
    todayItems(supabase, true),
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
          <TodaySchedule items={today} />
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
            <h2>สลิปรอตรวจ {pending?.length ? `(${pending.length})` : ""}</h2>
            {!pending?.length ? <p className="small muted">ไม่มีสลิปรอตรวจ</p> : (
              <ul className="list">
                {pending.map((p) => {
                  const who = p.profiles as unknown as { full_name: string; email: string } | null;
                  const c = p.courses as unknown as { title: string } | null;
                  return (
                    <li key={p.id}>
                      <div className="grow"><b>{who?.full_name || who?.email}</b><p className="small muted">{c?.title} · ฿{p.amount_thb.toLocaleString("th-TH")}</p></div>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link className="btn btn-navy btn-sm" href="/teacher/payments" style={{ marginTop: 10 }}>ไปตรวจสลิป</Link>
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
