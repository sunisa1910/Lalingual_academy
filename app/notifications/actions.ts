"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";

export async function markAllRead() {
  const { supabase, profile } = await requireProfile();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() })
    .eq("user_id", profile.id).is("read_at", null);
  revalidatePath("/", "layout");
}

export async function openNotification(id: string, link: string) {
  const { supabase, profile } = await requireProfile();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).match({ id, user_id: profile.id });
  revalidatePath("/", "layout");
  redirect(link.startsWith("/") ? link : "/dashboard");
}
