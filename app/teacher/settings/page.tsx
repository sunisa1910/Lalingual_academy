import QRCode from "qrcode";
import { requireProfile } from "@/lib/auth";
import { promptPayPayload } from "@/lib/promptpay";
import { savePaymentSettings } from "../actions";

export default async function Settings() {
  const { supabase } = await requireProfile("teacher");
  const { data: s } = await supabase.from("payment_settings").select("promptpay_id, account_name, note").single();
  const qr = s?.promptpay_id ? await QRCode.toDataURL(promptPayPayload(s.promptpay_id, 1), { margin: 1, width: 220 }) : "";

  return (
    <>
      <div className="page-head"><div><h1>ตั้งค่าบัญชีรับเงิน</h1><p>นักเรียนจะเห็น QR PromptPay พร้อมยอดเงินของคอร์สตอนกดซื้อ</p></div></div>
      <div className="cols">
        <form className="card stack" action={savePaymentSettings}>
          <label>เบอร์มือถือหรือเลขบัตรประชาชนที่ผูก PromptPay
            <input name="promptpay_id" inputMode="numeric" defaultValue={s?.promptpay_id} placeholder="0812345678" required />
          </label>
          <label>ชื่อบัญชี (ให้นักเรียนเช็คก่อนโอน)<input name="account_name" defaultValue={s?.account_name} placeholder="เช่น น.ส. ..." required /></label>
          <label>ข้อความเพิ่มเติม (ไม่บังคับ)<textarea name="note" defaultValue={s?.note} placeholder="เช่น โอนแล้วแนบสลิป ครูยืนยันภายใน 24 ชม." style={{ minHeight: 80 }} /></label>
          <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึก</button>
        </form>
        <section className="card stack" style={{ justifyItems: "center", textAlign: "center" }}>
          <h2>ทดสอบ QR</h2>
          {qr ? (
            <>
              <img src={qr} alt="QR PromptPay ทดสอบ 1 บาท" width={200} height={200} />
              <p className="small muted">QR ทดสอบยอด ฿1 ลองสแกนด้วยแอปธนาคาร ต้องขึ้นชื่อบัญชีถูกต้อง (ไม่ต้องโอนจริง)</p>
            </>
          ) : <p className="small muted">บันทึกเลข PromptPay ก่อน แล้ว QR จะขึ้นตรงนี้</p>}
        </section>
      </div>
    </>
  );
}
