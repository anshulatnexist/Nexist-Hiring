import { integrationStatus, integrationLabels, type IntegrationKey } from "@/lib/integrations/config";
import { Badge } from "@/components/ui/badge";

export function IntegrationStatusPanel() {
  const keys = Object.keys(integrationLabels) as IntegrationKey[];
  return (
    <div className="card max-w-lg p-6">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Connected Services</h2>
      <p className="mb-4 text-xs text-muted">
        Set these as environment variables to move each feature from simulated to live.
      </p>
      <div className="space-y-3">
        {keys.map((k) => {
          const info = integrationLabels[k];
          const on = integrationStatus[k];
          return (
            <div key={k} className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">{info.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {info.envVars.join(", ")} — {info.docsHint}
                </p>
              </div>
              <Badge tone={on ? "green" : "amber"}>{on ? "Live" : "Simulated"}</Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}
