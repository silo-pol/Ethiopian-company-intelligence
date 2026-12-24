"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CompanyProfile } from "@/lib/types";
import type { ValidationAudit } from "@/lib/trust";
import type { BuildLogEntry } from "@/lib/db";
import { ProfileView } from "./ProfileView";
import { useLang } from "./LanguageProvider";

interface Step { step: string; detail?: string }

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

export function BuildClient({
  initialName,
  initialLogs = [],
}: {
  initialName: string;
  initialLogs?: BuildLogEntry[];
}) {
  const { tr } = useLang();
  const [name, setName] = useState(initialName);
  const [steps, setSteps] = useState<Step[]>([]);
  const [audit, setAudit] = useState<ValidationAudit | null>(null);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<BuildLogEntry[]>(initialLogs);
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => () => sourceRef.current?.close(), []);

  async function refreshLogs() {
    try {
      const res = await fetch("/api/builds?limit=12", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { builds?: BuildLogEntry[] };
      if (Array.isArray(data.builds)) setLogs(data.builds);
    } catch {
      /* ignore network blip */
    }
  }

  function start(e?: React.FormEvent) {
    e?.preventDefault();
    if (!name.trim() || running) return;
    setSteps([]);
    setAudit(null);
    setProfile(null);
    setError(null);
    setRunning(true);
    const es = new EventSource(`/api/build?name=${encodeURIComponent(name.trim())}`);
    sourceRef.current = es;
    es.onmessage = (ev) => {
      let msg: {
        type?: string;
        step?: string;
        detail?: string;
        audit?: ValidationAudit;
        profile?: CompanyProfile;
        message?: string;
      };
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.type === "step" && msg.step) setSteps((s) => [...s, { step: msg.step!, detail: msg.detail }]);
      if (msg.type === "audit" && msg.audit) setAudit(msg.audit);
      if (msg.type === "done" && msg.profile) {
        setProfile(msg.profile);
        if (msg.audit) setAudit(msg.audit);
        setRunning(false);
        es.close();
        void refreshLogs();
      }
      if (msg.type === "error") {
        setError(msg.message ?? "Build failed.");
        setRunning(false);
        es.close();
        void refreshLogs();
      }
    };
    es.onerror = () => {
      setRunning(false);
      setError((prev) => prev ?? "Connection to the builder was lost. Check the server and try again.");
      es.close();
      void refreshLogs();
    };
  }

  const showProgress = running || steps.length > 0;
  const totalCandidates = audit ? audit.acceptedFacts + audit.rejectedCount : 0;
  const acceptPct = totalCandidates > 0 ? Math.round((audit!.acceptedFacts / totalCandidates) * 100) : 0;

  return (
    <div className="pt-2 sm:pt-3">
      <section className="hero-mesh rise-in rounded-[1.75rem] px-5 py-9 text-white shadow-xl shadow-slate-950/20 sm:px-10 sm:py-12">
        <div className="relative z-10">
          <p className="eyebrow text-teal-300">{tr("buildEyebrow")}</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            {tr("buildTitle1")}{" "}
            <span className="bg-gradient-to-r from-teal-300 to-amber-300 bg-clip-text text-transparent">
              {tr("buildTitle2")}
            </span>
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-slate-200 sm:text-lg">
            {tr("buildDesc")}
          </p>
          <form onSubmit={start} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">{tr("buildPlaceholder")}</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr("buildPlaceholder")}
                className="input !rounded-2xl !py-3.5 !text-base shadow-lg shadow-slate-950/25"
                aria-label={tr("buildPlaceholder")}
              />
            </label>
            <button
              type="submit"
              disabled={running || !name.trim()}
              className="btn btn-gold shrink-0 !rounded-2xl !px-7 !py-3.5 !text-base"
            >
              {running ? (
                <>
                  <span
                    aria-hidden
                    className="h-4 w-4 animate-spin rounded-full border-2 border-[#2a1e04]/30 border-t-[#2a1e04]"
                  />
                  {tr("buildingLabel")}
                </>
              ) : (
                tr("buildCta")
              )}
            </button>
            {running && (
              <button
                type="button"
                onClick={() => {
                  sourceRef.current?.close();
                  setRunning(false);
                  setError("Build cancelled.");
                }}
                className="btn glass shrink-0 !rounded-2xl !px-5 !py-3.5 text-sm text-white hover:bg-white/15"
              >
                Cancel
              </button>
            )}
          </form>
          <ol className="mt-7 flex flex-wrap gap-2 text-xs font-medium text-slate-200" aria-label="How building works">
            {["Search public sources", "Extract with Gemini", "Validate every fact", "Show gaps honestly"].map(
              (s, i) => (
                <li key={s} className="glass flex items-center gap-2 rounded-full px-3.5 py-1.5">
                  <span
                    aria-hidden
                    className="grid h-5 w-5 place-items-center rounded-full bg-teal-400/25 text-[0.68rem] font-extrabold text-teal-100"
                  >
                    {i + 1}
                  </span>
                  {s}
                </li>
              ),
            )}
          </ol>
        </div>
      </section>

      {/* ---------- Live progress ---------- */}
      {showProgress && (
        <section aria-label="Build progress" aria-live="polite" className="card mt-6 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-extrabold tracking-tight text-[var(--ink)]">
              {running ? tr("buildingLabel") : profile ? "Profile built" : "Build progress"}
            </h2>
            <span className="chip chip-neutral">
              {steps.length} step{steps.length === 1 ? "" : "s"}
            </span>
          </div>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-label="Build in progress"
            aria-busy={running}
          >
            <div
              className={
                running
                  ? "progress-bar-animated h-full w-2/3 rounded-full transition-all"
                  : "h-full w-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500"
              }
            />
          </div>

          {steps.length > 0 && (
            <ol className="relative mt-6 space-y-0">
              {steps.map((s, i) => {
                const isCurrent = running && i === steps.length - 1;
                const isLast = i === steps.length - 1;
                return (
                  <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                    {!isLast && (
                      <span
                        aria-hidden
                        className="absolute left-[15px] top-9 h-[calc(100%-2rem)] w-0.5 bg-teal-600/20"
                      />
                    )}
                    <span
                      aria-hidden
                      className={
                        isCurrent
                          ? "step-active z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--pine)] text-sm text-white"
                          : "z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--mint)] text-sm font-bold text-[var(--pine-dark)] ring-1 ring-teal-600/25"
                      }
                    >
                      {isCurrent ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      ) : (
                        "✓"
                      )}
                    </span>
                    <span className="min-w-0 pt-1">
                      <strong className="font-bold text-[var(--ink)]">{s.step}</strong>
                      {s.detail && (
                        <span className="mt-0.5 block text-sm leading-relaxed text-[var(--muted)]">
                          {s.detail}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}

      {/* ---------- Live Validator Transparency Audit ---------- */}
      <section aria-label={tr("auditTitle")} className="card mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-[var(--pine)]">Anti-hallucination guardrails</p>
            <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[var(--ink)]">
              {tr("auditTitle")}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
              {tr("auditDesc")}
            </p>
          </div>
          {audit && (
            <span className="chip chip-sector">
              {totalCandidates > 0 ? `${acceptPct}% pass rate` : "0 candidates"}
            </span>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: tr("auditSources"), value: audit ? String(audit.sourcesCount) : "—", accent: "text-[var(--ink)]" },
            { label: tr("auditAccepted"), value: audit ? String(audit.acceptedFacts) : "—", accent: "text-emerald-700 dark:text-emerald-300" },
            { label: tr("auditRejected"), value: audit ? String(audit.rejectedCount) : "—", accent: "text-amber-700 dark:text-amber-300" },
            { label: tr("auditConflicts"), value: audit ? String(audit.conflictsCount) : "—", accent: "text-sky-700 dark:text-sky-300" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--line)] bg-[#faf8f2] px-4 py-3.5 dark:bg-[#13253b]"
            >
              <dt className="section-label">{stat.label}</dt>
              <dd className={`mt-1 text-2xl font-extrabold tracking-tight ${stat.accent}`}>
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>

        {audit && totalCandidates > 0 && (
          <div className="mt-4">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden>
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${(audit.acceptedFacts / totalCandidates) * 100}%` }}
              />
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${(audit.rejectedCount / totalCandidates) * 100}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-500" />
                {audit.acceptedFacts} {tr("auditAccepted").toLowerCase()}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-amber-500" />
                {audit.rejectedCount} {tr("auditRejected").toLowerCase()}
              </span>
            </div>
          </div>
        )}

        {audit ? (
          audit.rejectedCount === 0 ? (
            <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/45 dark:text-emerald-200">
              ✓ {tr("auditNoRejects")}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {audit.byReason.map((r) => (
                  <span key={r.reason} className="chip chip-gold">
                    {r.reason}: <strong>{r.count}</strong>
                  </span>
                ))}
              </div>
              <details open className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 dark:border-amber-500/30 dark:bg-amber-950/35">
                <summary className="cursor-pointer text-sm font-bold text-amber-950 dark:text-amber-100">
                  {tr("auditRejectedList")} ({audit.rejectedCount})
                </summary>
                <ul className="mt-3 space-y-2 text-xs">
                  {audit.samples.map((s, i) => (
                    <li
                      key={i}
                      className="flex flex-wrap items-baseline gap-2 rounded-xl bg-white/80 px-3 py-2 text-slate-700 ring-1 ring-amber-200/70 dark:bg-[#0e1d30]/90 dark:text-slate-200 dark:ring-amber-500/25"
                    >
                      <span className="rounded-full bg-amber-200/70 px-2 py-0.5 font-bold text-amber-950 dark:bg-amber-500/20 dark:text-amber-200">
                        {s.reason}
                      </span>
                      <span className="min-w-0 break-words">{s.value || "(empty)"}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          )
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-[var(--line)] bg-[#faf8f2] px-4 py-3 text-xs leading-relaxed text-[var(--muted)] dark:bg-[#13253b]">
            Every validation rule runs in code before saving: <strong>(1)</strong> non-empty value,{" "}
            <strong>(2)</strong> verbatim quote ≥ 12 chars, <strong>(3)</strong> source URL must exist in the
            retrieved search set, <strong>(4)</strong> public web only (no Facebook/LinkedIn/Instagram),{" "}
            <strong>(5)</strong> phone numbers &amp; personal emails stripped. Run a build above to inspect live counts.
          </p>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="mt-6 flex gap-3.5 rounded-[1.25rem] border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-5 text-red-950 shadow-[var(--shadow-card)] dark:border-red-500/35 dark:from-red-950/55 dark:to-orange-950/40 dark:text-red-100"
        >
          <span
            aria-hidden
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-500/15 text-base"
          >
            ⚠
          </span>
          <div className="min-w-0">
            <strong className="font-extrabold">Couldn’t build that profile.</strong>
            <p className="mt-1 text-sm leading-relaxed">{error}</p>
            <p className="mt-2 text-sm text-red-900/80 dark:text-red-200/85">
              If this is a setup error, add GEMINI_API_KEY and EXA_API_KEY to{" "}
              <code className="rounded bg-red-100 px-1 py-0.5 font-mono text-xs dark:bg-red-900/60">.env.local</code> and
              try again — the builder never fakes a result.
            </p>
          </div>
        </div>
      )}

      {profile && (
        <div className="mt-8">
          <p className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm leading-relaxed text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-950/50 dark:text-emerald-100">
            <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white">
              ✓
            </span>
            <span>
              Profile built and saved. It now appears in{" "}
              <Link className="font-bold underline underline-offset-3" href="/discover">company search</Link>,{" "}
              <Link className="font-bold underline underline-offset-3" href={`/companies/${profile.slug}`}>
                its own page
              </Link>{" "}
              and the{" "}
              <Link className="font-bold underline underline-offset-3" href={`/report/${profile.slug}`}>
                supplier check
              </Link>
              .
            </span>
          </p>
          <ProfileView profile={profile} />
        </div>
      )}

      {/* ---------- PostgreSQL Build History ---------- */}
      <section aria-label={tr("historyTitle")} className="card mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <div>
            <p className="eyebrow text-[var(--pine)]">PostgreSQL · build_logs</p>
            <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-[var(--ink)]">
              {tr("historyTitle")}
            </h2>
          </div>
          <span className="chip chip-neutral">{logs.length} runs</span>
        </div>

        {logs.length === 0 ? (
          <p className="px-5 py-6 text-sm leading-relaxed text-[var(--muted)] sm:px-6">
            {tr("historyEmpty")}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-[#faf8f2] dark:bg-[#112438]">
                <tr className="border-b border-[var(--line)] text-xs uppercase tracking-wider text-[var(--muted)]">
                  <th scope="col" className="px-5 py-3 font-bold">{tr("historyCompany")}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{tr("historyStatus")}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{tr("historyAccepted")}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{tr("historyRejected")}</th>
                  <th scope="col" className="px-4 py-3 font-bold">{tr("historySources")}</th>
                  <th scope="col" className="px-5 py-3 font-bold">{tr("historyWhen")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {logs.map((row) => (
                  <tr key={row.id} className="transition hover:bg-[#f7faf8] dark:hover:bg-[#13253b]">
                    <td className="px-5 py-3 font-semibold text-[var(--ink)]">
                      {row.companySlug && row.status === "completed" ? (
                        <Link className="link-source" href={`/companies/${row.companySlug}`}>
                          {row.companyName}
                        </Link>
                      ) : (
                        row.companyName
                      )}
                      {row.errorMessage && (
                        <span className="mt-0.5 block max-w-xs truncate text-xs font-normal text-red-600 dark:text-red-300" title={row.errorMessage}>
                          {row.errorMessage}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          row.status === "completed"
                            ? "chip bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-400/25"
                            : row.status === "failed"
                              ? "chip bg-red-50 text-red-800 ring-1 ring-red-600/20 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-400/25"
                              : "chip chip-gold"
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-300">{row.factsAdded}</td>
                    <td className="px-4 py-3 font-bold text-amber-700 dark:text-amber-300">{row.rejectedCount}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{row.sourcesCount}</td>
                    <td className="px-5 py-3 whitespace-nowrap text-xs text-[var(--muted)]">
                      {formatTime(row.startedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
