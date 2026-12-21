"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck, CheckCircle2, ArrowRight, RefreshCw } from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginAsUser } = useRegistry();

  const email = searchParams.get("email") || "chinedu.okafor@civicwatch.ng";
  const [code, setCode] = useState("");
  const [resent, setResent] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsUser(email, "contributor", true);
    router.push("/dashboard");
  };

  return (
    <div className="max-w-[460px] mx-auto px-4 py-14 space-y-6">
      <div className="paper-card p-7 space-y-6">
        <div className="w-11 h-11 rounded-[10px] bg-[#e6f3fe] text-[#0075de] flex items-center justify-center">
          <MailCheck className="w-5 h-5" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[24px] font-semibold text-[#000000] tracking-[-0.02em]">
            Verify your email address
          </h1>
          <p className="text-[14px] text-[#615d59] leading-[1.55]">
            We sent a 6-digit verification code to{" "}
            <strong className="text-[#111111]">{email}</strong>. Email verification is required before accessing the 4-step submission wizard.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold uppercase tracking-[0.05em] text-[#757575] mb-1.5">
              6-Digit Verification Code
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="482910"
              className="w-full px-4 py-3 rounded-[8px] bg-[#f6f5f4] border border-black/[0.14] text-center font-mono text-[22px] tracking-[0.3em] text-[#000000] focus:outline-none focus:bg-white focus:border-[#0075de]"
            />
            <div className="mt-1.5 flex items-center justify-between text-[12px]">
              <span className="text-[#757575]">Demo code: 482910</span>
              <button
                type="button"
                onClick={() => setCode("482910")}
                className="text-[#0075de] font-medium hover:underline cursor-pointer"
              >
                Auto-fill demo code
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Verify Email &amp; Open Contributor Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-black/[0.08] flex items-center justify-between text-[13px]">
          <button
            type="button"
            onClick={() => setResent(true)}
            className="inline-flex items-center gap-1.5 text-[#615d59] hover:text-[#000000] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {resent ? "New code sent!" : "Resend verification email"}
          </button>
          <Link href="/auth/login" className="text-[#0075de] font-medium">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-[#757575]">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}

