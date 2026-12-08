"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { AuthBackdrop } from "@/components/ui/AuthBackdrop";
import { useToast } from "@/components/ui/Toaster";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/admin";
  const { toast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError || !data.user) {
        const msg =
          signInError?.message === "Invalid login credentials"
            ? "Invalid admin email or password."
            : signInError?.message ?? "Invalid credentials.";
        setError(msg);
        toast.error(msg, { title: "Admin sign in failed" });
        return;
      }

      const { data: adminRow } = await supabase
        .from("admin_users")
        .select("id, is_active")
        .eq("user_id", data.user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (!adminRow) {
        await supabase.auth.signOut();
        const msg = "Access denied: this account does not have administrator privileges.";
        setError(msg);
        toast.error(msg, { title: "Access denied" });
        return;
      }

      toast.success("Signed in to PVN Mart Merchant Console.");
      router.push(redirectTo);
      router.refresh();
    } catch {
      const msg = "Authentication failed. Verify Supabase configuration.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-hairline bg-surface p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_-16px_rgba(18,61,43,0.16)]">
      <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              Administration
            </p>
            <h1 className="font-editorial text-2xl text-ink">
              Merchant Console
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-ink mb-1.5"
            >
              Password
            </label>
            <PasswordInput
              id="admin-password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-canvas pl-3 pr-10 text-sm focus:border-accent focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Sign In to Admin Console
          </Button>
        </form>

        <div className="border-t border-hairline pt-4 text-center">
          <Link href="/" className="text-xs text-ink-secondary hover:text-ink">
            &larr; Return to Storefront
          </Link>
        </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <AuthBackdrop
      imageSrc="/images/auth-admin.jpg"
      subtitle="Merchant Console · Turakapeta"
      footerNote="Authorized store administrators only · PVN Mart"
    >
      <Suspense
        fallback={
          <div className="rounded-lg border border-hairline bg-surface p-8 text-center text-sm text-ink-muted shadow-[0_8px_30px_-16px_rgba(18,61,43,0.16)]">
            Loading admin sign in...
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </AuthBackdrop>
  );
}

