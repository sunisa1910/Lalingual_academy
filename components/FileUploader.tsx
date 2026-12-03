"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const safe = (name: string) => {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot).toLowerCase().replace(/[^a-z0-9.]/g, "") : "";
  const base = (dot > 0 ? name.slice(0, dot) : name).normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 60) || "file";
  return base + ext;
};

export default function FileUploader({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const supabase = createClient();
    setBusy(true);
    let done = 0;
    for (const file of Array.from(files)) {
      if (file.size > 50 * 1024 * 1024) { setMsg(`${file.name} ใหญ่เกิน 50 MB`); continue; }
      setMsg(`กำลังอัปโหลด ${file.name}…`);
      const path = `${courseId}/${lessonId}/${crypto.randomUUID()}-${safe(file.name)}`;
      const up = await supabase.storage.from("course-files").upload(path, file, { contentType: file.type || undefined });
      if (up.error) { setMsg(`อัปโหลด ${file.name} ไม่สำเร็จ: ${up.error.message}`); continue; }
      const row = await supabase.from("lesson_files").insert({
        lesson_id: lessonId, storage_path: path, name: file.name, mime_type: file.type, size_bytes: file.size,
      });
      if (row.error) { await supabase.storage.from("course-files").remove([path]); setMsg(row.error.message); continue; }
      done++;
    }
    setBusy(false);
    if (done) setMsg(`อัปโหลดแล้ว ${done} ไฟล์`);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
      style={{ border: `2px dashed ${over ? "var(--pink)" : "#CDD2E0"}`, borderRadius: 10, padding: 20, textAlign: "center", background: over ? "var(--blush)" : "#fff" }}
    >
      <p style={{ marginBottom: 10 }}>ลากไฟล์มาวางตรงนี้ หรือ</p>
      <label className="btn btn-navy" style={{ display: "inline-flex" }}>
        {busy ? "กำลังอัปโหลด…" : "เลือกไฟล์"}
        <input ref={input} type="file" multiple hidden disabled={busy} onChange={(e) => upload(e.target.files)} />
      </label>
      <p className="small muted" style={{ marginTop: 10 }}>PDF, รูปภาพ, เสียง, วิดีโอ, Word, PowerPoint · สูงสุดไฟล์ละ 50 MB</p>
      {msg && <p className="small" role="status" style={{ marginTop: 6 }}>{msg}</p>}
    </div>
  );
}
