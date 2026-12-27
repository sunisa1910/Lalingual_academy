import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import { READY_SETS } from "@/lib/word-sets";
import { checkSentence, createSet, addReadySet } from "./actions";

export const dynamic = "force-dynamic";

export default async function Words() {
  const { supabase } = await requireProfile("teacher");
  const [{ data: sets }, { data: todo }] = await Promise.all([
    supabase.from("word_sets").select("id, title, level, template_key, words(count)").order("created_at"),
    supabase.from("word_sentences").select("id, sentence, words(word), profiles(full_name, nickname, email)").is("checked_at", null).order("created_at").limit(30),
  ]);
  const used = new Set(sets?.map((s) => s.template_key));
  const ready = READY_SETS.filter((r) => !used.has(r.key));

  return (
    <>
      <div className="page-head"><div><h1>คำศัพท์</h1><p>เลือกชุดคำ กด “เริ่มคลาส” แล้วแชร์หน้าจอสอนได้เลย หลังเรียนระบบส่งคำให้นักเรียนทบทวนเอง</p></div></div>
      <div className="cols">
        <div>
          {!!todo?.length && (
            <section className="card">
              <h2>ประโยครอตรวจ ({todo.length})</h2>
              <ul className="list">
                {todo.map((t) => {
                  const p = t.profiles as unknown as { full_name: string; nickname: string; email: string } | null;
                  return (
                    <li key={t.id}>
                      <form action={checkSentence} className="grow stack" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={t.id} />
                        <p className="small muted">{p?.nickname || p?.full_name || p?.email} · <b>{(t.words as unknown as { word: string } | null)?.word}</b></p>
                        <p lang="en">{t.sentence}</p>
                        <div className="row"><input name="feedback" className="grow" placeholder="คำแนะนำ หรือเว้นว่างถ้าถูกแล้ว" aria-label="คำแนะนำ" /><button className="btn btn-navy btn-sm">ตรวจแล้ว</button></div>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <section className="card">
            <h2>ชุดคำของฉัน</h2>
            {!sets?.length ? <p className="empty">ยังไม่มีชุดคำ เลือกชุดพร้อมสอนด้านล่างได้เลย</p> : (
              <ul className="list">
                {sets.map((s) => (
                  <li key={s.id}>
                    <div className="grow"><Link href={`/teacher/words/${s.id}`}><b>{s.title}</b></Link><p className="small muted">{(s.words as unknown as { count: number }[])[0]?.count ?? 0} คำ{s.level ? ` · ${s.level}` : ""}</p></div>
                    <Link className="btn btn-pink btn-sm" href={`/vocab/${s.id}`}>▶ เริ่มคลาส</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {!!ready.length && (
            <section className="card">
              <h2>ชุดพร้อมสอน</h2>
              <ul className="list">
                {ready.map((r) => (
                  <li key={r.key}>
                    <div className="grow"><b>{r.title}</b><p className="small muted">{r.level} · {r.words.slice(0, 4).map((w) => w.word).join(", ")}…</p></div>
                    <ActionButton action={addReadySet.bind(null, r.key)}>ใช้ชุดนี้</ActionButton>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <form className="card stack" action={createSet}>
          <h2 style={{ margin: 0 }}>สร้างชุดเอง</h2>
          <label>ชื่อชุด<input name="title" required maxLength={120} placeholder="เช่น At the airport" /></label>
          <label>ระดับ<input name="level" maxLength={20} placeholder="เช่น A2" /></label>
          <label>คำศัพท์ (บรรทัดละคำ)<textarea name="words" style={{ minHeight: 160 }} placeholder={"gate | the place where you get on a plane | Our gate is B12. | Do you arrive at the gate early or late?\nluggage | bags you travel with | My luggage is heavy. | How much luggage do you take?"} /></label>
          <p className="small muted">คำ | ความหมาย | ประโยคตัวอย่าง | คำถามชวนคุย หรือคัดลอกคอลัมน์จาก Excel / Google Sheets มาวาง · แนะนำ 8–12 คำต่อคาบ</p>
          <button className="btn btn-pink">สร้างชุด</button>
        </form>
      </div>
    </>
  );
}
