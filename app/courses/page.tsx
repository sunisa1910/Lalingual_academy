import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import PublicBar from "@/components/PublicBar";
import { baht } from "@/lib/labels";

export const metadata: Metadata = { title: "คอร์สออนไลน์ | lalingual Academy" };
export const dynamic = "force-dynamic";


export default async function Catalogue() {
  const supabase = await createClient();
  const { data: courses } = await supabase
    .from("courses").select("id, title, level, description, price_thb")
    .eq("is_published", true).order("created_at", { ascending: false });

  return (
    <>
      <PublicBar />
      <main className="page">
        <div className="page-head">
          <div><h1>คอร์สออนไลน์</h1><p>เรียนกับครูหลินได้ทุกที่ ชำระเงินผ่าน PromptPay แล้วเริ่มเรียนได้เลยเมื่อครูยืนยัน</p></div>
        </div>
        {!courses?.length ? <p className="empty">กำลังเตรียมคอร์ส เร็วๆ นี้</p> : (
          <div className="grid">
            {courses.map((c) => (
              <Link key={c.id} href={`/courses/${c.id}`} className="card stack" style={{ textDecoration: "none" }}>
                <span className="badge" style={{ justifySelf: "start" }}>{c.level || "ทุกระดับ"}</span>
                <h2>{c.title}</h2>
                <p className="small muted" style={{ minHeight: 48 }}>{c.description.slice(0, 110)}{c.description.length > 110 ? "…" : ""}</p>
                <div className="row"><b className="grow" style={{ fontSize: "1.25rem", color: "var(--pink)" }}>{baht(c.price_thb)}</b><span className="btn btn-navy btn-sm">ดูรายละเอียด</span></div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
