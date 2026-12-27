import "server-only";
import { createClient } from "@supabase/supabase-js";

export const adminReady = () => !!process.env.SUPABASE_SECRET_KEY;

/** Bypasses row level security. Only for server work with no signed-in user (Stripe, Google sync). */
export const createAdmin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
