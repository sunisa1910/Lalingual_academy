"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SlipUpload({ courseId, userId, orderId }: { courseId: string; userId: string; orderId: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit() {
    if (!file) return setErr("กรุณาเลือกรูปสลิป");
    if (file.size > 10 * 1024 * 1024) return setErr("ไฟล์ใหญ่เกิน 10 MB");
    setBusy(true);
    setErr("");
    const supabase = createClient();
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${userId}/${courseId}-${Date.now()}.${ext}`;
    const up = await supabase.storage.from("payment-slips").upload(path, file, { contentType: file.type || undefined });
    if (up.error) { setBusy(false); return setErr("อัปโหลดไม่สำเร็จ: " + up.error.message); }
    const row = await supabase.from("payments").insert({ course_id: courseId, slip_path: path, order_id: orderId });
    if (row.error) { setBusy(false); return setErr("บันทึกไม่สำเร็จ: " + row.error.message); }
    router.refresh();
  }

  return (
    <div className="stack">
      <label>แนบสลิปการโอน
        <input type="file" accept="image/*,application/pdf" onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          setFile(f);
          setPreview(f && f.type.startsWith("image/") ? URL.createObjectURL(f) : "");
        }} />
      </label>
      {preview && <img src={preview} alt="ตัวอย่างสลิป" style={{ maxHeight: 260, width: "auto", borderRadius: 8, border: "1px solid var(--rule)" }} />}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn btn-pink" onClick={submit} disabled={busy || !file}>{busy ? "กำลังส่ง…" : "ส่งสลิป"}</button>
    </div>
  );
}
