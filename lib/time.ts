// Thai time (UTC+7, no daylight saving) helpers used by the booking calendar.
const TH = 7 * 3600_000;
const DAY = 86400_000;

/** Start of the Thai-time week (Monday 00:00) `offset` weeks from now, as a UTC Date. */
export function weekStart(offset = 0, now = new Date()) {
  const th = new Date(now.getTime() + TH);
  const dow = (th.getUTCDay() + 6) % 7; // Monday = 0
  const mondayTh = Date.UTC(th.getUTCFullYear(), th.getUTCMonth(), th.getUTCDate()) - dow * DAY;
  return new Date(mondayTh - TH + offset * 7 * DAY);
}

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

/** "YYYY-MM-DD" of a moment in Thai time. */
export const thDateKey = (iso: string | Date) => new Date(new Date(iso).getTime() + TH).toISOString().slice(0, 10);

/** "HH:MM" in Thai time. */
export const thClock = (iso: string | Date) => new Date(new Date(iso).getTime() + TH).toISOString().slice(11, 16);

export const thDayLabel = (d: Date) =>
  d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "short", day: "numeric", month: "short" });

export const thRange = (a: string, b: string) =>
  `${new Date(a).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "short", day: "numeric", month: "short" })} ${thClock(a)}–${thClock(b)} น.`;

/** Parse a "YYYY-MM-DD" + "HH:MM" typed in Thai time. */
export const fromThai = (date: string, time: string) => new Date(`${date}T${time}:00+07:00`);

const gcalStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** One-click "add to Google Calendar" link for a single class. */
export const googleCalendarLink = (title: string, start: string, end: string, details = "") =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}` +
  `&dates=${gcalStamp(start)}/${gcalStamp(end)}&details=${encodeURIComponent(details)}&ctz=Asia/Bangkok`;
