import Link from "next/link";
import { after } from "next/server";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { requireProfile } from "@/lib/auth";
import { baht } from "@/lib/labels";
import { promptPayPayload } from "@/lib/promptpay";
import { settleSession, stripe, stripeReady } from "@/lib/stripe";
import { syncGoogle } from "@/lib/google-calendar";
import { thClock, thRange } from "@/lib/time";
import SlipUpload from "@/components/SlipUpload";
import ActionButton from "@/components/ActionButton";
import AutoRefresh from "@/components/AutoRefresh";
import { cancelOrder, payWithStripe } from "../actions";

export const dynamic = "force-dynamic";

export default async function Order({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await requireProfile("student");
  const load = () => supabase.from("orders")
    .select("id, course_id, amount_thb, class_credits, status, hold_until, stripe_session_id, courses(title)")
    .match({ id, student_id: profile.id }).maybeSingle();
  let { data: o } = await load();
  if (!o) notFound();

  // Back from Stripe: confirm now instead of waiting for the webhook.
  if (sp.paid && o.status !== "paid" && o.stripe_session_id && stripeReady()) {
    try {
      if (await settleSession(await stripe().checkout.sessions.retrieve(o.stripe_session_id))) {
        after(syncGoogle);
        o = (await load()).data ?? o;
      }
    } catch { /* the webhook will confirm it */ }
  }

  const title = (o.courses as unknown as { title: string } | null)?.title ?? "";
  const from = new Date(), to = new Date(Date.now() + 120 * 86400_000);
  const [{ data: held }, { data: settings }, { data: slips }, { data: booked }] = await Promise.all([
    supabase.rpc("order_times", { p_order: id }),
    supabase.from("payment_settings").select("promptpay_id, account_name, note").single(),
    supabase.from("payments").select("status, note").eq("order_id", id).order("created_at", { ascending: false }).limit(1),
    supabase.from("class_slots").select("id, starts_at, ends_at").match({ student_id: profile.id, for_course: o.course_id, status: "booked" })
      .gte("starts_at", from.toISOString()).lte("starts_at", to.toISOString()).order("starts_at"),
  ]);
  const times = (o.status === "paid" ? booked : held) as { starts_at: string; ends_at: string }[] | null;
  const lapsed = o.status === "awaiting" && new Date(o.hold_until) < from;

  const Times = () => (
    <section className="card">
      <h2>{o!.status === "paid" ? "เวลาเรียนที่ยืนยันแล้ว" : "เวลาที่กันไว้ให้"}</h2>
      {!times?.length ? <p className="small muted">{o!.class_credits ? "ยังไม่ได้เลือกเวลา เลือกได้หลังชำระเงิน" : "ครูจะแจ้งเวลาเรียนในคอร์ส"}</p>
        : <ul className="list">{times.map((t) => <li key={t.starts_at}><b>{thRange(t.starts_at, t.ends_at)}</b></li>)}</ul>}
    </section>
  );

  return (
    <>
      <div className="page-head"><div><h1>{o.status === "paid" ? "ชำระเงินสำเร็จ" : "ชำระเงิน"}</h1><p>{title} · <b>{baht(o.amount_thb)}</b></p></div></div>

      {o.status === "paid" ? (
        <div className="cols">
          <Times />
          <section className="card stack">
            <h2 style={{ margin: 0 }}>เริ่มเรียนได้เลย</h2>
            <Link className="btn btn-pink" href={`/student/courses/${o.course_id}`}>ไปที่คอร์ส</Link>
            {!!o.class_credits && <Link className="btn btn-line" href="/student/schedule">ดูตาราง / จองเวลาเพิ่ม</Link>}
          </section>
        </div>
      ) : o.status === "cancelled" ? (
        <section className="card stack"><p>คำสั่งซื้อนี้ถูกยกเลิกแล้ว</p><Link className="btn btn-pink" href={`/student/checkout/${o.course_id}`}>เริ่มใหม่</Link></section>
      ) : o.status === "review" ? (
        <div className="cols"><Times /><section className="card"><h2>ส่งสลิปแล้ว</h2><p>ครูกำลังตรวจ เมื่อยืนยันแล้วคาบเรียนจะถูกจองให้อัตโนมัติ และแจ้งเตือนที่ 🔔</p></section></div>
      ) : sp.paid ? (
        <section className="card"><h2>กำลังยืนยันการชำระเงิน…</h2><p className="muted">หน้านี้จะอัปเดตเอง ไม่ต้องจ่ายซ้ำ</p><AutoRefresh /></section>
      ) : (
        <div className="cols">
          <div>
            {lapsed
              ? <p className="note err" style={{ marginBottom: 14 }}>หมดเวลากันที่แล้ว ถ้าเวลาที่เลือกถูกจองไป คุณเลือกเวลาใหม่ได้หลังชำระเงิน</p>
              : !!times?.length && <p className="note" style={{ marginBottom: 14 }}>กันเวลาไว้ให้ถึง <b>{thClock(o.hold_until)} น.</b> (เวลาไทย) ชำระแล้วจองให้ทันที</p>}
            {slips?.[0]?.status === "rejected" && <p className="note err" style={{ marginBottom: 14 }}>สลิปครั้งก่อนไม่ผ่าน{slips[0].note ? `: ${slips[0].note}` : ""} กรุณาส่งใหม่</p>}
            {stripeReady() && (
              <section className="card stack">
                <h2 style={{ margin: 0 }}>จ่ายออนไลน์ ยืนยันทันที</h2>
                <ActionButton className="btn btn-pink" action={payWithStripe.bind(null, id)}>ชำระ {baht(o.amount_thb)}</ActionButton>
              </section>
            )}
            <section className="card stack">
              <h2 style={{ margin: 0 }}>โอนผ่าน PromptPay แล้วแนบสลิป</h2>
              {settings?.promptpay_id ? (
                <>
                  <img src={await QRCode.toDataURL(promptPayPayload(settings.promptpay_id, o.amount_thb), { margin: 1, width: 320 })} alt={`QR PromptPay ยอด ${baht(o.amount_thb)}`} width={240} height={240} style={{ margin: "0 auto" }} />
                  <p className="small muted" style={{ textAlign: "center" }}>ชื่อบัญชี: {settings.account_name || "-"}</p>
                  {settings.note && <p className="small">{settings.note}</p>}
                  <SlipUpload courseId={o.course_id} userId={profile.id} orderId={id} />
                  <p className="small muted">ครูตรวจสลิปก่อน แล้วระบบจองเวลาให้อัตโนมัติ</p>
                </>
              ) : <p className="empty">ครูยังไม่ได้ตั้งค่าบัญชีรับเงิน กรุณาทักครูทาง Messenger</p>}
            </section>
          </div>
          <div>
            <Times />
            <ActionButton className="btn btn-line btn-sm" confirmText="ยกเลิกแล้วเลือกเวลาใหม่?" action={cancelOrder.bind(null, id, o.course_id)}>เปลี่ยนเวลา / ยกเลิก</ActionButton>
          </div>
        </div>
      )}
    </>
  );
}
