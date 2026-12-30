"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MailCheck,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Loader2,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { createClient } from "@/lib/supabase/client";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshFromSupabase, notify } = useRegistry();

  const email = searchParams.get("email") || "";
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Optional collapsed OTP fallback (only if email template uses {{ .Token }})
  const [showOtpFallback, setShowOtpFallback] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // Auto-redirect if user verifies in another tab and session becomes active
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user?.email_confirmed_at) {
        await refreshFromSupabase();
        router.push("/dashboard");
      }
    });

    return () => subscription.unsubscribe();
  }, [refreshFromSupabase, router]);

  // Cooldown countdown for resend button
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const handleCheckStatus = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setChecking(true);

    const supabase = createClient();
    if (!supabase) {
      setChecking(false);
      router.push("/auth/login");
      return;
    }

    const { data, error } = await supabase.auth.getUser();
    setChecking(false);

    if (!error && data.user?.email_confirmed_at) {
      await refreshFromSupabase();
      notify("success", "Email verified! Welcome to ClearRecord.");
      router.push("/dashboard");
      return;
    }

    notify("info", "Email not confirmed yet — check your inbox for the verification link.");
    setStatusMessage(
      "Not confirmed in this browser tab yet. Click the verification link in your email — or if you confirmed on another device, sign in on the next screen."
    );
  };

  const handleResend = async () => {
    if (!email || cooldown > 0) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setResending(true);

    const supabase = createClient();
    if (!supabase) {
      setResending(false);
      setErrorMessage("Supabase Auth is not configured.");
      return;
    }

    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });

    setResending(false);
    if (error) {
      setErrorMessage(error.message);
      notify("error", error.message);
      return;
    }

    setCooldown(60);
    setStatusMessage(`A fresh verification link has been sent to ${email}.`);
    notify("success", `Verification email resent to ${email}.`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || otpCode.length < 6) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setVerifyingOtp(true);

    const supabase = createClient();
    if (!supabase) {
      setVerifyingOtp(false);
      return;
    }

    const { error } = await supabase.auth.verifyOtp({
      email,
      token: otpCode.trim(),
      type: "signup",
    });

    setVerifyingOtp(false);
    if (error) {
      setErrorMessage(error.message);
      notify("error", error.message);
      return;
    }

    await refreshFromSupabase();
    notify("success", "Email verified via 6-digit code.");
    router.push("/dashboard");
  };

  return (
    <div className="max-w-[480px] mx-auto px-4 py-14 space-y-6 animate-page-enter">
      <div className="paper-card p-7 sm:p-8 space-y-6">
        <div className="w-11 h-11 rounded-[10px] bg-brand-champagne-soft text-brand-gold-deep flex items-center justify-center">
          <MailCheck className="w-5 h-5" />
        </div>

        <div className="space-y-2">
          <h1 className="text-[24px] font-semibold text-ink tracking-[-0.02em]">
            Check your email to verify
          </h1>
          <p className="text-[14.5px] text-muted-stone leading-[1.6]">
            We sent a confirmation link to{" "}
            <strong className="text-ink">
              {email || "your registered email address"}
            </strong>
            . Click the link inside that email to activate your Contributor account and open the submission portal.
          </p>
        </div>

        <ol className="p-4 rounded-[10px] bg-surface-tinted border border-black/[0.07] space-y-2 text-[13px] text-ink-soft">
          <li className="flex items-start gap-2.5">
            <span className="font-mono text-[11.5px] text-brand-gold-deep font-semibold mt-0.5">
              1.
            </span>
            <span>Open the verification email sent to your inbox.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono text-[11.5px] text-brand-gold-deep font-semibold mt-0.5">
              2.
            </span>
            <span>
              Click the <strong className="text-ink">Confirm your mail</strong> link — you&apos;ll be signed in automatically.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="font-mono text-[11.5px] text-brand-gold-deep font-semibold mt-0.5">
              3.
            </span>
            <span>
              Don&apos;t see it after a minute? Check your Spam or Promotions folder, or resend below.
            </span>
          </li>
        </ol>

        {statusMessage && (
          <div className="p-3.5 rounded-[9px] bg-surface-tinted border border-black/[0.09] border-l-2 border-l-brand-gold text-[13px] text-ink-soft flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-brand-gold-deep shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-[9px] bg-surface-tinted border border-black/[0.09] border-l-2 border-l-status-danger text-[13px] text-ink-soft flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={checking}
            onClick={handleCheckStatus}
            className="calm-press w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 cursor-pointer"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking Verification Status…</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>I&apos;ve Clicked the Link — Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <Link
            href="/auth/login"
            className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-[8px] border border-black/[0.12] bg-surface text-[13.5px] font-medium text-ink hover:bg-surface-tinted"
          >
            Already confirmed on another device? Sign in
          </Link>
        </div>

        {/* Optional collapsed 6-digit OTP fallback if custom email template uses token */}
        {email && (
          <div className="pt-2 border-t border-black/[0.07] space-y-3">
            <button
              type="button"
              onClick={() => setShowOtpFallback((prev) => !prev)}
              className="w-full flex items-center justify-between text-[12.5px] text-muted-stone hover:text-ink cursor-pointer"
            >
              <span>Received a 6-digit code instead of a link?</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showOtpFallback ? "rotate-180" : ""
                }`}
              />
            </button>

            {showOtpFallback && (
              <form onSubmit={handleVerifyOtp} className="space-y-3 pt-1">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit code"
                  className="w-full px-4 py-2.5 rounded-[8px] bg-canvas border border-black/[0.14] text-center font-mono text-[18px] tracking-[0.25em] text-ink focus:outline-none focus:bg-white focus:border-brand-gold"
                />
                <button
                  type="submit"
                  disabled={verifyingOtp || otpCode.length < 6}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[8px] bg-ink text-white text-[13px] font-medium hover:bg-ink-soft disabled:opacity-40 cursor-pointer"
                >
                  {verifyingOtp && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Verify 6-Digit Code</span>
                </button>
              </form>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-black/[0.08] flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <button
            type="button"
            disabled={!email || resending || cooldown > 0}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 text-muted-stone hover:text-ink disabled:opacity-45 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
            />
            {cooldown > 0
              ? `Resend available in ${cooldown}s`
              : resending
                ? "Sending…"
                : "Resend verification link"}
          </button>
          <Link
            href="/auth/register"
            className="text-brand-gold-deep font-medium hover:underline"
          >
            Use a different email
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-muted-stone">
          Loading verification status...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
