import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { requireProfile } from "@/lib/auth";
import { baht } from "@/lib/labels";
import { promptPayPayload } from "@/lib/promptpay";
import SlipUpload from "@/components/SlipUpload";
import ActionButton from "@/components/ActionButton";
import { enrollFree } from "../../actions";

export default async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile("student");

  const [{ data: course }, { data: enr }, { data: payments }, { data: settings }] = await Promise.all([
    supabase.from("courses").select("id, title, price_thb, is_published").eq("id", id).maybeSingle(),
    supabase.from("enrollments").select("status").match({ course_id: id, student_id: profile.id }).maybeSingle(),
    supabase.from("payments").select("id, status, note, created_at").match({ course_id: id, student_id: profile.id }).order("created_at", { ascending: false }),
    supabase.from("payment_settings").select("promptpay_id, account_name, note").single(),
  ]);
  if (!course?.is_published) notFound();
  if (enr && enr.status !== "removed") redirect(`/student/courses/${id}`);

  const pending = payments?.find((p) => p.status === "pending");
  const lastRejected = payments?.[0]?.status === "rejected" ? payments[0] : null;
  const ppId = settings?.promptpay_id ?? "";
  const qr = ppId ? await QRCode.toDataURL(promptPayPayload(ppId, course.price_thb), { margin: 1, width: 320 }) : "";

  return (
    <>
      <p className="crumb"><Link href={`/courses/${id}`}>← {course.title}</Link></p>
      <div className="page-head"><div><h1>ชำระเงิน</h1><p>{course.title} · <b>{baht(course.price_thb)}</b></p></div></div>

      {course.price_thb === 0 ? (
        <section className="card" style={{ maxWidth: 560 }}>
          <h2>คอร์สนี้เรียนฟรี</h2>
          <p className="muted" style={{ margin: "8px 0 16px" }}>กดลงทะเบียนแล้วเริ่มเรียนได้ทันที</p>
          <ActionButton className="btn btn-pink" action={enrollFree.bind(null, id)}>ลงทะเบียนเรียนฟรี</ActionButton>
        </section>
      ) : pending ? (
        <section className="card" style={{ maxWidth: 560 }}>
          <h2>ส่งสลิปแล้ว ✓</h2>
          <p className="muted" style={{ marginTop: 8 }}>ครูหลินกำลังตรวจสอบการชำระเงิน เมื่อยืนยันแล้วคอร์สจะขึ้นในหน้า &quot;คอร์สของฉัน&quot; ทันที</p>
          <Link className="btn btn-navy" href="/student" style={{ marginTop: 16 }}>กลับไปหน้าคอร์สของฉัน</Link>
        </section>
      ) : (
        <div className="cols">
          <section className="card stack" style={{ justifyItems: "center", textAlign: "center" }}>
            <h2>1. สแกนจ่ายด้วย PromptPay</h2>
            {qr ? (
              <>
                <img src={qr} alt={`QR PromptPay ยอด ${baht(course.price_thb)}`} width={280} height={280} />
                <p><b style={{ fontSize: "1.4rem", color: "var(--pink)" }}>{baht(course.price_thb)}</b></p>
                <p className="small muted">ชื่อบัญชี: {settings?.account_name || "-"} · PromptPay: {ppId}</p>
                {settings?.note && <p className="small">{settings.note}</p>}
              </>
            ) : <p className="empty">ครูยังไม่ได้ตั้งค่าบัญชีรับเงิน กรุณาทักครูทาง Messenger</p>}
          </section>
          <section className="card stack">
            <h2>2. แนบสลิป</h2>
            {lastRejected && <p className="err">สลิปครั้งก่อนไม่ผ่าน{lastRejected.note ? `: ${lastRejected.note}` : ""} กรุณาส่งใหม่</p>}
            <SlipUpload courseId={id} userId={profile.id} />
            <p className="small muted">ครูจะยืนยันภายใน 24 ชั่วโมง มีคำถามทัก <a href="https://m.me/lynportutor" target="_blank" rel="noopener">Messenger</a></p>
          </section>
        </div>
      )}
    </>
  );
}
