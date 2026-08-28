import { cn } from "@/lib/utils";

/** Small circular score gauge, colour-banded — mirrors Gappeo's "Resume Score" ring. */
export function FitScoreBadge({ score, size = 32 }: { score: number | null; size?: number }) {
  if (score == null) {
    return <span className="text-xs text-muted">—</span>;
  }

  const tone =
    score >= 80
      ? "border-emerald-500 text-emerald-600"
      : score >= 60
        ? "border-brand-500 text-brand-600"
        : score >= 40
          ? "border-amber-500 text-amber-600"
          : "border-accent-rose text-accent-rose";

  return (
    <div
      className={cn("flex items-center justify-center rounded-full border-2 text-xs font-bold", tone)}
      style={{ width: size, height: size }}
      title={`Fit score: ${Math.round(score)}/100`}
    >
      {Math.round(score)}
    </div>
  );
}
