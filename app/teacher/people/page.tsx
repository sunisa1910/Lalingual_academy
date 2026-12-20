import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import { setAccountStatus, linkParent, unlinkParent } from "../actions";

type P = { id: string; full_name: string; email: string; role: string; status: string };
const STATUS: Record<string, string> = { pending: "รออนุมัติ", approved: "ใช้งาน", rejected: "ระงับ" };

export default async function People() {
  const { supabase } = await requireProfile("teacher");
  const [{ data: people }, { data: links }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role, status").in("role", ["student", "parent"]).order("created_at", { ascending: false }),
    supabase.from("parent_links").select("parent_id, student_id"),
  ]);
  const all = (people ?? []) as P[];
  const name = (id: string) => { const p = all.find((x) => x.id === id); return p?.full_name || p?.email || "?"; };
  const students = all.filter((p) => p.role === "student");
  const parents = all.filter((p) => p.role === "parent");

  const Row = ({ p }: { p: P }) => (
    <li>
      <div className="grow">
        {p.role === "student" ? <Link href={`/teacher/students/${p.id}`}><b>{p.full_name || p.email}</b></Link> : <b>{p.full_name || p.email}</b>} <span className={`badge ${p.status === "pending" ? "b-pending" : ""}`}>{STATUS[p.status]}</span>
        <p className="small muted">{p.email}</p>
        {p.role === "parent" && (
          <p className="small">ลูก: {links?.filter((l) => l.parent_id === p.id).map((l) => (
            <span key={l.student_id} className="badge" style={{ marginRight: 6 }}>
              {name(l.student_id)}{" "}
              <ActionButton className="btn btn-sm" action={unlinkParent.bind(null, p.id, l.student_id)}>×</ActionButton>
            </span>
          ))}</p>
        )}
      </div>
      <div className="row">
        {p.status !== "approved" && <ActionButton className="btn btn-navy btn-sm" action={setAccountStatus.bind(null, p.id, "approved")}>เปิดใช้งาน</ActionButton>}
        {p.status !== "rejected" && <ActionButton className="btn btn-danger btn-sm" confirmText="ระงับบัญชีนี้?" action={setAccountStatus.bind(null, p.id, "rejected")}>ระงับ</ActionButton>}
      </div>
    </li>
  );

  return (
    <>
      <div className="page-head"><div><h1>นักเรียนและผู้ปกครอง</h1><p>แตะชื่อนักเรียนเพื่อดูแดชบอร์ดรายคน · ผู้ปกครองเชื่อมเองได้ด้วยรหัสในโปรไฟล์ของนักเรียน และระงับบัญชีได้หากจำเป็น</p></div></div>
      <div className="cols">
        <div>
          <section className="card"><h2>นักเรียน ({students.length})</h2>
            {students.length ? <ul className="list">{students.map((p) => <Row key={p.id} p={p} />)}</ul> : <p className="small muted">ยังไม่มีนักเรียน</p>}
          </section>
          <section className="card"><h2>ผู้ปกครอง ({parents.length})</h2>
            {parents.length ? <ul className="list">{parents.map((p) => <Row key={p.id} p={p} />)}</ul> : <p className="small muted">ยังไม่มีผู้ปกครอง</p>}
          </section>
        </div>
        <form className="card stack" action={linkParent}>
          <h2>เชื่อมผู้ปกครองกับนักเรียน</h2>
          <label>ผู้ปกครอง
            <select name="parent_id" required defaultValue="">
              <option value="" disabled>เลือกผู้ปกครอง</option>
              {parents.filter((p) => p.status === "approved").map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}
            </select>
          </label>
          <label>นักเรียน (ลูก)
            <select name="student_id" required defaultValue="">
              <option value="" disabled>เลือกนักเรียน</option>
              {students.filter((p) => p.status === "approved").map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}
            </select>
          </label>
          <button className="btn btn-pink">เชื่อม</button>
        </form>
      </div>
    </>
  );
}
