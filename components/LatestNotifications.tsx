import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";

export default async function LatestNotifications({ supabase, userId }: { supabase: SupabaseClient; userId: string }) {
  const { data } = await supabase.from("notifications").select("id, title, body, link, read_at").eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(5);
  return (
    <section className="card">
      <h2>การแจ้งเตือน</h2>
      {!data?.length ? <p className="small muted">ยังไม่มีการแจ้งเตือน</p> : (
        <ul className="list small">
          {data.map((n) => (
            <li key={n.id} className={n.read_at ? "" : "unread"}><div className="grow">
              {n.link.startsWith("/") ? <Link href={n.link}><b>{n.title}</b></Link> : <b>{n.title}</b>}
              {n.body && <p className="muted">{n.body}</p>}
            </div></li>
          ))}
        </ul>
      )}
      <Link className="btn btn-line btn-sm" href="/notifications" style={{ marginTop: 10 }}>ดูทั้งหมด</Link>
    </section>
  );
}
