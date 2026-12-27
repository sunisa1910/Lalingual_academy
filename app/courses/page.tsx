import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import PublicBar from "@/components/PublicBar";
import CourseTags from "@/components/CourseTags";
import { baht } from "@/lib/labels";
import { AGE_BANDS, LEVELS, SKILLS, TRACKS, ageBand, levelIndex } from "@/lib/course-catalog";

export const metadata: Metadata = { title: "คอร์สออนไลน์ | lalingual Academy" };
export const dynamic = "force-dynamic";

type SP = { age?: string; track?: string; level?: string; skill?: string };

export default async function Catalogue({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: courses } = await supabase
    .from("courses")
    .select("id, title, subtitle, level, description, price_thb, track, age_min, age_max, level_from, level_to, skills, format, duration_weeks, minutes_per_lesson")
    .eq("is_published", true).order("created_at", { ascending: false });

  const band = ageBand(sp.age);
  const li = levelIndex(sp.level);
  const list = (courses ?? []).filter((c) =>
    (!band || c.age_min == null || (c.age_min <= band.max && (c.age_max ?? 99) >= band.min)) &&
    (!sp.track || c.track === sp.track) &&
    (!sp.skill || c.skills?.includes(sp.skill)) &&
    (li < 0 || !c.level_from || (levelIndex(c.level_from) <= li && li <= levelIndex(c.level_to || c.level_from))));
  const filtered = !!(sp.age || sp.track || sp.level || sp.skill);

  const Select = ({ name, label, value, options }: { name: string; label: string; value?: string; options: { key: string; th: string }[] }) => (
    <label>{label}
      <select name={name} defaultValue={value ?? ""}>
        <option value="">ทั้งหมด</option>
        {options.map((o) => <option key={o.key} value={o.key}>{o.th}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <PublicBar />
      <main className="page">
        <div className="page-head">
          <div><h1>คอร์สออนไลน์</h1><p>ทุกวัย ทุกระดับ ทุกเป้าหมาย — ตั้งแต่โฟนิกส์สำหรับเด็ก ภาษาอังกฤษเสริมโรงเรียน การพูด จนถึง IELTS และภาษาอังกฤษเพื่อการทำงาน</p></div>
        </div>

        <form className="card filters" method="get" style={{ marginBottom: 18 }}>
          <Select name="age" label="ผู้เรียนอายุ" value={sp.age} options={AGE_BANDS} />
          <Select name="track" label="อยากเรียนเพื่อ" value={sp.track} options={TRACKS} />
          <Select name="level" label="ระดับตอนนี้" value={sp.level} options={LEVELS.map((l) => ({ key: l.key, th: l.label }))} />
          <Select name="skill" label="ทักษะที่อยากเน้น" value={sp.skill} options={SKILLS} />
          <div className="row">
            <button className="btn btn-pink">ค้นหาคอร์ส</button>
            {filtered && <Link className="btn btn-line" href="/courses">ล้าง</Link>}
          </div>
        </form>

        {!courses?.length ? <p className="empty">กำลังเตรียมคอร์ส เร็วๆ นี้</p> : !list.length ? (
          <p className="empty">ยังไม่มีคอร์สที่ตรงทุกเงื่อนไข ลองล้างตัวกรองบางข้อ หรือ <a href="https://m.me/lynportutor" target="_blank" rel="noopener">ทักครูหลิน</a> ให้ช่วยจัดคอร์สเฉพาะคุณ</p>
        ) : (
          <div className="grid">
            {list.map((c) => (
              <Link key={c.id} href={`/courses/${c.id}`} className="card stack" style={{ textDecoration: "none" }}>
                <CourseTags c={c} />
                <div><h2 style={{ margin: 0 }}>{c.title}</h2>{c.subtitle && <p className="muted small">{c.subtitle}</p>}</div>
                <p className="small muted" style={{ minHeight: 48 }}>{c.description.slice(0, 110)}{c.description.length > 110 ? "…" : ""}</p>
                <div className="row"><b className="grow" style={{ fontSize: "1.25rem", color: "var(--pink)" }}>{baht(c.price_thb)}</b><span className="btn btn-navy btn-sm">ดูรายละเอียด</span></div>
              </Link>
            ))}
          </div>
        )}

        <section className="card" style={{ marginTop: 28 }}>
          <h2>ไม่แน่ใจว่าอยู่ระดับไหน?</h2>
          <p className="small muted" style={{ marginBottom: 10 }}>เทียบระดับสากล (CEFR) กับการสอบที่คุ้นเคย </p>
          <Link className="btn btn-pink" href="/test" style={{ marginBottom: 12 }}>ทำแบบทดสอบวัดระดับฟรี</Link>
          <div style={{ overflowX: "auto" }}>
            <table className="levelmap">
              <thead><tr><th>ระดับ</th><th>ทำอะไรได้</th><th>เด็ก (Cambridge)</th><th>IELTS</th></tr></thead>
              <tbody>
                {LEVELS.map((l) => (
                  <tr key={l.key}><td><Link href={`/courses?level=${l.key}`}><b>{l.label}</b></Link></td><td>{l.th}</td><td>{l.kids}</td><td>{l.ielts}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
