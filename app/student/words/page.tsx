import { requireProfile } from "@/lib/auth";
import WordPractice from "@/components/WordPractice";
import type { Word } from "@/components/VocabClass";

export const dynamic = "force-dynamic";

export default async function StudentWords() {
  const { supabase, profile } = await requireProfile("student");
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const [{ data: deck }, { data: mine }] = await Promise.all([
    supabase.from("word_reviews").select("box, due_on, words(id, word, pos, emoji, meaning, example, note, question)").eq("student_id", profile.id).order("due_on"),
    supabase.from("word_sentences").select("id, sentence, feedback, checked_at, words(word)").eq("student_id", profile.id).order("created_at", { ascending: false }).limit(10),
  ]);
  const all = (deck ?? []) as unknown as { box: number; due_on: string; words: Word }[];
  const due = all.filter((d) => d.due_on <= today).map((d) => d.words).slice(0, 15);
  const nextDay = all.find((d) => d.due_on > today)?.due_on;

  return (
    <>
      <div className="page-head"><div><h1>คำศัพท์ของฉัน</h1><p>ทบทวนวันละไม่กี่นาที คำที่ตอบผิดจะกลับมาเร็วขึ้น คำที่จำได้จะเว้นห่างขึ้นเรื่อยๆ</p></div></div>
      <div className="stats">
        <div className="stat"><b>{all.filter((d) => d.due_on <= today).length}</b><span>คำที่ต้องทบทวนวันนี้</span></div>
        <div className="stat"><b>{all.length}</b><span>คำที่เรียนแล้ว</span></div>
        <div className="stat"><b>{all.filter((d) => d.box >= 4).length}</b><span>คำที่จำแม่น</span></div>
      </div>
      {due.length ? <WordPractice words={due} /> : (
        <p className="empty">{all.length ? `วันนี้ทบทวนครบแล้ว${nextDay ? ` รอบถัดไป ${new Date(nextDay).toLocaleDateString("th-TH", { day: "numeric", month: "long" })}` : ""}` : "คำศัพท์จะขึ้นที่นี่หลังเรียนคลาสคำศัพท์กับครู"}</p>
      )}
      {!!mine?.length && (
        <section className="card" style={{ marginTop: 18 }}>
          <h2>ประโยคของฉัน</h2>
          <ul className="list">{mine.map((m) => (
            <li key={m.id}><div className="grow" lang="en"><p><b>{(m.words as unknown as { word: string } | null)?.word}</b> · {m.sentence}</p>
              {m.feedback && <p className="note small" style={{ marginTop: 6 }}>{m.feedback}</p>}</div>
              <span className={`badge ${m.checked_at ? "b-taught" : "b-pending"}`}>{m.checked_at ? "ตรวจแล้ว" : "รอครูตรวจ"}</span></li>
          ))}</ul>
        </section>
      )}
    </>
  );
}
