import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import ActionButton from "@/components/ActionButton";
import { rolePlayOf } from "@/lib/word-sets";
import { addWords, deleteSet, deleteWord, saveRolePlay, saveWord } from "../actions";

export const dynamic = "force-dynamic";

export default async function WordSet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile("teacher");
  const [{ data: set }, { data: words }, { data: reviews }] = await Promise.all([
    supabase.from("word_sets").select("id, title, level, role_play").eq("id", id).maybeSingle(),
    supabase.from("words").select("id, word, emoji, meaning, example, note, question").eq("set_id", id).order("position"),
    supabase.from("word_reviews").select("student_id, box, words!inner(set_id), profiles(full_name, nickname, email)").eq("words.set_id", id),
  ]);
  if (!set) notFound();
  const by = new Map<string, { name: string; known: number; total: number }>();
  for (const r of reviews ?? []) {
    const p = r.profiles as unknown as { full_name: string; nickname: string; email: string } | null;
    const e = by.get(r.student_id) ?? { name: p?.nickname || p?.full_name || p?.email || "", known: 0, total: 0 };
    e.total++; if (r.box >= 4) e.known++;
    by.set(r.student_id, e);
  }

  return (
    <>
      <p className="crumb"><Link href="/teacher/words">คำศัพท์</Link> / {set.title}</p>
      <div className="page-head">
        <div><h1>{set.title}</h1><p>{words?.length ?? 0} คำ{set.level ? ` · ${set.level}` : ""}</p></div>
        <div className="row">
          {!!words?.length && <Link className="btn btn-pink" href={`/vocab/${id}`}>▶ เริ่มคลาส</Link>}
          <ActionButton className="btn btn-danger btn-sm" confirmText="ลบชุดนี้? คำและประวัติการทบทวนของนักเรียนในชุดนี้จะหายไปด้วย กู้คืนไม่ได้" action={deleteSet.bind(null, id)}>ลบชุด</ActionButton>
        </div>
      </div>
      <div className="cols">
        <section className="card">
          <ul className="list">
            {words?.map((w) => (
              <li key={w.id}>
                <details className="grow">
                  <summary style={{ cursor: "pointer" }}>{w.emoji} <b lang="en">{w.word}</b> <span className="small muted" lang="en">{w.meaning}</span></summary>
                  <form className="stack" action={saveWord} style={{ paddingTop: 10 }}>
                    <input type="hidden" name="id" value={w.id} /><input type="hidden" name="set_id" value={id} />
                    <div className="row" style={{ alignItems: "end" }}><label style={{ width: 90 }}>รูป/อีโมจิ<input name="emoji" defaultValue={w.emoji} maxLength={16} /></label><label className="grow">คำ<input name="word" defaultValue={w.word} required maxLength={80} /></label></div>
                    <label>ความหมาย<input name="meaning" defaultValue={w.meaning} /></label>
                    <label>ตัวอย่าง (คำเป้าหมายอยู่ใน {"{ }"})<input name="example" defaultValue={w.example} /></label>
                    <label>คำถามชวนคุย<input name="question" defaultValue={w.question} /></label>
                    <label>คำแปลหรือเคล็ดลับ (ไม่บังคับ)<input name="note" defaultValue={w.note} /></label>
                    <div className="row"><button className="btn btn-navy btn-sm">บันทึก</button><ActionButton className="btn btn-danger btn-sm" confirmText={`ลบ ${w.word}?`} action={deleteWord.bind(null, w.id, id)}>ลบคำ</ActionButton></div>
                  </form>
                </details>
              </li>
            ))}
          </ul>
          <form className="stack" action={addWords} style={{ marginTop: 14 }}>
            <input type="hidden" name="set_id" value={id} />
            <label>เพิ่มคำ (คำ | ความหมาย | ประโยคตัวอย่าง | คำถามชวนคุย)<textarea name="words" required style={{ minHeight: 80 }} /></label>
            <button className="btn btn-line" style={{ justifySelf: "start" }}>+ เพิ่ม</button>
          </form>
        </section>
        <div>
        <form className="card stack" action={saveRolePlay}>
          <h2 style={{ margin: 0 }}>บทบาทสมมติ</h2>
          <input type="hidden" name="id" value={id} />
          <label>สถานการณ์<textarea name="situation" defaultValue={set.role_play ? rolePlayOf(set.role_play).situation : ""} style={{ minHeight: 60 }} /></label>
          <label>บทบาท A<input name="a" defaultValue={set.role_play ? rolePlayOf(set.role_play).a : ""} /></label>
          <label>บทบาท B<input name="b" defaultValue={set.role_play ? rolePlayOf(set.role_play).b : ""} /></label>
          <button className="btn btn-line btn-sm" style={{ justifySelf: "start" }}>บันทึก</button>
        </form>
        <section className="card">
          <h2>นักเรียนจำได้แค่ไหน</h2>
          {!by.size ? <p className="small muted">จะขึ้นหลังจบคลาสแรก</p> : [...by].map(([sid, e]) => (
            <div key={sid} style={{ marginBottom: 12 }}>
              <p className="row small"><Link className="grow" href={`/teacher/students/${sid}`}>{e.name}</Link><b>จำแม่น {e.known}/{e.total}</b></p>
              <div className="progress"><span style={{ width: `${(e.known / e.total) * 100}%` }} /></div>
            </div>
          ))}
        </section>
        </div>
      </div>
    </>
  );
}
