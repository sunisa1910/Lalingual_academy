"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setBusy(false);
    if (error) {
      setError(error.message.includes("confirm") ? "กรุณายืนยันอีเมลก่อน (เช็คกล่องจดหมาย)" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      return;
    }
    const next = params.get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <label>อีเมล<input name="email" type="email" autoComplete="email" required /></label>
      <label>รหัสผ่าน<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn btn-pink" disabled={busy}>{busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</button>
      <p className="small muted" style={{ textAlign: "center" }}>
        ยังไม่มีบัญชี? <Link href={`/signup${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`}>สมัครสมาชิก</Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="auth">
      <div className="card">
        <Link href="/"><img src="/images/logo.png" alt="lalingual Academy" /></Link>
        <h1>เข้าสู่ระบบ</h1>
        <p className="sub">สำหรับครู นักเรียน และผู้ปกครอง</p>
        <Suspense><LoginForm /></Suspense>
      </div>
    </div>
  );
}
