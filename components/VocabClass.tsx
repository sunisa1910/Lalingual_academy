"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { answerFor, dueWords, finishClass, saveClassSentence } from "@/app/teacher/words/actions";
import { gapOf, mix, plain, questionOf, rolePlayOf, speak, usesWord, withGap } from "@/lib/word-sets";

export type Word = { id: string; word: string; pos: string; emoji: string; meaning: string; example: string; note: string; question: string };
type Student = { id: string; name: string };
type Step = "review" | "meet" | "practice" | "talk" | "activity" | "sentence" | "check";
type Stage = "start" | Step | "done";
type Correction = { said: string; better: string };
const STEPS: [Step, string, number][] = [
  ["review", "Recall", 4], ["meet", "New words", 9], ["practice", "Practice", 5], ["talk", "Conversation", 10],
  ["activity", "Activity", 8], ["sentence", "Your sentence", 5], ["check", "Final check", 4],
];

function Clock({ minutes }: { minutes: number }) {
  const [s, setS] = useState(minutes * 60);
  useEffect(() => { const t = setInterval(() => setS((x) => x - 1), 1000); return () => clearInterval(t); }, []);
  const a = Math.abs(s);
  return <span className="vc-clock" data-over={s < 0}>{s < 0 ? "+" : ""}{Math.floor(a / 60)}:{String(a % 60).padStart(2, "0")}</span>;
}
const Say = ({ text }: { text: string }) => (
  <button type="button" className="vc-say" onClick={() => speak(text)} aria-label={`Listen: ${text}`}>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
  </button>
);
const Pic = ({ w, on }: { w: Word; on: boolean }) => (on && w.emoji ? <div className="vc-pic" aria-hidden="true">{w.emoji}</div> : null);
function Example({ text }: { text: string }) {
  const [a, b, c] = text.split(/[{}]/);
  return <p className="vc-ex">{a}{b && <mark>{b}</mark>}{c}</p>;
}

/** Meaning first; the student says the word, then the teacher shows it and marks the answer. */
function Recall({ words, pics, onAnswer, onEnd }: { words: Word[]; pics: boolean; onAnswer: (w: Word, ok: boolean) => void; onEnd: () => void }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const w = words[i];
  const mark = (ok: boolean) => { onAnswer(w, ok); setOpen(false); if (i + 1 < words.length) setI(i + 1); else onEnd(); };
  return (
    <div className="vc-card">
      <p className="vc-count">{i + 1} / {words.length}</p>
      <Pic w={w} on={pics} />
      <p className="vc-big">{w.meaning || withGap(w.example)}</p>
      {open ? <><h2 className="vc-word">{w.word} <Say text={w.word} /></h2>
        <div className="row"><button className="btn btn-line" onClick={() => mark(false)}>Not yet</button><button className="btn btn-pink" onClick={() => mark(true)}>Remembered</button></div></>
        : <button className="btn btn-navy" onClick={() => setOpen(true)}>Show the word</button>}
    </div>
  );
}

/** The student guesses from the example before the meaning is shown. */
function Meet({ words, pics }: { words: Word[]; pics: boolean }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const w = words[i];
  const go = (d: number) => { setI(i + d); setOpen(false); };
  return (
    <div className="vc-card">
      <p className="vc-count">{i + 1} / {words.length}</p>
      <Pic w={w} on={pics} />
      <h2 className="vc-word">{w.word} <Say text={w.word} /></h2>
      {w.example && <div className="row" style={{ flexWrap: "nowrap" }}><Example text={w.example} /><Say text={plain(w.example)} /></div>}
      {open ? <><p className="vc-mean">{w.pos && <i>{w.pos} · </i>}{w.meaning}</p>{w.note && <p className="muted">{w.note}</p>}</>
        : <><p className="muted">Read the sentence. What do you think it means?</p><button className="btn btn-navy" onClick={() => setOpen(true)}>Show the meaning</button></>}
      <div className="row"><button className="btn btn-line" disabled={!i} onClick={() => go(-1)}>Back</button><button className="btn btn-line" disabled={i === words.length - 1} onClick={() => go(1)}>Next word</button></div>
    </div>
  );
}

