import { db } from "./index";
import * as s from "./schema";

// Global test library — originally authored content. Shared by the demo seed
// (db:seed) and the production bootstrap (db:bootstrap). Inserts only global
// tests (isGlobal: true), not tied to any company.
export async function seedTestLibrary() {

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


  return { jsTest };
}
