"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { answerFor, dueWords, finishClass, saveClassSentence } from "@/app/teacher/words/actions";
import { gapOf, mix, plain, speak, usesWord, withGap } from "@/lib/word-sets";

export type Word = { id: string; word: string; pos: string; emoji: string; meaning: string; example: string; note: string };
type Stage = "start" | "review" | "meet" | "match" | "gap" | "sentence" | "check" | "done";
const LABEL: Record<Exclude<Stage, "start" | "done">, [string, number]> = {
  review: ["Remember", 5], meet: ["Meet the words", 10], match: ["Match", 5], gap: ["Missing word", 6], sentence: ["Make a sentence", 13], check: ["Final check", 6],
};

function Clock({ minutes }: { minutes: number }) {
  const [s, setS] = useState(minutes * 60);
  useEffect(() => { const t = setInterval(() => setS((x) => x - 1), 1000); return () => clearInterval(t); }, []);
  const a = Math.abs(s);
  return <span className="vc-clock" data-over={s < 0}>{s < 0 ? "+" : ""}{Math.floor(a / 60)}:{String(a % 60).padStart(2, "0")}</span>;
}
const Say = ({ text }: { text: string }) => <button type="button" className="vc-say" onClick={() => speak(text)} aria-label={`Listen: ${text}`}>🔊</button>;
function Example({ text }: { text: string }) {
  const [a, b, c] = text.split(/[{}]/);
  return <p className="vc-ex">{a}{b && <mark>{b}</mark>}{c}</p>;
}

/** Picture and meaning first; the class says the word, then the teacher shows it and marks the answer. */
function Recall({ words, onAnswer, onEnd }: { words: Word[]; onAnswer: (w: Word, ok: boolean) => void; onEnd: () => void }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const w = words[i];
  const mark = (ok: boolean) => { onAnswer(w, ok); setOpen(false); if (i + 1 < words.length) setI(i + 1); else onEnd(); };
  return (
    <div className="vc-card">
      <p className="vc-count">{i + 1} / {words.length}</p>
      <div className="vc-pic">{w.emoji || "💭"}</div>
      <p className="vc-mean">{w.meaning || withGap(w.example)}</p>
      {open ? <><h2 className="vc-word">{w.word} <Say text={w.word} /></h2>
        <div className="row"><button className="btn btn-line" onClick={() => mark(false)}>Not yet</button><button className="btn btn-pink" onClick={() => mark(true)}>Got it ⭐</button></div></>
        : <button className="btn btn-navy" onClick={() => setOpen(true)}>Show the word</button>}
    </div>
  );
}

function Meet({ words }: { words: Word[] }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const w = words[i];
  const go = (d: number) => { setI(i + d); setOpen(false); };
  return (
    <div className="vc-card">
      <p className="vc-count">{i + 1} / {words.length}</p>
      <div className="vc-pic">{w.emoji || "💬"}</div>
      <h2 className="vc-word">{w.word} <Say text={w.word} /></h2>
      {open ? <><p className="vc-mean">{w.pos && <i>{w.pos} · </i>}{w.meaning}</p>{w.example && <div className="row" style={{ flexWrap: "nowrap" }}><Example text={w.example} /><Say text={plain(w.example)} /></div>}{w.note && <p className="muted">{w.note}</p>}</>
        : <><p className="vc-mean">Say it. What do you think it means?</p><button className="btn btn-navy" onClick={() => { setOpen(true); }}>Show the meaning</button></>}
      <div className="row"><button className="btn btn-line" disabled={!i} onClick={() => go(-1)}>←</button><button className="btn btn-line" disabled={i === words.length - 1} onClick={() => go(1)}>Next word →</button></div>
    </div>
  );
}

