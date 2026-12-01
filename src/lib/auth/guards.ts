import type { User } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AdminUser } from "@/types/database";

export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireCustomer(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required.", 401);
  }
  return user;
}

export async function getAdminRecordForUser(
  userId: string
): Promise<AdminUser | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("admin_users")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) return null;
  return data as AdminUser;
}

export async function requireAdmin(): Promise<{ user: User; admin: AdminUser }> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Admin authentication required.", 401);
  }

  const admin = await getAdminRecordForUser(user.id);
  if (!admin) {
    throw new AuthError("Forbidden: Admin privileges required.", 403);
  }

  return { user, admin };
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

