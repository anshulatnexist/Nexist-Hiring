import { cn } from "@/lib/utils";

export function StatCard({
  icon,
  label,
  value,
  tint = "brand",
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  tint?: "brand" | "teal" | "amber" | "rose";
}) {
  const tints: Record<string, string> = {
    brand: "bg-brand-50 text-brand-600",
    teal: "bg-teal-50 text-accent-teal",
    amber: "bg-amber-50 text-accent-amber",
    rose: "bg-rose-50 text-accent-rose",
  };
  return (
    <div className="card flex items-center gap-3 px-5 py-4">
      <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", tints[tint])}>
        {icon}
      </div>
      <div>
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="text-xl font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}
