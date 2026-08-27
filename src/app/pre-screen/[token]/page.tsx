import { notFound } from "next/navigation";
import { getPreScreeningInviteByToken } from "@/actions/prescreening";
import { PreScreenClient } from "./pre-screen-client";

export default async function PreScreenPage(props: PageProps<"/pre-screen/[token]">) {
  const { token } = await props.params;
  const data = await getPreScreeningInviteByToken(token);
  if (!data || !data.job || !data.candidate) notFound();

  return (
    <div className="min-h-screen bg-background">
      <PreScreenClient
        token={token}
        candidateName={data.candidate.name}
        jobTitle={data.job.title}
        questions={data.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          type: q.type,
          options: JSON.parse(q.options || "[]"),
        }))}
        alreadyDone={data.invite.status === "completed"}
      />
    </div>
  );
}
