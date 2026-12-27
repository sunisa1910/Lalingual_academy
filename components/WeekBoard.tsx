import Link from "next/link";
import { addDays, thClock, thDateKey, thDayLabel } from "@/lib/time";

export type BoardSlot = {
  id: string;
  starts_at: string;
  ends_at: string;
  state: "open" | "mine" | "busy" | "booked" | "closed" | "past" | "hold" | "google";
  label?: string;
  href?: string;
};

const LEGEND: [BoardSlot["state"], string][] = [
  ["open", "ว่าง จองได้"], ["mine", "คาบของฉัน"], ["booked", "มีคนจองแล้ว"], ["busy", "ไม่ว่าง"], ["closed", "ปิดรับ"], ["hold", "รอชำระเงิน"], ["google", "Google Calendar"],
];

/** 7-day board in Thai time; each slot is a coloured chip, optionally a link. */
export default function WeekBoard({
  start, slots, weekParam, basePath, legend = ["open", "mine", "busy"],
}: {
  start: Date;
  slots: BoardSlot[];
  weekParam: number;
  basePath: string;
  legend?: BoardSlot["state"][];
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = thDateKey(new Date());
  const q = (w: number) => {
    const sep = basePath.includes("?") ? "&" : "?";
    return `${basePath}${sep}w=${w}`;
  };

  return (
    <section className="card">
      <div className="row" style={{ marginBottom: 12 }}>
        <Link className="btn btn-line btn-sm" href={q(weekParam - 1)} aria-label="สัปดาห์ก่อน">←</Link>
        <b className="grow" style={{ textAlign: "center" }}>
          {thDayLabel(days[0])} – {thDayLabel(days[6])} <span className="muted small">(เวลาไทย)</span>
        </b>
        {weekParam !== 0 && <Link className="btn btn-line btn-sm" href={q(0)}>สัปดาห์นี้</Link>}
        <Link className="btn btn-line btn-sm" href={q(weekParam + 1)} aria-label="สัปดาห์ถัดไป">→</Link>
      </div>
      <div className="week">
        {days.map((d) => {
          const key = thDateKey(d);
          const list = slots.filter((s) => thDateKey(s.starts_at) === key);
          return (
            <div key={key} className={`day ${key === today ? "today" : ""}`}>
              <div className="day-h">{thDayLabel(d)}</div>
              {!list.length && <span className="small muted">–</span>}
              {list.map((s) => {
                const body = (
                  <>
                    <b>{thClock(s.starts_at)}–{thClock(s.ends_at)}</b>
                    {s.label && <span>{s.label}</span>}
                  </>
                );
                return s.href
                  ? <Link key={s.id} href={s.href} className={`slot s-${s.state}`}>{body}</Link>
                  : <div key={s.id} className={`slot s-${s.state}`}>{body}</div>;
              })}
            </div>
          );
        })}
      </div>
      <div className="row small" style={{ marginTop: 12 }}>
        {LEGEND.filter(([k]) => legend.includes(k)).map(([k, v]) => (
          <span key={k} className="row" style={{ gap: 6 }}><span className={`swatch s-${k}`} />{v}</span>
        ))}
      </div>
    </section>
  );
}
