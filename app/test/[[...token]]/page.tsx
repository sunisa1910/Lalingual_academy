import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PlacementTest from "@/components/PlacementTest";
import { publicQuestions } from "@/lib/placement-bank";

export const metadata: Metadata = {
  title: "แบบทดสอบวัดระดับภาษาอังกฤษ | lalingual Academy",
  description: "วัดระดับภาษาอังกฤษฟรี ประมาณ 10–20 นาที รู้ผลทันที ไม่ต้องสมัครสมาชิก",
};
export const dynamic = "force-dynamic";

/** /test = general link · /test/<token> = personal link for one learner */
export default async function TestPage({ params }: { params: Promise<{ token?: string[] }> }) {
  const { token: parts } = await params;
  if (parts && parts.length > 1) notFound();
  const token = parts?.[0] ?? null;

  let name = "", notice = "";
  if (token) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("placement_invite", { invite: token });
    const row = (data as { student_name: string; done: boolean }[] | null)?.[0];
    if (error) notice = "ระบบยังไม่พร้อมใช้งานชั่วคราว กรุณาลองใหม่อีกครั้ง หรือทักครูหลิน";
    else if (!row) notice = "ลิงก์นี้ไม่ถูกต้องหรือถูกลบแล้ว กรุณาขอลิงก์ใหม่จากครู";
    else if (row.done) notice = "ลิงก์นี้ทำแบบทดสอบเรียบร้อยแล้ว ครูได้รับผลแล้วค่ะ";
    else name = row.student_name;
  }

  return (
    <main className="quiz">
      <img src="/images/logo.png" alt="lalingual Academy" className="quiz-logo" />
      {notice ? (
        <section className="card stack" style={{ textAlign: "center" }}>
          <h1>แบบทดสอบวัดระดับ</h1><p>{notice}</p>
          <a className="btn btn-pink" href="https://m.me/lynportutor" target="_blank" rel="noopener">ทักครูหลินทาง Messenger</a>
        </section>
      ) : (
        <PlacementTest token={token} initialName={name} kids={publicQuestions("kids")} standard={publicQuestions("standard")} />
      )}
    </main>
  );
}
