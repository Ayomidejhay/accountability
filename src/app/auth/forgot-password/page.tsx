"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Mail, ArrowLeft, CheckCircle2, Lock, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRegistry } from "@/context/RegistryContext";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const { notify } = useRegistry();
  const isResetReturn = searchParams.get("mode") === "reset";

  const [step, setStep] = useState<"request" | "sent" | "reset" | "done">(
    isResetReturn ? "reset" : "request"
  );
  const [email, setEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Detect live Supabase recovery session (either via PKCE ?mode=reset or hash PASSWORD_RECOVERY event)
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    if (isResetReturn) {
      void supabase.auth.getUser().then(({ data }) => {
        if (data.user?.email) {
          setEmail(data.user.email);
        }
        setStep("reset");
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        if (session?.user?.email) setEmail(session.user.email);
        setStep("reset");
      }
    });

    return () => subscription.unsubscribe();
  }, [isResetReturn]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError("");
    setLoading(true);

    const supabase = createClient();
    if (supabase) {
      const nextPath = encodeURIComponent("/auth/forgot-password?mode=reset");
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=${nextPath}`,
        }
      );
      setLoading(false);
      if (resetErr) {
        setError(resetErr.message);
        notify("error", resetErr.message);
        return;
      }
      notify("success", `Password recovery link sent to ${email.trim()}.`);
      setStep("sent");
      return;
    }

    setLoading(false);
    setStep("reset");
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPass !== confirmPass) {
      setError("Passwords do not match. Please re-enter both fields.");
      return;
    }
    setError("");
    setLoading(true);
    const supabase = createClient();
    if (supabase) {
      const { error: updErr } = await supabase.auth.updateUser({
        password: newPass,
      });
      setLoading(false);
      if (updErr) {
        setError(updErr.message);
        notify("error", updErr.message);
        return;
      }
    } else {
      setLoading(false);
    }
    notify("success", "Password updated. You can now sign in.");
    setStep("done");
  };

  return (
    <div className="max-w-[460px] mx-auto px-4 py-14 animate-page-enter">
      <div className="paper-card p-7 space-y-6">
        {error && (
          <div className="p-3 rounded-[8px] bg-[#fff0ed] border border-[#f64932]/25 text-[13px] text-[#b82510]">
            {error}
          </div>
        )}

        {step === "request" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[24px] font-semibold text-ink tracking-[-0.02em]">
                Reset your password
              </h1>
              <p className="text-[14px] text-muted-stone">
                Enter the email associated with your ClearRecord account and we&apos;ll send a secure one-time recovery link.
              </p>
            </div>
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-ink mb-1">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.ng"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send Recovery Link</span>
              </button>
            </form>
          </>
        )}

        {step === "sent" && (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="w-9 h-9 text-brand-gold-deep mx-auto" />
            <h1 className="text-[22px] font-semibold text-ink">
              Check your inbox
            </h1>
            <p className="text-[14px] text-muted-stone leading-relaxed">
              We sent a password recovery link to{" "}
              <strong className="text-ink">{email}</strong>. Click the link in your email to return here and set a new password.
            </p>
          </div>
        )}

        {step === "reset" && (
          <>
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-champagne-soft text-brand-gold-deep text-[12px] font-medium">
                Recovery Link Verified
              </span>
              <h1 className="text-[24px] font-semibold text-ink tracking-[-0.02em]">
                Choose a new password
              </h1>
              <p className="text-[14px] text-muted-stone">
                {email ? (
                  <>
                    Updating credentials for{" "}
                    <strong className="text-ink">{email}</strong>.
                  </>
                ) : (
                  "Enter and confirm your new password below."
                )}
              </p>
            </div>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-ink mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-ink mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Update Password</span>
              </button>
            </form>
          </>
        )}

        {step === "done" && (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="w-9 h-9 text-brand-gold-deep mx-auto" />
            <h1 className="text-[22px] font-semibold text-ink">
              Password updated
            </h1>
            <p className="text-[14px] text-muted-stone">
              Your credentials have been reset. You may now sign in with your new password.
            </p>
            <Link
              href="/auth/login"
              className="inline-block px-5 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium"
            >
              Proceed to Sign In
            </Link>
          </div>
        )}

        <div className="pt-3 border-t border-black/[0.08]">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-[13px] text-muted-stone hover:text-ink"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-muted-stone">Loading...</div>
      }
    >
      <ForgotPasswordContent />
    </Suspense>
  );
}
