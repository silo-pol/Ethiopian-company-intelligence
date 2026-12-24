"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { CompanyProfile } from "@/lib/types";
import { ProfileView } from "./ProfileView";

interface Step { step: string; detail?: string }

export function BuildClient({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [steps, setSteps] = useState<Step[]>([]);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => () => sourceRef.current?.close(), []);

  function start(e?: React.FormEvent) {
    e?.preventDefault();
    if (!name.trim() || running) return;
    setSteps([]); setProfile(null); setError(null); setRunning(true);
    const es = new EventSource(`/api/build?name=${encodeURIComponent(name.trim())}`);
    sourceRef.current = es;
    es.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === "step") setSteps((s) => [...s, { step: msg.step, detail: msg.detail }]);
      if (msg.type === "done") { setProfile(msg.profile); setRunning(false); es.close(); }
      if (msg.type === "error") { setError(msg.message); setRunning(false); es.close(); }
    };
    es.onerror = () => {
      setRunning(false);
      setError((prev) => prev ?? "Connection to the builder was lost. Check the server and try again.");
      es.close();
    };
  }

  const showProgress = running || steps.length > 0;

  return (
    <div>
      <section className="hero-mesh rise-in rounded-[1.75rem] px-5 py-9 text-white shadow-xl shadow-slate-950/20 sm:px-10 sm:py-12">
        <div className="relative z-10">
          <p className="eyebrow text-teal-300">Live builder</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Build a new profile{" "}
            <span className="bg-gradient-to-r from-teal-300 to-amber-300 bg-clip-text text-transparent">
              live
            </span>
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-slate-200 sm:text-lg">
            Name any Ethiopian company. We search public sources in English and Amharic, extract
            facts with Gemini, then validate every fact against its source before showing it.
            About a minute. If something can’t be found, it says so.
          </p>
          <form onSubmit={start} className="mt-7 flex flex-col gap-3 sm:flex-row">
            <label className="flex-1">
              <span className="sr-only">Company name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Company name — English or Amharic"
                className="input !rounded-2xl !py-3.5 !text-base shadow-lg shadow-slate-950/25"
                aria-label="Company name"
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
                  Building…
                </>
              ) : (
                "Build profile →"
              )}
            </button>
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

      {showProgress && (
        <section aria-label="Build progress" aria-live="polite" className="card mt-6 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-extrabold tracking-tight text-[var(--ink)]">
              {running ? "Building profile…" : profile ? "Profile built" : "Build progress"}
            </h2>
            <span className="chip chip-neutral">
              {steps.length} step{steps.length === 1 ? "" : "s"}
            </span>
          </div>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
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

      {error && (
        <div
          role="alert"
          className="mt-6 flex gap-3.5 rounded-[1.25rem] border border-red-200 bg-gradient-to-br from-red-50 to-orange-50 p-5 text-red-950 shadow-[var(--shadow-card)]"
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
            <p className="mt-2 text-sm text-red-900/80">
              If this is a setup error, add GEMINI_API_KEY and EXA_API_KEY to <code className="rounded bg-red-100 px-1 py-0.5 font-mono text-xs">.env.local</code> and
              try again — the builder never fakes a result.
            </p>
          </div>
        </div>
      )}

      {profile && (
        <div className="mt-8">
          <p className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm leading-relaxed text-emerald-950">
            <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white">
              ✓
            </span>
            <span>
              Profile built and saved. It now appears in{" "}
              <Link className="font-bold underline underline-offset-3" href="/">search</Link>,{" "}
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
    </div>
  );
}
