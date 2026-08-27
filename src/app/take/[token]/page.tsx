import { notFound } from "next/navigation";
import { getInviteByToken } from "@/actions/assessments";
import { TakeClient } from "./take-client";

export default async function TakeAssessmentPage(props: PageProps<"/take/[token]">) {
  const { token } = await props.params;
  const data = await getInviteByToken(token);
  if (!data || !data.assessment || !data.candidate) notFound();

  return (
    <div className="min-h-screen bg-background">
      <TakeClient
        token={token}
        candidateName={data.candidate.name}
        assessmentName={data.assessment.name}
        durationMins={data.assessment.durationMins}
        questions={data.questions}
        alreadyDone={data.invite.status === "completed"}
      />
    </div>
  );
}
