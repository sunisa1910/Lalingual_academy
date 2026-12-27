"use client";
import { useState, useTransition } from "react";
import { startOrder } from "@/app/student/orders/actions";
import { thClock, thDateKey, thDayLabel } from "@/lib/time";

type Slot = { id: string; starts_at: string; ends_at: string };
const WEEK = 7 * 86400_000;

/** Pick class times before paying. Choosing none is fine: the credits can be booked later. */
export default function SlotPicker({ courseId, slots, max, price }: { courseId: string; slots: Slot[]; max: number; price: string }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const days = [...new Set(slots.map((s) => thDateKey(s.starts_at)))];

  const toggle = (id: string) => {
    setErr("");
    if (picked.includes(id)) setPicked(picked.filter((x) => x !== id));
    else if (picked.length < max) setPicked([...picked, id]);
    else setErr(`คอร์สนี้มี ${max} คาบ เอาบางเวลาออกก่อนจึงเลือกเพิ่มได้`);
  };
  /** Repeat the chosen weekday/time in the following weeks until the course is full. */
  const repeat = () => {
    const chosen = slots.filter((s) => picked.includes(s.id)).map((s) => +new Date(s.starts_at));
    const more = slots.filter((s) => !picked.includes(s.id) && chosen.some((c) => +new Date(s.starts_at) > c && (+new Date(s.starts_at) - c) % WEEK === 0));
    if (!more.length) setErr("ครูยังไม่เปิดเวลาเดียวกันในสัปดาห์ถัดไป");
    setPicked([...picked, ...more.map((s) => s.id)].slice(0, max));
  };

  return (
    <div className="stack">
      {!slots.length ? <p className="empty">ตอนนี้ยังไม่มีเวลาว่าง ชำระเงินก่อนแล้วเลือกเวลาทีหลังได้ คาบเรียนไม่หาย</p> : (
        <div className="pick">
          {days.map((d) => (
            <div key={d}>
              <p className="small"><b>{thDayLabel(new Date(`${d}T12:00:00+07:00`))}</b></p>
              <div className="chips">
                {slots.filter((s) => thDateKey(s.starts_at) === d).map((s) => (
                  <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} className={`pick-b ${picked.includes(s.id) ? "on" : ""}`} onClick={() => toggle(s.id)}>
                    {thClock(s.starts_at)}–{thClock(s.ends_at)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {!!picked.length && picked.length < max && <button type="button" className="btn btn-line btn-sm" style={{ justifySelf: "start" }} onClick={repeat}>เลือกเวลาเดิมทุกสัปดาห์</button>}
      <p aria-live="polite"><b>เลือกแล้ว {picked.length}/{max} คาบ</b> <span className="small muted">ที่เหลือเลือกทีหลังได้</span></p>
      {err && <p className="err" role="alert">{err}</p>}
      <button type="button" className="btn btn-pink" disabled={busy} onClick={() => start(async () => { const m = await startOrder(courseId, picked); if (m) setErr(m); })}>
        {busy ? "กำลังกันเวลา…" : `ไปชำระเงิน ${price}`}
      </button>
    </div>
  );
}
