import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createCourse } from "../actions";
import CourseTags from "@/components/CourseTags";

export default async function Courses() {
  const { supabase } = await requireProfile("teacher");
  const { data: courses } = await supabase
    .from("courses").select("id, title, subtitle, level, description, track, age_min, age_max, level_from, level_to, skills, format, is_published, lessons(status)").order("created_at", { ascending: false });

  return (
    <>
      <div className="page-head">
        <div><h1>หลักสูตร</h1><p>เลือกจากแม่แบบหรือสร้างเอง จัดเป็นหน่วย › บทเรียน และติดตามว่าสอนถึงไหนแล้ว</p></div>
        <Link className="btn btn-pink" href="/teacher/courses/templates">+ สร้างจากแม่แบบ</Link>
      </div>
      <div className="cols">
        <div className="grid">
          {!courses?.length && <p className="empty">ยังไม่มีหลักสูตร</p>}
          {courses?.map((c) => {
            const total = c.lessons.length, taught = c.lessons.filter((l) => l.status === "taught").length;
            return (
              <Link key={c.id} href={`/teacher/courses/${c.id}`} className="card" style={{ textDecoration: "none" }}>
                <CourseTags c={c} showSkills={false} />
                <h2 style={{ margin: "10px 0 2px" }}>{c.title}</h2>
                <p className="small"><b>{c.is_published ? "เปิดขาย" : "ร่าง"}</b>{c.subtitle ? ` · ${c.subtitle}` : ""}</p>
                <p className="small muted" style={{ minHeight: 44 }}>{c.description.slice(0, 90)}</p>
                <div className="progress" style={{ marginTop: 14 }}><span style={{ width: `${total ? (taught / total) * 100 : 0}%` }} /></div>
                <p className="small muted">สอนแล้ว {taught} จาก {total} บทเรียน</p>
              </Link>
            );
          })}
        </div>
        <form id="new" className="card stack" action={createCourse}>
          <h2>สร้างหลักสูตรเปล่า</h2>
          <p className="small muted">หรือ <Link href="/teacher/courses/templates">เริ่มจากแม่แบบ</Link> ซึ่งมีหน่วยและบทเรียนให้พร้อม</p>
          <label>ชื่อหลักสูตร<input name="title" required placeholder="เช่น IELTS Speaking 8 สัปดาห์" /></label>
          <label>ระดับ<input name="level" placeholder="เช่น B1–B2" /></label>
          <label>รายละเอียด<textarea name="description" placeholder="หลักสูตรนี้เหมาะกับใคร เรียนอะไรบ้าง" /></label>
          <button className="btn btn-pink">สร้างหลักสูตร</button>
        </form>
      </div>
    </>
  );
}
