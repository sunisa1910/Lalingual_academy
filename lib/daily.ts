import "server-only";

const API = "https://api.daily.co/v1";
const key = () => process.env.DAILY_API_KEY;

export const dailyConfigured = () => !!key();

/** Full room URL (includes the account's daily.co subdomain), looked up from the API. */
export async function roomUrl(room: string) {
  const res = await fetch(`${API}/rooms/${room}`, { headers: { Authorization: `Bearer ${key()}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`Daily room ${room} ${res.status}`);
  return ((await res.json()) as { url: string }).url;
}

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Daily ${path} ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** Private room per lesson; only people holding a meeting token can enter. */
export async function createRoom(lessonId: string) {
  const name = `lesson-${lessonId.replace(/-/g, "").slice(0, 16)}`;
  try {
    await call("/rooms", {
      name,
      privacy: "private",
      properties: { enable_chat: true, enable_screenshare: true, enable_prejoin_ui: true, enable_knocking: false, max_participants: 12 },
    });
  } catch (e) {
    if (!String(e).includes("already exists")) throw e;
  }
  return name;
}

export async function meetingToken(room: string, userName: string, isOwner: boolean) {
  const { token } = await call<{ token: string }>("/meeting-tokens", {
    properties: { room_name: room, user_name: userName, is_owner: isOwner, exp: Math.floor(Date.now() / 1000) + 4 * 3600 },
  });
  return token;
}
