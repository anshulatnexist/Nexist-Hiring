import Link from "next/link";
import { db } from "@/db";
import { tests, questions, jobs } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { TestLibraryClient } from "./library-client";

export default async function TestLibraryPage(props: PageProps<"/assessments/library">) {
  const user = await requireUser();
  const searchParams = await props.searchParams;
  const type = (searchParams.type as string) ?? "mcq";

  const globalTests = await db.query.tests.findMany({
    where: and(eq(tests.isGlobal, true), eq(tests.type, type)),
  });

  const withCounts = await Promise.all(
    globalTests.map(async (t) => {
      const [{ value }] = await db
        .select({ value: count() })
        .from(questions)
        .where(eq(questions.testId, t.id));
      return { ...t, questionCount: value };
    }),
  );

  const companyJobs = await db.query.jobs.findMany({ where: eq(jobs.companyId, user.companyId) });

  return (
    <>
      <PageHeader title="Gappeo-style Test Library" subtitle="Original question sets by skill category" />
      <div className="border-b border-border bg-surface px-8">
        <div className="flex gap-6">
          {[
            { key: "mcq", label: "MCQ" },
            { key: "coding", label: "Coding" },
            { key: "psychometric", label: "Psychometric" },
          ].map((t) => (
            <Link
              key={t.key}
              href={`/assessments/library?type=${t.key}`}
              className={
                "border-b-2 px-1 py-3 text-sm font-medium " +
                (type === t.key
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-muted hover:text-foreground")
              }
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="p-8 pb-24">
        <TestLibraryClient tests={withCounts} jobs={companyJobs} />
      </div>
    </>
  );
}
