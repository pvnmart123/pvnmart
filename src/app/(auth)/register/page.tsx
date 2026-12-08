"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { useToast } from "@/components/ui/Toaster";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/account";
  const { toast } = useToast();

  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [step, setStep] = React.useState<"form" | "otp">("form");
  const [otpToken, setOtpToken] = React.useState("");
  const [resendCooldown, setResendCooldown] = React.useState(0);
  const [resending, setResending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendCooldown]);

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
        toast.error(signUpError.message, { title: "Could not create account" });
        return;
      }

      if (data.session) {
        toast.success("Account created! Welcome to PVN Mart.");
        router.push(redirectTo);
        router.refresh();
      } else if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        const msg =
          "An account with this email is already registered. Please sign in instead.";
        setError(msg);
        toast.error(msg, { title: "Email already exists" });
      } else {
        setStep("otp");
        setResendCooldown(30);
        const msg = `We sent a verification code to ${email.trim()}. Enter the code below to finish creating your account.`;
        setNotice(msg);
        toast.info(`Verification OTP sent to ${email.trim()}`);
      }
    } catch {
      const msg = "Unable to create account. Check Supabase configuration.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = otpToken.trim();
    if (token.length < 6) {
      setError("Please enter the 6-digit verification code from your email.");
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token,
        type: "signup",
      });

      if (verifyError) {
        setError(verifyError.message);
        toast.error(verifyError.message, { title: "Verification failed" });
        return;
      }

      toast.success("Email verified! Welcome to PVN Mart.");
      router.push(redirectTo);
      router.refresh();
    } catch {
      const msg = "Unable to verify code. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setError(null);
    setNotice(null);
    setResending(true);

    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (resendError) {
        setError(resendError.message);
        toast.error(resendError.message);
        return;
      }
      setResendCooldown(30);
      const msg = `A fresh verification code has been sent to ${email.trim()}.`;
      setNotice(msg);
      toast.success(msg);
    } catch {
      const msg = "Unable to resend verification code.";
      setError(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  if (step === "otp") {
    return (
      <div className="rounded-lg border border-[#E8E4DA] bg-white p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_-16px_rgba(18,61,43,0.16)]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#777D75]">
            Email Verification
          </p>
          <h1 className="mt-1.5 font-editorial text-3xl text-[#202720]">
            Enter OTP Code
          </h1>
          <p className="mt-1 text-xs text-[#515850]">
            Mee email (<span className="font-medium text-[#202720]">{email.trim()}</span>) ki vachina verification code ikkada enter cheyandi.
          </p>
        </div>

        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label
              htmlFor="register-otp"
              className="block text-xs font-medium text-[#202720] mb-1.5"
            >
              Verification Code (OTP)
            </label>
            <input
              id="register-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              minLength={6}
              maxLength={8}
              value={otpToken}
              onChange={(e) =>
                setOtpToken(e.target.value.replace(/[^0-9]/g, ""))
              }
              className="h-12 w-full rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 text-center font-mono text-xl font-semibold tracking-[0.35em] text-[#202720] focus:border-[#123D2B] focus:bg-white focus:outline-none"
              placeholder="••••••"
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
            Verify &amp; Continue
          </Button>
        </form>

        <div className="flex items-center justify-between border-t border-[#E8E4DA] pt-4 text-xs">
          <button
            type="button"
            disabled={resendCooldown > 0 || resending}
            onClick={handleResendOtp}
            className="font-semibold text-[#123D2B] hover:underline disabled:text-[#777D75] disabled:no-underline cursor-pointer"
          >
            {resendCooldown > 0
              ? `Resend code in ${resendCooldown}s`
              : resending
                ? "Sending..."
                : "Resend OTP"}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep("form");
              setOtpToken("");
              setError(null);
              setNotice(null);
            }}
            className="text-[#777D75] hover:text-[#202720] cursor-pointer"
          >
            Change email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#E8E4DA] bg-white p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_-16px_rgba(18,61,43,0.16)]">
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
          <PasswordInput
            id="register-password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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

