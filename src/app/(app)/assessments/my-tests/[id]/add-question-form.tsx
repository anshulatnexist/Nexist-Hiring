"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addQuestionAction } from "@/actions/assessments";

export function AddQuestionForm({ testId, testType }: { testId: string; testType: string }) {
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [points, setPoints] = useState(1);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const qType = testType === "psychometric" ? "likert" : testType === "coding" ? "code" : "single";

  function handleSubmit() {
    if (!prompt) return;
    startTransition(async () => {
      await addQuestionAction({
        testId,
        prompt,
        type: qType,
        options: qType === "code" ? [] : options.filter(Boolean),
        correctAnswer: qType === "single" ? options[correctIndex] : undefined,
        points,
      });
      setPrompt("");
      setOptions(["", "", "", ""]);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-dashed border-border p-4">
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Question prompt"
        rows={2}
        className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
      {qType !== "code" &&
        options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            {qType === "single" && (
              <input
                type="radio"
                checked={correctIndex === i}
                onChange={() => setCorrectIndex(i)}
                className="accent-[var(--brand-500)]"
              />
            )}
            <input
              value={opt}
              onChange={(e) => {
                const next = [...options];
                next[i] = e.target.value;
                setOptions(next);
              }}
              placeholder={qType === "likert" ? `Scale label ${i + 1}` : `Option ${i + 1}`}
              className="flex-1 rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-brand-500"
            />
          </div>
        ))}
      <div className="flex items-center gap-3">
        <label className="text-sm text-muted">Points</label>
        <input
          type="number"
          value={points}
          onChange={(e) => setPoints(Number(e.target.value))}
          className="w-20 rounded-lg border border-border px-2 py-1 text-sm outline-none focus:border-brand-500"
        />
        <button
          onClick={handleSubmit}
          disabled={pending || !prompt}
          className="ml-auto rounded-lg bg-brand-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {pending ? "Adding..." : "Add Question"}
        </button>
      </div>
    </div>
  );
}
