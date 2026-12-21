"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2, Lock } from "lucide-react";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [newPass, setNewPass] = useState("");

  return (
    <div className="max-w-[460px] mx-auto px-4 py-14">
      <div className="paper-card p-7 space-y-6">
        {step === "request" && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-[24px] font-semibold text-[#000000] tracking-[-0.02em]">
                Reset your password
              </h1>
              <p className="text-[14px] text-[#615d59]">
                Enter the email associated with your ClearRecord account and we&apos;ll send a secure one-time recovery link.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) setStep("reset");
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-[13px] font-medium text-[#111111] mb-1">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#757575] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.ng"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-[#f6f5f4] border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-[#0075de]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
              >
                Send Recovery Link
              </button>
            </form>
          </>
        )}

        {step === "reset" && (
          <>
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#e6f3fe] text-[#0075de] text-[12px] font-medium">
                Recovery Link Verified (Demo)
              </span>
              <h1 className="text-[24px] font-semibold text-[#000000] tracking-[-0.02em]">
                Choose a new password
              </h1>
              <p className="text-[14px] text-[#615d59]">
                Updating credentials for <strong className="text-[#111111]">{email}</strong>.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newPass.length >= 6) setStep("done");
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-[13px] font-medium text-[#111111] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#757575] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 rounded-[8px] bg-[#f6f5f4] border border-black/[0.12] text-[14px] focus:outline-none focus:bg-white focus:border-[#0075de]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </>
        )}

        {step === "done" && (
          <div className="text-center space-y-4 py-2">
            <CheckCircle2 className="w-9 h-9 text-[#0075de] mx-auto" />
            <h1 className="text-[22px] font-semibold text-[#000000]">
              Password updated
            </h1>
            <p className="text-[14px] text-[#615d59]">
              Your credentials have been reset. You may now sign in with your new password.
            </p>
            <Link
              href="/auth/login"
              className="inline-block px-5 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium"
            >
              Proceed to Sign In
            </Link>
          </div>
        )}

        <div className="pt-3 border-t border-black/[0.08]">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-[13px] text-[#615d59] hover:text-[#000000]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

