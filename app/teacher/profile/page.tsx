import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import Avatar from "@/components/Avatar";
import AvatarUpload from "@/components/AvatarUpload";
import CalendarFeed from "@/components/CalendarFeed";
import LatestNotifications from "@/components/LatestNotifications";
import TodaySchedule from "@/components/TodaySchedule";
import WeekBoard, { type BoardSlot } from "@/components/WeekBoard";
import { googleEmail, googleEvents, googleReady } from "@/lib/google-calendar";
import { addDays, thRange, weekStart } from "@/lib/time";
import { todayItems } from "@/lib/today";
import { connectGoogle, saveTeacherProfile, syncNow } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherProfile({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const w = Number((await searchParams).w) || 0;
  const { supabase, profile } = await requireProfile("teacher");
  const start = weekStart(w), end = addDays(start, 7);
  const [{ data: me }, { data: cal }, { data: slots }, own, today] = await Promise.all([
    supabase.from("profiles").select("full_name, headline, bio, qualifications, avatar_path, calendar_token").eq("id", profile.id).single(),
    supabase.from("calendar_settings").select("google_calendar_id, last_synced_at, last_error").maybeSingle(),
    supabase.from("class_slots").select("id, starts_at, ends_at, profiles!class_slots_student_id_fkey(full_name, nickname, email)")
      .eq("status", "booked").gte("starts_at", start.toISOString()).lt("starts_at", end.toISOString()),
    googleEvents(supabase, start, end),
    todayItems(supabase, true),
  ]);
  const board: BoardSlot[] = [
    ...(slots ?? []).map((s) => {
      const p = s.profiles as unknown as { full_name: string; nickname: string; email: string } | null;
      return { id: s.id, starts_at: s.starts_at, ends_at: s.ends_at, state: "booked" as const, label: p?.nickname || p?.full_name || p?.email, href: `/teacher/schedule?w=${w}&slot=${s.id}` };
    }),
    ...own.filter((e) => !e.allDay).map((e) => ({ id: e.id, starts_at: e.starts_at, ends_at: e.ends_at, state: "google" as const, label: e.title })),
  ].sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
  const connected = googleReady() && !!cal?.google_calendar_id;

  return (
    <>
      <div className="page-head">
        <div className="phead">
          <Avatar path={me?.avatar_path} name={me?.full_name || profile.email} size={84} fallback={profile.role === "teacher" ? "/images/tutor.jpg" : undefined} />
          <div><h1>{me?.full_name || profile.email}</h1><p>{me?.headline || "เพิ่มคำแนะนำตัวสั้นๆ ด้านล่าง"}</p></div>
        </div>
        <Link className="btn btn-pink" href="/teacher/schedule">เปิดเวลาว่าง</Link>
      </div>

      <div className="cols">
        <div>
          <TodaySchedule items={today} />
          <div style={{ marginTop: 18 }}>
            <WeekBoard start={start} slots={board} weekParam={w} basePath="/teacher/profile" legend={connected ? ["booked", "google"] : ["booked"]} />
          </div>
          <form className="card stack" action={saveTeacherProfile} style={{ marginTop: 18 }}>
            <h2 style={{ margin: 0 }}>ข้อมูลครู</h2>
            {profile.role === "teacher" && <p className="small muted">แสดงในหน้าขายคอร์สทุกคอร์ส</p>}
            <AvatarUpload userId={profile.id} />
            <label>ชื่อที่แสดง<input name="full_name" defaultValue={me?.full_name} required /></label>
            <label>แนะนำตัวหนึ่งบรรทัด<input name="headline" defaultValue={me?.headline} placeholder="เช่น สอนภาษาอังกฤษ 10 ปี ทั้งในไทยและออสเตรเลีย" /></label>
            <label>เกี่ยวกับครู<textarea name="bio" defaultValue={me?.bio} /></label>
            <label>วุฒิและใบรับรอง (บรรทัดละข้อ)<textarea name="qualifications" defaultValue={me?.qualifications} style={{ minHeight: 90 }} /></label>
            <button className="btn btn-navy" style={{ justifySelf: "start" }}>บันทึก</button>
          </form>
        </div>

        <div>
          <LatestNotifications supabase={supabase} userId={profile.id} />
          <section className="card stack">
            <h2 style={{ margin: 0 }}>Google Calendar</h2>
            {!googleReady() ? (
              <p className="small muted">ยังไม่ได้ใส่กุญแจเชื่อม Google ในระบบ ระหว่างนี้ใช้ “เพิ่มลงปฏิทินในมือถือ” ด้านล่างได้</p>
            ) : (
              <>
                {connected && (cal!.last_error
                  ? <p className="note err">เชื่อมไม่สำเร็จ: {cal!.last_error}</p>
                  : <p className="note" style={{ background: "#E3F5EC" }}>เชื่อมแล้ว{cal!.last_synced_at ? ` · อัปเดต ${thRange(cal!.last_synced_at, cal!.last_synced_at).split("–")[0]} น.` : ""}</p>)}
                <details open={!connected || !!cal?.last_error}>
                  <summary className="small" style={{ cursor: "pointer" }}><b>วิธีเชื่อม</b></summary>
                  <ol className="small" style={{ paddingLeft: 20 }}>
                    <li>เปิด Google Calendar บนคอมพิวเตอร์ → การตั้งค่าปฏิทินของคุณ → แชร์กับบุคคลที่ระบุ</li>
                    <li>เพิ่มอีเมลนี้ แล้วเลือก “ทำการเปลี่ยนแปลงกิจกรรม”<input readOnly value={googleEmail()} aria-label="อีเมลของระบบ" /></li>
                    <li>ใส่อีเมล Gmail ของคุณด้านล่างแล้วกดเชื่อม</li>
                  </ol>
                </details>
                <form className="stack" action={connectGoogle}>
                  <label>อีเมลปฏิทิน<input name="calendar" type="email" defaultValue={cal?.google_calendar_id} placeholder="you@gmail.com" /></label>
                  <div className="row">
                    <button className="btn btn-navy btn-sm">{connected ? "บันทึก" : "เชื่อม"}</button>
                    {connected && <ActionButton action={syncNow}>ซิงค์ตอนนี้</ActionButton>}
                  </div>
                </form>
                <p className="small muted">คาบที่จองจะเข้าปฏิทินทันที และเตือนตามที่ตั้งไว้ในแอป Google Calendar กิจกรรมส่วนตัวจะแสดงให้ครูเห็นคนเดียว</p>
              </>
            )}
          </section>
          {!connected && me?.calendar_token && <CalendarFeed token={me.calendar_token} />}
        </div>
      </div>
    </>
  );
}
