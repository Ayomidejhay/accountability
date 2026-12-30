import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  FileSearch,
  Building2,
  MessageSquareWarning,
  Search,
} from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-[780px] mx-auto px-5 sm:px-8 py-16 sm:py-24 animate-page-enter">
      <div className="paper-card p-8 sm:p-12 space-y-8">
        {/* Archival 404 Header */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-tinted border border-black/[0.09] font-mono text-[11.5px] text-muted-stone">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8a857f]" />
            HTTP 404 · ARCHIVE ENTRY NOT FOUND
          </div>

          <h1 className="text-[30px] sm:text-[40px] font-semibold text-ink tracking-[-0.028em] leading-[1.12]">
            This page or dossier isn&apos;t in the public archive.
          </h1>

          <p className="editorial-prose max-w-[600px]">
            The address may be outdated or misspelled. Under ClearRecord&apos;s
            Publication Visibility Rule, unverified drafts, pending submissions,
            and entity profiles with no published records also remain privately
            sealed and return 404.
          </p>
        </div>

        {/* Zero-JS Archive Quick Search */}
        <form
          action="/incidents"
          method="GET"
          className="flex flex-col sm:flex-row gap-2.5 pt-1"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-subtle-stone absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              name="name"
              placeholder="Search verified records by name, CAC RC/BN, or state..."
              className="calm-input pl-10 bg-surface-tinted"
              aria-label="Search ClearRecord public archive"
            />
          </div>
          <button
            type="submit"
            className="calm-press px-5 py-2.5 rounded-[9px] bg-brand-gold-deep text-white text-[14px] font-medium hover:bg-brand-gold-hover transition-colors cursor-pointer shrink-0"
          >
            Search Archive
          </button>
        </form>

        {/* Calm Recovery Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <Link
            href="/incidents"
            className="group p-4 rounded-[10px] bg-surface-tinted border border-black/[0.07] hover:border-black/[0.2] hover:bg-surface transition-all space-y-1.5"
          >
            <div className="flex items-center justify-between text-muted-stone">
              <FileSearch className="w-4 h-4" />
              <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <p className="text-[14px] font-semibold text-ink">
              Public Dossiers
            </p>
            <p className="text-[12.5px] text-muted-stone leading-snug">
              Browse all verified and sourced misconduct records.
            </p>
          </Link>

          <Link
            href="/entities"
            className="group p-4 rounded-[10px] bg-surface-tinted border border-black/[0.07] hover:border-black/[0.2] hover:bg-surface transition-all space-y-1.5"
          >
            <div className="flex items-center justify-between text-muted-stone">
              <Building2 className="w-4 h-4" />
              <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <p className="text-[14px] font-semibold text-ink">
              Entity Directory
            </p>
            <p className="text-[12.5px] text-muted-stone leading-snug">
              Look up canonical individuals, companies &amp; agencies.
            </p>
          </Link>

          <Link
            href="/dispute"
            className="group p-4 rounded-[10px] bg-surface-tinted border border-black/[0.07] hover:border-black/[0.2] hover:bg-surface transition-all space-y-1.5"
          >
            <div className="flex items-center justify-between text-muted-stone">
              <MessageSquareWarning className="w-4 h-4" />
              <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <p className="text-[14px] font-semibold text-ink">
              Right of Reply
            </p>
            <p className="text-[12.5px] text-muted-stone leading-snug">
              Submit an official statement or correction claim.
            </p>
          </Link>
        </div>

        {/* Footer Return Link */}
        <div className="pt-5 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink hover:text-brand-gold-deep transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Home Page
          </Link>
          <Link
            href="/contact"
            className="text-[13px] text-muted-stone hover:text-ink underline underline-offset-4"
          >
            Report a broken archive link
          </Link>
        </div>
      </div>
    </div>
  );
}
