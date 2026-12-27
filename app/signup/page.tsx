"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SRC_COOKIE, readSource } from "@/lib/campaign";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 8) return setError("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
    setBusy(true);
    setError("");
    const { data, error } = await createClient().auth.signUp({
      email: String(f.get("email")),
      password,
      options: {
        data: { full_name: String(f.get("full_name")), role: String(f.get("role")), ...readSource(document.cookie.split("; ").find((c) => c.startsWith(`${SRC_COOKIE}=`))?.slice(SRC_COOKIE.length + 1)) },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setBusy(false);
    if (error) return setError(error.message.includes("registered") ? "อีเมลนี้มีบัญชีแล้ว ลองเข้าสู่ระบบ" : error.message);
    if (data.session) {
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      router.refresh();
    } else setSent(true);
  }

  return (
    <div className="auth">
      <div className="card">
        <Link href="/"><img src="/images/logo.png" alt="lalingual Academy" /></Link>
        <h1>สมัครสมาชิก</h1>
        <p className="sub">สมัครฟรี ดูคอร์ส ซื้อคอร์ส หรือรับคำเชิญจากครูหลิน</p>
        {sent ? (
          <p className="note">เราส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์ในอีเมลเพื่อเริ่มใช้งานได้เลยค่ะ</p>
        ) : (
          <form className="stack" onSubmit={onSubmit}>
            <div className="seg" role="radiogroup" aria-label="ประเภทบัญชี">
              <label><input type="radio" name="role" value="student" defaultChecked /> นักเรียน</label>
              <label><input type="radio" name="role" value="parent" /> ผู้ปกครอง</label>
            </div>
            <label>ชื่อ-นามสกุล<input name="full_name" required autoComplete="name" /></label>
            <label>อีเมล<input name="email" type="email" required autoComplete="email" /></label>
            <label>รหัสผ่าน (อย่างน้อย 8 ตัว)<input name="password" type="password" required autoComplete="new-password" /></label>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="btn btn-pink" disabled={busy}>{busy ? "กำลังสมัคร…" : "สมัครสมาชิก"}</button>
            <p className="small muted" style={{ textAlign: "center" }}>มีบัญชีแล้ว? <Link href="/login">เข้าสู่ระบบ</Link> · <Link href="/courses">ดูคอร์สก่อน</Link></p>
          </form>
        )}
      </div>
    </div>
  );
}
