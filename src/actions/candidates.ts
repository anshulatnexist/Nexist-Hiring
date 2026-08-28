"use server";

import { db } from "@/db";
import {
  candidates,
  activityEvents,
  jobCandidates,
  assessmentInvites,
  voiceInterviews,
  videoInterviews,
  preScreeningInvites,
} from "@/db/schema";
import { requireUser } from "@/lib/session";
import { parseSmartSearchQuery } from "@/lib/integrations/llm";
import { eq, and, inArray, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function createCandidateAction(input: {
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  skills: string[];
}) {
  const user = await requireUser();
  const [candidate] = await db
    .insert(candidates)
    .values({
      companyId: user.companyId,
      name: input.name,
      email: input.email,
      phone: input.phone,
      designation: input.designation,
      skills: JSON.stringify(input.skills),
      source: "manual",
    })
    .returning();

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "candidate",
    message: `${candidate.name} was added to Candidates`,
    relatedId: candidate.id,
  });

  revalidatePath("/candidates");
  return candidate;
}

export async function smartSearchAction(query: string) {
  const user = await requireUser();
  const { skills, minCount, mocked } = await parseSmartSearchQuery(query);

  const all = await db.query.candidates.findMany({
    where: eq(candidates.companyId, user.companyId),
  });

  const scored = all
    .map((c) => {
      const candidateSkills: string[] = JSON.parse(c.skills || "[]");
      const matches = skills.filter((s) =>
        candidateSkills.some((cs) => cs.toLowerCase().includes(s.toLowerCase())),
      );
      return { candidate: c, matchCount: matches.length };
    })
    .filter((r) => r.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount);

  const limited = minCount ? scored.slice(0, minCount) : scored;

  return {
    results: limited.map((r) => r.candidate),
    parsedSkills: skills,
    mocked,
  };
}

export async function updateCandidateNotesAction(candidateId: string, notes: string) {
  const user = await requireUser();
  await db
    .update(candidates)
    .set({ notes, updatedAt: new Date() })
    .where(and(eq(candidates.id, candidateId), eq(candidates.companyId, user.companyId)));
  revalidatePath(`/candidates/${candidateId}`);
}

/**
 * activityEvents.relatedId isn't strongly typed to one table, so this
 * gathers every id that could plausibly be "this candidate" — the candidate
 * row itself, their job-pipeline rows, and every invite/interview scoped to
 * either — and returns the matching events newest-first.
 */
export async function listCandidateActivity(candidateId: string) {
  const jcRows = await db.query.jobCandidates.findMany({
    where: eq(jobCandidates.candidateId, candidateId),
  });
  const jcIds = jcRows.map((r) => r.id);

  const [invites, voice, video, preScreen] = await Promise.all([
    db.query.assessmentInvites.findMany({ where: eq(assessmentInvites.candidateId, candidateId) }),
    db.query.voiceInterviews.findMany({ where: eq(voiceInterviews.candidateId, candidateId) }),
    db.query.videoInterviews.findMany({ where: eq(videoInterviews.candidateId, candidateId) }),
    jcIds.length
      ? db.query.preScreeningInvites.findMany({ where: inArray(preScreeningInvites.jobCandidateId, jcIds) })
      : Promise.resolve([]),
  ]);

  const relatedIds = [
    candidateId,
    ...jcIds,
    ...invites.map((i) => i.id),
    ...voice.map((v) => v.id),
    ...video.map((v) => v.id),
    ...preScreen.map((p) => p.id),
  ];
  if (relatedIds.length === 0) return [];

  return db.query.activityEvents.findMany({
    where: inArray(activityEvents.relatedId, relatedIds),
    orderBy: [desc(activityEvents.createdAt)],
    limit: 30,
  });
}

export async function bulkImportCandidatesAction(rows: Record<string, string>[]) {
  const user = await requireUser();
  let created = 0;
  for (const row of rows) {
    const name = row.name || row.Name;
    const email = row.email || row.Email;
    if (!name || !email) continue;
    const skills = (row.skills || row.Skills || "")
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    await db.insert(candidates).values({
      companyId: user.companyId,
      name,
      email,
      phone: row.phone || row.Phone,
      designation: row.designation || row.Designation,
      skills: JSON.stringify(skills),
      source: "import",
    });
    created++;
  }
  revalidatePath("/candidates");
  return { created };
}
