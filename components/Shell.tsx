import Link from "next/link";
import { homeFor, type Profile } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

const TEACHER = [
  { href: "/teacher", label: "ภาพรวม" },
  { href: "/teacher/schedule", label: "ตารางสอน" },
  { href: "/teacher/courses", label: "หลักสูตร" },
  { href: "/teacher/words", label: "คำศัพท์" },
  { href: "/teacher/people", label: "นักเรียน" },
  { href: "/teacher/placement", label: "วัดระดับ" },
  { href: "/teacher/payments", label: "การชำระเงิน" },
  { href: "/teacher/profile", label: "โปรไฟล์" },
  { href: "/teacher/settings", label: "ตั้งค่า" },
];
const NAV: Record<Profile["role"], { href: string; label: string }[]> = {
  manager: [{ href: "/teacher/admin", label: "ผู้ดูแล" }, ...TEACHER.filter((n) => n.href !== "/teacher/profile")],
  teacher: TEACHER,
  student: [
    { href: "/student", label: "แดชบอร์ด" },
    { href: "/student/words", label: "คำศัพท์" },
    { href: "/student/schedule", label: "จองตารางเรียน" },
    { href: "/courses", label: "คอร์สทั้งหมด" },
    { href: "/student/profile", label: "โปรไฟล์" },
  ],
  parent: [
    { href: "/parent", label: "แดชบอร์ดลูก" },
    { href: "/parent/schedule", label: "จองตารางเรียน" },
    { href: "/courses", label: "คอร์สทั้งหมด" },
  ],
};

const ROLE: Record<Profile["role"], string> = { manager: "ผู้จัดการระบบ", teacher: "ครู", student: "นักเรียน", parent: "ผู้ปกครอง" };

export default async function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true })
    .eq("user_id", profile.id).is("read_at", null);
  const nav = NAV[profile.role];

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link href={homeFor(profile.role)}><img src="/images/logo.png" alt="lalingual Academy" /></Link>
          <nav className="topnav" aria-label="Main">
            {nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
          </nav>
          <div className="who">
            <Link href="/notifications" className="bell" aria-label={`การแจ้งเตือน ${count ?? 0} รายการใหม่`}>
              🔔{!!count && <i>{count > 9 ? "9+" : count}</i>}
            </Link>
            <span>{profile.full_name || profile.email} · {ROLE[profile.role]}</span>
            <form action={signOut}><button className="btn btn-line btn-sm">ออกจากระบบ</button></form>
          </div>
        </div>
        <nav className="mnav" aria-label="เมนู">
          {nav.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
        </nav>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
