"use client";
import { useTransition } from "react";

const ROLES: Record<string, string> = { manager: "ผู้จัดการระบบ", teacher: "ครู", student: "นักเรียน", parent: "ผู้ปกครอง" };

export default function RoleSelect({
  value, onChange, disabled,
}: { value: string; onChange: (v: string) => Promise<unknown>; disabled?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="สิทธิ์"
      defaultValue={value}
      disabled={pending || disabled}
      style={{ width: "auto" }}
      onChange={(e) => {
        const v = e.target.value;
        if ((v === "manager" || v === "teacher") && !window.confirm(`ให้สิทธิ์ "${ROLES[v]}" กับบัญชีนี้? จะเข้าถึงข้อมูลทั้งหมดของนักเรียนได้`)) {
          e.target.value = value;
          return;
        }
        start(async () => { await onChange(v); });
      }}
    >
      {Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}
