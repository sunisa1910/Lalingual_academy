"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

export async function linkChild(f: FormData) {
  const { supabase } = await requireProfile("parent");
  const { data, error } = await supabase.rpc("link_child", { code: String(f.get("code") ?? "") });
  revalidatePath("/parent", "layout");
  redirect(`/parent?${error ? "err" : "ok"}=${encodeURIComponent(error ? error.message : `เชื่อมบัญชีกับ ${data} แล้ว`)}`);
}
