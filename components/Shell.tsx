import Link from "next/link";
import { homeFor, type Profile } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";

const TEACHER = [
    { href: "/teacher", label: "ภาพรวม" },
    { href: "/teacher/courses", label: "หลักสูตร" },
    { href: "/teacher/payments", label: "การชำระเงิน" },
    { href: "/teacher/people", label: "สมาชิก" },
    { href: "/teacher/settings", label: "ตั้งค่า" },
];
const NAV: Record<Profile["role"], { href: string; label: string }[]> = {
  manager: [...TEACHER, { href: "/teacher/team", label: "สิทธิ์ผู้ใช้" }],
  teacher: TEACHER,
  student: [{ href: "/student", label: "คอร์สของฉัน" }, { href: "/courses", label: "คอร์สทั้งหมด" }],
  parent: [{ href: "/parent", label: "ความคืบหน้าของลูก" }, { href: "/courses", label: "คอร์สทั้งหมด" }],
};

const ROLE: Record<Profile["role"], string> = { manager: "ผู้จัดการระบบ", teacher: "ครู", student: "นักเรียน", parent: "ผู้ปกครอง" };

export default function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link href={homeFor(profile.role)}><img src="/images/logo.png" alt="lalingual Academy" /></Link>
          <nav className="topnav" aria-label="Main">
            {NAV[profile.role].map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
          </nav>
          <div className="who">
            <span>{profile.full_name || profile.email} · {ROLE[profile.role]}</span>
            <form action={signOut}><button className="btn btn-line btn-sm">ออกจากระบบ</button></form>
          </div>
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
