import "server-only";
import { createSign } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminReady, createAdmin } from "@/lib/supabase/admin";

// The teacher shares her Google Calendar with this service account ("Make changes to events").
// Booked classes are then written straight into it, so her phone's Google Calendar alerts apply.
export const googleEmail = () => process.env.GOOGLE_CALENDAR_CLIENT_EMAIL ?? "";
export const googleReady = () => !!googleEmail() && !!process.env.GOOGLE_CALENDAR_PRIVATE_KEY && adminReady();

export type GoogleEvent = { id: string; title: string; starts_at: string; ends_at: string; allDay: boolean };

let cached: { token: string; until: number } | null = null;
async function accessToken() {
  if (cached && cached.until > Date.now()) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({
    iss: googleEmail(), scope: "https://www.googleapis.com/auth/calendar.events",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  })}`;
  const sig = createSign("RSA-SHA256").update(body).sign(process.env.GOOGLE_CALENDAR_PRIVATE_KEY!.replace(/\\n/g, "\n"), "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${body}.${sig}` }),
  });
  if (!res.ok) throw new Error(`Google sign-in ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, until: Date.now() + (j.expires_in - 120) * 1000 };
  return cached.token;
}

async function api(calendar: string, path: string, method = "GET", body?: object) {
  return fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar)}/events${path}`, {
    method, cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
}
const explain = (status: number) =>
  status === 404 ? "ไม่พบปฏิทิน ตรวจอีเมลและการแชร์อีกครั้ง"
  : status === 403 ? "ยังไม่ได้ให้สิทธิ์แก้ไขกิจกรรม (Make changes to events)" : `Google ตอบกลับ ${status}`;

/** Slot ids are valid Google event ids once the dashes are gone (0-9, a-f). */
const eventId = (slot: string) => slot.replace(/-/g, "");

/** The teacher's own events in a period (our classes excluded). Empty when not connected or Google is down. */
export async function googleEvents(supabase: SupabaseClient, from: Date, to: Date): Promise<GoogleEvent[]> {
  if (!googleReady()) return [];
  const { data: cfg } = await supabase.from("calendar_settings").select("google_calendar_id").maybeSingle();
  if (!cfg?.google_calendar_id) return [];
  try {
    const q = new URLSearchParams({ singleEvents: "true", orderBy: "startTime", maxResults: "250", timeMin: from.toISOString(), timeMax: to.toISOString() });
    const res = await api(cfg.google_calendar_id, `?${q}`);
    if (!res.ok) return [];
    type Item = { id: string; summary?: string; transparency?: string; extendedProperties?: { private?: { lalingual?: string } };
      start: { dateTime?: string; date?: string }; end: { dateTime?: string; date?: string } };
    return ((await res.json()) as { items: Item[] }).items
      .filter((e) => !e.extendedProperties?.private?.lalingual)
      .map((e) => ({
        id: e.id, title: e.summary || "ไม่ว่าง", allDay: !e.start.dateTime,
        starts_at: e.start.dateTime ?? `${e.start.date}T00:00:00+07:00`, ends_at: e.end.dateTime ?? `${e.end.date}T00:00:00+07:00`,
      }));
  } catch { return []; }
}

/** Brings Google Calendar in line with the bookings. Safe to run any time; never throws. */
export async function syncGoogle(): Promise<void> {
  if (!googleReady()) return;
  const db = createAdmin();
  const { data: cfg } = await db.from("calendar_settings").select("google_calendar_id").maybeSingle();
  const cal = cfg?.google_calendar_id;
  if (!cal) return;
  let problem = "";
  try {
    const { data: slots, error } = await db.from("class_slots")
      .select("id, starts_at, ends_at, status, topic, student_id, google_state, profiles!class_slots_student_id_fkey(full_name, nickname, email), c:courses!class_slots_for_course_fkey(title)")
      .gte("starts_at", new Date(Date.now() - 86400_000).toISOString())
      .or("status.eq.booked,google_state.neq.").order("starts_at").limit(500);
    if (error) throw new Error(error.message);
    for (const s of slots ?? []) {
      const want = s.status === "booked" ? [cal, s.student_id, s.starts_at, s.topic].join("|") : "";
      if (want === s.google_state) continue;
      let res: Response;
      if (want) {
        const p = s.profiles as unknown as { full_name: string; nickname: string; email: string } | null;
        const course = (s.c as unknown as { title: string } | null)?.title;
        const event = {
          id: eventId(s.id), status: "confirmed",
          summary: `สอน ${p?.nickname || p?.full_name || p?.email || "นักเรียน"}${course ? ` · ${course}` : ""}`,
          description: [s.topic && `อยากฝึก: ${s.topic}`, "จองผ่าน lalingual Academy"].filter(Boolean).join("\n"),
          start: { dateTime: s.starts_at }, end: { dateTime: s.ends_at },
          extendedProperties: { private: { lalingual: s.id } },
        };
        res = await api(cal, "", "POST", event);
        if (res.status === 409) res = await api(cal, `/${eventId(s.id)}`, "PUT", event); // seen before: update or revive
      } else {
        res = await api(cal, `/${eventId(s.id)}`, "DELETE");
      }
      const gone = !want && (res.status === 404 || res.status === 410);
      if (!res.ok && !gone) { problem = explain(res.status); break; }
      await db.from("class_slots").update({ google_state: want }).eq("id", s.id);
    }
  } catch (e) { problem = e instanceof Error ? e.message : "ซิงค์ไม่สำเร็จ"; }
  await db.from("calendar_settings").update({ last_error: problem, ...(problem ? {} : { last_synced_at: new Date().toISOString() }) }).eq("id", true);
}
