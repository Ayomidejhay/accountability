"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Lock, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { BrandMark } from "@/components/Navbar";
import { useRegistry } from "@/context/RegistryContext";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const { loginAsUser, refreshFromSupabase, notify } = useRegistry();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const strength =
    password.length >= 10
      ? { label: "Strong", color: "#937B25", width: "100%" }
      : password.length >= 6
        ? { label: "Moderate", color: "#e89d01", width: "60%" }
        : password.length > 0
          ? { label: "Weak", color: "#f64932", width: "28%" }
          : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password || !agreed) return;
    setError("");
    setLoading(true);

    const supabase = createClient();
    if (supabase) {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      setLoading(false);
      if (signUpError) {
        setError(signUpError.message);
        notify("error", signUpError.message);
        return;
      }
      if (data.session) {
        await refreshFromSupabase();
        notify("success", "Account created and signed in.");
        router.push("/dashboard");
        return;
      }
      notify("info", `Verification link sent to ${email.trim()}.`);
      router.push(
        `/auth/verify-email?email=${encodeURIComponent(email.trim())}&name=${encodeURIComponent(fullName.trim())}`
      );
      return;
    }

    setLoading(false);
    router.push(
      `/auth/verify-email?email=${encodeURIComponent(email.trim())}&name=${encodeURIComponent(fullName.trim())}`
    );
  };

  const handleGoogleOAuth = async () => {
    const supabase = createClient();
    if (supabase) {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (oauthErr) setError(oauthErr.message);
      return;
    }
    loginAsUser("chinedu.okafor@civicwatch.ng", "contributor", true);
    router.push("/dashboard");
  };

  return (
    <div className="max-w-[480px] mx-auto px-4 py-12 sm:py-16 space-y-6 animate-page-enter">
      <div className="text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2">
          <BrandMark />
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#000000]">
            ClearRecord Nigeria
          </span>
        </Link>
        <h1 className="text-[28px] font-semibold text-[#000000] tracking-[-0.025em] pt-2">
          Create a Contributor account
        </h1>
        <p className="text-[14px] text-muted-stone">
          Verified email required to submit documented records for editorial moderation.
        </p>
      </div>

      <div className="paper-card p-6 sm:p-7 space-y-5">
        {process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true" && (
          <>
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
              <span>Sign up with Google</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-black/[0.08] w-full" />
              <span className="bg-surface px-3 text-[12px] text-muted-stone absolute">
                or register with email
              </span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-[8px] bg-[#fff0ed] border border-[#f64932]/25 text-[13px] text-[#b82510]">
              {error}
            </div>
          )}
          <div>
            <label className="block text-[13px] font-medium text-ink mb-1">
              Full Legal Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Chinedu Okafor"
                className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
              />
            </div>
            <p className="text-[11px] text-muted-stone mt-1">
              Stored confidentially for moderation accountability; never published publicly.
            </p>
          </div>

          <div>
            <label className="block text-[13px] font-medium text-ink mb-1">
              Email Address *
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

          <div>
            <label className="block text-[13px] font-medium text-ink mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted-stone absolute left-3 top-3" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters recommended"
                className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-canvas border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-brand-gold"
              />
            </div>
            {strength && (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 rounded-full bg-surface-tinted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: strength.width,
                      backgroundColor: strength.color,
                    }}
                  />
                </div>
                <p className="text-[11px]" style={{ color: strength.color }}>
                  Password strength: {strength.label}
                </p>
              </div>
            )}
          </div>

          <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 rounded border-black/20 accent-brand-gold"
            />
            <span className="text-[12px] text-muted-stone leading-[1.5]">
              I agree to the{" "}
              <Link href="/terms" className="text-brand-gold-deep underline">
                Terms of Use
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-brand-gold-deep underline">
                NDPA 2023 Privacy Policy
              </Link>
              , and understand that all submissions undergo editorial moderation (max 3 active pending submissions).
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Account…</span>
              </>
            ) : (
              <>
                <span>Continue to Email Verification</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <div className="p-4 rounded-[10px] bg-surface border border-black/[0.08] flex items-start gap-2.5 text-[12px] text-muted-stone">
        <CheckCircle2 className="w-4 h-4 text-brand-gold-deep shrink-0 mt-0.5" />
        <span>
          <strong>Neutral Public Attribution:</strong> Approved dossiers display{" "}
          <em>&ldquo;Community Submission • Verified by Editorial Team&rdquo;</em> — never your personal account details.
        </span>
      </div>

      <p className="text-center text-[13px] text-muted-stone">
        Already have an account?{" "}
        <Link href="/auth/login" className="text-brand-gold-deep font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

