"use client";
import { useEffect, useRef, useState } from "react";

/** Link box with one-tap copy, LINE, and the phone's own share sheet. */
export default function ShareLink({ path, message, compact = false }: { path: string; message: string; compact?: boolean }) {
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setOrigin(window.location.origin); setCanShare(!!navigator.share); }, []);
  const url = origin + path;

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch { input.current?.select(); if (!document.execCommand("copy")) return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="stack" style={{ gap: 8 }}>
      <input ref={input} readOnly value={url} aria-label="ลิงก์แบบทดสอบ" onFocus={(e) => e.target.select()} style={compact ? { fontSize: ".85rem", padding: "6px 10px" } : undefined} />
      <div className="row">
        <button type="button" className={`btn btn-pink ${compact ? "btn-sm" : ""}`} onClick={copy} aria-live="polite">{copied ? "✓ คัดลอกแล้ว" : "คัดลอกลิงก์"}</button>
        <a className={`btn btn-line ${compact ? "btn-sm" : ""}`} target="_blank" rel="noopener"
          href={`https://line.me/R/share?text=${encodeURIComponent(`${message}\n${url}`)}`}>ส่งทาง LINE</a>
        {canShare && <button type="button" className={`btn btn-line ${compact ? "btn-sm" : ""}`}
          onClick={() => navigator.share({ text: message, url }).catch(() => {})}>แชร์…</button>}
      </div>
    </div>
  );
}
