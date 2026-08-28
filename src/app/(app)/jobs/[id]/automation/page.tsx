import { notFound } from "next/navigation";
import { db } from "@/db";
import { jobs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { getAutomationGraph, listAutomationRunsForJob } from "@/actions/automation-graph";
import { AutomationCanvas } from "./automation-canvas";

export default async function JobAutomationPage(props: PageProps<"/jobs/[id]/automation">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  const [graph, runs] = await Promise.all([getAutomationGraph(id), listAutomationRunsForJob(id)]);

  return <AutomationCanvas jobId={id} initialGraph={graph} runs={runs} />;
}
