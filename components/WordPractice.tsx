"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { answer, refresh, writeSentence } from "@/app/student/words/actions";
import type { Word } from "@/components/VocabClass";
import { gapOf, plain, sameWord, speak, withGap } from "@/lib/word-sets";

/** Home review: remember and type the word, then use one word in a sentence for the teacher. */
export default function WordPractice({ words }: { words: Word[] }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [shown, setShown] = useState<null | boolean>(null);
  const [right, setRight] = useState(0);
  const [missed, setMissed] = useState<Word[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const w = words[i];

  const check = async (give: boolean) => {
    const ok = !give && sameWord(text, w);
    setBusy(true); setMsg("");
    const saved = await answer(w.id, ok).catch(() => false);
    setBusy(false);
    if (!saved) return setMsg("บันทึกไม่สำเร็จ เช็คอินเทอร์เน็ตแล้วลองอีกครั้ง");
    setShown(ok); speak(w.word);
    if (ok) setRight(right + 1); else setMissed([...missed, w]);
  };
  const next = () => { setText(""); setShown(null); setI(i + 1); };
  const target = missed[0] ?? words[0];
  const send = async () => {
    setBusy(true); setMsg("");
    const ok = await writeSentence(target.id, text).catch(() => false);
    if (!ok) { setBusy(false); return setMsg("ส่งไม่สำเร็จ ลองอีกครั้ง"); }
    await refresh(); router.refresh();
  };

  if (!w) return (
    <section className="card stack wp">
      <p className="vc-pic">🎉</p><h2 style={{ margin: 0 }}>จำได้ {right} จาก {words.length} คำ</h2>
      <p>ปิดท้ายด้วยหนึ่งประโยค ใช้คำว่า <b lang="en">{target.word}</b></p>
      <textarea lang="en" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} style={{ minHeight: 80 }} aria-label="ประโยคของฉัน" placeholder={plain(target.example)} />
      {msg && <p className="err" role="alert">{msg}</p>}
      <div className="row"><button className="btn btn-pink" disabled={busy || !text.trim()} onClick={send}>ส่งให้ครูตรวจ</button>
        <button className="btn btn-line" onClick={async () => { await refresh(); router.refresh(); }}>เสร็จแล้ว</button></div>
    </section>
  );
  return (
    <section className="card stack wp">
      <div className="progress"><span style={{ width: `${(i / words.length) * 100}%` }} /></div>
      <p className="vc-pic">{w.emoji || "💭"}</p>
      <p lang="en" className="vc-mean">{w.meaning}</p>
      {gapOf(w.example) && <p lang="en" className="muted">{shown === null ? withGap(w.example) : plain(w.example)}</p>}
      {shown === null ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void check(false); }}>
          <input key={w.id} lang="en" autoFocus autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} aria-label="พิมพ์คำศัพท์" placeholder="พิมพ์คำภาษาอังกฤษ" />
          {msg && <p className="err" role="alert">{msg}</p>}
          <div className="row"><button className="btn btn-pink" disabled={busy || !text.trim()}>ตรวจคำตอบ</button><button type="button" className="btn btn-line" disabled={busy} onClick={() => check(true)}>จำไม่ได้</button></div>
        </form>
      ) : (
        <div className="stack" role="status">
          <h2 lang="en" style={{ margin: 0, color: shown ? "var(--ok)" : "var(--pink)" }}>{shown ? "✓ " : ""}{w.word}</h2>
          {!shown && <p className="small muted">พรุ่งนี้จะกลับมาให้ลองใหม่</p>}
          <button className="btn btn-navy" autoFocus onClick={next}>ต่อไป →</button>
        </div>
      )}
    </section>
  );
}
