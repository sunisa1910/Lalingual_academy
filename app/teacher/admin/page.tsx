import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import CampaignLink from "@/components/CampaignLink";
import { saveSystem } from "./actions";

export const dynamic = "force-dynamic";

type Summary = {
  students_total: number; students_active: number; students_new: number; parents_total: number; tests: number;
  orders_paid: number; revenue_thb: number; revenue_total_thb: number; slips_waiting: number;
  classes_done: number; classes_missed: number; classes_upcoming: number;
  months: { month: string; revenue_thb: number; orders: number }[];
  courses: { id: string; title: string; price_thb: number; sold: number; revenue_thb: number }[];
  campaigns: { source: string; campaign: string; signups: number; tests: number; buyers: number; revenue_thb: number }[];
};
const thb = (n: number) => `฿${n.toLocaleString("th-TH")}`;
const RANGES = [7, 30, 90, 365];

export default async function Admin({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { supabase, profile } = await requireProfile("teacher");
  if (profile.role !== "manager") redirect("/teacher");
  const d = Number((await searchParams).days);
  const days = RANGES.includes(d) ? d : 30;
  const [{ data, error }, { data: sys }] = await Promise.all([
    supabase.rpc("admin_summary", { days }), supabase.from("app_settings").select("selling_open, book_ahead_hours, cancel_hours").maybeSingle(),
  ]);
  const s = data as Summary | null;
  if (error || !s) return <p className="note err">โหลดตัวเลขไม่สำเร็จ ฐานข้อมูลยังไม่พร้อม</p>;
  const peak = Math.max(1, ...s.months.map((m) => m.revenue_thb));
  const sold = s.courses.filter((c) => c.sold);
  const ready = !!process.env.MARKETING_CONNECT_KEY && !!process.env.SUPABASE_SECRET_KEY;

  return (
    <>
      <div className="page-head">
        <div><h1>ผู้ดูแลระบบ</h1><p>ตัวเลขธุรกิจ ราคา และการตั้งค่า เห็นเฉพาะผู้จัดการ</p></div>
        <div className="row">
          <Link className="btn btn-pink" href="/teacher/admin/prices">ปรับราคาคอร์ส</Link>
          <Link className="btn btn-line" href="/teacher/team">สิทธิ์ผู้ใช้</Link>
        </div>
      </div>
      <div className="chips" style={{ marginBottom: 14 }}>
        {RANGES.map((r) => <Link key={r} className={r === days ? "on" : ""} href={`/teacher/admin?days=${r}`}>{r === 365 ? "1 ปี" : `${r} วัน`}</Link>)}
      </div>
      {!!s.slips_waiting && <p className="note" style={{ marginBottom: 14 }}><Link href="/teacher/payments">มีสลิปรอตรวจ {s.slips_waiting} รายการ</Link></p>}

      <div className="stats">
        <div className="stat"><b>{thb(s.revenue_thb)}</b><span>รายได้ {days} วัน · ทั้งหมด {thb(s.revenue_total_thb)}</span></div>
        <div className="stat"><b>{s.orders_paid}</b><span>คำสั่งซื้อที่จ่ายแล้ว</span></div>
        <div className="stat"><b>{s.students_total}</b><span>นักเรียนทั้งหมด · ใหม่ {s.students_new}</span></div>
        <div className="stat"><b>{s.students_active}</b><span>นักเรียนที่มีคอร์ส</span></div>
        <div className="stat"><b>{s.tests}</b><span>ทำแบบทดสอบวัดระดับ</span></div>
        <div className="stat"><b>{s.classes_done}</b><span>คาบที่ผ่านมา · ขาด {s.classes_missed} · จองไว้ {s.classes_upcoming}</span></div>
      </div>

      <div className="cols">
        <div>
          <section className="card">
            <h2>รายได้ 6 เดือน</h2>
            {s.months.map((m) => (
              <div key={m.month} style={{ marginBottom: 10 }}>
                <p className="row small"><span className="grow">{new Date(`${m.month}-15`).toLocaleDateString("th-TH", { month: "long", year: "numeric" })}</span><b>{thb(m.revenue_thb)}</b><span className="muted">{m.orders} รายการ</span></p>
                <div className="progress"><span style={{ width: `${(m.revenue_thb / peak) * 100}%` }} /></div>
              </div>
            ))}
          </section>
          <section className="card">
            <h2>แคมเปญพาใครมาบ้าง</h2>
            {!s.campaigns.length ? <p className="empty">ยังไม่มีข้อมูล สร้างลิงก์แคมเปญแล้วนำไปโพสต์ได้เลย</p> : (
              <div style={{ overflowX: "auto" }}><table className="levelmap">
                <thead><tr><th>แคมเปญ</th><th>วัดระดับ</th><th>สมัคร</th><th>ซื้อ</th><th>รายได้</th></tr></thead>
                <tbody>{s.campaigns.map((c) => (
                  <tr key={c.source + "|" + c.campaign}><td><b>{c.campaign || (c.source ? "ไม่ระบุแคมเปญ" : "เข้ามาเอง / ไม่ทราบ")}</b>{c.source && <><br /><span className="muted">{c.source}</span></>}</td>
                    <td>{c.tests}</td><td>{c.signups}</td><td>{c.buyers}</td><td>{thb(c.revenue_thb)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </section>
          <section className="card">
            <h2>คอร์สขายดี</h2>
            {!sold.length ? <p className="small muted">ยังไม่มียอดขายในช่วงนี้</p> : (
              <ul className="list">{sold.slice(0, 10).map((c) => <li key={c.id}><Link className="grow" href={`/teacher/courses/${c.id}`}>{c.title}</Link><span className="small muted">{c.sold} ครั้ง</span><b>{thb(c.revenue_thb)}</b></li>)}</ul>
            )}
          </section>
        </div>
        <div>
          <form className="card stack" action={saveSystem}>
            <h2 style={{ margin: 0 }}>ตั้งค่าระบบ</h2>
            <label className="check"><input type="checkbox" name="selling_open" defaultChecked={sys?.selling_open} /> เปิดรับคำสั่งซื้อ</label>
            <label>จองล่วงหน้าอย่างน้อย (ชั่วโมง)<input name="book_ahead_hours" type="number" min={0} max={168} required defaultValue={sys?.book_ahead_hours} /></label>
            <label>ยกเลิกเองได้ก่อนเรียน (ชั่วโมง)<input name="cancel_hours" type="number" min={0} max={168} required defaultValue={sys?.cancel_hours} /></label>
            <button className="btn btn-navy">บันทึก</button>
            <p className="small"><Link href="/teacher/settings">บัญชีรับเงินและ Stripe</Link></p>
          </form>
          <section className="card stack"><h2 style={{ margin: 0 }}>ลิงก์แคมเปญ</h2><CampaignLink courses={s.courses.map(({ id, title }) => ({ id, title }))} /></section>
          <section className="card stack">
            <h2 style={{ margin: 0 }}>aicandoall {ready ? <span className="badge b-taught">พร้อมให้ดึงข้อมูล</span> : <span className="badge b-pending">รอใส่กุญแจ</span>}</h2>
            <p className="small muted">งานการตลาดทำใน aicandoall ที่เดียว ที่นี่ส่งให้เฉพาะยอดรวมต่อแคมเปญ ไม่มีชื่อหรือข้อมูลติดต่อนักเรียน</p>
            <a className="btn btn-line" href="https://aicandoall.com/app" target="_blank" rel="noopener">เปิด aicandoall</a>
          </section>
        </div>
      </div>
    </>
  );
}
