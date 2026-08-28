import {
  sqliteTable,
  text,
  integer,
  real,
} from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";
import { nanoid } from "nanoid";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => nanoid());

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
};

// ---------------------------------------------------------------------------
// Company / Users
// ---------------------------------------------------------------------------

export const companies = sqliteTable("companies", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logo_url"),
  careerPageEnabled: integer("career_page_enabled", { mode: "boolean" })
    .notNull()
    .default(true),
  plan: text("plan").notNull().default("internal"), // internal | free | starter | growth | scale
  ...timestamps,
});

export const users = sqliteTable("users", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("admin"), // admin | recruiter | hiring_manager
  avatarColor: text("avatar_color").notNull().default("#ec4899"),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------

export const jobs = sqliteTable("jobs", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  department: text("department"),
  location: text("location"),
  jobType: text("job_type").notNull().default("Full Time"),
  status: text("status").notNull().default("active"), // draft | active | closed
  description: text("description"),
  createdById: text("created_by_id").references(() => users.id),
  // Pre-screening settings (see pre_screening_questions below)
  preScreeningPassScore: integer("pre_screening_pass_score").notNull().default(0),
  preScreeningEvaluationEnabled: integer("pre_screening_evaluation_enabled", { mode: "boolean" })
    .notNull()
    .default(false),
  // Whole-graph on/off for the automation canvas (automation_nodes/edges below).
  // Nullable, not notNull+default — an already-populated table, and pushing a
  // NOT NULL column (even a defaulted one) here has previously triggered a
  // destructive table-recreate instead of a plain ALTER TABLE ADD COLUMN.
  // Treat null as "off" in application code.
  automationEnabled: integer("automation_enabled", { mode: "boolean" }),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Candidates
// ---------------------------------------------------------------------------

export const candidates = sqliteTable("candidates", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  designation: text("designation"),
  resumeUrl: text("resume_url"),
  source: text("source").notNull().default("manual"), // manual | import | career_page | referral
  skills: text("skills").notNull().default("[]"), // JSON string array
  notes: text("notes"),
  ...timestamps,
});

export const candidateLists = sqliteTable("candidate_lists", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  ...timestamps,
});

export const candidateListMembers = sqliteTable("candidate_list_members", {
  id: id(),
  listId: text("list_id")
    .notNull()
    .references(() => candidateLists.id, { onDelete: "cascade" }),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
});

