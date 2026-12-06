import { createClient } from "@supabase/supabase-js";
import { normalizeSupabaseUrl } from "./config";

/**
 * Server-only Supabase Service Role client.
 * NEVER import this module in any Client Component or browser bundle.
 */
export function createAdminSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY VIOLATION: createAdminSupabaseClient cannot run in the browser."
    );
  }

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawUrl || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
    );
  }

  return createClient(normalizeSupabaseUrl(rawUrl), serviceKey.trim(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

