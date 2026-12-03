"use client";
import { useMemo, useState, useTransition } from "react";
import {
  ACTIVITIES, FRAMEWORKS, buildPlan, checkPlan, skillBalance, toMarkdown,
  type CEFRLevel, type Framework, type LessonPlan, type PlanInput, type Skill, type AgeGroup,
} from "@/packages/lesson-prep/src/index.ts";

const LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const SKILLS: Skill[] = ["listening", "speaking", "reading", "writing", "grammar", "vocabulary", "pronunciation"];
const SKILL_TH: Record<Skill, string> = {
  listening: "ฟัง", speaking: "พูด", reading: "อ่าน", writing: "เขียน", grammar: "ไวยากรณ์", vocabulary: "คำศัพท์", pronunciation: "ออกเสียง",
};
const csv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function PlanBuilder({ title, onSave }: { title: string; onSave: (markdown: string) => Promise<unknown> }) {
  const [input, setInput] = useState<PlanInput>({
    title, level: "B1", framework: "PPP", minutes: 60, ages: "adults", oneToOne: true, online: true, focus: ["speaking", "grammar"],
  });
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [saved, setSaved] = useState("");
  const [pending, start] = useTransition();
  const issues = useMemo(() => (plan ? checkPlan(plan) : []), [plan]);
  const balance = useMemo(() => (plan ? skillBalance(plan) : {}), [plan]);
  const set = <K extends keyof PlanInput>(k: K, v: PlanInput[K]) => setInput((i) => ({ ...i, [k]: v }));
  const edit = (fn: (p: LessonPlan) => void) => setPlan((p) => { if (!p) return p; const c = structuredClone(p); fn(c); return c; });

  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="card stack">
        <h2>1. ข้อมูลคาบเรียน</h2>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
          <label>ระดับ<select value={input.level} onChange={(e) => set("level", e.target.value as CEFRLevel)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
          <label>รูปแบบบทเรียน
            <select value={input.framework} onChange={(e) => set("framework", e.target.value as Framework)}>
              {Object.entries(FRAMEWORKS).map(([k, f]) => <option key={k} value={k}>{k} · {f.label}</option>)}
            </select>
          </label>
          <label>ความยาว (นาที)<input type="number" min={20} max={180} value={input.minutes} onChange={(e) => set("minutes", Number(e.target.value) || 60)} /></label>
          <label>ผู้เรียน
            <select value={input.ages} onChange={(e) => set("ages", e.target.value as AgeGroup)}>
              <option value="kids">เด็ก</option><option value="teens">วัยรุ่น</option><option value="adults">ผู้ใหญ่</option>
            </select>
          </label>
        </div>
        <p className="small muted">{FRAMEWORKS[input.framework].when}</p>
        <div className="row">
          <label className="check"><input type="checkbox" checked={input.oneToOne} onChange={(e) => set("oneToOne", e.target.checked)} /> ตัวต่อตัว</label>
          <label className="check"><input type="checkbox" checked={input.online} onChange={(e) => set("online", e.target.checked)} /> ออนไลน์</label>
        </div>
        <div>
          <p className="small" style={{ fontWeight: 600, marginBottom: 6 }}>ทักษะที่เน้น</p>
          <div className="row">
            {SKILLS.map((s) => (
              <label key={s} className="check small">
                <input type="checkbox" checked={input.focus.includes(s)}
                  onChange={(e) => set("focus", e.target.checked ? [...input.focus, s] : input.focus.filter((x) => x !== s))} /> {SKILL_TH[s]}
              </label>
            ))}
          </div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
          <label>ไวยากรณ์ (คั่นด้วย ,)<input placeholder="present perfect" onChange={(e) => set("target", { ...input.target, grammar: csv(e.target.value) })} /></label>
          <label>คำศัพท์<input placeholder="travel, airport" onChange={(e) => set("target", { ...input.target, vocabulary: csv(e.target.value) })} /></label>
          <label>ใช้ภาษาเพื่อ<input placeholder="talking about experiences" onChange={(e) => set("target", { ...input.target, functions: csv(e.target.value) })} /></label>
        </div>
        <label>หมายเหตุผู้เรียน<input placeholder="จุดอ่อน ความสนใจ เป้าหมาย" onChange={(e) => set("learnerNotes", e.target.value)} /></label>
        <button className="btn btn-pink" style={{ justifySelf: "start" }} onClick={() => setPlan(buildPlan(input))}>
          {plan ? "สร้างแผนใหม่" : "สร้างแผนการสอน"}
        </button>
      </section>

      {plan && (
        <>
          <section className="card stack">
            <h2>2. ปรับแผน</h2>
            <label>เป้าหมาย (1 บรรทัด = 1 ข้อ, ขึ้นต้น "Students can …")
              <textarea style={{ minHeight: 90 }} defaultValue={plan.objectives.map((o) => o.canDo).join("\n")}
                onBlur={(e) => edit((p) => { p.objectives = e.target.value.split("\n").filter(Boolean).map((t, i) => ({ skill: p.objectives[i]?.skill ?? input.focus[0] ?? "speaking", canDo: t })); })} />
            </label>
            <ol className="list">
              {plan.stages.map((s, i) => (
                <li key={s.key} style={{ alignItems: "flex-start" }}>
                  <div className="grow stack" style={{ gap: 6 }}>
                    <b>{s.name} <span className="small muted">· {s.purpose}</span></b>
                    <div className="row">
                      <label className="small" style={{ width: 110 }}>นาที<input type="number" min={1} value={s.minutes} onChange={(e) => edit((p) => { p.stages[i].minutes = Number(e.target.value) || 1; })} /></label>
                      <label className="small grow">กิจกรรม
                        <select value={s.activityIds[0] ?? ""} onChange={(e) => edit((p) => { p.stages[i].activityIds = e.target.value ? [e.target.value] : []; })}>
                          <option value="">— เลือก —</option>
                          {ACTIVITIES.map((a) => <option key={a.id} value={a.id}>{a.title} ({a.minutes} นาที · {a.levels[0]}–{a.levels[a.levels.length - 1]})</option>)}
                        </select>
                      </label>
                    </div>
                    <input className="small" placeholder="บันทึกของครูสำหรับช่วงนี้" defaultValue={s.teacherNotes}
                      onBlur={(e) => edit((p) => { p.stages[i].teacherNotes = e.target.value; })} />
                  </div>
                </li>
              ))}
            </ol>
            <label>การบ้าน<input defaultValue={plan.homework} onBlur={(e) => edit((p) => { p.homework = e.target.value; })} /></label>
            <label>วัดผลอย่างไร<input defaultValue={plan.assessment} onBlur={(e) => edit((p) => { p.assessment = e.target.value; })} /></label>
          </section>

          <section className="card stack">
            <h2>3. ตรวจแผน</h2>
            <p className="small">เวลารวม {plan.stages.reduce((n, s) => n + s.minutes, 0)}/{plan.minutes} นาที · สัดส่วนทักษะ: {Object.entries(balance).map(([k, v]) => `${SKILL_TH[k as Skill]} ${v} นาที`).join(" · ")}</p>
            {issues.length ? (
              <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                {issues.map((x, i) => <li key={i} style={{ color: x.severity === "error" ? "#B42318" : "#8A5A00" }}>{x.message}</li>)}
              </ul>
            ) : <p className="small" style={{ color: "var(--ok)" }}>✓ แผนครบถ้วน</p>}
            <div className="row">
              <button className="btn btn-navy" disabled={pending || issues.some((x) => x.severity === "error")}
                onClick={() => start(async () => { await onSave(toMarkdown(plan)); setSaved("บันทึกลงบันทึกการสอนของบทนี้แล้ว"); })}>
                {pending ? "กำลังบันทึก…" : "บันทึกเป็นบันทึกการสอน"}
              </button>
              <button className="btn btn-line" onClick={() => navigator.clipboard.writeText(toMarkdown(plan))}>คัดลอก</button>
              {saved && <span className="small" role="status">{saved}</span>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
