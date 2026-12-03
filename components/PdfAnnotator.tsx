"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Tool = "pen" | "highlighter" | "eraser";
type Pt = [number, number, number]; // x, y (0..1 of page), pressure
type Stroke = { tool: Tool; color: string; width: number; pts: Pt[] }; // width relative to page width
type PageInfo = { w: number; h: number }; // CSS px at current zoom

const COLORS = ["#152145", "#E73963", "#111111", "#1D4FA8", "#1E8E5A"];
const SIZES = { S: 0.0022, M: 0.0040, L: 0.0070 };

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, W: number, H: number) {
  if (!s.pts.length) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (s.tool === "eraser") ctx.globalCompositeOperation = "destination-out";
  if (s.tool === "highlighter") { ctx.globalAlpha = 0.35; ctx.lineCap = "butt"; }
  ctx.strokeStyle = s.tool === "eraser" ? "#000" : s.color;
  const base = s.width * W;
  const P = s.pts.map(([x, y, p]) => [x * W, y * H, p] as const);
  if (P.length === 1) {
    ctx.beginPath(); ctx.fillStyle = ctx.strokeStyle as string;
    ctx.arc(P[0][0], P[0][1], base / 2, 0, Math.PI * 2); ctx.fill();
  } else if (s.tool === "pen") {
    // pressure-sensitive: draw segment by segment
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1, p] = P[i];
      ctx.lineWidth = base * (0.45 + p * 1.1);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
  } else {
    ctx.lineWidth = base;
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length - 1; i++) {
      const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2;
      ctx.quadraticCurveTo(P[i][0], P[i][1], mx, my);
    }
    ctx.lineTo(P[P.length - 1][0], P[P.length - 1][1]);
    ctx.stroke();
  }
  ctx.restore();
}

