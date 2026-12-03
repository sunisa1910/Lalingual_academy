import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createRoom, dailyConfigured, meetingToken, roomUrl } from "@/lib/daily";

export const dynamic = "force-dynamic";

export default async function Classroom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();
  if (profile.role === "parent") redirect("/parent");

  // RLS: teachers see every lesson; students only visible lessons of their courses.
  const { data: lesson } = await supabase.from("lessons").select("id, title, room_name, course_id").eq("id", id).single();
  if (!lesson) notFound();

  const isTeacher = profile.role === "teacher" || profile.role === "manager";
  const back = isTeacher ? `/teacher/lessons/${id}` : `/student/lessons/${id}`;

  let src: string | null = null;
  let problem = "";
  if (!dailyConfigured()) {
    problem = "ห้องเรียนออนไลน์ยังไม่ได้ตั้งค่า (ต้องใส่ Daily API key)";
  } else {
    let room = lesson.room_name;
    if (!room && isTeacher) {
      room = await createRoom(id);
      await supabase.from("lessons").update({ room_name: room }).eq("id", id);
    }
    if (!room) problem = "ครูยังไม่ได้เปิดห้องเรียนสำหรับบทนี้ ลองกลับมาใหม่ใกล้เวลาเรียน";
    else src = `${await roomUrl(room)}?t=${await meetingToken(room, profile.full_name || profile.email, isTeacher)}`;
  }

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", background: "var(--navy)" }}>
      <header className="row" style={{ padding: "10px 16px", color: "#fff" }}>
        <Link href={back} className="btn btn-line btn-sm">← ออกจากห้อง</Link>
        <b className="grow">{lesson.title}</b>
        <img src="/images/logo-white.png" alt="lalingual Academy" style={{ height: 30, width: "auto" }} />
      </header>
      {src ? (
        <iframe
          src={src}
          title="ห้องเรียนออนไลน์"
          allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
          style={{ flex: 1, border: 0, width: "100%" }}
        />
      ) : (
        <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 24 }}>
          <div className="card" style={{ maxWidth: 440, textAlign: "center" }}>
            <h2>ยังเข้าห้องไม่ได้</h2>
            <p className="muted" style={{ margin: "10px 0 16px" }}>{problem}</p>
            <Link className="btn btn-pink" href={back}>กลับไปที่บทเรียน</Link>
          </div>
        </div>
      )}
    </div>
  );
}