function Match({ words, star }: { words: Word[]; star: () => void }) {
  const pool = words.filter((w) => w.meaning);
  const [round, setRound] = useState(0);
  const { left, right } = useMemo(() => { const p = mix(pool).slice(0, 5); return { left: p, right: mix(p) }; }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pick, setPick] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const [miss, setMiss] = useState("");
  const choose = (id: string) => {
    if (!pick) return;
    if (id === pick) { setDone([...done, id]); star(); setPick(""); } else { setMiss(id); setTimeout(() => setMiss(""), 450); }
  };
  return (
    <div className="vc-card wide">
      <p className="vc-mean">Tap a word, then its meaning.</p>
      <div className="vc-match">
        <div>{left.map((w) => <button key={w.id} disabled={done.includes(w.id)} aria-pressed={pick === w.id} className={pick === w.id ? "on" : ""} onClick={() => { setPick(w.id); speak(w.word); }}>{w.emoji} {w.word}</button>)}</div>
        <div>{right.map((w) => <button key={w.id} disabled={done.includes(w.id)} className={miss === w.id ? "miss" : ""} onClick={() => choose(w.id)}>{w.meaning}</button>)}</div>
      </div>
      {done.length === left.length && <button className="btn btn-pink" onClick={() => { setDone([]); setPick(""); setRound(round + 1); }}>🎉 Play again</button>}
    </div>
  );
}

function Gap({ words, star }: { words: Word[]; star: () => void }) {
  const pool = useMemo(() => mix(words.filter((w) => gapOf(w.example))), [words]);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState("");
  const w = pool[i % Math.max(1, pool.length)];
  const options = useMemo(() => (w ? mix([w, ...mix(words.filter((x) => x.id !== w.id)).slice(0, 3)]) : []), [w, words]);
  if (!w) return <div className="vc-card"><p className="vc-mean">Add example sentences to this set to play.</p></div>;
  const right = pick === w.id;
  return (
    <div className="vc-card">
      <p className="vc-count">{(i % pool.length) + 1} / {pool.length}</p>
      {right ? <Example text={w.example} /> : <p className="vc-ex">{withGap(w.example)}</p>}
      <div className="vc-opts">{options.map((o) => <button key={o.id} disabled={right} className={pick === o.id ? (o.id === w.id ? "ok" : "miss") : ""} onClick={() => { setPick(o.id); if (o.id === w.id) { star(); speak(plain(w.example)); } }}>{o.word}</button>)}</div>
      <button className="btn btn-line" onClick={() => { setPick(""); setI(i + 1); }}>Next →</button>
    </div>
  );
}

