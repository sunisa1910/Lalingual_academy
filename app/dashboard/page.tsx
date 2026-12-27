import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions/auth";

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role, status, full_name").eq("id", uid).single();
  if (profile?.status === "approved") redirect(profile.role === "manager" ? "/teacher/admin" : `/${profile.role}`);

  return (
    <div className="auth">
      <div className="card" style={{ textAlign: "center" }}>
        <Link href="/"><img src="/images/logo.png" alt="lalingual Academy" /></Link>
        <h1>บัญชีถูกระงับชั่วคราว</h1>
        <p className="sub">ติดต่อครูหลินทาง Messenger หากคิดว่าเกิดข้อผิดพลาด</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <a className="btn btn-line" href="https://m.me/lynportutor" target="_blank" rel="noopener">ทักครูทาง Messenger</a>
          <form action={signOut}><button className="btn btn-navy">ออกจากระบบ</button></form>
        </div>
      </div>
    </div>
  );
}
