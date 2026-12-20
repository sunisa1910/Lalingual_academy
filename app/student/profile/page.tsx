import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import CalendarFeed from "@/components/CalendarFeed";
import { resetFamilyCode, updateMyProfile } from "@/app/actions/account";

export const dynamic = "force-dynamic";

export default async function StudentProfile() {
  const { supabase, profile } = await requireProfile("student");
  const [{ data: me }, { data: certs }, { data: parents }] = await Promise.all([
    supabase.from("profiles").select("full_name, nickname, phone, line_id, school_level, learning_goal, family_code, calendar_token").eq("id", profile.id).single(),
    supabase.from("certificates").select("code, course_title, issued_on").eq("student_id", profile.id).order("issued_on", { ascending: false }),
    supabase.from("parent_links").select("parent_id").eq("student_id", profile.id),
  ]);

  return (
    <>
      <div className="page-head"><div><h1>โปรไฟล์ของฉัน</h1><p>ข้อมูลนี้ช่วยให้ครูเตรียมการสอนให้เหมาะกับคุณ</p></div></div>
      <div className="cols">
        <div>
          <form className="card stack" action={updateMyProfile}>
            <h2>ข้อมูลส่วนตัว</h2>
            <div className="row">
              <label style={{ flex: 2 }}>ชื่อ-นามสกุล<input name="full_name" defaultValue={me?.full_name} required /></label>
              <label style={{ flex: 1 }}>ชื่อเล่น<input name="nickname" defaultValue={me?.nickname} /></label>
            </div>
            <div className="row">
              <label style={{ flex: 1 }}>เบอร์โทร<input name="phone" inputMode="tel" defaultValue={me?.phone} /></label>
              <label style={{ flex: 1 }}>LINE ID<input name="line_id" defaultValue={me?.line_id} /></label>
            </div>
            <label>ระดับชั้น / อาชีพ<input name="school_level" defaultValue={me?.school_level} placeholder="เช่น ม.3, มหาวิทยาลัยปี 2, พนักงานบริษัท" /></label>
            <label>เป้าหมายการเรียน<textarea name="learning_goal" defaultValue={me?.learning_goal} placeholder="เช่น สอบ IELTS 6.5, พูดคุยกับลูกค้าต่างชาติได้มั่นใจ" style={{ minHeight: 80 }} /></label>
            <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึก</button>
          </form>

          <section className="card">
            <h2>ใบประกาศนียบัตร</h2>
            {!certs?.length ? <p className="small muted">เรียนจบคอร์สแล้วครูจะออกใบประกาศให้ที่นี่</p> : (
              <ul className="list">
                {certs.map((c) => (
                  <li key={c.code}>
                    <div className="grow"><b>{c.course_title}</b><p className="small muted">{new Date(c.issued_on).toLocaleDateString("th-TH", { dateStyle: "long" })}</p></div>
                    <Link className="btn btn-pink btn-sm" href={`/certificates/${c.code}`}>🎓 เปิด / พิมพ์</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div>
          <section className="card stack">
            <h2>รหัสเชื่อมผู้ปกครอง</h2>
            <p className="small muted">ส่งรหัสนี้ให้ผู้ปกครอง ผู้ปกครองสมัครบัญชีแบบ “ผู้ปกครอง” แล้วใส่รหัสนี้ เพื่อดูตารางเรียนและความคืบหน้าของคุณ</p>
            <span className="code" style={{ justifySelf: "start" }}>{me?.family_code}</span>
            <p className="small">เชื่อมแล้ว {parents?.length ?? 0} คน</p>
            <ActionButton confirmText="เปลี่ยนรหัส? รหัสเดิมจะใช้ไม่ได้ (ผู้ปกครองที่เชื่อมแล้วยังอยู่)" action={resetFamilyCode}>เปลี่ยนรหัส</ActionButton>
          </section>
          {me?.calendar_token && <CalendarFeed token={me.calendar_token} />}
        </div>
      </div>
    </>
  );
}
