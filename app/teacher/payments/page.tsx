import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { baht } from "@/lib/labels";
import ActionButton from "@/components/ActionButton";
import { approvePayment, rejectPayment } from "../actions";

type Row = {
  id: string; amount_thb: number; slip_path: string; status: string; note: string; created_at: string;
  courses: { id: string; title: string } | null; profiles: { full_name: string; email: string } | null;
};

export default async function Payments() {
  const { supabase } = await requireProfile("teacher");
  const { data } = await supabase
    .from("payments")
    .select("id, amount_thb, slip_path, status, note, created_at, courses(id, title), profiles(full_name, email)")
    .order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as unknown as Row[];
  const { data: signed } = rows.length
    ? await supabase.storage.from("payment-slips").createSignedUrls(rows.map((r) => r.slip_path), 3600)
    : { data: [] };
  const url = (p: string) => signed?.find((s) => s.path === p)?.signedUrl ?? undefined;
  const pending = rows.filter((r) => r.status === "pending");
  const done = rows.filter((r) => r.status !== "pending");
  const when = (d: string) => new Date(d).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });

  return (
    <>
      <div className="page-head">
        <div><h1>การชำระเงิน</h1><p>ตรวจสลิป แล้วกดยืนยัน นักเรียนจะเข้าคอร์สได้ทันที</p></div>
        <Link className="btn btn-line" href="/teacher/settings">ตั้งค่าบัญชีรับเงิน</Link>
      </div>

      <section className="card">
        <h2>รอตรวจสลิป ({pending.length})</h2>
        {!pending.length ? <p className="small muted">ไม่มีสลิปรอตรวจ</p> : (
          <ul className="list">
            {pending.map((r) => (
              <li key={r.id} style={{ alignItems: "flex-start" }}>
                <a href={url(r.slip_path)} target="_blank" rel="noopener">
                  {r.slip_path.endsWith(".pdf")
                    ? <span className="btn btn-line btn-sm">เปิดสลิป (PDF)</span>
                    : <img src={url(r.slip_path)} alt="สลิป" style={{ width: 110, height: 150, objectFit: "cover", borderRadius: 6, border: "1px solid var(--rule)" }} />}
                </a>
                <div className="grow stack" style={{ gap: 4 }}>
                  <b>{r.profiles?.full_name || r.profiles?.email}</b>
                  <span className="small muted">{r.profiles?.email}</span>
                  <span>{r.courses?.title} · <b style={{ color: "var(--pink)" }}>{baht(r.amount_thb)}</b></span>
                  <span className="small muted">ส่งเมื่อ {when(r.created_at)}</span>
                  <div className="row" style={{ marginTop: 8 }}>
                    <ActionButton className="btn btn-navy btn-sm" action={approvePayment.bind(null, r.id)}>✓ ยืนยัน และเปิดคอร์สให้นักเรียน</ActionButton>
                  </div>
                  <form className="row" action={rejectPayment}>
                    <input type="hidden" name="id" value={r.id} />
                    <input name="note" placeholder="เหตุผลที่ไม่ผ่าน เช่น ยอดไม่ตรง" style={{ flex: 1, minWidth: 180 }} />
                    <button className="btn btn-danger btn-sm">ไม่ผ่าน</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>ประวัติ</h2>
        {!done.length ? <p className="small muted">ยังไม่มีประวัติ</p> : (
          <ul className="list small">
            {done.map((r) => (
              <li key={r.id}>
                <span className="grow">{r.profiles?.full_name || r.profiles?.email} · {r.courses?.title}</span>
                <span>{baht(r.amount_thb)}</span>
                <span className={`badge ${r.status === "approved" ? "b-taught" : "b-invited"}`}>{r.status === "approved" ? "ยืนยันแล้ว" : "ไม่ผ่าน"}</span>
                <span className="muted">{when(r.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
