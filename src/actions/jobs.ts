"use server";

import { db } from "@/db";
import { jobs, activityEvents, jobCandidates } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { generateJobDescription } from "@/lib/integrations/llm";
import { eq, and, desc, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { applyDefaultAutomationGraph } from "./automation-graph";

export async function generateJobDescriptionAction(prompt: string) {
  await requireUser();
  return generateJobDescription(prompt);
}

export async function createJobAction(input: {
  title: string;
  department?: string;
  location?: string;
  jobType: string;
  description: string;
  status: "draft" | "active";
}) {
  const user = await requireUser();

  const [job] = await db
    .insert(jobs)
    .values({
      companyId: user.companyId,
      title: input.title,
      department: input.department,
      location: input.location,
      jobType: input.jobType,
      description: input.description,
      status: input.status,
      createdById: user.id,
    })
    .returning();

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "job",
    message: `Job "${job.title}" was created`,
    relatedId: job.id,
  });

  await applyDefaultAutomationGraph(job.id);

  revalidatePath("/jobs");
  redirect(`/jobs/${job.id}`);
}

export async function updateJobStatusAction(jobId: string, status: string) {
  const user = await requireUser();
  await db
    .update(jobs)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(jobs.id, jobId), eq(jobs.companyId, user.companyId)));
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${jobId}`);
}

export async function listJobsWithStats(companyId: string) {
  const rows = await db.query.jobs.findMany({
    where: eq(jobs.companyId, companyId),
    orderBy: [desc(jobs.createdAt)],
  });

  const withCounts = await Promise.all(
    rows.map(async (job) => {
      const [{ value }] = await db
        .select({ value: count() })
        .from(jobCandidates)
        .where(eq(jobCandidates.jobId, job.id));
      return { ...job, candidateCount: value };
    }),
  );

  return withCounts;
}
