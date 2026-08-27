"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { sendPreScreeningInviteAction } from "@/actions/prescreening";
import { Badge } from "@/components/ui/badge";

type Invite = { status: string; totalScore: number | null; maxScore: number | null; passed: boolean | null };

export function PreScreeningCell({
  jobCandidateId,
  invite,
  hasQuestions,
}: {
  jobCandidateId: string;
  invite?: Invite;
  hasQuestions: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  if (invite?.status === "completed") {
    return (
      <Badge tone={invite.passed === false ? "rose" : invite.passed === true ? "green" : "gray"}>
        {invite.totalScore ?? 0}/{invite.maxScore ?? 0}
      </Badge>
    );
  }
  if (invite?.status === "invited") {
    return <Badge tone="amber">Invited</Badge>;
  }
  if (!hasQuestions) {
    return <span className="text-xs text-muted">—</span>;
  }

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              await sendPreScreeningInviteAction(jobCandidateId);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed to send");
            }
          });
        }}
        className="rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60"
      >
        {pending ? "Sending..." : "Send Pre-Screening"}
      </button>
      {error && <p className="mt-1 text-xs text-accent-rose">{error}</p>}
    </div>
  );
}
