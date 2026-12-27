import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PublicBar from "@/components/PublicBar";
import { baht } from "@/lib/labels";
import Avatar from "@/components/Avatar";
import CourseTags from "@/components/CourseTags";
import { format, skill, track, ageRange } from "@/lib/course-catalog";

export const dynamic = "force-dynamic";

export default async function CourseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses").select("id, title, subtitle, level, description, price_thb, track, age_min, age_max, level_from, level_to, skills, format, minutes_per_lesson, duration_weeks, outcomes").eq("id", id).eq("is_published", true).maybeSingle();
  if (!course) notFound();
  const { data: outline } = await supabase.rpc("course_outline", { course: id });
  type Row = { unit_position: number | null; unit_title: string | null; unit_goal: string | null; lesson_position: number; lesson_title: string };
  const rows = (outline ?? []) as Row[];
  const groups: { title: string | null; goal: string | null; lessons: string[] }[] = [];
  for (const r of rows) {
    const last = groups.at(-1);
    if (last && last.title === r.unit_title) last.lessons.push(r.lesson_title);
    else groups.push({ title: r.unit_title, goal: r.unit_goal, lessons: [r.lesson_title] });
  }

  const { data: cards } = await supabase.rpc("teacher_card");
  const t = (cards as { full_name: string; headline: string; bio: string; qualifications: string; avatar_path: string }[] | null)?.[0];

  // Already enrolled or paid?
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  let rebuy = false;
  let state: "none" | "enrolled" | "pending" = "none";
  if (uid) {
    const [{ data: enr }, { data: pay }] = await Promise.all([
      supabase.from("enrollments").select("status, class_credits").match({ course_id: id, student_id: uid }).maybeSingle(),
      supabase.from("orders").select("id").match({ course_id: id, student_id: uid, status: "review" }).limit(1),
    ]);
    if (enr && enr.status !== "removed") { state = "enrolled"; rebuy = enr.class_credits !== null && course.price_thb > 0; }
    else if (pay?.length) state = "pending";
  }

  return (
    <>
      <PublicBar />
      <main className="page">
        <p className="crumb"><Link href="/courses">คอร์สออนไลน์</Link> / {course.title}</p>
        <div className="cols">
          <article className="card stack">
            <CourseTags c={course} />
            <h1>{course.title}</h1>
            {course.subtitle && <p className="muted" style={{ marginTop: -6 }}>{course.subtitle}</p>}
            <p className="content">{course.description}</p>
            {!!course.outcomes?.length && (
              <div className="note">
                <b>เรียนจบแล้วทำอะไรได้</b>
                <ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>{course.outcomes.map((o: string) => <li key={o}>{o}</li>)}</ul>
              </div>
            )}
            <h2 style={{ marginTop: 10 }}>โครงสร้างคอร์ส ({rows.length} บท)</h2>
            {!rows.length ? <p className="small muted">ครูกำลังเพิ่มบทเรียน</p> : groups.map((g, gi) => (
              <div key={gi} className="unit">
                {g.title && <div className="unit-h"><span className="n">Unit {gi + 1}</span><b>{g.title}</b>{g.goal && <span className="small muted">— {g.goal}</span>}</div>}
                <ol className="small" style={{ margin: "6px 0 0", paddingLeft: 22 }}>{g.lessons.map((l, i) => <li key={i}>{l}</li>)}</ol>
              </div>
            ))}
            {t && (t.headline || t.bio) && (
              <div className="row" style={{ borderTop: "1px solid var(--rule)", paddingTop: 16, alignItems: "flex-start", flexWrap: "nowrap" }}>
                <Avatar path={t.avatar_path} name={t.full_name} size={64} fallback="/images/tutor.jpg" />
                <div><b>{t.full_name}</b>{t.headline && <p className="small muted">{t.headline}</p>}<p className="small content">{t.bio}</p></div>
              </div>
            )}
          </article>

          <aside className="card stack" style={{ position: "sticky", top: 86 }}>
            <p className="small muted">ราคาคอร์ส</p>
            <p style={{ fontFamily: "var(--head)", fontSize: "2.2rem", fontWeight: 800, color: "var(--pink)", lineHeight: 1 }}>{baht(course.price_thb)}</p>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
              <li>เหมาะกับ: {ageRange(course.age_min, course.age_max)}{track(course.track) ? ` · ${track(course.track)!.th}` : ""}</li>
              <li>{format(course.format)?.th ?? "เรียนสดออนไลน์"} · {rows.length} บท × {course.minutes_per_lesson} นาที{course.duration_weeks ? ` · ประมาณ ${course.duration_weeks} สัปดาห์` : ""}</li>
              {!!course.skills?.length && <li>เน้น: {course.skills.map((k: string) => skill(k)?.th ?? k).join(", ")}</li>}
              <li>เรียนสดออนไลน์กับครูหลิน</li>
              <li>เอกสารประกอบทุกบท</li>
              <li>ติดตามความคืบหน้าได้ทั้งนักเรียนและผู้ปกครอง</li>
            </ul>
            {state === "enrolled" ? (
              <>
                <Link className="btn btn-navy" href={`/student/courses/${id}`}>ไปที่คอร์สของฉัน</Link>
                {rebuy && <Link className="btn btn-line" href={`/student/checkout/${id}`}>ซื้อคาบเรียนเพิ่มอีกรอบ</Link>}
              </>
            ) : state === "pending" ? (
              <p className="note">ส่งสลิปแล้ว รอครูยืนยันการชำระเงิน</p>
            ) : uid ? (
              <Link className="btn btn-pink" href={`/student/checkout/${id}`}>เลือกเวลาและซื้อคอร์ส</Link>
            ) : (
              <>
                <Link className="btn btn-pink" href={`/signup?next=/student/checkout/${id}`}>สมัครสมาชิกเพื่อซื้อคอร์ส</Link>
                <Link className="btn btn-line" href={`/login?next=/student/checkout/${id}`}>มีบัญชีแล้ว เข้าสู่ระบบ</Link>
              </>
            )}
            <p className="small muted">หรือรับคำเชิญจากครูโดยตรง ทัก <a href="https://m.me/lynportutor" target="_blank" rel="noopener">Messenger</a></p>
          </aside>
        </div>
      </main>
    </>
  );
}
