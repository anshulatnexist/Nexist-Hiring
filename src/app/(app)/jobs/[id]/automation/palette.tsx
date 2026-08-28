"use client";

import { useState } from "react";
import { TRIGGERS, ACTIONS, type NodeKind } from "@/lib/automation-graph-constants";
import { cn } from "@/lib/utils";

export function Palette({
  usedKinds,
  onAdd,
}: {
  usedKinds: Set<NodeKind>;
  onAdd: (nodeType: "trigger" | "action", kind: NodeKind) => void;
}) {
  const [tab, setTab] = useState<"triggers" | "actions">("triggers");
  const items = tab === "triggers" ? TRIGGERS : ACTIONS;

  return (
    <div className="flex w-64 shrink-0 flex-col border-r border-border bg-white">
      <div className="flex border-b border-border">
        {(["triggers", "actions"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 border-b-2 py-2.5 text-sm font-medium capitalize transition",
              tab === t ? "border-brand-500 text-brand-600" : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <p className="px-4 pt-3 text-xs text-muted">Click a block to add it to the canvas.</p>
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {items.map((item) => {
          const added = usedKinds.has(item.kind);
          return (
            <button
              key={item.kind}
              onClick={() => onAdd(tab === "triggers" ? "trigger" : "action", item.kind)}
              className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2.5 text-left hover:border-brand-300 hover:bg-brand-50/40"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted">{item.description}</p>
              </div>
              {added && tab === "triggers" && (
                <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-muted">
                  Added
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
