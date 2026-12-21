"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, KeyRound, ArrowRight } from "lucide-react";
import { useRegistry } from "@/context/RegistryContext";
import { UserRole } from "@/types/registry";

function TwoFactorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { switchRole, completeTwoFactor } = useRegistry();

  const targetRole = (searchParams.get("role") || "moderator") as UserRole;
  const [totp, setTotp] = useState("");
  const [useBackup, setUseBackup] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!totp.trim()) return;
    switchRole(targetRole === "super_admin" ? "super_admin" : "moderator");
    completeTwoFactor();
    router.push("/admin");
  };

  return (
    <div className="max-w-[460px] mx-auto px-4 py-14 space-y-6">
      <div className="paper-card p-7 space-y-6">
        <div className="flex items-center justify-between">
          <div className="w-11 h-11 rounded-[10px] bg-[#191918] text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#f4f3f1] text-[#42403d]">
            Mandatory Staff 2FA
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[24px] font-semibold text-[#000000] tracking-[-0.02em]">
            Two-factor verification required
          </h1>
          <p className="text-[14px] text-[#615d59] leading-[1.55]">
            {targetRole === "super_admin"
              ? "Super Admin"
              : "Moderator / Editor"}{" "}
            access requires TOTP authentication. Every action taken in the Admin Console is logged to the immutable audit trail.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-semibold uppercase tracking-[0.05em] text-[#757575] mb-1.5">
              {useBackup ? "8-Character Recovery Backup Code" : "6-Digit Authenticator Code"}
            </label>
            <input
              type="text"
              required
              maxLength={useBackup ? 10 : 6}
              value={totp}
              onChange={(e) => setTotp(e.target.value)}
              placeholder={useBackup ? "CR-98K2-LP" : "294811"}
              className="w-full px-4 py-3 rounded-[8px] bg-[#f6f5f4] border border-black/[0.14] text-center font-mono text-[22px] tracking-[0.25em] text-[#000000] focus:outline-none focus:bg-white focus:border-[#0075de]"
            />
            <div className="mt-2 flex items-center justify-between text-[12px]">
              <button
                type="button"
                onClick={() => setUseBackup(!useBackup)}
                className="text-[#615d59] hover:text-[#000000] inline-flex items-center gap-1 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {useBackup ? "Use authenticator app" : "Use backup code"}
              </button>
              <button
                type="button"
                onClick={() => setTotp(useBackup ? "CR-98K2-LP" : "294811")}
                className="text-[#0075de] font-medium hover:underline cursor-pointer"
              >
                Fill demo code
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#0075de] text-white text-[14px] font-medium hover:bg-[#0063bd] cursor-pointer"
          >
            <span>Verify &amp; Enter Admin Console</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-black/[0.08] text-center">
          <Link href="/auth/login" className="text-[13px] text-[#615d59] hover:text-[#000000]">
            Cancel and return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function TwoFactorPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-[#757575]">Loading...</div>}>
      <TwoFactorContent />
    </Suspense>
  );
}

