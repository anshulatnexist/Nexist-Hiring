"use client";

import { useState, useTransition } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateJobDescriptionAction, createJobAction } from "@/actions/jobs";

export function JobForm({ llmConfigured }: { llmConfigured: boolean }) {
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("Remote");
  const [jobType, setJobType] = useState("Full Time");
  const [description, setDescription] = useState("");
  const [generating, startGenerating] = useTransition();
  const [saving, startSaving] = useTransition();
  const [mockNotice, setMockNotice] = useState(false);
  const [step, setStep] = useState<"prompt" | "details">("prompt");

  function handleGenerate() {
    startGenerating(async () => {
      const result = await generateJobDescriptionAction(prompt);
      setTitle(result.title);
      setDescription(result.description);
      setMockNotice(result.mocked);
      setStep("details");
    });
  }

  function handleSave(status: "draft" | "active") {
    startSaving(async () => {
      await createJobAction({ title, department, location, jobType, description, status });
    });
  }

  if (step === "prompt") {
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center">
        <Sparkles className="mx-auto mb-3 text-brand-500" size={28} />
        <h2 className="text-lg font-semibold text-foreground">Create a Job Description</h2>
        <p className="mt-1 text-sm text-muted">
          Describe the role in plain language and Nexist Hire will draft it for you.
        </p>
        {!llmConfigured && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
            No AI key configured yet — this will generate a placeholder draft. Add
            ANTHROPIC_API_KEY in Settings &gt; API Keys for real AI-written descriptions.
          </p>
        )}
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="e.g. Hiring a Senior Frontend Engineer with 5+ years of React experience"
          className="mt-4 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
        <div className="mt-4 flex justify-center gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setTitle("");
              setDescription("");
              setStep("details");
            }}
          >
            Create Manually
          </Button>
          <Button onClick={handleGenerate} disabled={!prompt || generating}>
            {generating ? <Loader2 className="animate-spin" size={15} /> : <Sparkles size={15} />}
            Generate Job
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="card mx-auto max-w-2xl p-8">
      {mockNotice && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          This description was generated in mock mode (no AI key configured). Feel free to
          edit it, or connect ANTHROPIC_API_KEY for real AI drafts next time.
        </p>
      )}
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Job Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Department</label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Job Type</label>
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option>Full Time</option>
              <option>Part Time</option>
              <option>Contract</option>
              <option>Internship</option>
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={10}
            className="w-full rounded-lg border border-border px-3 py-2 font-mono text-xs outline-none focus:border-brand-500"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" disabled={saving} onClick={() => handleSave("draft")}>
            Save as Draft
          </Button>
          <Button disabled={saving || !title} onClick={() => handleSave("active")}>
            {saving ? <Loader2 className="animate-spin" size={15} /> : null}
            Publish Job
          </Button>
        </div>
      </div>
    </div>
  );
}
