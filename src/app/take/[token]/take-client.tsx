"use client";

import { useEffect, useState, useTransition } from "react";
import { startAssessmentAction, submitAssessmentAction, runCodeAction } from "@/actions/assessments";

type Question = {
  id: string;
  testId: string;
  prompt: string;
  type: string;
  options: string;
  points: number;
};

export function TakeClient({
  token,
  candidateName,
  assessmentName,
  durationMins,
  questions,
  alreadyDone,
}: {
  token: string;
  candidateName: string;
  assessmentName: string;
  durationMins: number;
  questions: Question[];
  alreadyDone: boolean;
}) {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [codeOutputs, setCodeOutputs] = useState<Record<string, string>>({});
  const [submitting, startSubmitting] = useTransition();
  const [running, startRunning] = useTransition();
  const [result, setResult] = useState<{ totalScore: number; maxScore: number; percentage: number } | null>(null);

  useEffect(() => {
    if (started) startAssessmentAction(token);
  }, [started, token]);

  if (alreadyDone) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold">You&apos;ve already completed this assessment</h1>
        <p className="mt-2 text-sm text-muted">Thanks, {candidateName} — we&apos;ll be in touch with next steps.</p>
      </Centered>
    );
  }

  if (result) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold">Thanks for completing {assessmentName}!</h1>
        <p className="mt-2 text-sm text-muted">Your responses have been submitted for review.</p>
        <div className="mt-6 rounded-xl border border-border bg-white px-6 py-4">
          <p className="text-3xl font-bold text-brand-600">{Math.round(result.percentage)}%</p>
          <p className="text-xs text-muted">
            {result.totalScore} / {result.maxScore} points
          </p>
        </div>
      </Centered>
    );
  }

  if (!started) {
    return (
      <Centered>
        <h1 className="text-xl font-semibold">{assessmentName}</h1>
        <p className="mt-2 text-sm text-muted">
          Hi {candidateName}, this assessment has {questions.length} questions and should take about{" "}
          {durationMins} minutes.
        </p>
        <button
          onClick={() => setStarted(true)}
          className="mt-6 rounded-lg bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Start Assessment
        </button>
      </Centered>
    );
  }

  function setAnswer(qId: string, value: unknown) {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  }

  function handleRun(q: Question) {
    startRunning(async () => {
      const source = String(answers[q.id] ?? "");
      const res = await runCodeAction("javascript", source);
      setCodeOutputs((prev) => ({ ...prev, [q.id]: res.stdout || res.stderr }));
    });
  }

  function handleSubmit() {
    startSubmitting(async () => {
      const res = await submitAssessmentAction(token, answers);
      setResult(res);
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-lg font-semibold">{assessmentName}</h1>
      <p className="mb-6 text-sm text-muted">Answer every question, then submit at the end.</p>
      <div className="space-y-6">
        {questions.map((q, i) => {
          const opts: string[] = JSON.parse(q.options || "[]");
          return (
            <div key={q.id} className="card p-5">
              <p className="mb-3 text-sm font-medium">
                {i + 1}. {q.prompt}
              </p>
              {q.type === "single" && (
                <div className="space-y-2">
                  {opts.map((o) => (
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
              {q.type === "likert" && (
                <div className="flex justify-between gap-2">
                  {opts.map((o, idx) => (
                    <label key={o} className="flex flex-1 flex-col items-center gap-1 text-center text-xs">
                      <input
                        type="radio"
                        name={q.id}
                        checked={answers[q.id] === idx}
                        onChange={() => setAnswer(q.id, idx)}
                        className="accent-[var(--brand-500)]"
                      />
                      {o}
                    </label>
                  ))}
                </div>
              )}
              {q.type === "code" && (
                <div>
                  <textarea
                    rows={6}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="// Write JavaScript here"
                    className="w-full rounded-lg border border-border bg-gray-950 px-3 py-2 font-mono text-xs text-emerald-300 outline-none"
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => handleRun(q)}
                      disabled={running}
                      className="rounded-md border border-border px-3 py-1 text-xs font-semibold hover:bg-gray-50"
                    >
                      {running ? "Running..." : "Run"}
                    </button>
                  </div>
                  {codeOutputs[q.id] && (
                    <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-gray-100 px-3 py-2 text-xs">
                      {codeOutputs[q.id]}
                    </pre>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="mt-6 w-full rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit Assessment"}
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
