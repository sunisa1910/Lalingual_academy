"use client";
import { useTransition } from "react";

/** Button that runs a server action, with an optional confirm prompt. */
export default function ActionButton({
  action, children, className = "btn btn-line btn-sm", confirmText,
}: {
  action: () => Promise<unknown>;
  children: React.ReactNode;
  className?: string;
  confirmText?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        start(async () => { await action(); });
      }}
    >
      {pending ? "…" : children}
    </button>
  );
}
