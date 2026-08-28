"use server";

import { db } from "@/db";
import {
  jobs,
  jobCandidates,
  candidates,
  assessments,
  assessmentInvites,
  preScreeningInvites,
  automationNodes,
  automationEdges,
  automationNodeRuns,
  activityEvents,
} from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { sendMail } from "@/lib/integrations/email";
import { STAGE_LABELS } from "@/lib/pipeline-constants";
import {
  ACTION_FIXED_STAGE,
  evaluateCondition,
  DEFAULT_GRAPH_TEMPLATE,
  type ActionKind,
  type ConditionOperator,
  type GraphEdge,
  type GraphNode,
  type NodeType,
  type TriggerKind,
} from "@/lib/automation-graph-constants";

// ---------------------------------------------------------------------------
// Load / save the whole graph
// ---------------------------------------------------------------------------

export async function getAutomationGraph(jobId: string) {
  const user = await requireUser();
  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, jobId), eq(jobs.companyId, user.companyId)),
  });
  if (!job) throw new Error("Job not found");

  const [nodeRows, edgeRows] = await Promise.all([
    db.query.automationNodes.findMany({ where: eq(automationNodes.jobId, jobId) }),
    db.query.automationEdges.findMany({ where: eq(automationEdges.jobId, jobId) }),
  ]);

  const nodes: GraphNode[] = nodeRows.map((n) => ({
    id: n.id,
    nodeType: n.nodeType as NodeType,
    kind: n.kind as GraphNode["kind"],
    x: n.positionX,
    y: n.positionY,
    config: JSON.parse(n.config || "{}"),
  }));
  const edges: GraphEdge[] = edgeRows.map((e) => ({
    id: e.id,
    sourceNodeId: e.sourceNodeId,
    targetNodeId: e.targetNodeId,
    conditionField: e.conditionField,
    conditionOperator: e.conditionOperator as ConditionOperator | null,
    conditionValue: e.conditionValue,
  }));

  return { nodes, edges, enabled: job.automationEnabled ?? false };
}

export async function saveAutomationGraphAction(jobId: string, nodes: GraphNode[], edges: GraphEdge[]) {
  const user = await requireUser();
  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, jobId), eq(jobs.companyId, user.companyId)),
  });
  if (!job) throw new Error("Job not found");

  // Full replace — simplest correct semantics for an explicit "Save" button.
  // Client-generated ids (new nodes not yet persisted) are re-minted here;
  // the client always reloads the saved graph after this resolves.
  await db.delete(automationEdges).where(eq(automationEdges.jobId, jobId));
  await db.delete(automationNodes).where(eq(automationNodes.jobId, jobId));

  const idMap = new Map<string, string>();
  for (const n of nodes) {
    const newId = nanoid();
    idMap.set(n.id, newId);
    await db.insert(automationNodes).values({
      id: newId,
      jobId,
      nodeType: n.nodeType,
      kind: n.kind,
      positionX: n.x,
      positionY: n.y,
      config: JSON.stringify(n.config ?? {}),
    });
  }
  for (const e of edges) {
    const sourceId = idMap.get(e.sourceNodeId);
    const targetId = idMap.get(e.targetNodeId);
    if (!sourceId || !targetId) continue;
    await db.insert(automationEdges).values({
      id: nanoid(),
      jobId,
      sourceNodeId: sourceId,
      targetNodeId: targetId,
      conditionField: e.conditionField,
      conditionOperator: e.conditionOperator,
      conditionValue: e.conditionValue,
    });
  }

  revalidatePath(`/jobs/${jobId}/automation`);
}

/**
 * Populates a job's automation graph with the standard screen -> voice ->
 * assess -> video -> shortlist funnel (replicated from Gappeo's own example
 * job) and switches automation on. No-ops if the job already has any nodes,
 * so it never clobbers a graph someone has customized. Safe to call from a
 * request (createJobAction) or from a one-off script (no requireUser/
 * revalidatePath — those only matter in a request context).
 */
