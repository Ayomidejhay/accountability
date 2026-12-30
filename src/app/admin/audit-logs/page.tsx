"use client";

import React, { useMemo, useState } from "react";
import { ScrollText, Search, Lock, Database } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CalmSelect } from "@/components/CalmSelect";
import { useRegistry } from "@/context/RegistryContext";
import { formatDateNG } from "@/components/Badges";

export default function AdminAuditLogsPage() {
  const { auditLogs } = useRegistry();
  const [query, setQuery] = useState("");
  const [tableFilter, setTableFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (tableFilter !== "all" && log.targetTable !== tableFilter) return false;
      if (q) {
        return (
          log.action.toLowerCase().includes(q) ||
          log.actorName.toLowerCase().includes(q) ||
          log.targetLabel.toLowerCase().includes(q) ||
          log.metadata.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, query, tableFilter]);

  return (
    <AdminShell superAdminOnly pageTitle="Immutable Audit Logs">
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle-stone">
              Append-Only Governance Ledger
            </p>
            <h1 className="text-[26px] sm:text-[32px] font-semibold text-ink tracking-[-0.025em]">
              Immutable Audit Logs ({auditLogs.length})
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface border border-black/[0.1] text-ink-soft text-[12px] font-medium">
            <Lock className="w-3.5 h-3.5 text-subtle-stone" />
            Append-Only · Read-Only Table
          </span>
        </header>

        <div className="paper-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-[10px] bg-surface-tinted border border-black/[0.11] focus-within:bg-surface focus-within:border-brand-gold">
            <Search className="w-4 h-4 text-subtle-stone" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by action, actor, dossier code, or metadata..."
              className="w-full bg-transparent text-[14px] text-ink placeholder:text-subtle-stone focus:outline-none"
            />
          </div>
          <CalmSelect
            surface="tinted"
            value={tableFilter}
            onChange={setTableFilter}
            icon={<Database className="w-3.5 h-3.5" />}
            options={[
              { value: "all", label: "All Target Tables" },
              { value: "incidents", label: "incidents" },
              { value: "entities", label: "entities" },
              { value: "disputes_corrections", label: "disputes_corrections" },
              { value: "import_batches", label: "import_batches" },
              { value: "users", label: "users" },
              { value: "categories", label: "categories" },
              { value: "settings", label: "settings" },
            ]}
          />
        </div>

        <div className="paper-card divide-y divide-black/[0.06]">
          {filtered.map((log) => (
            <div key={log.id} className="p-4 sm:p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <ScrollText className="w-3.5 h-3.5 text-subtle-stone shrink-0" />
                  <span className="font-mono text-[11.5px] sm:text-[12px] font-medium px-2 py-0.5 rounded-[5px] bg-surface-tinted text-ink break-all">
                    {log.action}
                  </span>
                  <span className="font-mono text-[11.5px] text-subtle-stone">
                    {log.targetTable}
                  </span>
                  <span className="text-[13px] sm:text-[13.5px] font-semibold text-ink break-words">
                    {log.targetLabel}
                  </span>
                </div>
                <span className="font-mono text-[11.5px] text-subtle-stone shrink-0">
                  {formatDateNG(log.createdAt)}
                </span>
              </div>
              <p className="text-[13.5px] text-muted-stone leading-relaxed break-words">
                {log.metadata}
              </p>
              <p className="text-[12px] text-subtle-stone break-all">
                Actor: <strong className="text-ink-soft font-medium">{log.actorName}</strong> (
                {log.actorRole}) · <span className="font-mono">{log.id}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
