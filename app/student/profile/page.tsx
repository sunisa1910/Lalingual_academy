import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import Avatar from "@/components/Avatar";
import AvatarUpload from "@/components/AvatarUpload";
import LatestNotifications from "@/components/LatestNotifications";
import TodaySchedule from "@/components/TodaySchedule";
import { baht } from "@/lib/labels";
import { thRange } from "@/lib/time";
import { todayItems } from "@/lib/today";
import CalendarFeed from "@/components/CalendarFeed";
import { resetFamilyCode, updateMyProfile } from "@/app/actions/account";

export const dynamic = "force-dynamic";

export default async function StudentProfile() {
  const { supabase, profile } = await requireProfile("student");
  const [{ data: me }, { data: certs }, { data: parents }, { data: upcoming }, { data: balance }, { data: orders }, today] = await Promise.all([
    supabase.from("profiles").select("full_name, nickname, phone, line_id, school_level, learning_goal, avatar_path, family_code, calendar_token").eq("id", profile.id).single(),
    supabase.from("certificates").select("code, course_title, issued_on").eq("student_id", profile.id).order("issued_on", { ascending: false }),
    supabase.from("parent_links").select("parent_id").eq("student_id", profile.id),
    supabase.from("class_slots").select("id, starts_at, ends_at, c:courses!class_slots_for_course_fkey(title)").eq("student_id", profile.id)
      .eq("status", "booked").gt("starts_at", new Date().toISOString()).order("starts_at").limit(5),
    supabase.rpc("class_balance"),
    supabase.from("orders").select("id, amount_thb, status, created_at, courses(title)").eq("student_id", profile.id)
      .in("status", ["paid", "review"]).order("created_at", { ascending: false }).limit(10),
    todayItems(supabase, false),
  ]);

  return (
    <>
      <div className="page-head">
        <div className="phead">
          <Avatar path={me?.avatar_path} name={me?.nickname || me?.full_name || profile.email} size={84} />
          <div><h1>{me?.nickname || me?.full_name || profile.email}</h1><p>{me?.school_level || "โปรไฟล์ของฉัน"}</p></div>
        </div>
        <Link className="btn btn-pink" href="/student/schedule">จองคาบเรียน</Link>
      </div>
      <div className="cols">
        <div>
          <TodaySchedule items={today} />
          <section className="card">
            <h2>คาบเรียนของฉัน</h2>
            {(balance as { course_id: string; title: string; total: number; used: number }[] | null)?.map((b) => (
              <div key={b.course_id} style={{ marginBottom: 12 }}>
                <p className="row"><span className="grow">{b.title}</span><b>เหลือจองได้ {Math.max(0, b.total - b.used)} จาก {b.total} คาบ</b></p>
                <div className="progress"><span style={{ width: `${Math.min(100, (b.used / b.total) * 100)}%` }} /></div>
              </div>
            ))}
            {!upcoming?.length ? <p className="small muted">ยังไม่มีคาบที่จะถึง</p> : (
              <ul className="list">
                {upcoming.map((u) => (
                  <li key={u.id}><b className="grow">{thRange(u.starts_at, u.ends_at)}</b><span className="small muted">{(u.c as unknown as { title: string } | null)?.title}</span></li>
                ))}
              </ul>
            )}
          </section>
          <form className="card stack" action={updateMyProfile}>
            <h2 style={{ margin: 0 }}>ข้อมูลส่วนตัว</h2>
            <p className="small muted">ช่วยให้ครูเตรียมการสอนให้เหมาะกับคุณ</p>
            <AvatarUpload userId={profile.id} />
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
          {!!orders?.length && (
            <section className="card">
              <h2>การชำระเงิน</h2>
              <ul className="list small">
                {orders.map((o) => (
                  <li key={o.id}><Link className="grow" href={`/student/orders/${o.id}`}>{(o.courses as unknown as { title: string } | null)?.title}</Link><b>{baht(o.amount_thb)}</b>
                    <span className={`badge ${o.status === "paid" ? "b-taught" : "b-pending"}`}>{o.status === "paid" ? "ชำระแล้ว" : "รอตรวจสลิป"}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div>
          <LatestNotifications supabase={supabase} userId={profile.id} />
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
