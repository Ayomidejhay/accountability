"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Scale, Newspaper, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { CalmSelect } from "@/components/CalmSelect";
import { ScrollReveal } from "@/components/ScrollReveal";
import { createClient } from "@/lib/supabase/client";
import { useRegistry } from "@/context/RegistryContext";

export default function ContactPage() {
  const { notify } = useRegistry();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState("General & Public Archive");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError(null);
    setSubmitting(true);

    const supabase = createClient();
    if (supabase) {
      const { error: dbErr } = await supabase.from("contact_messages").insert({
        id: `msg-${Date.now()}`,
        channel,
        sender_name: name.trim(),
        sender_email: email.trim(),
        message: message.trim(),
        status: "open",
      });
      setSubmitting(false);
      if (dbErr) {
        setError(`Could not deliver correspondence: ${dbErr.message}`);
        notify("error", `Could not send message: ${dbErr.message}`);
        return;
      }
    } else {
      setSubmitting(false);
    }
    notify("success", `Correspondence delivered to the ${channel} desk.`);
    setSent(true);
  };

  return (
    <div className="max-w-[960px] mx-auto px-5 sm:px-6 py-12 space-y-9">
      <header className="space-y-2.5">
        <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
          Correspondence &amp; Legal Channels
        </p>
        <h1 className="text-[32px] sm:text-[42px] font-semibold text-ink tracking-[-0.028em]">
          Contact ClearRecord Desk
        </h1>
        <p className="editorial-prose">
          Reach our editorial researchers, media desk, or NDPA 2023 legal &amp; takedown compliance office.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            Icon: Mail,
            title: "General & Archive Desk",
            email: "desk@clearrecord.ng",
            desc: "General due-diligence inquiries, institutional partnerships, and archive research.",
          },
          {
            Icon: Newspaper,
            title: "Media & Newsroom",
            email: "press@clearrecord.ng",
            desc: "Journalistic verification, investigative collaborations, and statistical requests.",
          },
          {
            Icon: Scale,
            title: "Legal, Takedown & DPO",
            email: "legal@clearrecord.ng",
            desc: "Court orders, urgent NDPA 2023 PII redaction notices, and formal legal correspondence.",
          },
        ].map(({ Icon, title, email: addr, desc }) => (
          <div key={title} className="paper-card p-7 space-y-2.5">
            <Icon className="w-4 h-4 text-subtle-stone" />
            <h2 className="text-[15.5px] font-semibold text-ink pt-1">
              {title}
            </h2>
            <p className="font-mono text-[12.5px] text-brand-gold-deep">{addr}</p>
            <p className="text-[13.5px] text-muted-stone leading-[1.6]">{desc}</p>
          </div>
        ))}
      </div>

      <ScrollReveal distance="sm">
        <div className="paper-card p-8 sm:p-10">
        {sent ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-8 h-8 text-brand-gold-deep mx-auto" />
            <h2 className="text-[20px] font-semibold text-ink">
              Correspondence logged
            </h2>
            <p className="text-[14.5px] text-muted-stone max-w-md mx-auto leading-relaxed">
              Thank you, {name}. Your message to the <strong>{channel}</strong> desk has been recorded. For formal dossier disputes, please also use our{" "}
              <Link href="/dispute" className="text-brand-gold-deep underline">
                Dispute Portal
              </Link>
              .
            </p>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setMessage("");
              }}
              className="px-4 py-2 rounded-[8px] text-[13.5px] font-medium border border-black/[0.14] text-ink cursor-pointer"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2 className="text-[18px] font-semibold text-ink">
              Direct Correspondence Form
            </h2>
            {error && (
              <div className="p-3.5 rounded-[9px] bg-surface-tinted border border-black/[0.09] border-l-2 border-l-status-danger text-[13px] text-ink-soft flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-status-danger shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CalmSelect
                label="Desk Channel"
                value={channel}
                onChange={setChannel}
                surface="tinted"
                options={[
                  { value: "General & Public Archive", label: "General & Public Archive" },
                  { value: "Media & Newsroom", label: "Media & Newsroom" },
                  { value: "Legal / NDPA Takedown", label: "Legal / NDPA Takedown" },
                ]}
              />
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="calm-input"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.ng"
                  className="calm-input"
                />
              </div>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-muted-stone mb-1.5">
                Message *
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can our editorial or legal team assist?"
                className="calm-input"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-[8px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover disabled:opacity-50 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? "Sending…" : "Send Correspondence"}</span>
              </button>
            </div>
          </form>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
}