function Match({ words }: { words: Word[] }) {
  const pool = words.filter((w) => w.meaning);
  const [round, setRound] = useState(0);
  const { left, right } = useMemo(() => { const p = mix(pool).slice(0, 5); return { left: p, right: mix(p) }; }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pick, setPick] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const [miss, setMiss] = useState("");
  const choose = (id: string) => {
    if (!pick) return;
    if (id === pick) { setDone([...done, id]); setPick(""); } else { setMiss(id); setTimeout(() => setMiss(""), 450); }
  };
  return (
    <>
      <p className="muted">Choose a word, then its meaning.</p>
      <div className="vc-match">
        <div>{left.map((w) => <button key={w.id} disabled={done.includes(w.id)} aria-pressed={pick === w.id} className={pick === w.id ? "on" : ""} onClick={() => { setPick(w.id); speak(w.word); }}>{w.word}</button>)}</div>
        <div>{right.map((w) => <button key={w.id} disabled={done.includes(w.id)} className={miss === w.id ? "miss" : ""} onClick={() => choose(w.id)}>{w.meaning}</button>)}</div>
      </div>
      {done.length === left.length && <button className="btn btn-line" onClick={() => { setDone([]); setPick(""); setRound(round + 1); }}>Another round</button>}
    </>
  );
}

