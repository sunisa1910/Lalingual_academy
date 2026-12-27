import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { blueprint, format, suggestedPrice } from "@/lib/course-catalog";
import { savePrices } from "../actions";

export const dynamic = "force-dynamic";

export default async function Prices({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { supabase, profile } = await requireProfile("teacher");
  if (profile.role !== "manager") redirect("/teacher");
  const { saved } = await searchParams;
  const { data: courses } = await supabase.from("courses")
    .select("id, title, format, minutes_per_lesson, price_thb, is_published, template_key, lessons(count)").order("title");

  return (
    <>
      <p className="crumb"><Link href="/teacher/admin">ผู้ดูแลระบบ</Link> / ราคาคอร์ส</p>
      <div className="page-head"><div><h1>ราคาคอร์ส</h1><p>แก้ได้หลายคอร์สแล้วบันทึกครั้งเดียว คำสั่งซื้อที่สร้างไว้แล้วใช้ราคาเดิม · ใส่ 0 = เรียนฟรี</p></div></div>
      {saved !== undefined && <p className="note" role="status" style={{ marginBottom: 14, background: "#E3F5EC" }}>บันทึกแล้ว {Number(saved) || 0} คอร์ส</p>}
      {!courses?.length ? <p className="empty">ยังไม่มีคอร์ส <Link href="/teacher/courses/templates">สร้างจากแม่แบบ</Link></p> : (
        <form className="card" action={savePrices}>
          <ul className="list">
            {courses.map((c) => {
              const b = blueprint(c.template_key);
              const h = (((c.lessons as unknown as { count: number }[])[0]?.count ?? 0) * c.minutes_per_lesson) / 60;
              return (
                <li key={c.id}>
                  <div className="grow">
                    <Link href={`/teacher/courses/${c.id}`}><b>{c.title}</b></Link>
                    <p className="small muted">{format(c.format)?.th} · {+h.toFixed(1)} ชม.{h ? ` · ตอนนี้ ฿${Math.round(c.price_thb / h)}/ชม.` : ""}{b ? ` · แนะนำ ฿${suggestedPrice(b).toLocaleString("th-TH")}` : ""}</p>
                  </div>
                  <input name={`price-${c.id}`} type="number" inputMode="numeric" min={0} max={9999999} step={1} required defaultValue={c.price_thb} aria-label={`ราคา ${c.title}`} style={{ width: 120 }} />
                  <label className="check"><input type="checkbox" name={`pub-${c.id}`} defaultChecked={c.is_published} /> เปิดขาย</label>
                </li>
              );
            })}
          </ul>
          <button className="btn btn-pink" style={{ marginTop: 14 }}>บันทึกราคา</button>
        </form>
      )}
    </>
  );
}
