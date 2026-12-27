import Link from "next/link";
import { fromThai, thClock, thDateKey, thDayLabel } from "@/lib/time";

export type TodayItem = { id: string; starts_at: string; ends_at: string; title: string; sub?: string; join?: string; href?: string; own?: boolean };

/** Start and end of today in Thai time. */
export const todayRange = () => {
  const from = fromThai(thDateKey(new Date()), "00:00");
  return { from, to: new Date(+from + 86400_000) };
};

export default function TodaySchedule({ items }: { items: TodayItem[] }) {
  const now = Date.now();
  const list = [...items].sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
  const classes = list.filter((i) => !i.own);
  const hours = classes.reduce((n, i) => n + (+new Date(i.ends_at) - +new Date(i.starts_at)) / 3600_000, 0);
  const next = list.find((i) => !i.own && +new Date(i.starts_at) > now);

  return (
    <section className="card today-card">
      <h2 style={{ marginBottom: 2 }}>Today&apos;s Schedule</h2>
      <p className="small muted" style={{ marginBottom: 10 }}>
        {thDayLabel(new Date())} (เวลาไทย) · {classes.length ? `${classes.length} คาบ รวม ${+hours.toFixed(1)} ชม.` : "ไม่มีคาบเรียน"}
        {next ? ` · คาบถัดไป ${thClock(next.starts_at)} น.` : ""}
      </p>
      {!list.length ? <p className="empty">วันนี้ว่าง</p> : (
        <ul className="list">
          {list.map((i) => {
            const s = +new Date(i.starts_at), e = +new Date(i.ends_at);
            const on = s <= now && now < e;
            return (
              <li key={i.id} className={on ? "now" : e <= now ? "done" : ""}>
                <time dateTime={i.starts_at}>{thClock(i.starts_at)}–{thClock(i.ends_at)}</time>
                <div className="grow">
                  {i.href ? <Link href={i.href}><b>{i.title}</b></Link> : <b>{i.title}</b>}
                  {on && <span className="badge b-invited" style={{ marginLeft: 8 }}>ตอนนี้</span>}
                  {i.own && <span className="badge b-level" style={{ marginLeft: 8 }}>Google</span>}
                  {i.sub && <p className="small muted">{i.sub}</p>}
                </div>
                {i.join && e > now && <Link className="btn btn-pink btn-sm" href={i.join}>เข้าห้องเรียน</Link>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
