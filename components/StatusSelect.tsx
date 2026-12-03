"use client";
import { useTransition } from "react";
import { STATUS_LABEL } from "@/lib/labels";

export default function StatusSelect({
  value, onChange,
}: { value: string; onChange: (v: string) => Promise<unknown> }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="สถานะบทเรียน"
      defaultValue={value}
      disabled={pending}
      className={`badge b-${value}`}
      style={{ width: "auto", border: 0, padding: "6px 10px", cursor: "pointer" }}
      onChange={(e) => { const v = e.target.value; start(async () => { await onChange(v); }); }}
    >
      {Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}
