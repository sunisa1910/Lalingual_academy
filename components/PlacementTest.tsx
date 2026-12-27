"use client";
import { useEffect, useState } from "react";
import { submitTest, type TestResult } from "@/app/test/[[...token]]/actions";
import { level as levelInfo } from "@/lib/course-catalog";
import { SKILL_TH, versionForAge, type PublicQuestion } from "@/lib/placement";

type Step = "intro" | "quiz" | "writing" | "result";

function Listen({ text }: { text: string }) {
  const [ok, setOk] = useState(true);
  useEffect(() => {
    setOk("speechSynthesis" in window);
    return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, [text]);
  const play = (rate: number) => {
    const s = window.speechSynthesis;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = rate;
    const v = s.getVoices().find((x) => x.lang.replace("_", "-").startsWith("en"));
    if (v) u.voice = v;
    s.speak(u);
  };
  if (!ok) return <p className="note">แอปนี้เล่นเสียงไม่ได้ กรุณาเปิดลิงก์ใน Safari หรือ Chrome เพื่อทำข้อฟัง</p>;
  return (
    <div className="row">
      <button type="button" className="btn btn-navy" onClick={() => play(0.9)}>🔊 ฟังเสียง</button>
      <button type="button" className="btn btn-line" onClick={() => play(0.65)}>ฟังช้าๆ</button>
    </div>
  );
}

export default function PlacementTest({ token, initialName, kids, standard }: {
  token: string | null; initialName: string; kids: PublicQuestion[]; standard: PublicQuestion[];
}) {
  const [step, setStep] = useState<Step>("intro");
  const [name, setName] = useState(initialName);
  const [age, setAge] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [writing, setWriting] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TestResult | null>(null);

  const version = versionForAge(Number(age) || 99);
  const questions = version === "kids" ? kids : standard;
  const q = questions[i];
  const key = `lalingual-test-${token ?? "open"}`;

  // Keep progress if a chat app reloads the page mid-test.
  useEffect(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (s) { setName(s.name); setAge(s.age); setContact(s.contact); setConsent(true); setI(s.i); setAnswers(s.answers); setWriting(s.writing); setStep(s.step); }
    } catch { /* storage blocked: start fresh */ }
  }, [key]);
  useEffect(() => {
    try {
      if (step === "quiz" || step === "writing") sessionStorage.setItem(key, JSON.stringify({ step, name, age, contact, i, answers, writing }));
      if (step === "result") sessionStorage.removeItem(key);
    } catch { /* ignore */ }
  }, [key, step, name, age, contact, i, answers, writing]);

  const finish = async () => {
    setBusy(true); setError("");
    try {
      setResult(await submitTest({ token, name, age: Number(age), contact, writing, answers }));
      setStep("result");
      window.scrollTo(0, 0);
    } catch { setError("ส่งไม่สำเร็จ เช็คอินเทอร์เน็ตแล้วกดอีกครั้ง คำตอบยังอยู่ครบ"); }
    setBusy(false);
  };
  const next = () => {
    if (i < questions.length - 1) setI(i + 1);
    else if (version === "kids") finish();
    else setStep("writing");
  };

  if (step === "intro") return (
    <form className="card stack" onSubmit={(e) => { e.preventDefault(); setI(0); setAnswers({}); setStep("quiz"); }}>
      <h1>วัดระดับภาษาอังกฤษ</h1>
      <p className="muted">รู้ผลทันที ใช้เวลาประมาณ 10 นาทีสำหรับเด็ก หรือ 20 นาทีสำหรับวัยรุ่นและผู้ใหญ่ ทำด้วยตัวเอง ไม่ต้องเปิดพจนานุกรม ข้อไหนไม่รู้กดข้ามได้</p>
      <label>ชื่อผู้ทำแบบทดสอบ<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} /></label>
      <label>อายุ (ปี)<input type="number" inputMode="numeric" min={3} max={99} value={age} onChange={(e) => setAge(e.target.value)} required /></label>
      <label>LINE หรือเบอร์โทร ให้ครูติดต่อกลับ (ไม่บังคับ)<input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} /></label>
      <label className="check" style={{ fontWeight: 400, alignItems: "flex-start" }}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required style={{ marginTop: 5 }} />
        <span>ยินยอมให้ lalingual Academy เก็บข้อมูลนี้และผลทดสอบเพื่อแนะนำคอร์ส ถ้าผู้ทำยังไม่บรรลุนิติภาวะ ผู้ปกครองรับทราบและยินยอมแล้ว</span>
      </label>
      <button className="btn btn-pink">เริ่มทำแบบทดสอบ</button>
    </form>
  );

  if (step === "quiz") return (
    <section className="card stack">
      <div>
        <div className="progress"><span style={{ width: `${((i + 1) / questions.length) * 100}%` }} /></div>
        <p className="small muted" style={{ marginTop: 6 }}>ข้อ {i + 1} จาก {questions.length} · {SKILL_TH[q.skill]}</p>
      </div>
      {q.passage && <p className="quiz-passage" lang="en">{q.passage}</p>}
      {q.picture && <p className="quiz-pic" aria-hidden="true">{q.picture}</p>}
      {q.say && <Listen text={q.say} />}
      <h2 style={{ margin: 0 }}>{q.prompt}</h2>
      <div className="stack" role="radiogroup" aria-label="ตัวเลือก">
        {q.options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={answers[q.id] === o}
            className={`quiz-opt ${answers[q.id] === o ? "on" : ""}`} onClick={() => setAnswers({ ...answers, [q.id]: o })}>{o}</button>
        ))}
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row" style={{ justifyContent: "space-between" }}>
        <button type="button" className="btn btn-line" disabled={i === 0 || busy} onClick={() => setI(i - 1)}>← ย้อน</button>
        <button type="button" className="btn btn-pink" disabled={busy} onClick={next}>
          {busy ? "กำลังส่ง…" : !answers[q.id] ? "ไม่รู้ ข้ามข้อนี้" : i === questions.length - 1 && version === "kids" ? "ส่งคำตอบ" : "ข้อต่อไป →"}
        </button>
      </div>
    </section>
  );

  if (step === "writing") return (
    <section className="card stack">
      <h2 style={{ margin: 0 }}>ข้อเขียนสั้นๆ (ไม่บังคับ)</h2>
      <p lang="en">Why do you want to improve your English? Write 3–6 sentences.</p>
      <textarea value={writing} onChange={(e) => setWriting(e.target.value)} maxLength={3000} aria-label="คำตอบข้อเขียน" />
      <p className="small muted">ครูจะอ่านเอง ไม่นับในคะแนน</p>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row" style={{ justifyContent: "space-between" }}>
        <button type="button" className="btn btn-line" disabled={busy} onClick={() => setStep("quiz")}>← ย้อน</button>
        <button type="button" className="btn btn-pink" disabled={busy} onClick={finish}>{busy ? "กำลังส่ง…" : "ส่งและดูผล"}</button>
      </div>
    </section>
  );

  const info = levelInfo(result!.level)!;
  return (
    <section className="card stack">
      <p className="muted" style={{ textAlign: "center" }}>ผลของ {name}</p>
      <h1 style={{ textAlign: "center", color: "var(--pink)" }}>{info.label}</h1>
      <p style={{ textAlign: "center" }}>{info.th}</p>
      {result!.saved
        ? <p className="note">ส่งผลให้ครูเรียบร้อยแล้ว</p>
        : <p className="note err">{result!.problem ?? "ส่งผลให้ครูไม่สำเร็จ"} กรุณาแคปหน้าจอนี้ส่งให้ครูทาง Messenger</p>}
      <h2 style={{ margin: 0 }}>คะแนนแต่ละทักษะ</h2>
      {result!.scores.skills.map((s) => (
        <div key={s.skill}>
          <p className="small row"><span className="grow">{SKILL_TH[s.skill]}</span><b>{s.correct}/{s.total}</b></p>
          <div className="progress"><span style={{ width: `${(s.correct / s.total) * 100}%` }} /></div>
        </div>
      ))}
      {!!result!.courses.length && (
        <>
          <h2 style={{ margin: 0 }}>คอร์สที่เหมาะกับคุณ</h2>
          <ul className="list">{result!.courses.map((c) => <li key={c.id}><a className="grow" href={`/courses/${c.id}`}><b>{c.title}</b><br /><span className="small muted">{c.subtitle}</span></a></li>)}</ul>
        </>
      )}
      <p className="small muted">เป็นการประเมินเบื้องต้นจากคำศัพท์ ไวยากรณ์ การอ่าน และการฟัง ครูจะประเมินการพูดอีกครั้งตอนเรียน</p>
      <a className="btn btn-pink" href="https://m.me/lynportutor" target="_blank" rel="noopener">คุยกับครูหลินเรื่องคอร์ส</a>
    </section>
  );
}
