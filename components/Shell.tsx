import Link from "next/link";
import type { Profile } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";

const NAV: Record<Profile["role"], { href: string; label: string }[]> = {
  teacher: [
    { href: "/teacher", label: "ภาพรวม" },
    { href: "/teacher/courses", label: "หลักสูตร" },
    { href: "/teacher/people", label: "นักเรียนและผู้ปกครอง" },
  ],
  student: [{ href: "/student", label: "คอร์สของฉัน" }],
  parent: [{ href: "/parent", label: "ความคืบหน้าของลูก" }],
};

const ROLE: Record<Profile["role"], string> = { teacher: "ครู", student: "นักเรียน", parent: "ผู้ปกครอง" };

export default function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link href={`/${profile.role}`}><img src="/images/logo.png" alt="lalingual Academy" /></Link>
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
