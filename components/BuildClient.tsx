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

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Build a new profile live</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        Name any Ethiopian company. We search public sources in English and Amharic, extract facts
        with Gemini, then validate every fact against its source before showing it. About a minute.
        If something can’t be found, it says so.
      </p>
      <form onSubmit={start} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Company name — English or Amharic"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none ring-emerald-600 focus:ring-2"
          aria-label="Company name"
        />
        <button
          type="submit"
          disabled={running || !name.trim()}
          className="shrink-0 rounded-xl bg-[#0b5d43] px-6 py-3 font-bold text-white disabled:opacity-50"
        >
          {running ? "Building…" : "Build profile →"}
        </button>
      </form>

      {steps.length > 0 && (
        <ol className="mt-6 space-y-2">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
              <span>{running && i === steps.length - 1 ? "⏳" : "✅"}</span>
              <span>
                <strong>{s.step}</strong>
                {s.detail && <span className="block text-slate-500">{s.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <strong>Couldn’t build that profile.</strong>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {profile && (
        <div className="mt-8">
          <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            Profile built and saved. It now appears in{" "}
            <Link className="font-semibold underline" href="/">search</Link>,{" "}
            <Link className="font-semibold underline" href={`/companies/${profile.slug}`}>its own page</Link> and the{" "}
            <Link className="font-semibold underline" href={`/report/${profile.slug}`}>supplier check</Link>.
          </p>
          <ProfileView profile={profile} />
        </div>
      )}
    </div>
  );
}
