import { requireUser } from "@/lib/session";
import { listConversations } from "@/actions/messenger";
import { MessengerClient } from "./messenger-client";

export default async function MessengerPage(props: PageProps<"/messenger">) {
  const user = await requireUser();
  const searchParams = await props.searchParams;
  const candidateId = searchParams.candidateId as string | undefined;

  const [candidateConversations, teamConversations] = await Promise.all([
    listConversations(user.companyId, "candidate"),
    listConversations(user.companyId, "team"),
  ]);

  return (
    <MessengerClient
      candidateConversations={candidateConversations}
      teamConversations={teamConversations}
      initialCandidateId={candidateId}
    />
  );
}