export async function applyDefaultAutomationGraph(jobId: string) {
  const existing = await db.query.automationNodes.findFirst({ where: eq(automationNodes.jobId, jobId) });
  if (existing) return;

  const idMap = new Map<string, string>();
  for (const n of DEFAULT_GRAPH_TEMPLATE.nodes) {
    const id = nanoid();
    idMap.set(n.id, id);
    await db.insert(automationNodes).values({
      id,
      jobId,
      nodeType: n.nodeType,
      kind: n.kind,
      positionX: n.x,
      positionY: n.y,
      config: "{}",
    });
  }
  for (const e of DEFAULT_GRAPH_TEMPLATE.edges) {
    await db.insert(automationEdges).values({
      id: nanoid(),
      jobId,
      sourceNodeId: idMap.get(e.source)!,
      targetNodeId: idMap.get(e.target)!,
      conditionField: null,
      conditionOperator: e.conditionOperator,
      conditionValue: e.conditionValue,
    });
  }

  await db.update(jobs).set({ automationEnabled: true, updatedAt: new Date() }).where(eq(jobs.id, jobId));
}

export async function toggleAutomationEnabledAction(jobId: string, enabled: boolean) {
  const user = await requireUser();
  await db
    .update(jobs)
    .set({ automationEnabled: enabled, updatedAt: new Date() })
    .where(and(eq(jobs.id, jobId), eq(jobs.companyId, user.companyId)));
  revalidatePath(`/jobs/${jobId}/automation`);
}

export async function listAutomationRunsForJob(jobId: string) {
  const rows = await db
    .select({
      id: automationNodeRuns.id,
      status: automationNodeRuns.status,
      detail: automationNodeRuns.detail,
      createdAt: automationNodeRuns.createdAt,
      nodeKind: automationNodes.kind,
      candidateName: candidates.name,
    })
    .from(automationNodeRuns)
    .innerJoin(automationNodes, eq(automationNodeRuns.nodeId, automationNodes.id))
    .innerJoin(jobCandidates, eq(automationNodeRuns.jobCandidateId, jobCandidates.id))
    .innerJoin(candidates, eq(jobCandidates.candidateId, candidates.id))
    .where(eq(automationNodes.jobId, jobId))
    .orderBy(automationNodeRuns.createdAt)
    .limit(30);

  return rows.reverse();
}

// ---------------------------------------------------------------------------
// Execution engine
// ---------------------------------------------------------------------------

/**
 * Entry point called from the real event hooks elsewhere (pipeline.ts,
 * prescreening.ts, interviews.ts, assessments.ts) whenever something a
 * trigger node cares about just happened. Evaluates every matching trigger's
 * outgoing edges against `score` and runs whichever action nodes qualify.
 * No-ops quietly if automation is off, the graph has no matching trigger, or
 * score is null (nothing to evaluate a condition against yet).
 */
export async function fireAutomationTrigger(
  jobId: string,
  jobCandidateId: string,
  triggerKind: TriggerKind,
  score: number | null,
) {
  if (score == null) return;

  const job = await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) });
  if (!job || !job.automationEnabled) return;

  const triggerNodes = await db.query.automationNodes.findMany({
    where: and(
      eq(automationNodes.jobId, jobId),
      eq(automationNodes.nodeType, "trigger"),
      eq(automationNodes.kind, triggerKind),
    ),
  });
  if (triggerNodes.length === 0) return;

  for (const trigger of triggerNodes) {
    const edges = await db.query.automationEdges.findMany({
      where: and(eq(automationEdges.jobId, jobId), eq(automationEdges.sourceNodeId, trigger.id)),
    });

    for (const edge of edges) {
      if (!edge.conditionOperator || edge.conditionValue == null) continue;
      if (!evaluateCondition(score, edge.conditionOperator as ConditionOperator, edge.conditionValue)) continue;

      const actionNode = await db.query.automationNodes.findFirst({
        where: eq(automationNodes.id, edge.targetNodeId),
      });
      if (!actionNode || actionNode.nodeType !== "action") continue;

      await runActionNode(actionNode, jobCandidateId, job);
    }
  }

  revalidatePath(`/jobs/${jobId}/automation`);
  revalidatePath(`/jobs/${jobId}`);
}

