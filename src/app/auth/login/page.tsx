"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, ArrowRight, ShieldCheck, KeyRound, Loader2 } from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { BrandMark } from "@/components/Navbar";
import { UserRole } from "@/types/registry";
import { createClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/security";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next");
  const { loginAsUser, refreshFromSupabase, notify } = useRegistry();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter both your email address and password.");
      return;
    }
    setError("");
    setLoading(true);

    const supabase = createClient();
    if (supabase) {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setLoading(false);
        setError(authError.message);
        notify("error", authError.message);
        return;
      }

      await refreshFromSupabase();
      const [profileRes, aalRes] = await Promise.all([
        data.user
          ? supabase
              .from("profiles")
              .select("role")
              .eq("id", data.user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);

      setLoading(false);
      const role = (profileRes.data?.role as UserRole) || "contributor";
      if (
        aalRes.data?.nextLevel === "aal2" &&
        aalRes.data?.currentLevel !== "aal2"
      ) {
        router.push(`/auth/two-factor?role=${role}`);
        return;
      }

      if (role === "moderator" || role === "super_admin") {
        notify("success", "Signed in to ClearRecord Admin Console.");
        router.push(sanitizeRedirectPath(requestedNext, "/admin"));
      } else {
        notify("success", "Signed in to your Contributor Portal.");
        router.push(sanitizeRedirectPath(requestedNext, "/dashboard"));
      }
      return;
    }

    setLoading(false);
    const lower = email.trim().toLowerCase();
    if (lower.includes("amina") || lower.includes("mod")) {
      loginAsUser(lower, "moderator", false);
      router.push("/auth/two-factor?role=moderator");
      return;
    }
    if (lower.includes("babatunde") || lower.includes("admin")) {
      loginAsUser(lower, "super_admin", false);
      router.push("/auth/two-factor?role=super_admin");
      return;
    }
    loginAsUser(lower, "contributor", true);
    router.push("/dashboard");
  };

  const handleDemoPreset = (demoEmail: string, role: UserRole) => {
    if (role === "moderator" || role === "super_admin") {
      loginAsUser(demoEmail, role, false);
      router.push(`/auth/two-factor?role=${role}`);
    } else {
      loginAsUser(demoEmail, "contributor", true);
      router.push("/dashboard");
    }
  };

  const handleGoogleOAuth = async () => {
    const supabase = createClient();
    if (supabase) {
      setError("");
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (oauthErr) {
        setError(oauthErr.message);
      }
      return;
    }
    loginAsUser("chinedu.okafor@civicwatch.ng", "contributor", true);
    router.push("/dashboard");
  };

  return (
    <div className="max-w-[460px] mx-auto px-4 py-12 sm:py-16 space-y-6 animate-page-enter">
      <div className="text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2">
          <BrandMark />
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#000000]">
            ClearRecord Nigeria
          </span>
        </Link>
        <h1 className="text-[28px] font-semibold text-[#000000] tracking-[-0.025em] pt-2">
          Sign in to your account
        </h1>
        <p className="text-[14px] text-muted-stone">
          Authenticated contributors and staff verify records with full accountability.
        </p>
      </div>

      <div className="paper-card p-6 sm:p-7 space-y-5">
        {process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true" && (
          <>
            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleOAuth}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-[8px] border border-black/[0.14] bg-surface hover:bg-canvas text-[14px] font-medium text-ink transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29A7.19 7.19 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-black/[0.08] w-full" />
              <span className="bg-surface px-3 text-[12px] text-muted-stone absolute">
                or with email
              </span>
            </div>
          </>
        )}

        <form onSubmit={handleSignIn} className="space-y-4">
          {error && (
            <div className="p-3 rounded-[8px] bg-[#fff0ed] border border-[#f64932]/25 text-[13px] text-[#b82510]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[13px] font-medium text-ink mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.ng"
                className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[13px] font-medium text-ink">
                Password
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-[12px] font-medium text-brand-gold-deep hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In…</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Demo Quick-Login Accounts (Strictly opt-in via NEXT_PUBLIC_ENABLE_DEMO_MODE=true) */}
        {process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE === "true" && (
        <div className="pt-4 border-t border-black/[0.08] space-y-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-stone flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5" />
            Quick Demo Sign-In (Mock Accounts)
          </p>
          <div className="space-y-1.5">
            {[
              {
                label: "Chinedu Okafor",
                roleLabel: "Contributor (Verified Email)",
                email: "chinedu.okafor@civicwatch.ng",
                role: "contributor" as UserRole,
              },
              {
                label: "Amina Bello",
                roleLabel: "Moderator (Triggers 2FA)",
                email: "amina.bello@clearrecord.ng",
                role: "moderator" as UserRole,
              },
              {
                label: "Dr. Babatunde Adeyemi",
                roleLabel: "Super Admin (Triggers 2FA)",
                email: "babatunde.adeyemi@clearrecord.ng",
                role: "super_admin" as UserRole,
              },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleDemoPreset(acc.email, acc.role)}
                className="w-full text-left px-3 py-2 rounded-[8px] bg-canvas hover:bg-[#e6f3fe]/70 border border-black/[0.06] flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-[13px] font-medium text-[#000000]">
                    {acc.label}
                  </p>
                  <p className="text-[11px] text-muted-stone">{acc.roleLabel}</p>
                </div>
                <span className="text-[12px] font-medium text-brand-gold-deep">
                  Sign in →
                </span>
              </button>
            ))}
          </div>
        </div>
        )}
      </div>

      <p className="text-center text-[13px] text-muted-stone">
        New to ClearRecord?{" "}
        <Link href="/auth/register" className="text-brand-gold-deep font-medium hover:underline">
          Create a Contributor account
        </Link>
      </p>

      <div className="flex items-center justify-center gap-1.5 text-[12px] text-muted-stone">
        <ShieldCheck className="w-3.5 h-3.5 text-brand-gold-deep" />
        <span>Contributor identities remain private on published dossiers.</span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-muted-stone">Loading sign-in…</div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}

