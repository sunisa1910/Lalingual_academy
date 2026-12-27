import { headers } from "next/headers";
import ActionButton from "@/components/ActionButton";
import { resetCalendarToken } from "@/app/actions/account";

/** Private subscribe link: booked classes appear and update in Google / Apple Calendar. */
export default async function CalendarFeed({ token }: { token: string }) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "lalingualacademy.com";
  const url = `https://${host}/api/calendar/${token}`;
  const webcal = url.replace(/^https:/, "webcal:");

  return (
    <section className="card stack">
      <h2>เพิ่มลงปฏิทินในมือถือ</h2>
      <p className="small muted">กดครั้งเดียว คาบที่จองไว้จะขึ้นในปฏิทินและอัปเดตเอง ถ้าใช้ Google การจองใหม่อาจขึ้นช้าได้ถึง 1 วัน และต้องเปิดการแจ้งเตือนของปฏิทินนี้ในแอปเอง</p>
      <div className="row">
        <a className="btn btn-navy btn-sm" href={webcal}>iPhone / Apple Calendar</a>
        <a className="btn btn-line btn-sm" target="_blank" rel="noopener"
          href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`}>Google Calendar</a>
      </div>
      <label className="small">ลิงก์สำหรับแอปอื่น (อย่าแชร์ลิงก์นี้)<input readOnly value={url} /></label>
      <ActionButton className="btn btn-line btn-sm" confirmText="สร้างลิงก์ใหม่? ลิงก์เดิมจะใช้ไม่ได้อีก" action={resetCalendarToken}>
        สร้างลิงก์ใหม่
      </ActionButton>
    </section>
  );
}
