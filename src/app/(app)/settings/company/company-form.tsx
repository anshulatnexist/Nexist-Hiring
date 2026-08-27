"use client";

import { useState, useTransition } from "react";
import { updateCompanyProfileAction } from "@/actions/settings";

export function CompanyForm({ name, slug }: { name: string; slug: string }) {
  const [n, setN] = useState(name);
  const [s, setS] = useState(slug);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  return (
    <div className="card max-w-lg space-y-4 p-6">
      <div>
        <label className="mb-1 block text-sm font-medium">Company name</label>
        <input
          value={n}
          onChange={(e) => setN(e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Career page slug</label>
        <div className="flex items-center overflow-hidden rounded-lg border border-border">
          <span className="bg-gray-50 px-3 py-2 text-xs text-muted">nexisthire.app/careers/</span>
          <input
            value={s}
            onChange={(e) => setS(e.target.value)}
            className="flex-1 px-2 py-2 text-sm outline-none"
          />
        </div>
      </div>
      <button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await updateCompanyProfileAction({ name: n, slug: s });
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
          })
        }
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {pending ? "Saving..." : saved ? "Saved!" : "Save Changes"}
      </button>
    </div>
  );
}