export default function PdfAnnotator({
  fileId, url, name, lessonId, courseId, storagePath, isAnnotatedCopy, originalId,
}: {
  fileId: string; url: string; name: string; lessonId: string; courseId: string;
  storagePath: string; isAnnotatedCopy: boolean; originalId: string | null;
}) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const bytes = useRef<ArrayBuffer | null>(null);
  const inkRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const strokes = useRef<Stroke[][]>([]);
  const redo = useRef<{ page: number; s: Stroke }[]>([]);
  const history = useRef<number[]>([]); // page index of each stroke, for undo
  const active = useRef<{ page: number; s: Stroke; id: number } | null>(null);
  const touchPan = useRef<{ id: number; y: number; x: number } | null>(null);

  const [pages, setPages] = useState<PageInfo[]>([]);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(COLORS[1]);
  const [size, setSize] = useState<keyof typeof SIZES>("M");
  const [penOnly, setPenOnly] = useState(true);
  const [status, setStatus] = useState("กำลังเปิดไฟล์…");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const redraw = useCallback((i: number) => {
    const c = inkRefs.current[i];
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of strokes.current[i] ?? []) drawStroke(ctx, s, c.width, c.height);
    if (active.current?.page === i) drawStroke(ctx, active.current.s, c.width, c.height);
  }, []);

  // Load and render the PDF
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const buf = await (await fetch(url)).arrayBuffer();
      bytes.current = buf.slice(0);
      const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      const width = Math.min((wrap.current?.clientWidth ?? 900) - 2, 1000);
      const infos: PageInfo[] = [];
      const views: { page: Awaited<ReturnType<typeof doc.getPage>>; scale: number }[] = [];
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const v1 = page.getViewport({ scale: 1 });
        const scale = width / v1.width;
        const vp = page.getViewport({ scale });
        infos.push({ w: vp.width, h: vp.height });
        views.push({ page, scale });
      }
      if (cancelled) return;
      strokes.current = infos.map(() => []);
      setPages(infos);
      // wait for canvases to mount
      requestAnimationFrame(async () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        for (let i = 0; i < views.length; i++) {
          const base = document.getElementById(`pdf-base-${i}`) as HTMLCanvasElement | null;
          const ink = inkRefs.current[i];
          if (!base || !ink) continue;
          const vp = views[i].page.getViewport({ scale: views[i].scale * dpr });
          base.width = ink.width = Math.floor(vp.width);
          base.height = ink.height = Math.floor(vp.height);
          await views[i].page.render({ canvas: base, viewport: vp }).promise;
        }
        if (!cancelled) setStatus("");
      });
    })().catch((e) => setStatus("เปิดไฟล์ไม่สำเร็จ: " + String(e)));
    return () => { cancelled = true; };
  }, [url]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const pos = (e: React.PointerEvent | PointerEvent, c: HTMLCanvasElement): Pt => {
    const r = c.getBoundingClientRect();
    const pressure = e.pointerType === "pen" ? (e.pressure || 0.5) : 0.5;
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, pressure];
  };

  function down(i: number, e: React.PointerEvent<HTMLCanvasElement>) {
    if (penOnly && e.pointerType === "touch") {
      touchPan.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const width = tool === "highlighter" ? 0.018 : tool === "eraser" ? SIZES[size] * 6 : SIZES[size];
    active.current = { page: i, id: e.pointerId, s: { tool, color, width, pts: [pos(e, e.currentTarget)] } };
    redraw(i);
  }

  function move(i: number, e: React.PointerEvent<HTMLCanvasElement>) {
    const pan = touchPan.current;
    if (pan && pan.id === e.pointerId) {
      window.scrollBy(pan.x - e.clientX, pan.y - e.clientY);
      touchPan.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    const a = active.current;
    if (!a || a.id !== e.pointerId || a.page !== i) return;
    const evs = (e.nativeEvent.getCoalescedEvents?.() ?? []) as PointerEvent[];
    for (const ev of evs.length ? evs : [e.nativeEvent]) a.s.pts.push(pos(ev, e.currentTarget));
    redraw(i);
  }

  function up(i: number, e: React.PointerEvent<HTMLCanvasElement>) {
    if (touchPan.current?.id === e.pointerId) { touchPan.current = null; return; }
    const a = active.current;
    if (!a || a.id !== e.pointerId) return;
    strokes.current[i].push(a.s);
    history.current.push(i);
    redo.current = [];
    active.current = null;
    setDirty(true);
    redraw(i);
  }

  function undo() {
    const i = history.current.pop();
    if (i === undefined) return;
    const s = strokes.current[i].pop();
    if (s) redo.current.push({ page: i, s });
    redraw(i);
    setDirty(history.current.length > 0);
  }
  function redoOne() {
    const r = redo.current.pop();
    if (!r) return;
    strokes.current[r.page].push(r.s);
    history.current.push(r.page);
    redraw(r.page);
    setDirty(true);
  }

  async function save() {
    if (!bytes.current) return;
    setSaving(true);
    setStatus("กำลังบันทึก…");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.load(bytes.current.slice(0));
      const pdfPages = pdf.getPages();
      for (let i = 0; i < pdfPages.length; i++) {
        const list = strokes.current[i];
        if (!list?.length) continue;
        const box = pdfPages[i].getCropBox();
        const off = document.createElement("canvas");
        off.width = Math.round(box.width * 2.5);
        off.height = Math.round(box.height * 2.5);
        const ctx = off.getContext("2d")!;
        for (const s of list) drawStroke(ctx, s, off.width, off.height);
        const png = await pdf.embedPng(off.toDataURL("image/png"));
        pdfPages[i].drawImage(png, { x: box.x, y: box.y, width: box.width, height: box.height });
      }
      const out = await pdf.save();
      const blob = new Blob([out as BlobPart], { type: "application/pdf" });
      const supabase = createClient();

      if (isAnnotatedCopy) {
        const up = await supabase.storage.from("course-files").upload(storagePath, blob, { upsert: true, contentType: "application/pdf" });
        if (up.error) throw up.error;
        await supabase.from("lesson_files").update({ size_bytes: blob.size }).eq("id", fileId);
      } else {
        const path = `${courseId}/${lessonId}/${crypto.randomUUID()}-annotated.pdf`;
        const up = await supabase.storage.from("course-files").upload(path, blob, { contentType: "application/pdf" });
        if (up.error) throw up.error;
        const base = name.replace(/\.pdf$/i, "");
        const row = await supabase.from("lesson_files").insert({
          lesson_id: lessonId, storage_path: path, name: `${base} (เขียนแล้ว).pdf`, mime_type: "application/pdf",
          size_bytes: blob.size, annotated_from: originalId ?? fileId, visible_to_students: false,
        });
        if (row.error) throw row.error;
      }
      setDirty(false);
      router.push(`/teacher/lessons/${lessonId}`);
      router.refresh();
    } catch (e) {
      setStatus("บันทึกไม่สำเร็จ: " + (e instanceof Error ? e.message : String(e)));
      setSaving(false);
    }
  }

  const btn = (on: boolean) => `btn btn-sm ${on ? "btn-navy" : "btn-line"}`;

  return (
    <div>
      <div className="card row" style={{ position: "sticky", top: 66, zIndex: 5, padding: 12, gap: 8 }}>
        <button className={btn(tool === "pen")} onClick={() => setTool("pen")}>✎ ปากกา</button>
        <button className={btn(tool === "highlighter")} onClick={() => setTool("highlighter")}>ไฮไลต์</button>
        <button className={btn(tool === "eraser")} onClick={() => setTool("eraser")}>ยางลบ</button>
        <span style={{ width: 1, height: 26, background: "var(--rule)" }} />
        {(tool === "highlighter" ? ["#FFD43B", "#7BE0A6", "#8EC5FF", "#FF9EC0"] : COLORS).map((c) => (
          <button key={c} aria-label={`สี ${c}`} onClick={() => setColor(c)}
            style={{ width: 28, height: 28, borderRadius: "50%", background: c, border: color === c ? "3px solid var(--navy)" : "2px solid #fff", boxShadow: "0 0 0 1px #CDD2E0", cursor: "pointer" }} />
        ))}
        {tool !== "highlighter" && (Object.keys(SIZES) as (keyof typeof SIZES)[]).map((k) => (
          <button key={k} className={btn(size === k)} onClick={() => setSize(k)}>{k === "S" ? "เส้นเล็ก" : k === "M" ? "กลาง" : "ใหญ่"}</button>
        ))}
        <span style={{ width: 1, height: 26, background: "var(--rule)" }} />
        <button className="btn btn-line btn-sm" onClick={undo}>↶ ย้อน</button>
        <button className="btn btn-line btn-sm" onClick={redoOne}>↷ ทำซ้ำ</button>
        <label className="check small" title="เปิดไว้: เขียนได้เฉพาะ Apple Pencil นิ้วใช้เลื่อนหน้า">
          <input type="checkbox" checked={penOnly} onChange={(e) => setPenOnly(e.target.checked)} /> เขียนด้วยปากกาเท่านั้น
        </label>
        <span className="grow" />
        <button className="btn btn-pink" onClick={save} disabled={saving || !dirty}>{saving ? "กำลังบันทึก…" : "บันทึก"}</button>
      </div>
      {status && <p className="note" role="status" style={{ margin: "12px 0" }}>{status}</p>}

      <div ref={wrap} style={{ display: "grid", gap: 18, justifyItems: "center", marginTop: 16 }}>
        {pages.map((p, i) => (
          <div key={i} style={{ position: "relative", width: p.w, height: p.h, background: "#fff", boxShadow: "0 4px 18px rgba(21,33,69,.15)" }}>
            <canvas id={`pdf-base-${i}`} style={{ position: "absolute", inset: 0, width: p.w, height: p.h }} />
            <canvas
              ref={(el) => { inkRefs.current[i] = el; }}
              style={{ position: "absolute", inset: 0, width: p.w, height: p.h, touchAction: "none", cursor: "crosshair", WebkitUserSelect: "none", userSelect: "none" }}
              onPointerDown={(e) => down(i, e)}
              onPointerMove={(e) => move(i, e)}
              onPointerUp={(e) => up(i, e)}
              onPointerCancel={(e) => up(i, e)}
              onContextMenu={(e) => e.preventDefault()}
            />
            <span className="badge" style={{ position: "absolute", right: 8, bottom: 8 }}>{i + 1}/{pages.length}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
