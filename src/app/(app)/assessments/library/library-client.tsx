"use client";

import { useState, useTransition } from "react";
import { X, Loader2 } from "lucide-react";
import { createAssessmentAction } from "@/actions/assessments";

type Test = {
  id: string;
  name: string;
  category: string;
  level: string;
  language: string | null;
  durationMins: number;
  questionCount: number;
};

export function TestLibraryClient({
  tests,
  jobs,
}: {
  tests: Test[];
  jobs: { id: string; title: string }[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [jobId, setJobId] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleCreate() {
    if (!name || selected.size === 0) return;
    startTransition(async () => {
      await createAssessmentAction({ name, testIds: [...selected], jobId: jobId || undefined });
    });
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-border bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase text-muted">
              <th className="w-10 px-4 py-3"></th>
              <th className="px-3 py-3">Test Name</th>
              <th className="px-3 py-3">Category</th>
              <th className="px-3 py-3">Level</th>
              <th className="px-3 py-3">Question | Time</th>
              <th className="px-3 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {tests.map((t) => (
              <tr key={t.id} className="border-b border-border last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(t.id)}
                    onChange={() => toggle(t.id)}
                    className="h-4 w-4 accent-[var(--brand-500)]"
                  />
                </td>
                <td className="px-3 py-3 font-medium">
                  {t.name}
                  {t.language && <span className="ml-1 text-xs text-muted">({t.language})</span>}
                </td>
                <td className="px-3 py-3 text-muted">{t.category}</td>
                <td className="px-3 py-3 text-muted">{t.level}</td>
                <td className="px-3 py-3 text-muted">
                  {t.questionCount} Qs | {t.durationMins} Mins
                </td>
                <td className="px-3 py-3 text-right">
                  <button
                    onClick={() => toggle(t.id)}
                    className={
                      "rounded-md border px-3 py-1 text-xs font-semibold " +
                      (selected.has(t.id)
                        ? "border-brand-500 bg-brand-50 text-brand-600"
                        : "border-border text-foreground hover:bg-gray-50")
                    }
                  >
                    {selected.has(t.id) ? "Added" : "Add"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {tests.length === 0 && (
          <p className="py-16 text-center text-sm text-muted">No tests in this category yet.</p>
        )}
      </div>

      {selected.size > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-full bg-[var(--sidebar-bg)] px-5 py-3 text-white shadow-xl">
          <span className="text-sm">{selected.size} test{selected.size === 1 ? "" : "s"} selected</span>
          <button
            onClick={() => setOpen(true)}
            className="rounded-full bg-brand-500 px-4 py-1.5 text-sm font-semibold hover:bg-brand-600"
          >
            Create Assessment
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">Name your assessment</h3>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-foreground">
                <X size={18} />
              </button>
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Frontend Engineer Assessment"
              className="mb-3 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <select
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              className="mb-4 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="">Not linked to a job</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
            <button
              onClick={handleCreate}
              disabled={pending || !name}
              className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {pending ? <Loader2 className="mx-auto animate-spin" size={15} /> : "Create Assessment"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
