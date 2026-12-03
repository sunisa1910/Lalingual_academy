import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createCourse } from "../actions";

export default async function Courses() {
  const { supabase } = await requireProfile("teacher");
  const { data: courses } = await supabase
    .from("courses").select("id, title, level, description, lessons(status)").order("created_at", { ascending: false });

  return (
    <>
      <div className="page-head"><div><h1>หลักสูตร</h1><p>สร้างหลักสูตร แบ่งเป็นบทเรียน และติดตามว่าสอนถึงไหนแล้ว</p></div></div>
      <div className="cols">
        <div className="grid">
          {!courses?.length && <p className="empty">ยังไม่มีหลักสูตร</p>}
          {courses?.map((c) => {
            const total = c.lessons.length, taught = c.lessons.filter((l) => l.status === "taught").length;
            return (
              <Link key={c.id} href={`/teacher/courses/${c.id}`} className="card" style={{ textDecoration: "none" }}>
                <span className="badge">{c.level || "ทุกระดับ"}</span>
                <h2 style={{ margin: "10px 0 6px" }}>{c.title}</h2>
                <p className="small muted" style={{ minHeight: 44 }}>{c.description.slice(0, 90)}</p>
                <div className="progress" style={{ marginTop: 14 }}><span style={{ width: `${total ? (taught / total) * 100 : 0}%` }} /></div>
                <p className="small muted">สอนแล้ว {taught} จาก {total} บทเรียน</p>
              </Link>
            );
          })}
        </div>
        <form id="new" className="card stack" action={createCourse}>
          <h2>สร้างหลักสูตรใหม่</h2>
          <label>ชื่อหลักสูตร<input name="title" required placeholder="เช่น IELTS Speaking 8 สัปดาห์" /></label>
          <label>ระดับ<input name="level" placeholder="เช่น B1–B2" /></label>
          <label>รายละเอียด<textarea name="description" placeholder="หลักสูตรนี้เหมาะกับใคร เรียนอะไรบ้าง" /></label>
          <button className="btn btn-pink">สร้างหลักสูตร</button>
        </form>
      </div>
    </>
  );
}
