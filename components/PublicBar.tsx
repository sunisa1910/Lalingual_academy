import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function PublicBar() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims;
  return (
    <header className="topbar">
      <div className="topbar-in">
        <Link href="/"><img src="/images/logo.png" alt="lalingual Academy" /></Link>
        <nav className="topnav" aria-label="Main">
          <Link href="/courses">คอร์สออนไลน์</Link>
          <Link href="/test">วัดระดับฟรี</Link>
          <Link href="/#tutor">ครูหลิน</Link>
          <Link href="/#contact">ติดต่อ</Link>
        </nav>
        <div className="who">
          {signedIn ? (
            <Link className="btn btn-navy btn-sm" href="/dashboard">แดชบอร์ดของฉัน</Link>
          ) : (
            <>
              <Link className="btn btn-line btn-sm" href="/login">เข้าสู่ระบบ</Link>
              <Link className="btn btn-pink btn-sm" href="/signup">สมัครสมาชิก</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
