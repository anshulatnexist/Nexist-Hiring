import { db } from "./index";
import * as s from "./schema";
import bcrypt from "bcryptjs";

const ADMIN_EMAIL = "support@nexist.com.au";
const ADMIN_PASSWORD = "NexistHire#2026";

async function main() {
  console.log("Seeding Nexist Hire...");

  // -------------------------------------------------------------------
  // Company + Users
  // -------------------------------------------------------------------
  const [company] = await db
    .insert(s.companies)
    .values({ name: "Nexist", slug: "nexist", plan: "internal" })
    .returning();

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const [admin] = await db
    .insert(s.users)
    .values({
      companyId: company.id,
      name: "Nexist Admin",
      email: ADMIN_EMAIL,
      passwordHash,
      role: "admin",
      avatarColor: "#5b63d3",
    })
    .returning();

  const [recruiter] = await db
    .insert(s.users)
    .values({
      companyId: company.id,
      name: "Priya Nair",
      email: "priya@nexist.com.au",
      passwordHash: await bcrypt.hash("Recruiter#2026", 10),
      role: "recruiter",
      avatarColor: "#11a897",
    })
    .returning();

  // -------------------------------------------------------------------
  // Jobs
  // -------------------------------------------------------------------
  const jobDefs = [
    {
      title: "Senior Frontend Engineer",
      department: "Engineering",
      location: "Melbourne, AU (Hybrid)",
      status: "active",
      description:
        "## About the role\nWe're looking for a Senior Frontend Engineer to help build the next generation of Nexist's customer-facing products.\n\n## Responsibilities\n- Own the architecture of key frontend surfaces\n- Mentor mid-level engineers\n- Partner closely with design and product\n\n## Requirements\n- 5+ years building production React applications\n- Strong TypeScript fundamentals\n- Experience with performance optimisation",
    },
    {
      title: "Customer Success Manager",
      department: "Customer Success",
      location: "Remote (AU)",
      status: "active",
      description:
        "## About the role\nManage a portfolio of Nexist's key accounts, driving retention and expansion.\n\n## Responsibilities\n- Own renewal and expansion targets for your book of business\n- Run quarterly business reviews\n- Advocate for customers internally\n\n## Requirements\n- 3+ years in a customer success or account management role\n- Excellent written and verbal communication",
    },
    {
      title: "Data Analyst",
      department: "Operations",
      location: "Sydney, AU",
      status: "active",
      description:
        "## About the role\nTurn Nexist's operational data into decisions leadership can act on.\n\n## Responsibilities\n- Build and maintain dashboards\n- Partner with stakeholders on ad-hoc analysis\n- Improve data quality across source systems\n\n## Requirements\n- Strong SQL\n- Experience with a BI tool (Looker, Power BI, or similar)",
    },
    {
      title: "Product Designer",
      department: "Design",
      location: "Melbourne, AU (Hybrid)",
      status: "draft",
      description:
        "## About the role\nShape the end-to-end experience of Nexist's core product.\n\n## Responsibilities\n- Lead design for a product area end to end\n- Run user research and usability testing\n- Contribute to the design system\n\n## Requirements\n- A portfolio showing shipped B2B SaaS work\n- Comfortable working directly with engineers",
    },
    {
      title: "Support Engineer",
      department: "Support",
      location: "Remote (AU)",
      status: "closed",
      description:
        "## About the role\nBe the first line of technical support for Nexist customers.\n\n## Responsibilities\n- Triage and resolve inbound technical tickets\n- Write and maintain help centre articles\n- Escalate product bugs with clear repro steps\n\n## Requirements\n- 2+ years in a technical support role\n- Basic SQL and API debugging skills",
    },
  ];

  const jobs = [];
  for (const def of jobDefs) {
    const [job] = await db
      .insert(s.jobs)
      .values({ companyId: company.id, createdById: admin.id, jobType: "Full Time", ...def })
      .returning();
    jobs.push(job);
  }

  // -------------------------------------------------------------------
  // Candidates
  // -------------------------------------------------------------------
  const candidateDefs = [
    { name: "Amelia Chen", email: "amelia.chen@example.com", phone: "+61 412 000 111", designation: "Frontend Engineer", skills: ["React", "TypeScript", "CSS", "Next.js"] },
    { name: "Jordan Blake", email: "jordan.blake@example.com", phone: "+61 412 000 112", designation: "Frontend Engineer", skills: ["React", "JavaScript", "Redux"] },
    { name: "Priya Sharma", email: "priya.sharma@example.com", phone: "+61 412 000 113", designation: "Customer Success Manager", skills: ["Account Management", "Salesforce", "Communication"] },
    { name: "Marcus Webb", email: "marcus.webb@example.com", phone: "+61 412 000 114", designation: "Customer Success Manager", skills: ["Onboarding", "Renewals", "Zendesk"] },
    { name: "Isabella Rossi", email: "isabella.rossi@example.com", phone: "+61 412 000 115", designation: "Data Analyst", skills: ["SQL", "Power BI", "Python"] },
    { name: "Noah Kim", email: "noah.kim@example.com", phone: "+61 412 000 116", designation: "Data Analyst", skills: ["SQL", "Excel", "Tableau"] },
    { name: "Grace O'Sullivan", email: "grace.osullivan@example.com", phone: "+61 412 000 117", designation: "Product Designer", skills: ["Figma", "User Research", "Prototyping"] },
    { name: "Ethan Walsh", email: "ethan.walsh@example.com", phone: "+61 412 000 118", designation: "Support Engineer", skills: ["SQL", "API Debugging", "Zendesk"] },
    { name: "Sofia Martins", email: "sofia.martins@example.com", phone: "+61 412 000 119", designation: "Frontend Engineer", skills: ["Vue", "JavaScript", "Accessibility"] },
    { name: "Liam Fitzgerald", email: "liam.fitzgerald@example.com", phone: "+61 412 000 120", designation: "Support Engineer", skills: ["Troubleshooting", "SQL", "Communication"] },
    { name: "Zara Ahmed", email: "zara.ahmed@example.com", phone: "+61 412 000 121", designation: "Data Analyst", skills: ["Python", "SQL", "Statistics"] },
    { name: "Ryan Thompson", email: "ryan.thompson@example.com", phone: "+61 412 000 122", designation: "Product Designer", skills: ["Figma", "Design Systems"] },
    { name: "Chloe Nguyen", email: "chloe.nguyen@example.com", phone: "+61 412 000 123", designation: "Frontend Engineer", skills: ["React", "GraphQL", "TypeScript"] },
    { name: "Daniel Cohen", email: "daniel.cohen@example.com", phone: "+61 412 000 124", designation: "Customer Success Manager", skills: ["Renewals", "Communication", "HubSpot"] },
    { name: "Mia Anderson", email: "mia.anderson@example.com", phone: "+61 412 000 125", designation: "Support Engineer", skills: ["Zendesk", "API Debugging"] },
  ];

  const candidates = [];
  for (const def of candidateDefs) {
    const [c] = await db
      .insert(s.candidates)
      .values({ companyId: company.id, source: "manual", ...def, skills: JSON.stringify(def.skills) })
      .returning();
    candidates.push(c);
  }

  const [list] = await db.insert(s.candidateLists).values({ companyId: company.id, name: "My First List" }).returning();
  await db.insert(s.candidateListMembers).values(candidates.map((c) => ({ listId: list.id, candidateId: c.id })));

  // Pipeline: attach the first ~10 candidates to relevant jobs at varied stages
  const stages = ["applied", "shortlisted", "screening", "interview", "offer"];
  const feJob = jobs[0], csmJob = jobs[1], daJob = jobs[2], pdJob = jobs[3], seJob = jobs[4];
  const pipelineDefs: [typeof jobs[number], typeof candidates[number], string][] = [
    [feJob, candidates[0], "interview"],
    [feJob, candidates[1], "shortlisted"],
    [feJob, candidates[8], "applied"],
    [feJob, candidates[12], "screening"],
    [csmJob, candidates[2], "offer"],
    [csmJob, candidates[3], "interview"],
    [csmJob, candidates[13], "applied"],
    [daJob, candidates[4], "shortlisted"],
    [daJob, candidates[5], "applied"],
    [daJob, candidates[10], "interview"],
    [pdJob, candidates[6], "applied"],
    [pdJob, candidates[11], "shortlisted"],
    [seJob, candidates[7], "interview"],
    [seJob, candidates[9], "applied"],
    [seJob, candidates[14], "screening"],
  ];
  for (const [job, candidate, stage] of pipelineDefs) {
    await db.insert(s.jobCandidates).values({ jobId: job.id, candidateId: candidate.id, stage });
  }
  void stages;

  // -------------------------------------------------------------------
  // Global test library — originally authored content
  // -------------------------------------------------------------------

  // Flagship MCQ tests with real, originally-written questions.
  const [jsTest] = await db
    .insert(s.tests)
    .values({ name: "JavaScript Fundamentals", type: "mcq", category: "Coding and App Development", level: "Beginner", durationMins: 15, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: jsTest.id, prompt: "Which keyword declares a block-scoped variable in JavaScript?", type: "single", options: JSON.stringify(["var", "let", "global", "def"]), correctAnswer: JSON.stringify("let"), points: 1, order: 1 },
    { testId: jsTest.id, prompt: "What does `Array.prototype.map` return?", type: "single", options: JSON.stringify(["A new array", "The original array mutated", "undefined", "A single value"]), correctAnswer: JSON.stringify("A new array"), points: 1, order: 2 },
    { testId: jsTest.id, prompt: "Which of these are truthy in JavaScript?", type: "single", options: JSON.stringify(["0", "\"\" (empty string)", "\"0\" (string)", "null"]), correctAnswer: JSON.stringify("\"0\" (string)"), points: 1, order: 3 },
    { testId: jsTest.id, prompt: "What does `===` check that `==` does not?", type: "single", options: JSON.stringify(["Type", "Value", "Reference", "Nothing, they're identical"]), correctAnswer: JSON.stringify("Type"), points: 1, order: 4 },
    { testId: jsTest.id, prompt: "Which method converts a JSON string into a JS object?", type: "single", options: JSON.stringify(["JSON.parse", "JSON.stringify", "Object.assign", "JSON.toObject"]), correctAnswer: JSON.stringify("JSON.parse"), points: 1, order: 5 },
  ]);

  const [sqlTest] = await db
    .insert(s.tests)
    .values({ name: "SQL Basics", type: "mcq", category: "Data & Analytics", level: "Beginner", durationMins: 15, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: sqlTest.id, prompt: "Which clause filters rows before grouping?", type: "single", options: JSON.stringify(["WHERE", "HAVING", "GROUP BY", "ORDER BY"]), correctAnswer: JSON.stringify("WHERE"), points: 1, order: 1 },
    { testId: sqlTest.id, prompt: "Which JOIN returns only matching rows from both tables?", type: "single", options: JSON.stringify(["LEFT JOIN", "INNER JOIN", "FULL OUTER JOIN", "CROSS JOIN"]), correctAnswer: JSON.stringify("INNER JOIN"), points: 1, order: 2 },
    { testId: sqlTest.id, prompt: "What does `COUNT(DISTINCT column)` do?", type: "single", options: JSON.stringify(["Counts unique non-null values", "Counts all rows", "Sums the column", "Counts NULLs only"]), correctAnswer: JSON.stringify("Counts unique non-null values"), points: 1, order: 3 },
    { testId: sqlTest.id, prompt: "Which keyword removes duplicate rows from a result set?", type: "single", options: JSON.stringify(["UNIQUE", "DISTINCT", "FILTER", "GROUP"]), correctAnswer: JSON.stringify("DISTINCT"), points: 1, order: 4 },
  ]);

  const [excelTest] = await db
    .insert(s.tests)
    .values({ name: "Microsoft Excel", type: "mcq", category: "Productivity Tools", level: "Beginner", durationMins: 15, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: excelTest.id, prompt: "Which function looks up a value in a table by matching a key column?", type: "single", options: JSON.stringify(["VLOOKUP", "SUMIF", "CONCAT", "ROUND"]), correctAnswer: JSON.stringify("VLOOKUP"), points: 1, order: 1 },
    { testId: excelTest.id, prompt: "What does pressing Ctrl+Shift+L do to a selected data range?", type: "single", options: JSON.stringify(["Applies filters", "Sorts A-Z", "Freezes panes", "Inserts a chart"]), correctAnswer: JSON.stringify("Applies filters"), points: 1, order: 2 },
    { testId: excelTest.id, prompt: "Which chart type is best for showing parts of a whole?", type: "single", options: JSON.stringify(["Pie chart", "Line chart", "Scatter plot", "Histogram"]), correctAnswer: JSON.stringify("Pie chart"), points: 1, order: 3 },
  ]);

  const [commsTest] = await db
    .insert(s.tests)
    .values({ name: "Communication Skills", type: "mcq", category: "Soft Skills", level: "Beginner", durationMins: 10, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: commsTest.id, prompt: "A customer is frustrated and raising their voice. What's the best first response?", type: "single", options: JSON.stringify(["Acknowledge their frustration and listen", "Match their tone to show empathy", "Transfer them immediately", "Explain company policy first"]), correctAnswer: JSON.stringify("Acknowledge their frustration and listen"), points: 1, order: 1 },
    { testId: commsTest.id, prompt: "Which is the clearest way to deliver critical feedback?", type: "single", options: JSON.stringify(["Specific, timely, and focused on behaviour", "Vague, general, delivered publicly", "Only in writing, never in person", "Delayed until the annual review"]), correctAnswer: JSON.stringify("Specific, timely, and focused on behaviour"), points: 1, order: 2 },
  ]);

  const [pmTest] = await db
    .insert(s.tests)
    .values({ name: "Project Management Basics", type: "mcq", category: "Business & Management", level: "Beginner", durationMins: 15, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: pmTest.id, prompt: "What does the critical path in a project schedule represent?", type: "single", options: JSON.stringify(["The longest sequence of dependent tasks", "The cheapest set of tasks", "Tasks assigned to the project lead", "Optional tasks that can be dropped"]), correctAnswer: JSON.stringify("The longest sequence of dependent tasks"), points: 1, order: 1 },
    { testId: pmTest.id, prompt: "In Agile, what is the purpose of a retrospective?", type: "single", options: JSON.stringify(["Reflect on the last iteration and improve", "Plan the next sprint's scope", "Demo finished work to stakeholders", "Estimate story points"]), correctAnswer: JSON.stringify("Reflect on the last iteration and improve"), points: 1, order: 2 },
  ]);

  // Additional MCQ catalogue entries (breadth, no authored questions yet — same
  // pattern real platforms use before content is fully populated per category).
  const mcqCategories = [
    ["React", "Coding and App Development", "Advanced"],
    ["Node.js", "Coding and App Development", "Advanced"],
    ["Digital Marketing", "Marketing", "Beginner"],
    ["SEO Fundamentals", "Marketing", "Beginner"],
    ["Sales Negotiation", "Sales", "Advanced"],
    ["HR Policies", "Human Resources", "Beginner"],
    ["Accounting Basics", "Finance", "Beginner"],
    ["Cloud Computing (AWS)", "Coding and App Development", "Advanced"],
    ["Cybersecurity Fundamentals", "Coding and App Development", "Advanced"],
    ["UI/UX Principles", "Design Tools", "Beginner"],
    ["Adobe Photoshop", "Design Tools", "Beginner"],
    ["Data Structures & Algorithms", "Coding and App Development", "Advanced"],
    ["Business Writing", "Soft Skills", "Beginner"],
    ["Time Management", "Soft Skills", "Beginner"],
    ["Google Analytics", "Marketing", "Beginner"],
    ["Customer Service", "Soft Skills", "Beginner"],
    ["Supply Chain Basics", "Operations", "Beginner"],
    ["Microsoft PowerPoint", "Productivity Tools", "Beginner"],
  ] as const;
  for (const [name, category, level] of mcqCategories) {
    await db.insert(s.tests).values({ name, type: "mcq", category, level, durationMins: level === "Advanced" ? 25 : 15, isGlobal: true });
  }

  // Coding tests — a broad language catalogue, two with a live sample question.
  const [jsCodingTest] = await db
    .insert(s.tests)
    .values({ name: "JavaScript", type: "coding", category: "Coding Language", level: "Beginner", language: "JavaScript", durationMins: 20, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: jsCodingTest.id, prompt: "Write a function `sum(a, b)` that returns the sum of two numbers, and log sum(2, 3) to the console.", type: "code", options: JSON.stringify([]), points: 5, order: 1 },
  ]);

  const [pyCodingTest] = await db
    .insert(s.tests)
    .values({ name: "Python", type: "coding", category: "Coding Language", level: "Beginner", language: "Python", durationMins: 20, isGlobal: true })
    .returning();
  await db.insert(s.questions).values([
    { testId: pyCodingTest.id, prompt: "Write a function `is_even(n)` that returns True if n is even.", type: "code", options: JSON.stringify([]), points: 5, order: 1 },
  ]);

  const otherLanguages = [
    "TypeScript", "Java", "C++", "C#", "Go", "Ruby", "PHP", "Rust", "Kotlin",
    "Swift", "SQL (MySQL)", "Scala", "Perl", "R", "Bash",
  ];
  for (const lang of otherLanguages) {
    for (const level of ["Beginner", "Advanced"] as const) {
      await db.insert(s.tests).values({
        name: lang,
        type: "coding",
        category: "Coding Language",
        level,
        language: lang,
        durationMins: level === "Advanced" ? 30 : 20,
        isGlobal: true,
      });
    }
  }

  // Psychometric tests — originally written items (Big Five is a public-domain
  // trait model; MBTI is trademarked so we do NOT reproduce it — instead we
  // offer an original "Work Style Preferences" instrument).
  const [bigFive] = await db
    .insert(s.tests)
    .values({ name: "Big Five Personality Test", type: "psychometric", category: "Personality and Culture", level: "Advanced", durationMins: 20, isGlobal: true })
    .returning();
  const likertScale = ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"];
  const bigFiveItems = [
    "I enjoy coming up with new ideas and creative solutions.",
    "I keep my workspace and schedule well organised.",
    "I feel energised after spending time with a group of people.",
    "I try to see things from others' points of view before responding.",
    "I stay calm under pressure rather than getting anxious.",
    "I like exploring topics outside my usual area of expertise.",
    "I follow through on commitments even when the work becomes tedious.",
    "I'm comfortable starting conversations with people I don't know.",
    "I prioritise team harmony over winning an argument.",
    "Setbacks tend to affect my mood for a while before I bounce back.",
  ];
  await db.insert(s.questions).values(
    bigFiveItems.map((prompt, i) => ({
      testId: bigFive.id,
      prompt,
      type: "likert",
      options: JSON.stringify(likertScale),
      points: 1,
      order: i + 1,
    })),
  );

  const [workStyle] = await db
    .insert(s.tests)
    .values({ name: "Work Style Preferences", type: "psychometric", category: "Personality and Culture", level: "Advanced", durationMins: 15, isGlobal: true })
    .returning();
  const workStyleItems = [
    "I do my best thinking alone before bringing ideas to a group.",
    "I prefer clear, detailed instructions over open-ended briefs.",
    "I'd rather ship an imperfect version quickly than wait for it to be perfect.",
    "I make decisions by weighing data over gut instinct.",
    "I prefer a steady, predictable workload over a highly variable one.",
    "I actively seek out feedback rather than waiting for a review cycle.",
    "I'm energised by ambiguous problems with no clear playbook.",
    "I'd rather specialise deeply in one area than work broadly across many.",
  ];
  await db.insert(s.questions).values(
    workStyleItems.map((prompt, i) => ({
      testId: workStyle.id,
      prompt,
      type: "likert",
      options: JSON.stringify(likertScale),
      points: 1,
      order: i + 1,
    })),
  );

  // -------------------------------------------------------------------
  // A sample assessment + invites (with a couple completed, scored)
  // -------------------------------------------------------------------
  const [assessment] = await db
    .insert(s.assessments)
    .values({
      companyId: company.id,
      jobId: feJob.id,
      name: "Senior Frontend Engineer Assessment",
      durationMins: jsTest.durationMins,
      createdById: admin.id,
    })
    .returning();
  await db.insert(s.assessmentTests).values({ assessmentId: assessment.id, testId: jsTest.id });

  const inviteCandidates = [candidates[0], candidates[1], candidates[8], candidates[12]];
  for (const [i, candidate] of inviteCandidates.entries()) {
    const completed = i < 2;
    const [invite] = await db
      .insert(s.assessmentInvites)
      .values({
        assessmentId: assessment.id,
        candidateId: candidate.id,
        token: `demo-token-${candidate.id}`,
        status: completed ? "completed" : "invited",
        totalScore: completed ? 4 : null,
        maxScore: completed ? 5 : null,
        percentage: completed ? 80 : null,
        completedAt: completed ? new Date() : null,
      })
      .returning();
    void invite;
  }

  // -------------------------------------------------------------------
  // Voice + video interviews (mock/completed, for dashboard flavour)
  // -------------------------------------------------------------------
  await db.insert(s.voiceInterviews).values({
    companyId: company.id,
    jobId: feJob.id,
    candidateId: candidates[0].id,
    status: "completed",
    phoneNumber: candidates[0].phone,
    scheduledAt: new Date(Date.now() - 3600_000),
    isMock: true,
    aiScore: 78,
    aiSummary: "Strong communicator with directly relevant React experience. Recommended for next round.",
    transcript: JSON.stringify([
      { role: "interviewer", text: "Hi Amelia, thanks for joining this screening call for the Senior Frontend Engineer role." },
      { role: "candidate", text: "Happy to be here!" },
    ]),
    durationSec: 240,
  });
  await db.insert(s.videoInterviews).values({
    companyId: company.id,
    jobId: csmJob.id,
    candidateId: candidates[2].id,
    status: "completed",
    scheduledAt: new Date(Date.now() - 7200_000),
    roomUrl: "https://mock-video.local/room/demo",
    isMock: true,
    aiScore: 85,
    aiSummary: "Excellent stakeholder-management stories with concrete outcomes. Strong hire signal.",
    transcript: JSON.stringify([
      { role: "interviewer", text: "Welcome Priya, let's talk through your CSM background." },
      { role: "candidate", text: "Thanks — excited to chat." },
    ]),
  });

  // -------------------------------------------------------------------
  // Onboarding
  // -------------------------------------------------------------------
  const [flow] = await db
    .insert(s.onboardingFlows)
    .values({
      companyId: company.id,
      name: "Standard New Hire",
      status: "published",
      steps: JSON.stringify([
        "Send welcome email",
        "Sign offer letter",
        "Submit ID & bank details",
        "IT equipment setup",
        "Meet the team",
      ]),
    })
    .returning();
  await db.insert(s.onboardingInstances).values({ flowId: flow.id, candidateId: candidates[2].id, currentStep: 2, status: "in_progress" });

  await db.insert(s.onboardingForms).values({
    companyId: company.id,
    name: "New Hire Details",
    fields: JSON.stringify(["Full legal name", "Bank account details", "Emergency contact", "Start date", "Superannuation fund"]),
  });

  await db.insert(s.documents).values([
    { companyId: company.id, candidateId: candidates[2].id, name: "Signed offer letter", status: "signed", completedAt: new Date() },
    { companyId: company.id, candidateId: candidates[2].id, name: "Proof of right to work", status: "pending" },
  ]);

  // -------------------------------------------------------------------
  // Usage counters + activity feed
  // -------------------------------------------------------------------
  await db.insert(s.usageCounters).values([
    { companyId: company.id, metric: "activeJobs", used: jobDefs.filter((j) => j.status === "active").length, limit: 20 },
    { companyId: company.id, metric: "assessments", used: inviteCandidates.length, limit: 400 },
    { companyId: company.id, metric: "prescreening", used: 3, limit: 400 },
    { companyId: company.id, metric: "resumeScoring", used: candidates.length, limit: 800 },
    { companyId: company.id, metric: "voiceCall", used: 1, limit: 40 },
    { companyId: company.id, metric: "videoCall", used: 1, limit: 5 },
  ]);

  const activityMessages: [string, string][] = [
    ["job", `Job "${feJob.title}" was created`],
    ["candidate", `${candidates[0].name} was added to Candidates`],
    ["voice", `Voice call completed for ${candidates[0].name} for job ${feJob.title}`],
    ["video", `Video interview completed for ${candidates[2].name} for job ${csmJob.title}`],
    ["assessment", `Assessment "${assessment.name}" was created`],
    ["assessment", `${inviteCandidates.length} candidate(s) invited to "${assessment.name}"`],
    ["onboarding", `${candidates[2].name} started onboarding`],
  ];
  for (const [type, message] of activityMessages) {
    await db.insert(s.activityEvents).values({ companyId: company.id, type, message });
  }

  console.log("\nSeed complete.\n");
  console.log("Log in with:");
  console.log(`  Email:    ${ADMIN_EMAIL}`);
  console.log(`  Password: ${ADMIN_PASSWORD}`);
  console.log(`\n  (Second user) ${recruiter.email} / Recruiter#2026`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
