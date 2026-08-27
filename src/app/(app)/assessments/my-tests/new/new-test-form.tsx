"use client";

import { useState, useTransition } from "react";
import { createCustomTestAction } from "@/actions/assessments";

export function NewTestForm() {
  const [name, setName] = useState("");
  const [type, setType] = useState<"mcq" | "coding" | "psychometric">("mcq");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [language, setLanguage] = useState("");
  const [durationMins, setDurationMins] = useState(20);
  const [pending, startTransition] = useTransition();

  return (
    <div className="card mx-auto max-w-lg space-y-4 p-6">
      <div>
        <label className="mb-1 block text-sm font-medium">Test name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
          >
            <option value="mcq">MCQ</option>
            <option value="coding">Coding</option>
            <option value="psychometric">Psychometric</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Level</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
          >
            <option>Beginner</option>
            <option>Advanced</option>
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Category</label>
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g. Coding and App Development"
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
      </div>
      {type === "coding" && (
        <div>
          <label className="mb-1 block text-sm font-medium">Language</label>
          <input
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            placeholder="e.g. JavaScript"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        </div>
      )}
      <div>
        <label className="mb-1 block text-sm font-medium">Duration (mins)</label>
        <input
          type="number"
          value={durationMins}
          onChange={(e) => setDurationMins(Number(e.target.value))}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
      </div>
      <button
        disabled={pending || !name || !category}
        onClick={() =>
          startTransition(() =>
            createCustomTestAction({ name, type, category, level, language: language || undefined, durationMins }),
          )
        }
        className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {pending ? "Creating..." : "Create Test"}
      </button>
    </div>
  );
}
