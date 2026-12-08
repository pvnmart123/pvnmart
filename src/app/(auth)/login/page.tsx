"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/Toaster";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";
  const { toast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        const friendly =
          signInError.message === "Invalid login credentials"
            ? "Invalid email or password. Please try again."
            : signInError.message;
        setError(friendly);
        toast.error(friendly, { title: "Sign in failed" });
        return;
      }
      toast.success("Welcome back to PVN Mart!");
      router.push(redirectTo);
      router.refresh();
    } catch {
      const msg = "Unable to sign in. Check Supabase configuration.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-[#E8E4DA] bg-white p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_-16px_rgba(18,61,43,0.16)]">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#777D75]">
          Customer Account
        </p>
        <h1 className="mt-1.5 font-editorial text-3xl text-[#202720]">
          Sign In
        </h1>
        <p className="mt-1 text-xs text-[#515850]">
          Access your saved delivery addresses, cart checkout, and order tracking.
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-medium text-[#202720] mb-1.5"
          >
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-medium text-[#202720] mb-1.5"
          >
            Password
          </label>
          <PasswordInput
            id="login-password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        {error && (
          <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Sign In
        </Button>
      </form>

      <div className="space-y-3 border-t border-[#E8E4DA] pt-4 text-center text-xs text-[#515850]">
        <p>
          New here?{" "}
          <Link
            href={`/register?redirect=${encodeURIComponent(redirectTo)}`}
            className="font-semibold text-[#123D2B] hover:underline"
          >
            Create an account
          </Link>
        </p>
        <p>
          <Link href="/" className="text-[#777D75] hover:text-[#202720]">
            &larr; Return to store
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-md border border-[#E8E4DA] bg-white p-8 text-sm text-[#777D75]">
          Loading sign in...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}

