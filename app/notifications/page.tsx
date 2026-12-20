import Shell from "@/components/Shell";
import ActionButton from "@/components/ActionButton";
import { requireProfile } from "@/lib/auth";
import { markAllRead, openNotification } from "./actions";

export const dynamic = "force-dynamic";

export default async function Notifications() {
  const { supabase, profile } = await requireProfile();
  const { data: items } = await supabase.from("notifications")
    .select("id, title, body, link, read_at, created_at").eq("user_id", profile.id)
    .order("created_at", { ascending: false }).limit(100);
  const unread = items?.filter((n) => !n.read_at).length ?? 0;

  return (
    <Shell profile={profile}>
      <div className="page-head">
        <div><h1>การแจ้งเตือน</h1><p>คาบเรียน การจอง ความคืบหน้า และใบประกาศ</p></div>
        {!!unread && <ActionButton className="btn btn-line" action={markAllRead}>อ่านทั้งหมดแล้ว ({unread})</ActionButton>}
      </div>
      <section className="card">
        {!items?.length ? <p className="empty">ยังไม่มีการแจ้งเตือน</p> : (
          <ul className="list">
            {items.map((n) => (
              <li key={n.id} className={n.read_at ? "" : "unread"}>
                <div className="grow">
                  <b>{n.title}</b>
                  {n.body && <p className="small">{n.body}</p>}
                  <p className="small muted">{new Date(n.created_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                {n.link && <ActionButton className="btn btn-line btn-sm" action={openNotification.bind(null, n.id, n.link)}>เปิด</ActionButton>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Shell>
  );
}
