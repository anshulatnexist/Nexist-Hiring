"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { OPERATOR_LABELS, type ConditionOperator } from "@/lib/automation-graph-constants";
import { cn } from "@/lib/utils";

const OPERATORS: ConditionOperator[] = ["gte", "lte", "gt", "lt", "eq"];

export function ConditionModal({
  scoreLabel,
  initialOperator,
  initialValue,
  onSave,
  onRemove,
  onClose,
}: {
  scoreLabel: string;
  initialOperator: ConditionOperator | null;
  initialValue: number | null;
  onSave: (operator: ConditionOperator, value: number) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [operator, setOperator] = useState<ConditionOperator>(initialOperator ?? "gte");
  const [value, setValue] = useState(initialValue ?? 40);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">Condition</h3>
          <button onClick={onClose} className="text-muted hover:text-foreground">
            <X size={18} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              setOperator("gte");
              setValue(40);
            }}
            className={cn(
              "rounded-lg border-2 py-2 text-center text-sm font-semibold",
              operator === "gte" && value === 40
                ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                : "border-border text-muted hover:border-emerald-200",
            )}
          >
            Pass
            <span className="block text-xs font-normal">≥ 40%</span>
          </button>
          <button
            onClick={() => {
              setOperator("lte");
              setValue(20);
            }}
            className={cn(
              "rounded-lg border-2 py-2 text-center text-sm font-semibold",
              operator === "lte" && value === 20
                ? "border-rose-300 bg-rose-50 text-accent-rose"
                : "border-border text-muted hover:border-rose-200",
            )}
          >
            Fail
            <span className="block text-xs font-normal">≤ 20%</span>
          </button>
        </div>

        <div className="mb-3">
          <label className="mb-1 block text-xs font-medium text-muted">Field</label>
          <input
            disabled
            value={scoreLabel}
            className="w-full rounded-lg border border-border bg-gray-50 px-3 py-2 text-sm text-muted"
          />
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Condition</label>
            <select
              value={operator}
              onChange={(e) => setOperator(e.target.value as ConditionOperator)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              {OPERATORS.map((op) => (
                <option key={op} value={op}>
                  {OPERATOR_LABELS[op]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Score %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={value}
              onChange={(e) => setValue(Number(e.target.value) || 0)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <p className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-muted">
          When {scoreLabel} {OPERATOR_LABELS[operator]} {value}%, run this action
        </p>

        <div className="flex gap-2">
          <button
            onClick={onRemove}
            className="rounded-lg border border-accent-rose px-4 py-2 text-sm font-semibold text-accent-rose hover:bg-rose-50"
          >
            Remove link
          </button>
          <div className="flex-1" />
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={() => onSave(operator, value)}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
