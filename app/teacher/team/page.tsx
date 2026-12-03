import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import RoleSelect from "@/components/RoleSelect";
import ActionButton from "@/components/ActionButton";
import { setRole, setAccountStatus } from "../actions";

export default async function Team() {
  const { supabase, profile } = await requireProfile("teacher");
  if (profile.role !== "manager") redirect("/teacher");

  const { data: people } = await supabase
    .from("profiles").select("id, full_name, email, role, status, created_at").order("created_at", { ascending: false });
  const order: Record<string, number> = { manager: 0, teacher: 1, parent: 2, student: 3 };
  const rows = [...(people ?? [])].sort((a, b) => order[a.role] - order[b.role]);

  return (
    <>
      <div className="page-head">
        <div><h1>สิทธิ์ผู้ใช้</h1><p>เฉพาะผู้จัดการระบบ: กำหนดว่าใครเป็นผู้จัดการ ครู นักเรียน หรือผู้ปกครอง และระงับบัญชีได้</p></div>
      </div>
      <section className="card">
        <ul className="list">
          {rows.map((p) => {
            const self = p.id === profile.id;
            return (
              <li key={p.id}>
                <div className="grow">
                  <b>{p.full_name || p.email}</b> {self && <span className="badge">คุณ</span>}{" "}
                  {p.status === "rejected" && <span className="badge b-invited">ระงับ</span>}
                  <p className="small muted">{p.email} · สมัครเมื่อ {new Date(p.created_at).toLocaleDateString("th-TH")}</p>
                </div>
                <RoleSelect value={p.role} disabled={self} onChange={setRole.bind(null, p.id)} />
                {!self && (p.status === "rejected"
                  ? <ActionButton className="btn btn-navy btn-sm" action={setAccountStatus.bind(null, p.id, "approved")}>เปิดใช้งาน</ActionButton>
                  : <ActionButton className="btn btn-danger btn-sm" confirmText="ระงับบัญชีนี้?" action={setAccountStatus.bind(null, p.id, "rejected")}>ระงับ</ActionButton>)}
              </li>
            );
          })}
        </ul>
        <p className="small muted" style={{ marginTop: 12 }}>เปลี่ยนสิทธิ์ของตัวเองไม่ได้ เพื่อกันไม่ให้ล็อกตัวเองออกจากระบบ</p>
      </section>
    </>
  );
}
