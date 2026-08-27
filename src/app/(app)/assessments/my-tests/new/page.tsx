import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/session";
import { NewTestForm } from "./new-test-form";

export default async function NewTestPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="New Test" subtitle="Author a custom MCQ, coding, or psychometric test" />
      <div className="p-8">
        <NewTestForm />
      </div>
    </>
  );
}
