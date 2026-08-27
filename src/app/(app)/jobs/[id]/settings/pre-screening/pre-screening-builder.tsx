"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import {
  addPreScreeningQuestionAction,
  updatePreScreeningQuestionAction,
  deletePreScreeningQuestionAction,
  setPreScreeningPassScoreAction,
  togglePreScreeningEvaluationAction,
  type PreScreeningQuestionType,
} from "@/actions/prescreening";

const TYPE_LABELS: Record<PreScreeningQuestionType, string> = {
  yes_no: "Yes/No",
  mcq: "MCQ",
  numeric: "Numeric",
  short_answer: "Short answer",
};

type Question = {
  id: string;
  prompt: string;
  type: string;
  options: string[];
  correctAnswer: string | null;
  points: number;
};

export function PreScreeningBuilder({
  jobId,
  questions,
  passScore,
  evaluationEnabled,
}: {
  jobId: string;
  questions: Question[];
  passScore: number;
  evaluationEnabled: boolean;
}) {
  const [editing, setEditing] = useState<Question | "new" | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const maxAllowed = questions.reduce((sum, q) => sum + q.points, 0);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Pre-Screening</h2>
          <p className="text-sm text-muted">
            {questions.length} question{questions.length === 1 ? "" : "s"}, Passing score:{" "}
            {evaluationEnabled ? passScore : "N/A"}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          evaluation
          <button
            type="button"
            role="switch"
            aria-checked={evaluationEnabled}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await togglePreScreeningEvaluationAction(jobId, !evaluationEnabled);
                router.refresh();
              })
            }
            className={`relative h-5 w-9 rounded-full transition ${
              evaluationEnabled ? "bg-brand-500" : "bg-gray-200"
            }`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                evaluationEnabled ? "translate-x-[18px]" : "translate-x-0.5"
              }`}
            />
          </button>
        </label>
      </div>

      <div className="space-y-2">
        {questions.map((q) => (
          <div
            key={q.id}
            className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
          >
            <p className="text-sm font-medium text-foreground">{q.prompt}</p>
            <div className="flex shrink-0 items-center gap-6 pl-4">
              <span className="text-xs font-medium text-muted">
                {TYPE_LABELS[q.type as PreScreeningQuestionType]}
              </span>
              <span className="text-xs font-medium text-muted">Score: {q.points}</span>
              <button onClick={() => setEditing(q)} className="text-muted hover:text-foreground">
                <Pencil size={15} />
              </button>
              <button
                onClick={() =>
                  startTransition(async () => {
                    await deletePreScreeningQuestionAction(q.id, jobId);
                    router.refresh();
                  })
                }
                className="text-muted hover:text-accent-rose"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => setEditing("new")}
        className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
      >
        <Plus size={15} /> Add question
      </button>

      <div className="mt-6 flex items-center gap-3">
        <label className="text-sm font-medium text-foreground">Set Pre-Screening Pass Score</label>
        <input
          type="number"
          min={0}
          max={maxAllowed}
          defaultValue={passScore}
          onBlur={(e) => {
            const value = Number(e.target.value);
            startTransition(async () => {
              await setPreScreeningPassScoreAction(jobId, Number.isFinite(value) ? value : 0);
              router.refresh();
            });
          }}
          className="w-24 rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-brand-500"
        />
        <span className="text-xs text-muted">Max allowed: {maxAllowed}</span>
      </div>

      {editing && (
        <QuestionModal
          jobId={jobId}
          question={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function QuestionModal({
  jobId,
  question,
  onClose,
  onSaved,
}: {
  jobId: string;
  question: Question | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [prompt, setPrompt] = useState(question?.prompt ?? "");
  const [type, setType] = useState<PreScreeningQuestionType>(
    (question?.type as PreScreeningQuestionType) ?? "yes_no",
  );
  const [optionsText, setOptionsText] = useState((question?.options ?? []).join(", "));
  const [correctAnswer, setCorrectAnswer] = useState(question?.correctAnswer ?? "");
  const [points, setPoints] = useState(question?.points ?? 0);
  const [pending, startTransition] = useTransition();

  const options = optionsText
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  function handleSave() {
    if (!prompt) return;
    const input = {
      jobId,
      prompt,
      type,
      options: type === "mcq" ? options : undefined,
      correctAnswer:
        type === "yes_no" || type === "mcq" ? correctAnswer || undefined : undefined,
      points,
    };
    startTransition(async () => {
      if (question) {
        await updatePreScreeningQuestionAction({ id: question.id, ...input });
      } else {
        await addPreScreeningQuestionAction(input);
      }
      onSaved();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">{question ? "Edit question" : "Add question"}</h3>
          <button onClick={onClose} className="text-muted hover:text-foreground">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder="Question prompt"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
          />

          <select
            value={type}
            onChange={(e) => setType(e.target.value as PreScreeningQuestionType)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
          >
            {(Object.entries(TYPE_LABELS) as [PreScreeningQuestionType, string][]).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {type === "mcq" && (
            <input
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder="Options, comma separated"
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          )}

          {type === "yes_no" && (
            <select
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="">No scored answer (informational only)</option>
              <option value="yes">Award points for &quot;Yes&quot;</option>
              <option value="no">Award points for &quot;No&quot;</option>
            </select>
          )}

          {type === "mcq" && (
            <select
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="">No scored answer (informational only)</option>
              {options.map((o) => (
                <option key={o} value={o}>
                  Award points for &quot;{o}&quot;
                </option>
              ))}
            </select>
          )}

          {(type === "numeric" || type === "short_answer") && (
            <p className="text-xs text-muted">
              This answer type is captured for review but not auto-scored.
            </p>
          )}

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">Score</label>
            <input
              type="number"
              min={0}
              value={points}
              onChange={(e) => setPoints(Number(e.target.value) || 0)}
              className="w-24 rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <button
            onClick={handleSave}
            disabled={pending || !prompt}
            className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
          >
            {pending ? "Saving..." : question ? "Save changes" : "Add question"}
          </button>
        </div>
      </div>
    </div>
  );
}