function Gap({ words }: { words: Word[] }) {
  const pool = useMemo(() => mix(words.filter((w) => gapOf(w.example))), [words]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState("");
  const w = pool[i % Math.max(1, pool.length)];
  const options = useMemo(() => (w ? mix([w, ...mix(words.filter((x) => x.id !== w.id)).slice(0, 3)]) : []), [w, words]);
  if (!w) return <p className="muted">Add example sentences to this set to use this exercise.</p>;
  const right = pick === w.id;
  return (
    <>
      <p className="vc-count">{(i % pool.length) + 1} / {pool.length}</p>
      {right ? <Example text={w.example} /> : <p className="vc-ex">{withGap(w.example)}</p>}
      <div className="vc-opts">{options.map((o) => <button key={o.id} disabled={right} className={pick === o.id ? (o.id === w.id ? "ok" : "miss") : ""} onClick={() => { setPick(o.id); if (o.id === w.id) speak(plain(w.example)); }}>{o.word}</button>)}</div>
      <button className="btn btn-line" onClick={() => { setPick(""); setI(i + 1); }}>Next sentence</button>
    </>
  );
}

function Tabs<T extends string>({ value, set, items }: { value: T; set: (v: T) => void; items: [T, string][] }) {
  return <div className="vc-tabs">{items.map(([k, l]) => <button key={k} aria-pressed={k === value} onClick={() => set(k)}>{l}</button>)}</div>;
}
function Practice({ words }: { words: Word[] }) {
  const [tab, setTab] = useState<"gap" | "match">("gap");
  return <div className="vc-card wide"><Tabs value={tab} set={setTab} items={[["gap", "Complete the sentence"], ["match", "Match"]]} />{tab === "gap" ? <Gap words={words} /> : <Match words={words} />}</div>;
}

/** Words of the day. The teacher ticks each one when the student uses it in conversation. */
function Used({ words, used, toggle }: { words: Word[]; used: string[]; toggle: (id: string) => void }) {
  return (
    <div className="vc-used"><p className="small"><b>Words used in conversation: {used.length} of {words.length}</b></p>
      <div>{words.map((w) => <button key={w.id} aria-pressed={used.includes(w.id)} onClick={() => toggle(w.id)}>{used.includes(w.id) ? "✓ " : ""}{w.word}</button>)}</div></div>
  );
}

const FOLLOW = ["Why do you think so?", "Can you give an example?", "Has that changed over time?", "What would most people say?", "How did you feel about it?", "What would you do differently?"];
function Talk({ words }: { words: Word[] }) {
  const order = useMemo(() => mix(words), [words]);
  const [n, setN] = useState(0);
  const w = order[n % order.length], student = n % 2 === 0;
  return (
    <div className="vc-card wide">
      <p className="vc-turn"><b>{student ? "Student answers first" : "Teacher answers first"}</b> · then swap</p>
      <p className="vc-big">{questionOf(w)}</p>
      <p className="muted">Use the word <b>{w.word}</b> in your answer. Keep the conversation going: “{FOLLOW[n % FOLLOW.length]}”</p>
      <div className="row"><button className="btn btn-line" disabled={!n} onClick={() => setN(n - 1)}>Back</button><button className="btn btn-navy" onClick={() => setN(n + 1)}>Next question</button></div>
    </div>
  );
}

type Act = "guess" | "role" | "true";
function Activity({ words, rolePlay }: { words: Word[]; rolePlay: string }) {
  const [act, setAct] = useState<Act>("guess");
  const [swap, setSwap] = useState(false);
  const target = useMemo(() => mix(words).slice(0, 5), [words]);
  const r = rolePlayOf(rolePlay);
  const [first, second] = swap ? ["Teacher", "Student"] : ["Student", "Teacher"];
  return (
    <div className="vc-card wide">
      <Tabs value={act} set={setAct} items={[["guess", "Describe and guess"], ["role", "Role play"], ["true", "Two true, one false"]]} />
      {act === "guess" && <><p className="vc-big">{first} describes. {second} guesses.</p>
        <p className="muted">Choose one of today&apos;s words, but don&apos;t say which. Explain it with a meaning, a situation or its opposite. One minute each.</p></>}
      {act === "role" && <><p className="vc-big">{r.situation}</p>
        <div className="vc-roles"><div><b>{first}</b><p>{r.a}</p></div><div><b>{second}</b><p>{r.b}</p></div></div>
        <p className="muted">Try to use: <b>{target.map((w) => w.word).join(", ")}</b></p></>}
      {act === "true" && <><p className="vc-big">{first} says three sentences about their life. One is false.</p>
        <p className="muted">Use a new word in each sentence. {second} asks two questions about each one, then decides which is false.</p></>}
      <button className="btn btn-navy" onClick={() => setSwap(!swap)}>Swap roles</button>
    </div>
  );
}

function Sentence({ words, students, onSaved }: { words: Word[]; students: Student[]; onSaved: (id: string) => void }) {
  const order = useMemo(() => mix(words), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [n, setN] = useState(0);
  const [who, setWho] = useState(students[0]?.id ?? "");
  const [text, setText] = useState("");
  const [better, setBetter] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const w = order[n % order.length];
  const next = () => { setText(""); setBetter(""); setMsg(""); setN(n + 1); };
  const save = async () => {
    setBusy(true);
    const ok = !who || await saveClassSentence(who, w.id, text.trim(), better.trim()).catch(() => false);
    setBusy(false);
    if (!ok) return setMsg("Not saved. Check the internet and try again.");
    setSaved([better.trim() || text.trim(), ...saved]); if (usesWord(better || text, w)) onSaved(w.id); next();
  };
  return (
    <div className="vc-card wide">
      <h2 className="vc-word">{w.word} <Say text={w.word} /></h2>
      <p className="muted">Write one true sentence about your life or work.</p>
      <div className="stack" style={{ width: "100%" }}>
        {students.length > 1 && <label>Who?<select value={who} onChange={(e) => setWho(e.target.value)}>{students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        <label>Student&apos;s sentence<textarea value={text} maxLength={500} style={{ minHeight: 70 }} onChange={(e) => setText(e.target.value)} /></label>
        <label>More natural (optional)<input value={better} maxLength={500} onChange={(e) => setBetter(e.target.value)} /></label>
        {msg && <p className="err" role="alert">{msg}</p>}
        <div className="row"><button className="btn btn-pink" disabled={busy || !text.trim()} onClick={save}>{busy ? "Saving…" : "Save"}</button><button className="btn btn-line" onClick={next}>Another word</button></div>
      </div>
      {!!saved.length && <ol className="vc-saved">{saved.map((s, i) => <li key={i}>{s}</li>)}</ol>}
    </div>
  );
}

/** Teacher notes mistakes while the student talks, without interrupting; they fix them together at the end. */
function Notes({ list, set }: { list: Correction[]; set: (l: Correction[]) => void }) {
  const [t, setT] = useState("");
  return (
    <details className="vc-notes"><summary>Notes to review later ({list.length})</summary>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (t.trim()) set([...list, { said: t.trim(), better: "" }]); setT(""); }}>
        <input value={t} maxLength={200} onChange={(e) => setT(e.target.value)} className="grow" aria-label="What the student said" placeholder="What the student said" /><button className="btn btn-line btn-sm">Add</button>
      </form></details>
  );
}

export default function VocabClass({ setId, title, rolePlay, words, students }: { setId: string; title: string; rolePlay: string; words: Word[]; students: Student[] }) {
  const [stage, setStage] = useState<Stage>("start");
  const [who, setWho] = useState<string[]>(students.length === 1 ? [students[0].id] : []);
  const [pics, setPics] = useState(false);
  const [due, setDue] = useState<Word[]>([]);
  const [known, setKnown] = useState<string[]>([]);
  const [used, setUsed] = useState<string[]>([]);
  const [notes, setNotes] = useState<Correction[]>([]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);
  const chosen = students.filter((s) => who.includes(s.id));
  const steps = STEPS.filter(([s]) => s !== "review" || due.length);
  const at = steps.findIndex(([s]) => s === stage);
  const live = at >= 0;
  const toggle = (id: string) => setUsed((u) => (u.includes(id) ? u.filter((x) => x !== id) : [...u, id]));

  const begin = async () => {
    setBusy(true);
    const d = who.length === 1 ? await dueWords(who[0]).catch(() => []) : [];
    setDue(d.slice(0, 8)); setBusy(false); setStage(d.length ? "review" : "meet");
  };
  const send = async () => { setBusy(true); setSent(who.length ? await finishClass(setId, who, known).catch(() => false) : true); setBusy(false); };
  useEffect(() => { if (stage === "done" && sent === null && !busy) void send(); }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  const names = (ids: string[]) => words.filter((w) => ids.includes(w.id)).map((w) => w.word).join(", ");
  const summary = [title, `Remembered: ${known.length} of ${words.length}`, used.length ? `Used in conversation: ${names(used)}` : "",
    ...notes.map((n) => `${n.said}${n.better ? ` → ${n.better}` : ""}`)].filter(Boolean).join("\n");

  return (
    <main className="vc" lang="en">
      <header className="vc-top">
        <Link href={`/teacher/words/${setId}`} aria-label="Leave class">✕</Link><b className="grow">{title}</b>
        {live && <Clock key={stage} minutes={steps[at][2]} />}
      </header>
      {live && <nav className="vc-steps" aria-label="Class steps">{steps.map(([s, l]) => <button key={s} aria-current={s === stage ? "step" : undefined} onClick={() => setStage(s)}>{l}</button>)}</nav>}
      {stage === "start" && (
        <div className="vc-card">
          <h1>{title}</h1><p className="vc-mean">{words.length} words · about 45 minutes</p>
          {!!students.length && <fieldset className="vc-who"><legend>Who is here today?</legend>{students.map((s) => (
            <label key={s.id} className="check"><input type="checkbox" checked={who.includes(s.id)} onChange={(e) => setWho(e.target.checked ? [...who, s.id] : who.filter((x) => x !== s.id))} /> {s.name}</label>))}</fieldset>}
          <label className="check"><input type="checkbox" checked={pics} onChange={(e) => setPics(e.target.checked)} /> Show pictures (for younger learners)</label>
          {!who.length && <p className="small muted">No student chosen: the class works, but nothing is saved.</p>}
          <button className="btn btn-pink" disabled={busy} onClick={begin}>{busy ? "Getting ready…" : "Start class"}</button>
        </div>
      )}
      {stage === "review" && <Recall words={due} pics={pics} onAnswer={(w, ok) => void answerFor(who[0], w.id, ok).catch(() => {})} onEnd={() => { setDue([]); setStage("meet"); }} />}
      {stage === "meet" && <Meet words={words} pics={pics} />}
      {stage === "practice" && <Practice words={words} />}
      {stage === "talk" && <Talk words={words} />}
      {stage === "activity" && <Activity words={words} rolePlay={rolePlay} />}
      {(stage === "talk" || stage === "activity") && <><Used words={words} used={used} toggle={toggle} /><Notes list={notes} set={setNotes} /></>}
      {stage === "sentence" && <>
        {!!notes.length && <div className="vc-card wide"><h2 style={{ margin: 0 }}>Let&apos;s improve these</h2><p className="muted">Can you say it in a better way?</p>
          <div className="stack" style={{ width: "100%" }}>{notes.map((n, i) => <label key={i}>{n.said}<input value={n.better} maxLength={200} placeholder="Better" onChange={(e) => setNotes(notes.map((x, j) => (j === i ? { ...x, better: e.target.value } : x)))} /></label>)}</div></div>}
        <Sentence words={words} students={chosen} onSaved={(id) => setUsed((u) => [...new Set([...u, id])])} /></>}
      {stage === "check" && <Recall words={words} pics={pics} onAnswer={(w, ok) => setKnown((k) => (ok ? [...new Set([...k, w.id])] : k.filter((x) => x !== w.id)))} onEnd={() => setStage("done")} />}
      {stage === "done" && (
        <div className="vc-card">
          <h1>Class summary</h1>
          <div className="vc-sum"><div><b>{known.length}/{words.length}</b><span>words remembered</span></div><div><b>{used.length}/{words.length}</b><span>words used by the student</span></div></div>
          {!!notes.length && <ul className="vc-saved">{notes.map((n, i) => <li key={i}>{n.better ? <><s>{n.said}</s><br /><b>{n.better}</b></> : n.said}</li>)}</ul>}
          {busy ? <p>Saving…</p> : sent === false ? <><p className="err" role="alert">Not saved yet.</p><button className="btn btn-pink" onClick={send}>Try again</button></>
            : <p>{who.length ? `Review words sent to ${chosen.map((s) => s.name).join(", ")}. The first review is tomorrow.` : "Nothing was saved because no student was chosen."}</p>}
          <div className="row"><button className="btn btn-line" onClick={async () => { try { await navigator.clipboard.writeText(summary); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Copied" : "Copy for the class report"}</button><Link className="btn btn-navy" href="/teacher/words">Finish</Link></div>
        </div>
      )}
      {live && stage !== "check" && stage !== "review" && <button className="btn btn-navy vc-next" onClick={() => setStage(steps[at + 1][0])}>Next step</button>}
    </main>
  );
}
