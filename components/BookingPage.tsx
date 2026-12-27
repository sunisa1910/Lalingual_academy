import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import WeekBoard, { type BoardSlot } from "@/components/WeekBoard";
import CalendarFeed from "@/components/CalendarFeed";
import { addDays, googleCalendarLink, thRange, weekStart } from "@/lib/time";
import { bookSlot, cancelMyBooking } from "@/app/actions/booking";

type Board = { id: string; starts_at: string; ends_at: string; course_id: string | null; course_title: string | null;
  state: "open" | "mine" | "busy"; student_id: string | null; student_name: string | null };
type Balance = { course_id: string; title: string; total: number; used: number };
type Mine = { id: string; starts_at: string; ends_at: string; topic: string; report: string; attended: boolean | null;
  student_id: string; profiles: { full_name: string; nickname: string; email: string } | null };

/** Booking calendar shared by students and parents. */
export default async function BookingPage({ supabase, profile, sp, kids = [] }: {
  supabase: SupabaseClient; profile: Profile;
  sp: { w?: string; slot?: string; ok?: string; err?: string };
  kids?: { id: string; name: string }[];
}) {
  const w = Number(sp.w) || 0;
  const start = weekStart(w);
  const base = `/${profile.role}/schedule`;
  const isParent = profile.role === "parent";

  const [{ data: boardRows, error: boardErr }, { data: mineRows }, { data: me }, balances, { data: sys }] = await Promise.all([
    supabase.rpc("slot_board", { from_ts: start.toISOString(), to_ts: addDays(start, 7).toISOString() }),
    supabase.from("class_slots")
      .select("id, starts_at, ends_at, topic, report, attended, student_id, profiles!class_slots_student_id_fkey(full_name, nickname, email)")
      .eq("status", "booked").gte("starts_at", addDays(new Date(), -60).toISOString()).order("starts_at"),
    supabase.from("profiles").select("calendar_token").eq("id", profile.id).single(),
    Promise.all((isParent ? kids : [{ id: profile.id, name: "" }]).map(async (k) => ({ name: k.name, rows: (await supabase.rpc("class_balance", { student: k.id })).data as Balance[] | null }))),
    supabase.from("app_settings").select("cancel_hours").maybeSingle(),
  ]);
  const board = (boardRows ?? []) as Board[];
  const mine = (mineRows ?? []) as unknown as Mine[];
  const now = new Date();
  const upcoming = mine.filter((m) => new Date(m.ends_at) > now);
  const past = mine.filter((m) => new Date(m.ends_at) <= now).reverse();
  const nameOf = (p: Mine["profiles"]) => p?.nickname || p?.full_name || p?.email || "";

  const slots: BoardSlot[] = board.map((s) => ({
    id: s.id, starts_at: s.starts_at, ends_at: s.ends_at, state: s.state,
    label: s.state === "open" ? (s.course_title ?? "ว่าง") : s.state === "mine" ? (isParent ? s.student_name ?? "" : "คาบของฉัน") : "ไม่ว่าง",
    href: s.state === "open" ? `${base}?w=${w}&slot=${s.id}` : undefined,
  }));
  const sel = board.find((s) => s.id === sp.slot && s.state === "open");

  return (
    <>
      <div className="page-head">
        <div><h1>จองตารางเรียน</h1><p>เลือกช่วงสีเขียวเพื่อจอง · เวลาทั้งหมดเป็นเวลาไทย · ยกเลิกเองได้ก่อนเรียน {sys?.cancel_hours ?? 24} ชม.</p></div>
      </div>
      {sp.ok && <p className="note" style={{ marginBottom: 14, background: "#E3F5EC" }}>{sp.ok}</p>}
      {sp.err && <p className="note err" style={{ marginBottom: 14 }}>{sp.err}</p>}
      {boardErr && <p className="note err" style={{ marginBottom: 14 }}>ระบบจองยังไม่พร้อมใช้งาน</p>}
      {isParent && !kids.length && <p className="note" style={{ marginBottom: 14 }}>เชื่อมบัญชีลูกก่อนที่หน้า <Link href="/parent">แดชบอร์ดลูก</Link> แล้วจึงจองให้ลูกได้</p>}

      {balances.flatMap((b) => (b.rows ?? []).map((r) => (
        <p key={b.name + r.course_id} className="note" style={{ marginBottom: 10 }}>{b.name ? `${b.name} · ` : ""}{r.title}: เหลือจองได้ <b>{Math.max(0, r.total - r.used)}</b> จาก {r.total} คาบ</p>
      )))}

      <WeekBoard start={start} slots={slots} weekParam={w} basePath={base} />

      <div className="cols" style={{ marginTop: 18 }}>
        <div>
          {sel && (
            <form className="card stack" action={bookSlot} style={{ borderLeft: "5px solid var(--ok)" }}>
              <h2>จอง {thRange(sel.starts_at, sel.ends_at)}</h2>
              {sel.course_title && <p className="small muted">ช่วงนี้สำหรับนักเรียนคอร์ส {sel.course_title}</p>}
              <input type="hidden" name="slot" value={sel.id} />
              <input type="hidden" name="w" value={w} />
              {isParent && (
                <label>จองให้
                  <select name="student_id" required defaultValue={kids.length === 1 ? kids[0].id : ""}>
                    <option value="" disabled>เลือกลูก</option>
                    {kids.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                  </select>
                </label>
              )}
              <label>อยากฝึกอะไรเป็นพิเศษ (ไม่บังคับ)<input name="topic" maxLength={300} placeholder="เช่น speaking สอบสัมภาษณ์, การบ้าน grammar" /></label>
              <div className="row">
                <button className="btn btn-pink">ยืนยันการจอง</button>
                <Link className="btn btn-line" href={`${base}?w=${w}`}>ยกเลิก</Link>
              </div>
            </form>
          )}

          <section className="card">
            <h2>คาบที่จองไว้</h2>
            {!upcoming.length ? <p className="small muted">ยังไม่มีคาบที่จะถึง</p> : (
              <ul className="list">
                {upcoming.map((m) => {
                  const title = `lalingual · คาบเรียนกับครูหลิน${isParent ? ` (${nameOf(m.profiles)})` : ""}`;
                  return (
                    <li key={m.id}>
                      <div className="grow">
                        <b>{thRange(m.starts_at, m.ends_at)}</b>
                        <p className="small muted">{isParent ? `${nameOf(m.profiles)} · ` : ""}{m.topic || "คาบเรียนส่วนตัว"}</p>
                      </div>
                      <div className="row">
                        {!isParent && <Link className="btn btn-pink btn-sm" href={`/classroom/slot/${m.id}`}>เข้าห้องเรียน</Link>}
                        <a className="btn btn-line btn-sm" target="_blank" rel="noopener" href={googleCalendarLink(title, m.starts_at, m.ends_at, m.topic)}>+ ปฏิทิน</a>
                        <ActionButton className="btn btn-danger btn-sm" confirmText="ยกเลิกการจองคาบนี้?" action={cancelMyBooking.bind(null, m.id, String(w))}>ยกเลิก</ActionButton>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>สรุปจากครูหลังเรียน</h2>
            {!past.length ? <p className="small muted">ยังไม่มีคาบที่เรียนแล้ว</p> : (
              <ul className="list">
                {past.map((m) => (
                  <li key={m.id} style={{ display: "block" }}>
                    <b>{thRange(m.starts_at, m.ends_at)}</b>{isParent && <span className="muted"> · {nameOf(m.profiles)}</span>}
                    {m.attended !== null && <span className={`badge ${m.attended ? "b-taught" : "b-pending"}`} style={{ marginLeft: 8 }}>{m.attended ? "มาเรียน" : "ขาดเรียน"}</span>}
                    <p className="small content" style={{ marginTop: 4 }}>{m.report || "ครูยังไม่ได้เขียนสรุป"}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div>{me?.calendar_token && <CalendarFeed token={me.calendar_token} />}</div>
      </div>
    </>
  );
}
