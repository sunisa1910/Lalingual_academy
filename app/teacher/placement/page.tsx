import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import ShareLink from "@/components/ShareLink";
import { BLUEPRINTS, level as levelInfo, levelIndex } from "@/lib/course-catalog";
import { SKILL_TH, VERSION_TH, type Scores, type TestVersion } from "@/lib/placement";
import { createInvite, deletePlacement } from "./actions";

export const dynamic = "force-dynamic";

type Row = {
  id: string; token: string | null; student_name: string; age: number | null; contact: string; version: TestVersion | "";
  level: string; scores: Scores; writing: string; created_at: string; submitted_at: string | null;
};

const suggest = (level: string, age: number) => {
  const li = levelIndex(level);
  return BLUEPRINTS.filter((b) => b.ages[0] <= age && age <= b.ages[1] && levelIndex(b.levels[0]) <= li && li <= levelIndex(b.levels[1])).slice(0, 5);
};

export default async function Placement() {
  const { supabase } = await requireProfile("teacher");
  const { data, error } = await supabase.from("placement_tests")
    .select("id, token, student_name, age, contact, version, level, scores, writing, created_at, submitted_at")
    .order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as Row[];
  const waiting = rows.filter((r) => !r.submitted_at);
  const done = rows.filter((r) => r.submitted_at).sort((a, b) => b.submitted_at!.localeCompare(a.submitted_at!));
  const msg = (name?: string) => `${name ? `สวัสดีค่ะ ${name} ` : ""}ทำแบบทดสอบวัดระดับภาษาอังกฤษกับ lalingual Academy ได้ที่ลิงก์นี้เลยค่ะ ฟรี รู้ผลทันที`;

  return (
    <>
      <div className="page-head"><div><h1>แบบทดสอบวัดระดับ</h1><p>ส่งลิงก์ให้นักเรียน ทำได้เลยไม่ต้องสมัครสมาชิก ผลจะขึ้นที่หน้านี้</p></div></div>
      {error && <p className="note err" style={{ marginBottom: 14 }}>โหลดผลไม่สำเร็จ ฐานข้อมูลยังไม่พร้อม</p>}
      <div className="cols">
        <div>
          <section className="card">
            <h2>ผลการทดสอบ ({done.length})</h2>
            {!done.length ? <p className="empty">ยังไม่มีผล คัดลอกลิงก์แล้วส่งให้นักเรียนได้เลย</p> : (
              <ul className="list">
                {done.map((r) => {
                  const rec = suggest(r.level, r.age ?? 18);
                  return (
                    <li key={r.id}>
                      <details className="grow">
                        <summary style={{ cursor: "pointer" }}>
                          <b>{r.student_name}</b> <span className="badge b-level">{levelInfo(r.level)?.label ?? r.level}</span>
                          <span className="small muted"> อายุ {r.age} · {r.scores.correct}/{r.scores.total} · {new Date(r.submitted_at!).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" })}</span>
                        </summary>
                        <div className="stack small" style={{ padding: "10px 0" }}>
                          {r.contact && <p>ติดต่อ: {r.contact}</p>}
                          <p>{r.version && VERSION_TH[r.version]} · {r.scores.skills?.map((s) => `${SKILL_TH[s.skill]} ${s.correct}/${s.total}`).join(" · ")}</p>
                          <p>ตามระดับ: {r.scores.levels?.map((l) => `${l.level} ${l.correct}/${l.total}`).join(" · ")}</p>
                          <p><b>แม่แบบคอร์สที่ตรง:</b> {rec.length ? rec.map((b) => b.title).join(", ") : "ยังไม่มีแม่แบบที่ตรงทั้งอายุและระดับ"}</p>
                          {r.writing && <div className="note"><b>งานเขียน</b><p className="content" lang="en">{r.writing}</p></div>}
                          <ActionButton className="btn btn-danger btn-sm" confirmText={`ลบผลของ ${r.student_name}? กู้คืนไม่ได้`} action={deletePlacement.bind(null, r.id)}>ลบผลนี้</ActionButton>
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {!!waiting.length && (
            <section className="card">
              <h2>ส่งลิงก์แล้ว รอทำ ({waiting.length})</h2>
              <ul className="list">
                {waiting.map((r) => (
                  <li key={r.id}>
                    <div className="grow stack" style={{ gap: 6 }}>
                      <b>{r.student_name}</b>
                      <ShareLink compact path={`/test/${r.token}`} message={msg(r.student_name)} />
                    </div>
                    <ActionButton className="btn btn-danger btn-sm" confirmText="ลบลิงก์นี้? นักเรียนจะเปิดไม่ได้อีก" action={deletePlacement.bind(null, r.id)}>ลบ</ActionButton>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="placement-side">
          <section className="card stack">
            <h2 style={{ margin: 0 }}>ลิงก์ทั่วไป</h2>
            <p className="small muted">ลิงก์เดียวส่งได้ทุกคน หรือโพสต์ในเพจ</p>
            <ShareLink path="/test" message={msg()} />
          </section>
          <form className="card stack" action={createInvite}>
            <h2 style={{ margin: 0 }}>ลิงก์เฉพาะคน</h2>
            <p className="small muted">ใส่ชื่อไว้ให้แล้ว ใช้ได้ครั้งเดียว และเห็นว่าใครยังไม่ทำ</p>
            <label>ชื่อนักเรียน<input name="student_name" required maxLength={100} /></label>
            <button className="btn btn-navy">สร้างลิงก์</button>
          </form>
        </div>
      </div>
    </>
  );
}
