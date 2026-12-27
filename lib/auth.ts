import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "manager" | "teacher" | "student" | "parent";
export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  status: "pending" | "approved" | "rejected";
};

/** Signed-in, approved profile, optionally restricted to one role. Redirects otherwise. */
export async function requireProfile(role?: Role) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, status")
    .eq("id", uid)
    .single<Profile>();

  if (!profile) redirect("/login");
  if (profile.status !== "approved") redirect("/dashboard");
  const ok = !role || profile.role === role || (role === "teacher" && profile.role === "manager");
  if (!ok) redirect("/dashboard");
  return { supabase, profile };
}

export const homeFor = (role: Role) => (role === "manager" ? "/teacher/admin" : `/${role}`);
export const isStaff = (role: Role) => role === "teacher" || role === "manager";

