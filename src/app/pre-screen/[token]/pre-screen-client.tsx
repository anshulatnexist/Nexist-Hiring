"use client";

import { useState, useTransition } from "react";
import { submitPreScreeningAction } from "@/actions/prescreening";

type Question = {
  id: string;
  prompt: string;
  type: string;
  options: string[];
};

export function PreScreenClient({
  token,
  candidateName,
  jobTitle,
  questions,
  alreadyDone,
}: {
  token: string;
  candidateName: string;
  jobTitle: string;
  questions: Question[];
  alreadyDone: boolean;
}) {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitting, startSubmitting] = useTransition();
  const [done, setDone] = useState(false);

  if (alreadyDone || done) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold">Thanks, {candidateName}!</h1>
        <p className="mt-2 text-sm text-muted">
          Your pre-screening for {jobTitle} has been submitted — we&apos;ll be in touch with next steps.
        </p>
      </Centered>
    );
  }

  if (questions.length === 0) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold">Nothing to complete here yet</h1>
        <p className="mt-2 text-sm text-muted">This pre-screening doesn&apos;t have any questions set up.</p>
      </Centered>
    );
  }

  if (!started) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold">Pre-Screening: {jobTitle}</h1>
        <p className="mt-2 text-sm text-muted">
          Hi {candidateName}, before we move forward with your application, please answer these{" "}
          {questions.length} quick questions.
        </p>
        <button
          onClick={() => setStarted(true)}
          className="mt-6 rounded-lg bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Start
        </button>
      </Centered>
    );
  }

  function setAnswer(qId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  }

  function handleSubmit() {
    startSubmitting(async () => {
      await submitPreScreeningAction(token, answers);
      setDone(true);
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-lg font-semibold">Pre-Screening: {jobTitle}</h1>
      <p className="mb-6 text-sm text-muted">Answer every question, then submit at the end.</p>
      <div className="space-y-6">
        {questions.map((q, i) => (
          <div key={q.id} className="card p-5">
            <p className="mb-3 text-sm font-medium">
              {i + 1}. {q.prompt}
            </p>
            {q.type === "yes_no" && (
              <div className="flex gap-4">
                {["yes", "no"].map((o) => (
                  <label key={o} className="flex items-center gap-2 text-sm capitalize">
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === o}
                      onChange={() => setAnswer(q.id, o)}
                      className="accent-[var(--brand-500)]"
                    />
                    {o}
                  </label>
                ))}
              </div>
            )}
            {q.type === "mcq" && (
              <div className="space-y-2">
                {q.options.map((o) => (
                  <label key={o} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === o}
                      onChange={() => setAnswer(q.id, o)}
                      className="accent-[var(--brand-500)]"
                    />
                    {o}
                  </label>
                ))}
              </div>
            )}
            {q.type === "numeric" && (
              <input
                type="number"
                onChange={(e) => setAnswer(q.id, e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            )}
            {q.type === "short_answer" && (
              <textarea
                rows={2}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            )}
          </div>
        ))}
      </div>
      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="mt-6 w-full rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit"}
      </button>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      {children}
    </div>
  );
}
