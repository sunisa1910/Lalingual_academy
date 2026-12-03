import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PublicBar from "@/components/PublicBar";
import { baht } from "@/lib/labels";

export const dynamic = "force-dynamic";

export default async function CourseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses").select("id, title, level, description, price_thb").eq("id", id).eq("is_published", true).maybeSingle();
  if (!course) notFound();
  const { data: syllabus } = await supabase.rpc("course_syllabus", { course: id });

  // Already enrolled or paid?
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  let state: "none" | "enrolled" | "pending" = "none";
  if (uid) {
    const [{ data: enr }, { data: pay }] = await Promise.all([
      supabase.from("enrollments").select("status").match({ course_id: id, student_id: uid }).maybeSingle(),
      supabase.from("payments").select("id").match({ course_id: id, student_id: uid, status: "pending" }).limit(1),
    ]);
    if (enr && enr.status !== "removed") state = "enrolled";
    else if (pay?.length) state = "pending";
  }

  return (
    <>
      <PublicBar />
      <main className="page">
        <p className="crumb"><Link href="/courses">คอร์สออนไลน์</Link> / {course.title}</p>
        <div className="cols">
          <article className="card stack">
            <span className="badge" style={{ justifySelf: "start" }}>{course.level || "ทุกระดับ"}</span>
            <h1>{course.title}</h1>
            <p className="content">{course.description}</p>
            <h2 style={{ marginTop: 10 }}>บทเรียนในคอร์ส ({syllabus?.length ?? 0} บท)</h2>
            {syllabus?.length ? (
              <ol className="list">
                {syllabus.map((l: { lesson_position: number; title: string }, i: number) => (
                  <li key={i}><span className="badge" style={{ minWidth: 34, textAlign: "center" }}>{i + 1}</span><span className="grow">{l.title}</span></li>
                ))}
              </ol>
            ) : <p className="small muted">ครูกำลังเพิ่มบทเรียน</p>}
          </article>

          <aside className="card stack" style={{ position: "sticky", top: 86 }}>
            <p className="small muted">ราคาคอร์ส</p>
            <p style={{ fontFamily: "var(--head)", fontSize: "2.2rem", fontWeight: 800, color: "var(--pink)", lineHeight: 1 }}>{baht(course.price_thb)}</p>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
              <li>เรียนสดออนไลน์กับครูหลิน</li>
              <li>เอกสารประกอบทุกบท</li>
              <li>ติดตามความคืบหน้าได้ทั้งนักเรียนและผู้ปกครอง</li>
            </ul>
            {state === "enrolled" ? (
              <Link className="btn btn-navy" href={`/student/courses/${id}`}>ไปที่คอร์สของฉัน</Link>
            ) : state === "pending" ? (
              <p className="note">ส่งสลิปแล้ว รอครูยืนยันการชำระเงิน</p>
            ) : uid ? (
              <Link className="btn btn-pink" href={`/student/checkout/${id}`}>ซื้อคอร์สนี้</Link>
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
