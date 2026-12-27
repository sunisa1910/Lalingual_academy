import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { AGE_BANDS, BLUEPRINTS, TRACKS, bandsFor, blueprintHours, format, lessonCount, suggestedPrice } from "@/lib/course-catalog";
import ActionButton from "@/components/ActionButton";
import CourseTags from "@/components/CourseTags";
import { createCourseFromTemplate } from "../../actions";

export default async function Templates({ searchParams }: { searchParams: Promise<{ track?: string; age?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireProfile("teacher");
  const { data: made } = await supabase.from("courses").select("template_key").neq("template_key", "");
  const used = new Set(made?.map((m) => m.template_key));

  const list = BLUEPRINTS.filter((b) =>
    (!sp.track || b.track === sp.track) &&
    (!sp.age || bandsFor(b.ages[0], b.ages[1]).some((x) => x.key === sp.age)));
  const href = (k: "track" | "age", v?: string) => {
    const q = new URLSearchParams({ ...(sp.track ? { track: sp.track } : {}), ...(sp.age ? { age: sp.age } : {}) });
    if (v) q.set(k, v); else q.delete(k);
    return `/teacher/courses/templates${q.size ? `?${q}` : ""}`;
  };

  return (
    <>
      <p className="crumb"><Link href="/teacher/courses">หลักสูตร</Link> / แม่แบบคอร์ส</p>
      <div className="page-head">
        <div><h1>แม่แบบคอร์ส</h1><p>{BLUEPRINTS.length} แม่แบบ ครอบคลุมทุกวัยและทุกเป้าหมาย กดสร้างแล้วจะได้คอร์สพร้อมหน่วยและบทเรียน แก้ไขต่อได้ทั้งหมด (ยังไม่เปิดขายจนกว่าครูจะเปิด)</p></div>
      </div>

      <section className="card stack" style={{ marginBottom: 18 }}>
        <div className="chips"><b className="small" style={{ alignSelf: "center" }}>เป้าหมาย:</b>
          <Link className={!sp.track ? "on" : ""} href={href("track")}>ทั้งหมด</Link>
          {TRACKS.map((t) => <Link key={t.key} className={sp.track === t.key ? "on" : ""} href={href("track", t.key)}>{t.th}</Link>)}
        </div>
        <div className="chips"><b className="small" style={{ alignSelf: "center" }}>อายุ:</b>
          <Link className={!sp.age ? "on" : ""} href={href("age")}>ทุกวัย</Link>
          {AGE_BANDS.map((a) => <Link key={a.key} className={sp.age === a.key ? "on" : ""} href={href("age", a.key)}>{a.th}</Link>)}
        </div>
      </section>

      {!list.length && <p className="empty">ไม่มีแม่แบบที่ตรงกับตัวกรอง</p>}
      <div className="grid">
        {list.map((b) => (
          <article key={b.key} className="card stack">
            <CourseTags c={{ track: b.track, age_min: b.ages[0], age_max: b.ages[1], level_from: b.levels[0], level_to: b.levels[1], skills: b.skills, format: b.format }} />
            <div><h2 style={{ margin: 0 }}>{b.title}</h2><p className="muted">{b.subtitle}</p></div>
            <p className="small">{b.description}</p>
            <p className="small muted">{b.units.length} หน่วย · {lessonCount(b)} บท · {b.minutes} นาที/บท · ~{b.weeks} สัปดาห์</p>
            <p><b style={{ color: "var(--pink)", fontSize: "1.2rem" }}>฿{suggestedPrice(b).toLocaleString("th-TH")}</b> <span className="small muted">ราคาแนะนำ{b.format === "group" ? "ต่อคน" : ""} · ฿{b.rate}/ชม. × {blueprintHours(b)} ชม. · {format(b.format)!.th}</span></p>
            <details className="bp">
              <summary>ดูโครงสร้างคอร์ส</summary>
              <ul className="small" style={{ paddingLeft: 18 }}>
                {b.outcomes.map((o) => <li key={o}>{o}</li>)}
              </ul>
              {b.units.map((u, i) => (
                <div key={u.title} className="small" style={{ marginTop: 8 }}>
                  <b>Unit {i + 1}: {u.title}</b> <span className="muted">— {u.goal}</span>
                  <ol style={{ margin: "4px 0", paddingLeft: 22 }}>{u.lessons.map((l) => <li key={l}>{l}</li>)}</ol>
                </div>
              ))}
            </details>
            <ActionButton className="btn btn-pink" action={createCourseFromTemplate.bind(null, b.key)}
              confirmText={used.has(b.key) ? "เคยสร้างคอร์สจากแม่แบบนี้แล้ว สร้างอีกคอร์สไหม?" : undefined}>
              {used.has(b.key) ? "สร้างอีกครั้ง" : "สร้างคอร์สจากแม่แบบนี้"}
            </ActionButton>
          </article>
        ))}
      </div>
    </>
  );
}
