import { db } from "@/db";
import { onboardingForms } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { FormModal } from "./form-modal";

export default async function OnboardingFormsPage() {
  const user = await requireUser();
  const forms = await db.query.onboardingForms.findMany({ where: eq(onboardingForms.companyId, user.companyId) });

  return (
    <>
      <PageHeader title="Forms" subtitle="Collect structured information from new hires" action={<FormModal />} />
      <div className="grid grid-cols-2 gap-4 p-8">
        {forms.map((f) => {
          const fields: string[] = JSON.parse(f.fields || "[]");
          return (
            <div key={f.id} className="card p-5">
              <p className="mb-2 text-sm font-semibold">{f.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {fields.map((fl) => (
                  <span key={fl} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-muted">
                    {fl}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
        {forms.length === 0 && (
          <p className="col-span-2 py-16 text-center text-sm text-muted">No forms yet.</p>
        )}
      </div>
    </>
  );
}