const IDEAS = ["about you", "about yesterday", "about a friend", "as a question", "about the future", "something funny", "with “because”", "about your family"];
function Sentence({ words, students, star }: { words: Word[]; students: { id: string; name: string }[]; star: () => void }) {
  const [order, setOrder] = useState(() => mix(words));
  const [n, setN] = useState(0);
  const [who, setWho] = useState(students[0]?.id ?? "");
  const [text, setText] = useState("");
  const [better, setBetter] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const w = order[n % order.length], idea = IDEAS[n % IDEAS.length];
  const next = () => { setText(""); setBetter(""); setMsg(""); if ((n + 1) % order.length === 0) setOrder(mix(words)); setN(n + 1); };
  const save = async () => {
    setBusy(true);
    const ok = !who || await saveClassSentence(who, w.id, text.trim(), better.trim()).catch(() => false);
    setBusy(false);
    if (!ok) return setMsg("Not saved. Check the internet and try again.");
    setSaved([better.trim() || text.trim(), ...saved]); star(); next();
  };
  return (
    <div className="vc-card wide">
      <div className="vc-pic small">{w.emoji || "✏️"}</div>
      <h2 className="vc-word">{w.word} <Say text={w.word} /></h2>
      <p className="vc-mean">Make a sentence <b>{idea}</b>.</p>
      <div className="stack" style={{ width: "100%" }}>
        {students.length > 1 && <label>Who?<select value={who} onChange={(e) => setWho(e.target.value)}>{students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        <label>Student&apos;s sentence<textarea value={text} maxLength={500} style={{ minHeight: 70 }} onChange={(e) => setText(e.target.value)} /></label>
        {!!text.trim() && !usesWord(text, w) && <p className="small muted">Tip: use “{w.word}” in the sentence. Another form of the word is fine.</p>}
        <label>Better version (optional)<input value={better} maxLength={500} onChange={(e) => setBetter(e.target.value)} /></label>
        {msg && <p className="err" role="alert">{msg}</p>}
        <div className="row"><button className="btn btn-pink" disabled={busy || !text.trim()} onClick={save}>{busy ? "Saving…" : "Save ⭐"}</button><button className="btn btn-line" onClick={next}>🎲 Another word</button></div>
      </div>
      {!!saved.length && <ol className="vc-saved">{saved.map((s, i) => <li key={i}>{s}</li>)}</ol>}
    </div>
  );
}

export default function VocabClass({ setId, title, words, students }: { setId: string; title: string; words: Word[]; students: { id: string; name: string }[] }) {
  const [stage, setStage] = useState<Stage>("start");
  const [who, setWho] = useState<string[]>(students.length === 1 ? [students[0].id] : []);
  const [due, setDue] = useState<Word[]>([]);
  const [stars, setStars] = useState(0);
  const [known, setKnown] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<boolean | null>(null);
  const star = () => setStars((s) => s + 1);
  const chosen = students.filter((s) => who.includes(s.id));
  const stages = (["review", "meet", "match", "gap", "sentence", "check"] as const).filter((s) => s !== "review" || due.length);

  const begin = async () => {
    setBusy(true);
    const d = who.length === 1 ? await dueWords(who[0]).catch(() => []) : [];
    setDue(d); setBusy(false); setStage(d.length ? "review" : "meet");
  };
  const send = async (k: string[]) => {
    setBusy(true); setSent(who.length ? await finishClass(setId, who, k).catch(() => false) : true); setBusy(false);
  };
  const end = () => setStage("done");
  useEffect(() => { if (stage === "done" && sent === null && !busy) void send(known); }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="vc" lang="en">
      <header className="vc-top">
        <Link href={`/teacher/words/${setId}`} aria-label="Leave class">✕</Link><b className="grow">{title}</b>
        {stage !== "start" && stage !== "done" && <Clock key={stage} minutes={LABEL[stage][1]} />}<span aria-label={`${stars} stars`}>⭐ {stars}</span>
      </header>
      {stage !== "start" && stage !== "done" && (
        <nav className="vc-steps" aria-label="Class steps">{stages.map((s) => <button key={s} aria-current={s === stage ? "step" : undefined} onClick={() => setStage(s)}>{LABEL[s][0]}</button>)}</nav>
      )}
      {stage === "start" && (
        <div className="vc-card">
          <div className="vc-pic">{words.slice(0, 3).map((w) => w.emoji).join(" ") || "📚"}</div>
          <h1>{title}</h1><p className="vc-mean">{words.length} words · about 45 minutes</p>
          {!!students.length && <fieldset className="vc-who"><legend>Who is here today?</legend>{students.map((s) => (
            <label key={s.id} className="check"><input type="checkbox" checked={who.includes(s.id)} onChange={(e) => setWho(e.target.checked ? [...who, s.id] : who.filter((x) => x !== s.id))} /> {s.name}</label>))}</fieldset>}
          {!who.length && <p className="small muted">No student chosen: the class works, but nothing is saved.</p>}
          <button className="btn btn-pink" disabled={busy} onClick={begin}>{busy ? "Getting ready…" : "Start class"}</button>
        </div>
      )}
      {stage === "review" && <Recall words={due} onAnswer={(w, ok) => { if (ok) star(); void answerFor(who[0], w.id, ok).catch(() => {}); }} onEnd={() => { setDue([]); setStage("meet"); }} />}
      {stage === "meet" && <Meet words={words} />}
      {stage === "match" && <Match words={words} star={star} />}
      {stage === "gap" && <Gap words={words} star={star} />}
      {stage === "sentence" && <Sentence words={words} students={chosen} star={star} />}
      {stage === "check" && <Recall words={words} onAnswer={(w, ok) => { setKnown((k) => (ok ? [...new Set([...k, w.id])] : k.filter((x) => x !== w.id))); if (ok) star(); }} onEnd={end} />}
      {stage === "done" && (
        <div className="vc-card">
          <div className="vc-pic">🏆</div><h1>Great class!</h1>
          <p className="vc-mean">⭐ {stars} stars · {known.length} of {words.length} words remembered</p>
          {busy ? <p>Saving…</p> : sent === false ? <><p className="err" role="alert">Not saved yet.</p><button className="btn btn-pink" onClick={() => send(known)}>Try again</button></>
            : <p>{who.length ? `Review words sent to ${chosen.map((s) => s.name).join(", ")}. The first review is tomorrow.` : "Nothing was saved because no student was chosen."}</p>}
          <Link className="btn btn-navy" href="/teacher/words">Finish</Link>
        </div>
      )}
      {stage !== "start" && stage !== "done" && stage !== "check" && stage !== "review" && <button className="btn btn-navy vc-next" onClick={() => setStage(stages[stages.indexOf(stage) + 1])}>Next step →</button>}
    </main>
  );
}
