"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  KeyRound,
  ArrowRight,
  Loader2,
  QrCode,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { UserRole } from "@/types/registry";
import { createClient } from "@/lib/supabase/client";

type MfaView = "loading" | "verify" | "enroll" | "enrolled_ready" | "demo";

function TwoFactorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { switchRole, completeTwoFactor, refreshFromSupabase, notify } = useRegistry();

  const targetRole = (searchParams.get("role") || "moderator") as UserRole;
  const demoModeEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "true";

  const [view, setView] = useState<MfaView>("loading");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrSvgUrl, setQrSvgUrl] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totp, setTotp] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const supabase = createClient();
      if (!supabase) {
        if (active) setView("demo");
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        if (active) setView(demoModeEnabled ? "demo" : "verify");
        return;
      }

      const { data: factorsData } = await supabase.auth.mfa.listFactors();
      const verifiedTotp = factorsData?.totp?.find((f) => f.status === "verified");

      if (!active) return;
      if (verifiedTotp) {
        setFactorId(verifiedTotp.id);
        setView("verify");
      } else {
        setView("enroll");
      }
    };

    void init();
    return () => {
      active = false;
    };
  }, [demoModeEnabled]);

  const handleStartEnroll = async () => {
    setError(null);
    setSubmitting(true);
    const supabase = createClient();
    if (!supabase) {
      setSubmitting(false);
      return;
    }

    const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "ClearRecord Authenticator",
    });

    setSubmitting(false);
    if (enrollErr || !data) {
      setError(enrollErr?.message || "Could not start authenticator enrollment.");
      return;
    }

    setFactorId(data.id);
    setQrSvgUrl(data.totp.qr_code);
    setTotpSecret(data.totp.secret);
    setView("enrolled_ready");
    notify("info", "Scan the QR code with your authenticator app and enter the 6-digit code.");
  };

  const handleVerifyLiveMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totp.trim() || !factorId) return;
    setError(null);
    setSubmitting(true);

    const supabase = createClient();
    if (!supabase) {
      setSubmitting(false);
      return;
    }

    const { data: challengeData, error: challengeErr } =
      await supabase.auth.mfa.challenge({ factorId });

    if (challengeErr || !challengeData) {
      setSubmitting(false);
      setError(challengeErr?.message || "Failed to initiate MFA challenge.");
      return;
    }

    const { error: verifyErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challengeData.id,
      code: totp.replace(/\s+/g, ""),
    });

    if (verifyErr) {
      setSubmitting(false);
      setError(verifyErr.message);
      notify("error", verifyErr.message);
      return;
    }

    // Mark two_factor_enabled = true on the user's profile
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ two_factor_enabled: true })
        .eq("id", user.id);
    }

    await refreshFromSupabase();
    completeTwoFactor();
    setSubmitting(false);
    notify("success", "Two-factor authentication verified.");
    router.push("/admin");
  };

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!totp.trim()) return;
    switchRole(targetRole === "super_admin" ? "super_admin" : "moderator");
    completeTwoFactor();
    router.push("/admin");
  };

  return (
    <div className="max-w-[480px] mx-auto px-4 py-14 space-y-6 animate-page-enter">
      <div className="paper-card p-7 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="w-11 h-11 rounded-[10px] bg-ink text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-surface-tinted text-ink-soft">
            {view === "demo" ? "Staff 2FA Preview" : "Supabase TOTP MFA"}
          </span>
        </div>

        {error && (
          <div className="p-3.5 rounded-[9px] bg-surface-tinted border border-black/[0.09] border-l-2 border-l-status-danger text-[13px] text-ink-soft flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {view === "loading" && (
          <div className="py-10 flex flex-col items-center gap-3 text-[13.5px] text-muted-stone">
            <Loader2 className="w-5 h-5 animate-spin text-brand-gold-deep" />
            <span>Checking authenticator enrollment…</span>
          </div>
        )}

        {view === "enroll" && (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-[24px] font-semibold text-ink tracking-[-0.02em]">
                Set up authenticator 2FA
              </h1>
              <p className="text-[14px] text-muted-stone leading-[1.6]">
                Protect Moderator and Super Admin actions with a TOTP authenticator app (Google Authenticator, Authy, 1Password, or Microsoft Authenticator).
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleStartEnroll}
              className="calm-press w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <QrCode className="w-4 h-4" />
              )}
              <span>Generate Authenticator QR Code</span>
            </button>
            <Link
              href="/admin"
              className="block text-center text-[13px] text-muted-stone hover:text-ink"
            >
              Skip for now and open Admin Console
            </Link>
          </div>
        )}

        {(view === "verify" || view === "enrolled_ready") && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[24px] font-semibold text-ink tracking-[-0.02em]">
                {view === "enrolled_ready"
                  ? "Scan QR code & confirm"
                  : "Two-factor verification"}
              </h1>
              <p className="text-[14px] text-muted-stone leading-[1.55]">
                {view === "enrolled_ready"
                  ? "Scan this QR code with your authenticator app, then enter the 6-digit code below to activate 2FA."
                  : "Enter the current 6-digit code from your enrolled authenticator app to access the Admin Console."}
              </p>
            </div>

            {view === "enrolled_ready" && qrSvgUrl && (
              <div className="p-5 rounded-[10px] bg-surface-tinted border border-black/[0.08] flex flex-col items-center gap-3">
                <img
                  src={qrSvgUrl}
                  alt="TOTP Authenticator QR Code"
                  className="w-44 h-44 rounded-[8px] bg-white p-2 border border-black/[0.08]"
                />
                {totpSecret && (
                  <div className="text-center space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.05em] text-subtle-stone">
                      Manual Setup Key
                    </p>
                    <p className="font-mono text-[12px] text-ink bg-surface px-3 py-1.5 rounded-[6px] border border-black/[0.08] select-all break-all">
                      {totpSecret}
                    </p>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleVerifyLiveMfa} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold uppercase tracking-[0.05em] text-muted-stone mb-1.5">
                  6-Digit Authenticator Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={totp}
                  onChange={(e) => setTotp(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full px-4 py-3 rounded-[8px] bg-canvas border border-black/[0.14] text-center font-mono text-[22px] tracking-[0.3em] text-ink focus:outline-none focus:bg-white focus:border-brand-gold"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || totp.length < 6}
                className="calm-press w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-45 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>Verify &amp; Enter Admin Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </>
        )}

        {view === "demo" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[24px] font-semibold text-ink tracking-[-0.02em]">
                Two-factor verification required
              </h1>
              <p className="text-[14px] text-muted-stone leading-[1.55]">
                {targetRole === "super_admin"
                  ? "Super Admin"
                  : "Moderator / Editor"}{" "}
                access requires TOTP authentication. Sign in with a real Supabase account on /auth/login to enroll a live authenticator app.
              </p>
            </div>

            <form onSubmit={handleDemoSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold uppercase tracking-[0.05em] text-muted-stone mb-1.5">
                  {useBackup
                    ? "8-Character Recovery Backup Code"
                    : "6-Digit Authenticator Code"}
                </label>
                <input
                  type="text"
                  required
                  maxLength={useBackup ? 10 : 6}
                  value={totp}
                  onChange={(e) => setTotp(e.target.value)}
                  placeholder={useBackup ? "CR-98K2-LP" : "294811"}
                  className="w-full px-4 py-3 rounded-[8px] bg-canvas border border-black/[0.14] text-center font-mono text-[22px] tracking-[0.25em] text-ink focus:outline-none focus:bg-white focus:border-brand-gold"
                />
                <div className="mt-2 flex items-center justify-between text-[12px]">
                  <button
                    type="button"
                    onClick={() => setUseBackup(!useBackup)}
                    className="text-muted-stone hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {useBackup ? "Use authenticator app" : "Use backup code"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTotp(useBackup ? "CR-98K2-LP" : "294811")}
                    className="text-brand-gold-deep font-medium hover:underline cursor-pointer"
                  >
                    Fill demo code
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover cursor-pointer"
              >
                <span>Verify &amp; Enter Admin Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </>
        )}

        <div className="pt-3 border-t border-black/[0.08] text-center">
          <Link
            href="/auth/login"
            className="text-[13px] text-muted-stone hover:text-ink"
          >
            Cancel and return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TwoFactorPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-muted-stone">Loading...</div>
      }
    >
      <TwoFactorContent />
    </Suspense>
  );
}
