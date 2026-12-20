import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createRoom, dailyConfigured, meetingToken, roomUrl } from "@/lib/daily";
import { thRange } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Video room for a booked 1:1 class (from the booking calendar). */
export default async function SlotClassroom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();
  if (profile.role === "parent") redirect("/parent/schedule");

  // RLS: teachers see every slot; students only their own bookings.
  const { data: slot } = await supabase.from("class_slots").select("id, starts_at, ends_at, status, room_name").eq("id", id).single();
  if (!slot || slot.status !== "booked") notFound();

  const isTeacher = profile.role === "teacher" || profile.role === "manager";
  const back = isTeacher ? `/teacher/schedule?slot=${id}` : "/student/schedule";

  let src: string | null = null;
  let problem = "";
  if (!dailyConfigured()) {
    problem = "ห้องเรียนออนไลน์ยังไม่ได้ตั้งค่า (ต้องใส่ Daily API key)";
  } else {
    let room = slot.room_name;
    if (!room && isTeacher) {
      room = await createRoom(id);
      await supabase.from("class_slots").update({ room_name: room }).eq("id", id);
    }
    if (!room) problem = "ครูยังไม่ได้เปิดห้อง ลองรีเฟรชอีกครั้งตอนใกล้เวลาเรียน";
    else src = `${await roomUrl(room)}?t=${await meetingToken(room, profile.full_name || profile.email, isTeacher)}`;
  }

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--navy)" }}>
      <header className="row" style={{ padding: "10px 16px", color: "#fff" }}>
        <Link href={back} className="btn btn-line btn-sm">← ออกจากห้อง</Link>
        <b className="grow">{thRange(slot.starts_at, slot.ends_at)}</b>
        <img src="/images/logo-white.png" alt="lalingual Academy" style={{ height: 30, width: "auto" }} />
      </header>
      {src ? (
        <iframe src={src} title="ห้องเรียนออนไลน์"
          allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
          style={{ flex: 1, border: 0, width: "100%" }} />
      ) : (
        <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 24 }}>
          <div className="card" style={{ maxWidth: 440, textAlign: "center" }}>
            <h2>ยังเข้าห้องไม่ได้</h2>
            <p className="muted" style={{ margin: "10px 0 16px" }}>{problem}</p>
            <Link className="btn btn-pink" href={back}>กลับ</Link>
          </div>
        </div>
      )}
    </div>
  );
}
