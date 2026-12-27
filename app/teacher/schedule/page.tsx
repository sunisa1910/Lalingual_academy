import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import WeekBoard, { type BoardSlot } from "@/components/WeekBoard";
import CalendarFeed from "@/components/CalendarFeed";
import { googleEvents } from "@/lib/google-calendar";
import { addDays, googleCalendarLink, thDateKey, thRange, weekStart } from "@/lib/time";
import { addSlots, deleteSlot, setSlotClosed, assignStudent, cancelSlotBooking, saveReport } from "./actions";

export const dynamic = "force-dynamic";

type Slot = {
  id: string; starts_at: string; ends_at: string; status: "open" | "booked" | "closed"; course_id: string | null;
  student_id: string | null; hold_until: string | null; topic: string; report: string; attended: boolean | null;
  courses: { title: string } | null; profiles: { full_name: string; nickname: string; email: string } | null;
};

export default async function TeacherSchedule({ searchParams }: { searchParams: Promise<{ w?: string; slot?: string }> }) {
  const sp = await searchParams;
  const w = Number(sp.w) || 0;
  const { supabase, profile } = await requireProfile("teacher");
  const start = weekStart(w);

  const [{ data: slots }, { data: courses }, { data: students }, { data: me }, own] = await Promise.all([
    supabase.from("class_slots")
      .select("id, starts_at, ends_at, status, course_id, student_id, hold_until, topic, report, attended, courses!class_slots_course_id_fkey(title), profiles!class_slots_student_id_fkey(full_name, nickname, email)")
      .gte("starts_at", start.toISOString()).lt("starts_at", addDays(start, 7).toISOString()).order("starts_at"),
    supabase.from("courses").select("id, title").order("title"),
    supabase.from("profiles").select("id, full_name, nickname, email").eq("role", "student").eq("status", "approved").order("full_name"),
    supabase.from("profiles").select("calendar_token").eq("id", profile.id).single(),
    googleEvents(supabase, start, addDays(start, 7)),
  ]);
  const list = (slots ?? []) as unknown as Slot[];
  const nameOf = (p: Slot["profiles"]) => p?.nickname || p?.full_name || p?.email || "";
  const now = new Date();

  const board: BoardSlot[] = list.map((s) => ({
    id: s.id, starts_at: s.starts_at, ends_at: s.ends_at,
    state: s.status === "booked" ? "booked" : s.status === "closed" ? "closed" : new Date(s.starts_at) < now ? "past" : s.hold_until && new Date(s.hold_until) > now ? "hold" : "open",
    label: s.status === "booked" ? nameOf(s.profiles) : s.courses?.title ?? (s.status === "closed" ? "ปิดรับ" : "ว่าง"),
    href: `/teacher/schedule?w=${w}&slot=${s.id}`,
  }));
  board.push(...own.filter((e) => !e.allDay).map((e) => ({ id: e.id, starts_at: e.starts_at, ends_at: e.ends_at, state: "google" as const, label: e.title })));
  board.sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
  const sel = list.find((s) => s.id === sp.slot);
  const booked = list.filter((s) => s.status === "booked").length;
  const open = list.filter((s) => s.status === "open" && new Date(s.starts_at) > now).length;

  return (
    <>
      <div className="page-head">
        <div><h1>ตารางสอน</h1><p>เปิดช่วงเวลาว่างให้นักเรียนจอง สีเขียว = ว่าง · ชมพู = มีคนจอง · เส้นประ = ปิดรับ</p></div>
      </div>
      <div className="stats">
        <div className="stat"><b>{booked}</b><span>คาบที่ถูกจองสัปดาห์นี้</span></div>
        <div className="stat"><b>{open}</b><span>ช่วงว่างที่ยังจองได้</span></div>
      </div>

      <WeekBoard start={start} slots={board} weekParam={w} basePath="/teacher/schedule" legend={["open", "booked", "hold", "closed", "past", "google"]} />

      <div className="cols" style={{ marginTop: 18 }}>
        <div>
          {sel ? (
            <section className="card stack">
              <div className="row">
                <h2 className="grow" style={{ margin: 0 }}>{thRange(sel.starts_at, sel.ends_at)}</h2>
                <Link className="btn btn-line btn-sm" href={`/teacher/schedule?w=${w}`}>ปิด</Link>
              </div>
              {sel.courses && <p className="small muted">เฉพาะนักเรียนคอร์ส {sel.courses.title}</p>}

              {sel.status === "booked" ? (
                <>
                  <p>นักเรียน: <Link href={`/teacher/students/${sel.student_id}`}><b>{nameOf(sel.profiles)}</b></Link></p>
                  {sel.topic && <p className="note">อยากฝึก: {sel.topic}</p>}
                  <div className="row">
                    <Link className="btn btn-pink" href={`/classroom/slot/${sel.id}`}>เข้าห้องเรียนออนไลน์</Link>
                    <a className="btn btn-line btn-sm" target="_blank" rel="noopener"
                      href={googleCalendarLink(`lalingual · ${nameOf(sel.profiles)}`, sel.starts_at, sel.ends_at, sel.topic)}>+ Google Calendar</a>
                    <ActionButton className="btn btn-danger btn-sm" confirmText="ยกเลิกการจองนี้? นักเรียนและผู้ปกครองจะได้รับแจ้งเตือน"
                      action={cancelSlotBooking.bind(null, sel.id)}>ยกเลิกการจอง</ActionButton>
                  </div>
                  <form className="stack" action={saveReport} style={{ borderTop: "1px solid var(--rule)", paddingTop: 14 }}>
                    <h3>สรุปหลังเรียน (นักเรียนและผู้ปกครองเห็น)</h3>
                    <input type="hidden" name="id" value={sel.id} />
                    <label>การเข้าเรียน
                      <select name="attended" defaultValue={sel.attended === null ? "" : sel.attended ? "yes" : "no"}>
                        <option value="">ยังไม่บันทึก</option><option value="yes">มาเรียน</option><option value="no">ขาดเรียน</option>
                      </select>
                    </label>
                    <label>สิ่งที่เรียนวันนี้ / จุดที่ทำได้ดี / การบ้าน
                      <textarea name="report" defaultValue={sel.report} placeholder="เช่น ฝึก past simple ออกเสียง -ed ได้ดีขึ้น การบ้าน: เขียนเล่าวันหยุด 5 ประโยค" />
                    </label>
                    <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึกและแจ้งผู้ปกครอง</button>
                  </form>
                </>
              ) : (
                <>
                  <form className="stack" action={assignStudent}>
                    <input type="hidden" name="id" value={sel.id} />
                    <label>จองให้นักเรียน
                      <select name="student_id" defaultValue="" required>
                        <option value="" disabled>เลือกนักเรียน</option>
                        {students?.map((p) => <option key={p.id} value={p.id}>{p.nickname || p.full_name || p.email}</option>)}
                      </select>
                    </label>
                    <label>หัวข้อ (ไม่บังคับ)<input name="topic" /></label>
                    <button className="btn btn-pink" style={{ justifySelf: "start" }} disabled={sel.status === "closed"}>จองให้</button>
                  </form>
                  <div className="row">
                    <ActionButton action={setSlotClosed.bind(null, sel.id, sel.status !== "closed")}>
                      {sel.status === "closed" ? "เปิดรับจองอีกครั้ง" : "ปิดรับช่วงนี้"}
                    </ActionButton>
                    <ActionButton className="btn btn-danger btn-sm" confirmText="ลบช่วงเวลานี้?" action={deleteSlot.bind(null, sel.id)}>ลบ</ActionButton>
                  </div>
                </>
              )}
            </section>
          ) : (
            <section className="card"><p className="small muted">แตะช่วงเวลาในตารางเพื่อดูรายละเอียด จองให้นักเรียน หรือเขียนสรุปหลังเรียน</p></section>
          )}
        </div>

        <div>
          <form className="card stack" action={addSlots}>
            <h2>เปิดช่วงเวลาว่าง</h2>
            <label>วันที่<input type="date" name="date" required defaultValue={thDateKey(addDays(new Date(), 1))} /></label>
            <div className="row">
              <label style={{ flex: 1 }}>เริ่ม (เวลาไทย)<input type="time" name="time" required defaultValue="17:00" step={900} /></label>
              <label style={{ flex: 1 }}>นาที/คาบ
                <select name="minutes" defaultValue="60">{[30, 45, 60, 90, 120].map((m) => <option key={m}>{m}</option>)}</select>
              </label>
            </div>
            <div className="row">
              <label style={{ flex: 1 }}>จำนวนคาบติดกัน<input type="number" name="count" min={1} max={12} defaultValue={1} /></label>
              <label style={{ flex: 1 }}>ทำซ้ำทุกสัปดาห์ (สัปดาห์)<input type="number" name="weeks" min={1} max={12} defaultValue={1} /></label>
            </div>
            <label>จำกัดเฉพาะคอร์ส (ไม่บังคับ)
              <select name="course_id" defaultValue=""><option value="">นักเรียนทุกคอร์ส</option>
                {courses?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </label>
            <button className="btn btn-pink">เพิ่มช่วงเวลา</button>
            <p className="small muted">ช่วงที่ทับกับเวลาที่มีอยู่แล้ว หรือกิจกรรมใน Google Calendar ที่เชื่อมไว้ จะถูกข้ามให้อัตโนมัติ · เวลาไทยช้ากว่าซิดนีย์ 3–4 ชม.</p>
          </form>
          {me?.calendar_token && <CalendarFeed token={me.calendar_token} />}
        </div>
      </div>
    </>
  );
}
