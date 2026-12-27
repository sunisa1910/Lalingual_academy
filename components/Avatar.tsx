/** Profile photo, or the first letter of the name. */
export default function Avatar({ path, name, size = 72, fallback }: { path?: string | null; name: string; size?: number; fallback?: string }) {
  const src = path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${path}` : fallback;
  return src
    ? <img className="avatar" src={src} alt={name} width={size} height={size} style={{ width: size, height: size }} />
    : <span className="avatar" aria-hidden="true" style={{ width: size, height: size }}>{(name || "?").trim().charAt(0).toUpperCase()}</span>;
}
