"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AvatarUpload({ userId }: { userId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setMsg("รูปใหญ่เกิน 5 MB");
    setMsg("กำลังอัปโหลด…");
    const db = createClient();
    const path = `${userId}/${Date.now()}`;
    const up = await db.storage.from("avatars").upload(path, file, { contentType: file.type });
    const row = up.error ? up : await db.from("profiles").update({ avatar_path: path }).eq("id", userId);
    if (row.error) return setMsg("อัปโหลดไม่สำเร็จ ลองใหม่อีกครั้ง");
    setMsg("");
    router.refresh();
  }
  return (
    <div>
      <label className="btn btn-line btn-sm" style={{ display: "inline-flex" }}>เปลี่ยนรูป
        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e.target.files?.[0])} />
      </label>
      {msg && <p className="small" role="status">{msg}</p>}
    </div>
  );
}
