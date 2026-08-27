"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Phone, Video, Loader2 } from "lucide-react";
import { scheduleVoiceInterviewAction, scheduleVideoInterviewAction } from "@/actions/interviews";

export function ScheduleInterviewForm({
  kind,
  candidates,
  jobs,
}: {
  kind: "voice" | "video";
  candidates: { id: string; name: string; phone: string | null }[];
  jobs: { id: string; title: string }[];
}) {
  const [candidateId, setCandidateId] = useState("");
  const [jobId, setJobId] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleSchedule() {
    if (!candidateId) return;
    startTransition(async () => {
      if (kind === "voice") await scheduleVoiceInterviewAction(candidateId, jobId || undefined);
      else await scheduleVideoInterviewAction(candidateId, jobId || undefined);
      setCandidateId("");
      router.refresh();
    });
  }

  return (
    <div className="card flex flex-wrap items-end gap-3 p-5">
      <div className="min-w-[220px] flex-1">
        <label className="mb-1 block text-xs font-medium text-muted">Candidate</label>
        <select
          value={candidateId}
          onChange={(e) => setCandidateId(e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">Select candidate...</option>
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {kind === "voice" && c.phone ? `(${c.phone})` : ""}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-[180px] flex-1">
        <label className="mb-1 block text-xs font-medium text-muted">Job (optional)</label>
        <select
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">No job linked</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
      </div>
      <button
        onClick={handleSchedule}
        disabled={pending || !candidateId}
        className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {pending ? <Loader2 className="animate-spin" size={15} /> : kind === "voice" ? <Phone size={15} /> : <Video size={15} />}
        Schedule {kind === "voice" ? "Voice Call" : "Video Interview"}
      </button>
    </div>
  );
}
