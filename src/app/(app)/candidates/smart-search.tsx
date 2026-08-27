"use client";

import { useState, useTransition } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { smartSearchAction } from "@/actions/candidates";
import Link from "next/link";

type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  designation: string | null;
  skills: string;
};

export function SmartSearch({ llmConfigured }: { llmConfigured: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Candidate[] | null>(null);
  const [mocked, setMocked] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSearch() {
    if (!query.trim()) return;
    startTransition(async () => {
      const res = await smartSearchAction(query);
      setResults(res.results as Candidate[]);
      setMocked(res.mocked);
    });
  }

  return (
    <div className="p-8">
      {!results && (
        <div className="mx-auto max-w-xl py-16 text-center">
          <Sparkles className="mx-auto mb-3 text-brand-500" size={30} />
          <h2 className="text-lg font-semibold">AI-Powered Candidate Search</h2>
          <p className="mt-1 text-sm text-muted">Describe the candidate you&apos;re looking for in plain language.</p>
          {!llmConfigured && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              No AI key configured — search will use a simple keyword match instead of Claude.
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="e.g. I need 5 candidates with skill python..."
              className="flex-1 rounded-lg border border-brand-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            <button
              onClick={handleSearch}
              disabled={pending}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {pending ? <Loader2 className="animate-spin" size={16} /> : "Search"}
            </button>
          </div>
        </div>
      )}

      {results && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-muted">
              {results.length} result{results.length === 1 ? "" : "s"} for &quot;{query}&quot;
              {mocked && " (keyword match — connect an AI key for smarter search)"}
            </p>
            <button
              className="text-sm font-medium text-brand-600 hover:underline"
              onClick={() => {
                setResults(null);
                setQuery("");
              }}
            >
              New search
            </button>
          </div>
          <div className="card divide-y divide-border">
            {results.map((c) => (
              <Link
                key={c.id}
                href={`/candidates/${c.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-gray-50"
              >
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted">{c.email}</p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(JSON.parse(c.skills || "[]") as string[]).slice(0, 4).map((s) => (
                    <span key={s} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-600">
                      {s}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
            {results.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-muted">No matches found.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
