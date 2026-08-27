"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function JobTabs({ jobId }: { jobId: string }) {
  const pathname = usePathname();
  const tabs = [
    { label: "Candidates", href: `/jobs/${jobId}` },
    { label: "Job Details", href: `/jobs/${jobId}/details` },
    { label: "Job Settings", href: `/jobs/${jobId}/settings` },
    { label: "Automation", href: `/jobs/${jobId}/automation` },
  ];

  return (
    <div className="flex gap-6 border-b border-border bg-surface px-8">
      {tabs.map((t) => {
        const active =
          t.label === "Job Settings"
            ? pathname.startsWith(t.href)
            : pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "border-b-2 px-1 py-3 text-sm font-medium transition",
              active
                ? "border-brand-500 text-brand-600"
                : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