async function runActionNode(
  node: typeof automationNodes.$inferSelect,
  jobCandidateId: string,
  job: typeof jobs.$inferSelect,
) {
  const jc = await db.query.jobCandidates.findFirst({ where: eq(jobCandidates.id, jobCandidateId) });
  if (!jc) return;
  const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, jc.candidateId) });
  if (!candidate) return;

  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(node.config || "{}");
  } catch {
    // ignore malformed config
  }

  let status: "success" | "failed" = "success";
  let detail = "";

  try {
    const kind = node.kind as ActionKind;
    const fixedStage = ACTION_FIXED_STAGE[kind];

    if (fixedStage) {
      await db
        .update(jobCandidates)
        .set({ stage: fixedStage, updatedAt: new Date() })
        .where(eq(jobCandidates.id, jobCandidateId));
      detail = `Moved ${candidate.name} to ${STAGE_LABELS[fixedStage] ?? fixedStage}`;
    } else if (kind === "assign_voice_call" || kind === "assign_video_call") {
      // Dynamic import breaks a circular dependency: interviews.ts calls back
      // into fireAutomationTrigger() once a (mock) call completes.
      const { scheduleVoiceInterviewAction, scheduleVideoInterviewAction } = await import("./interviews");
      if (kind === "assign_voice_call") {
        await scheduleVoiceInterviewAction(candidate.id, job.id);
        detail = `Scheduled a voice screening for ${candidate.name}`;
      } else {
        await scheduleVideoInterviewAction(candidate.id, job.id);
        detail = `Scheduled a video interview for ${candidate.name}`;
      }
    } else if (kind === "assign_pre_screening_stage") {
      const existing = await db.query.preScreeningInvites.findFirst({
        where: eq(preScreeningInvites.jobCandidateId, jobCandidateId),
      });
      if (existing) {
        detail = `${candidate.name} already has a pre-screening invite`;
      } else {
        const token = nanoid(24);
        await db.insert(preScreeningInvites).values({ jobCandidateId, token });
        await sendMail({
          to: candidate.email,
          subject: `Quick pre-screening for: ${job.title}`,
          body: `Hi ${candidate.name}, before we move forward with your application for ${job.title}, please complete this short pre-screening: ${process.env.APP_URL}/pre-screen/${token}`,
        });
        detail = `Sent a pre-screening invite to ${candidate.name}`;
      }
    } else if (kind === "assign_assessment_stage") {
      const assessment = await db.query.assessments.findFirst({ where: eq(assessments.jobId, job.id) });
      if (!assessment) {
        status = "failed";
        detail = "No assessment is linked to this job yet — create one from the job page first";
      } else {
        const existing = await db.query.assessmentInvites.findFirst({
          where: and(
            eq(assessmentInvites.assessmentId, assessment.id),
            eq(assessmentInvites.candidateId, candidate.id),
          ),
        });
        if (existing) {
          detail = `${candidate.name} is already invited to "${assessment.name}"`;
        } else {
          const token = nanoid(24);
          await db.insert(assessmentInvites).values({ assessmentId: assessment.id, candidateId: candidate.id, token });
          await sendMail({
            to: candidate.email,
            subject: `You're invited to complete: ${assessment.name}`,
            body: `Hi ${candidate.name}, please complete your assessment here: ${process.env.APP_URL}/take/${token}`,
          });
          detail = `Invited ${candidate.name} to "${assessment.name}"`;
        }
      }
    } else if (kind === "send_email") {
      const subject = (config.subject as string) || `Update on your application for ${job.title}`;
      const body = ((config.body as string) || "")
        .replaceAll("{{candidate_name}}", candidate.name)
        .replaceAll("{{job_title}}", job.title);
      await sendMail({ to: candidate.email, subject, body });
      detail = `Emailed ${candidate.name} — "${subject}"`;
    } else if (kind === "update_hiring_status") {
      const targetStage = config.targetStage as string | undefined;
      if (!targetStage) {
        status = "failed";
        detail = "No hiring status selected for this action";
      } else {
        await db
          .update(jobCandidates)
          .set({ stage: targetStage, updatedAt: new Date() })
          .where(eq(jobCandidates.id, jobCandidateId));
        detail = `Updated ${candidate.name}'s status to ${STAGE_LABELS[targetStage] ?? targetStage}`;
      }
    } else {
      status = "failed";
      detail = `Unknown action: ${node.kind}`;
    }
  } catch (err) {
    status = "failed";
    detail = err instanceof Error ? err.message : "Action failed";
  }

  await db.insert(automationNodeRuns).values({ nodeId: node.id, jobCandidateId, status, detail });
  await db.insert(activityEvents).values({
    companyId: job.companyId,
    type: "job",
    message: `Automation: ${detail}`,
    relatedId: jobCandidateId,
  });
}
