"use client";

import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";
import { OPERATOR_SYMBOLS, type ConditionOperator } from "@/lib/automation-graph-constants";

export interface AutomationEdgeData extends Record<string, unknown> {
  conditionOperator: ConditionOperator | null;
  conditionValue: number | null;
  onConfigure: (id: string) => void;
}

export function ConditionEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
}: EdgeProps & { data: AutomationEdgeData }) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const hasCondition = data.conditionOperator != null && data.conditionValue != null;
  const isReject = hasCondition && data.conditionOperator !== "gte" && data.conditionOperator !== "gt";

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          stroke: hasCondition ? (isReject ? "var(--accent-rose)" : "#10b981") : "#a78bfa",
          strokeWidth: 2,
        }}
      />
      <EdgeLabelRenderer>
        <button
          onClick={(e) => {
            e.stopPropagation();
            data.onConfigure(id);
          }}
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: "all",
          }}
          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm ${
            hasCondition
              ? isReject
                ? "border-rose-200 bg-rose-50 text-accent-rose"
                : "border-emerald-200 bg-emerald-50 text-emerald-600"
              : "border-violet-200 bg-violet-50 text-violet-600"
          }`}
        >
          {hasCondition
            ? `${OPERATOR_SYMBOLS[data.conditionOperator as ConditionOperator]} ${data.conditionValue}%`
            : "Waits for event"}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

export const edgeTypes = { condition: ConditionEdge };
