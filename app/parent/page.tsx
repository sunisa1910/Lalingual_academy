import { requireProfile } from "@/lib/auth";
import Link from "next/link";
import { fmtDate } from "@/lib/labels";
import { thRange } from "@/lib/time";
import { linkChild } from "./actions";

export const dynamic = "force-dynamic";

export default async function ParentHome({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireProfile("parent");
  const { data: links } = await supabase.from("parent_links").select("student_id, profiles!parent_links_student_id_fkey(full_name, email)").eq("parent_id", profile.id);

  const children = await Promise.all((links ?? []).map(async (l) => {
    const kid = l.profiles as unknown as { full_name: string; email: string } | null;
    const [{ data: enr }, { data: prog }, { data: slots }, { data: certs }] = await Promise.all([
      supabase.from("enrollments").select("status, courses(id, title, level, lessons(id, title, position, scheduled_at))").eq("student_id", l.student_id).neq("status", "removed"),
      supabase.from("lesson_progress").select("lesson_id, completed_at").eq("student_id", l.student_id),
      supabase.from("class_slots").select("id, starts_at, ends_at, report, attended").eq("student_id", l.student_id)
        .eq("status", "booked").order("starts_at", { ascending: false }).limit(20),
      supabase.from("certificates").select("code, course_title").eq("student_id", l.student_id),
    ]);
    const now = new Date();
    const all = slots ?? [];
    return {
      id: l.student_id, name: kid?.full_name || kid?.email || "", enr: enr ?? [], prog: prog ?? [], certs: certs ?? [],
      next: all.filter((s) => new Date(s.ends_at) > now).reverse(),
      reports: all.filter((s) => new Date(s.ends_at) <= now && (s.report || s.attended !== null)).slice(0, 3),
      attended: all.filter((s) => s.attended === true).length,
      missed: all.filter((s) => s.attended === false).length,
    };
  }));

  return (
    <>
      <div className="page-head">
        <div><h1>สวัสดีคุณ {profile.full_name}</h1><p>ติดตามการเรียนของลูกได้ที่นี่ การจอง สรุปหลังเรียน และความคืบหน้าจะแจ้งเตือนที่ 🔔</p></div>
        <Link className="btn btn-pink" href="/parent/schedule">จองคาบเรียนให้ลูก</Link>
      </div>
      {sp.ok && <p className="note" style={{ marginBottom: 14, background: "#E3F5EC" }}>{sp.ok}</p>}
      {sp.err && <p className="note err" style={{ marginBottom: 14 }}>{sp.err}</p>}
      <form className="card row" action={linkChild} style={{ marginBottom: 18, alignItems: "end" }}>
        <label className="grow">เชื่อมบัญชีลูกด้วยรหัส 6 หลัก (ดูได้ในหน้าโปรไฟล์ของลูก)
          <input name="code" required maxLength={6} placeholder="เช่น A1B2C3" style={{ textTransform: "uppercase", letterSpacing: ".2em" }} />
        </label>
        <button className="btn btn-navy">เชื่อมบัญชี</button>
      </form>
      {!children.length && (
        <p className="empty">ยังไม่ได้เชื่อมบัญชีกับนักเรียน ใส่รหัสของลูกด้านบน หรือแจ้งครูหลินทาง Messenger ให้เชื่อมให้ค่ะ</p>
      )}
      {children.map((k) => (
        <section key={k.id} className="card">
          <h2>{k.name}</h2>
          <div className="stats">
            <div className="stat"><b>{k.next.length}</b><span>คาบที่จองไว้</span></div>
            <div className="stat"><b>{k.attended}</b><span>คาบที่มาเรียน</span></div>
            <div className="stat"><b>{k.missed}</b><span>คาบที่ขาด</span></div>
            <div className="stat"><b>{k.certs.length}</b><span>ใบประกาศ</span></div>
          </div>
          {!!k.next.length && <p className="note" style={{ marginBottom: 10 }}>คาบถัดไป: <b>{thRange(k.next[0].starts_at, k.next[0].ends_at)}</b></p>}
          {k.reports.map((r) => (
            <div key={r.id} className="small" style={{ borderLeft: "3px solid var(--pink)", paddingLeft: 10, margin: "8px 0" }}>
              <b>สรุปจากครู · {thRange(r.starts_at, r.ends_at)}</b>
              {r.attended !== null && <span className={`badge ${r.attended ? "b-taught" : "b-pending"}`} style={{ marginLeft: 8 }}>{r.attended ? "มาเรียน" : "ขาดเรียน"}</span>}
              <p className="content">{r.report}</p>
            </div>
          ))}
          {k.certs.map((c) => <Link key={c.code} className="btn btn-line btn-sm" style={{ marginRight: 8 }} href={`/certificates/${c.code}`}>🎓 {c.course_title}</Link>)}
          {!k.enr.length ? <p className="small muted">ยังไม่ได้ลงคอร์ส</p> : k.enr.map((e) => {
            const c = e.courses as unknown as { id: string; title: string; level: string; lessons: { id: string; title: string; position: number; scheduled_at: string | null }[] };
            if (!c) return null;
            const lessons = [...c.lessons].sort((a, b) => a.position - b.position);
            const doneMap = new Map(k.prog.map((p) => [p.lesson_id, p.completed_at]));
            const done = lessons.filter((l) => doneMap.has(l.id)).length;
            const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
            const upcoming = lessons.find((l) => l.scheduled_at && new Date(l.scheduled_at) > new Date());
            return (
              <div key={c.id} style={{ borderTop: "1px solid var(--rule)", paddingTop: 14, marginTop: 14 }}>
                <div className="row"><b className="grow">{c.title}</b><span className="badge">{c.level}</span></div>
                <div className="progress" style={{ margin: "10px 0 4px" }}><span style={{ width: `${pct}%` }} /></div>
                <p className="small muted">เรียนแล้ว {done}/{lessons.length} บท ({pct}%){upcoming ? ` · คาบถัดไป ${fmtDate(upcoming.scheduled_at)}` : ""}</p>
                <ul className="list small">
                  {lessons.map((l, i) => (
                    <li key={l.id} style={{ padding: "6px 0" }}>
                      <span className={`dot ${doneMap.has(l.id) ? "done" : ""}`}>{doneMap.has(l.id) ? "✓" : ""}</span>
                      <span className="grow">บทที่ {i + 1} · {l.title}</span>
                      {doneMap.has(l.id) && <span className="muted">{new Date(doneMap.get(l.id)!).toLocaleDateString("th-TH")}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
