/** Which link brought this visitor: kept 30 days, last campaign link wins. Works in proxy, server and browser. */
export const SRC_COOKIE = "ll_src";
export type Source = { source: string; campaign: string };

const clean = (v: string | null, n: number) => (v ?? "").replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "").trim().toLowerCase().slice(0, n);

export function sourceFromUrl(q: URLSearchParams): Source | null {
  const campaign = clean(q.get("utm_campaign"), 80);
  const source = clean(q.get("utm_source"), 60) || (q.has("fbclid") ? "facebook" : "");
  return campaign || source ? { source, campaign } : null;
}
export const packSource = (s: Source) => new URLSearchParams({ s: s.source, c: s.campaign }).toString();
export function readSource(raw?: string | null): Source {
  let v = raw ?? "";
  if (!v.includes("=")) try { v = decodeURIComponent(v); } catch { v = ""; }
  const q = new URLSearchParams(v);
  return { source: clean(q.get("s"), 60), campaign: clean(q.get("c"), 80) };
}
