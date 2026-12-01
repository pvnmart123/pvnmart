"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";

  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            redirectTo
          )}`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push(redirectTo);
        router.refresh();
      } else {
        setNotice(
          "Account created. Please check your email inbox to confirm your address before signing in."
        );
      }
    } catch {
      setError("Unable to create account. Check Supabase configuration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-md border border-[#E8E4DA] bg-white p-6 sm:p-8 space-y-6 shadow-[0_6px_24px_-16px_rgba(18,61,43,0.18)]">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#777D75]">
          Customer Account
        </p>
        <h1 className="mt-1.5 font-editorial text-3xl text-[#202720]">
          Create Account
        </h1>
        <p className="mt-1 text-xs text-[#515850]">
          Save delivery addresses and track your orders in real time.
        </p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="block text-xs font-medium text-[#202720] mb-1.5"
          >
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
            placeholder="Your full name"
          />
        </div>

        <div>
          <label
            htmlFor="register-phone"
            className="block text-xs font-medium text-[#202720] mb-1.5"
          >
            Phone Number
          </label>
          <input
            id="register-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-10 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
            placeholder="+91 98XXXXXXXX"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-medium text-[#202720] mb-1.5"
          >
            Email Address
          </label>
          <input
            id="register-email"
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
            htmlFor="register-password"
            className="block text-xs font-medium text-[#202720] mb-1.5"
          >
            Password
          </label>
          <input
            id="register-password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-sm text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            {notice}
          </p>
        )}

        <Button type="submit" size="lg" loading={loading} className="w-full">
          Create Account
        </Button>
      </form>

      <div className="space-y-3 border-t border-[#E8E4DA] pt-4 text-center text-xs text-[#515850]">
        <p>
          Already have an account?{" "}
          <Link
            href={`/login?redirect=${encodeURIComponent(redirectTo)}`}
            className="font-semibold text-[#123D2B] hover:underline"
          >
            Sign in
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

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-md border border-[#E8E4DA] bg-white p-8 text-sm text-[#777D75]">
          Loading registration...
        </div>
      }
    >
      <RegisterFormInner />
    </Suspense>
  );
}