export const jobCandidates = sqliteTable("job_candidates", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  stage: text("stage").notNull().default("applied"),
  // applied | shortlisted | screening | interview | offer | hired | rejected
  // AI fit score against this job, computed + cached lazily (nullable — safe
  // additive columns, never NOT NULL on an already-populated table).
  fitScore: real("fit_score"),
  fitSummary: text("fit_summary"),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Job Automation (LEGACY — superseded by the automation_nodes/edges graph
// below. Kept declared-but-unused rather than dropped: these tables are
// empty, but dropping a table is itself a destructive push statement, and
// this codebase has already had a costly incident with drizzle-kit push
// deciding a routine change needed a destructive rewrite. Leaving the
// declaration in place means push never has a reason to propose dropping it.)
// ---------------------------------------------------------------------------

export const jobAutomations = sqliteTable("job_automations", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  triggerStage: text("trigger_stage").notNull(),
  // fires when a candidate's pipeline stage is set to this value
  actionType: text("action_type").notNull(),
  // send_email | send_assessment | schedule_voice | schedule_video | move_stage
  actionConfig: text("action_config").notNull().default("{}"), // JSON, shape depends on actionType
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  runCount: integer("run_count").notNull().default(0),
  lastRunAt: integer("last_run_at", { mode: "timestamp" }),
  ...timestamps,
});

export const automationRuns = sqliteTable("automation_runs", {
  id: id(),
  automationId: text("automation_id")
    .notNull()
    .references(() => jobAutomations.id, { onDelete: "cascade" }),
  jobCandidateId: text("job_candidate_id")
    .notNull()
    .references(() => jobCandidates.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("success"), // success | failed
  detail: text("detail"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// Automation graph — the real node-canvas automation builder. A job's graph
// is every automation_nodes row with that jobId, connected by automation_edges.
// Trigger nodes fire from real events (see the hook points in pipeline.ts,
// prescreening.ts, interviews.ts, assessments.ts); an edge out of a trigger
// carries a score condition (field/operator/value) gating whether the target
// action node runs. Edges out of an action node (into the next trigger) are
// purely illustrative in the UI — "waits for event" — the next trigger only
// actually fires from its own real-world hook, not by walking the graph.
// ---------------------------------------------------------------------------

export const automationNodes = sqliteTable("automation_nodes", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  nodeType: text("node_type").notNull(), // trigger | action
  kind: text("kind").notNull(),
  // triggers: candidate_created | pre_screen_completed | voice_call_completed |
  //   video_call_completed | candidate_assessment_completed
  // actions: assign_voice_call | assign_video_call | assign_pre_screening_stage |
  //   assign_assessment_stage | candidate_shortlisted | candidate_hired |
  //   candidate_rejected | candidate_on_hold | send_email | update_hiring_status
  positionX: real("position_x").notNull().default(0),
  positionY: real("position_y").notNull().default(0),
  config: text("config").notNull().default("{}"), // JSON, shape depends on kind
  ...timestamps,
});

export const automationEdges = sqliteTable("automation_edges", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  sourceNodeId: text("source_node_id")
    .notNull()
    .references(() => automationNodes.id, { onDelete: "cascade" }),
  targetNodeId: text("target_node_id")
    .notNull()
    .references(() => automationNodes.id, { onDelete: "cascade" }),
  // Only set on trigger -> action edges; null on action -> trigger edges.
  conditionField: text("condition_field"),
  conditionOperator: text("condition_operator"), // gte | lte | gt | lt | eq
  conditionValue: real("condition_value"),
  ...timestamps,
});

export const automationNodeRuns = sqliteTable("automation_node_runs", {
  id: id(),
  nodeId: text("node_id")
    .notNull()
    .references(() => automationNodes.id, { onDelete: "cascade" }),
  jobCandidateId: text("job_candidate_id")
    .notNull()
    .references(() => jobCandidates.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("success"), // success | failed
  detail: text("detail"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// Pre-Screening (per-job scored screening questions, distinct from Assessments)
// ---------------------------------------------------------------------------

export const preScreeningQuestions = sqliteTable("pre_screening_questions", {
  id: id(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  type: text("type").notNull(), // yes_no | mcq | numeric | short_answer
  options: text("options").notNull().default("[]"), // JSON array, for mcq
  correctAnswer: text("correct_answer"), // JSON; auto-scored for yes_no/mcq only
  points: integer("points").notNull().default(0),
  order: integer("order").notNull().default(0),
  ...timestamps,
});

export const preScreeningInvites = sqliteTable("pre_screening_invites", {
  id: id(),
  jobCandidateId: text("job_candidate_id")
    .notNull()
    .references(() => jobCandidates.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default("invited"), // invited | completed
  totalScore: real("total_score"),
  maxScore: real("max_score"),
  passed: integer("passed", { mode: "boolean" }),
  invitedAt: integer("invited_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

export const preScreeningAnswers = sqliteTable("pre_screening_answers", {
  id: id(),
  inviteId: text("invite_id")
    .notNull()
    .references(() => preScreeningInvites.id, { onDelete: "cascade" }),
  questionId: text("question_id")
    .notNull()
    .references(() => preScreeningQuestions.id, { onDelete: "cascade" }),
  answer: text("answer").notNull().default("null"), // JSON
  pointsAwarded: real("points_awarded").notNull().default(0),
});

// ---------------------------------------------------------------------------
// Assessments / Test library
// ---------------------------------------------------------------------------

export const tests = sqliteTable("tests", {
  id: id(),
  companyId: text("company_id").references(() => companies.id, {
    onDelete: "cascade",
  }), // null => global library test
  name: text("name").notNull(),
  type: text("type").notNull(), // mcq | coding | psychometric
  category: text("category").notNull(),
  level: text("level").notNull().default("Beginner"), // Beginner | Advanced
  language: text("language"), // for coding tests
  durationMins: integer("duration_mins").notNull().default(20),
  isGlobal: integer("is_global", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

export const questions = sqliteTable("questions", {
  id: id(),
  testId: text("test_id")
    .notNull()
    .references(() => tests.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  type: text("type").notNull(), // single | multiple | code | likert
  options: text("options").notNull().default("[]"), // JSON
  correctAnswer: text("correct_answer"), // JSON
  points: integer("points").notNull().default(1),
  order: integer("order").notNull().default(0),
});

export const assessments = sqliteTable("assessments", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  jobId: text("job_id").references(() => jobs.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  durationMins: integer("duration_mins").notNull().default(25),
  createdById: text("created_by_id").references(() => users.id),
  ...timestamps,
});

export const assessmentTests = sqliteTable("assessment_tests", {
  id: id(),
  assessmentId: text("assessment_id")
    .notNull()
    .references(() => assessments.id, { onDelete: "cascade" }),
  testId: text("test_id")
    .notNull()
    .references(() => tests.id, { onDelete: "cascade" }),
});

export const assessmentInvites = sqliteTable("assessment_invites", {
  id: id(),
  assessmentId: text("assessment_id")
    .notNull()
    .references(() => assessments.id, { onDelete: "cascade" }),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  status: text("status").notNull().default("invited"),
  // invited | started | completed | expired
  invitedAt: integer("invited_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
  startedAt: integer("started_at", { mode: "timestamp" }),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  totalScore: real("total_score"),
  maxScore: real("max_score"),
  percentage: real("percentage"),
  aiSummary: text("ai_summary"),
});

export const assessmentAnswers = sqliteTable("assessment_answers", {
  id: id(),
  inviteId: text("invite_id")
    .notNull()
    .references(() => assessmentInvites.id, { onDelete: "cascade" }),
  questionId: text("question_id")
    .notNull()
    .references(() => questions.id, { onDelete: "cascade" }),
  answer: text("answer").notNull().default("null"), // JSON
  isCorrect: integer("is_correct", { mode: "boolean" }),
  pointsAwarded: real("points_awarded").notNull().default(0),
  timeTakenSec: integer("time_taken_sec"),
});

// ---------------------------------------------------------------------------
// AI Voice + Video interviews
// ---------------------------------------------------------------------------

export const voiceInterviews = sqliteTable("voice_interviews", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  jobId: text("job_id").references(() => jobs.id, { onDelete: "set null" }),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("scheduled"),
  // scheduled | in_progress | completed | failed | cancelled
  phoneNumber: text("phone_number"),
  scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
  providerCallId: text("provider_call_id"), // e.g. Twilio Call SID
  transcript: text("transcript"), // JSON array of {role, text, ts}
  durationSec: integer("duration_sec"),
  aiScore: real("ai_score"),
  aiSummary: text("ai_summary"),
  recordingUrl: text("recording_url"),
  isMock: integer("is_mock", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const videoInterviews = sqliteTable("video_interviews", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  jobId: text("job_id").references(() => jobs.id, { onDelete: "set null" }),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("scheduled"),
  scheduledAt: integer("scheduled_at", { mode: "timestamp" }),
  roomUrl: text("room_url"),
  providerRoomId: text("provider_room_id"),
  transcript: text("transcript"),
  recordingUrl: text("recording_url"),
  aiScore: real("ai_score"),
  aiSummary: text("ai_summary"),
  isMock: integer("is_mock", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

// ---------------------------------------------------------------------------
// Messenger
// ---------------------------------------------------------------------------

export const conversations = sqliteTable("conversations", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // candidate | team
  candidateId: text("candidate_id").references(() => candidates.id, {
    onDelete: "cascade",
  }),
  title: text("title"),
  lastMessageAt: integer("last_message_at", { mode: "timestamp" }),
  ...timestamps,
});

export const messages = sqliteTable("messages", {
  id: id(),
  conversationId: text("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  senderType: text("sender_type").notNull(), // user | candidate | system
  senderId: text("sender_id"),
  body: text("body").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// Onboarding
// ---------------------------------------------------------------------------

export const onboardingFlows = sqliteTable("onboarding_flows", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: text("status").notNull().default("draft"), // draft | published | inactive
  steps: text("steps").notNull().default("[]"), // JSON array
  ...timestamps,
});

export const onboardingInstances = sqliteTable("onboarding_instances", {
  id: id(),
  flowId: text("flow_id")
    .notNull()
    .references(() => onboardingFlows.id, { onDelete: "cascade" }),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  currentStep: integer("current_step").notNull().default(0),
  status: text("status").notNull().default("in_progress"),
  startedAt: integer("started_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

export const onboardingForms = sqliteTable("onboarding_forms", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  fields: text("fields").notNull().default("[]"), // JSON
  ...timestamps,
});

export const documents = sqliteTable("documents", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  candidateId: text("candidate_id").references(() => candidates.id, {
    onDelete: "cascade",
  }),
  name: text("name").notNull(),
  fileUrl: text("file_url"),
  status: text("status").notNull().default("pending"), // pending | signed | rejected
  requestedAt: integer("requested_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
  completedAt: integer("completed_at", { mode: "timestamp" }),
});

// ---------------------------------------------------------------------------
// Settings / platform
// ---------------------------------------------------------------------------

export const apiKeys = sqliteTable("api_keys", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  prefix: text("prefix").notNull(),
  hashedKey: text("hashed_key").notNull(),
  status: text("status").notNull().default("active"),
  lastUsedAt: integer("last_used_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const integrationSettings = sqliteTable("integration_settings", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // llm | twilio | video | email | codeexec
  configJson: text("config_json").notNull().default("{}"),
  ...timestamps,
});

export const activityEvents = sqliteTable("activity_events", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // voice | video | assessment | job | candidate | onboarding
  message: text("message").notNull(),
  relatedId: text("related_id"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const usageCounters = sqliteTable("usage_counters", {
  id: id(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  metric: text("metric").notNull(),
  // activeJobs | assessments | prescreening | resumeScoring | videoCall | voiceCall
  used: integer("used").notNull().default(0),
  limit: integer("limit").notNull().default(0),
  periodEnd: integer("period_end", { mode: "timestamp" }),
});

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const companiesRelations = relations(companies, ({ many }) => ({
  users: many(users),
  jobs: many(jobs),
  candidates: many(candidates),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, {
    fields: [jobs.companyId],
    references: [companies.id],
  }),
  jobCandidates: many(jobCandidates),
  automations: many(jobAutomations),
}));

export const jobAutomationsRelations = relations(jobAutomations, ({ one, many }) => ({
  job: one(jobs, { fields: [jobAutomations.jobId], references: [jobs.id] }),
  runs: many(automationRuns),
}));

export const candidatesRelations = relations(candidates, ({ many }) => ({
  jobCandidates: many(jobCandidates),
  assessmentInvites: many(assessmentInvites),
}));

export const testsRelations = relations(tests, ({ many }) => ({
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  test: one(tests, { fields: [questions.testId], references: [tests.id] }),
}));

export const assessmentsRelations = relations(assessments, ({ many }) => ({
  assessmentTests: many(assessmentTests),
  invites: many(assessmentInvites),
}));
