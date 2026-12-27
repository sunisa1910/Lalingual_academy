import Link from "next/link";

export type OutlineLesson = { id: string; title: string; done: boolean; unit?: string | null };

export default function CourseOutline({
  courseId, title, lessons, current, base = "/student",
}: { courseId: string; title: string; lessons: OutlineLesson[]; current?: string; base?: string }) {
  const done = lessons.filter((l) => l.done).length;
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  return (
    <aside className="card" style={{ padding: 14 }}>
      <Link href={`${base}/courses/${courseId}`} style={{ textDecoration: "none" }}><h3 style={{ padding: "4px 6px" }}>{title}</h3></Link>
      <div style={{ padding: "8px 6px 12px" }}>
        <div className="progress"><span style={{ width: `${pct}%` }} /></div>
        <p className="small muted">เรียนแล้ว {done}/{lessons.length} บท</p>
      </div>
      <ol className="outline">
        {lessons.map((l, i) => (
          <li key={l.id}>
            {l.unit && l.unit !== lessons[i - 1]?.unit && <div className="outline-unit">{l.unit}</div>}
            <Link href={`${base}/lessons/${l.id}`} className={l.id === current ? "on" : ""} aria-current={l.id === current ? "page" : undefined}>
              <span className={`dot ${l.done ? "done" : ""}`} aria-label={l.done ? "เรียนแล้ว" : "ยังไม่เรียน"}>{l.done ? "✓" : ""}</span>
              <span><span className="small muted">บทที่ {i + 1}</span><br />{l.title}</span>
            </Link>
          </li>
        ))}
      </ol>
      {!lessons.length && <p className="small muted" style={{ padding: 8 }}>ครูยังไม่ได้เปิดบทเรียน</p>}
    </aside>
  );
}
