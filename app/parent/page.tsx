import { requireProfile } from "@/lib/auth";
import { fmtDate } from "@/lib/labels";

export default async function ParentHome() {
  const { supabase, profile } = await requireProfile("parent");
  const { data: links } = await supabase.from("parent_links").select("student_id, profiles!parent_links_student_id_fkey(full_name, email)").eq("parent_id", profile.id);

  const children = await Promise.all((links ?? []).map(async (l) => {
    const kid = l.profiles as unknown as { full_name: string; email: string } | null;
    const [{ data: enr }, { data: prog }] = await Promise.all([
      supabase.from("enrollments").select("status, courses(id, title, level, lessons(id, title, position, scheduled_at))").eq("student_id", l.student_id).neq("status", "removed"),
      supabase.from("lesson_progress").select("lesson_id, completed_at").eq("student_id", l.student_id),
    ]);
    return { id: l.student_id, name: kid?.full_name || kid?.email || "", enr: enr ?? [], prog: prog ?? [] };
  }));

  return (
    <>
      <div className="page-head"><div><h1>สวัสดีคุณ {profile.full_name}</h1><p>ติดตามการเรียนของลูกได้ที่นี่</p></div></div>
      {!children.length && (
        <p className="empty">ยังไม่ได้เชื่อมบัญชีกับนักเรียน แจ้งครูหลินทาง Messenger ว่าลูกชื่ออะไร ครูจะเชื่อมบัญชีให้ค่ะ</p>
      )}
      {children.map((k) => (
        <section key={k.id} className="card">
          <h2>{k.name}</h2>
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
