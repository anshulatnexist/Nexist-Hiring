"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  UserPlus,
  ClipboardCheck,
  Phone,
  Video,
  CheckSquare,
  Star,
  UserCheck,
  XCircle,
  PauseCircle,
  Mail,
  RefreshCw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TRIGGER_MAP, ACTION_MAP, NO_CONFIG_ACTIONS, type NodeKind } from "@/lib/automation-graph-constants";

const ICONS: Record<NodeKind, React.ElementType> = {
  candidate_created: UserPlus,
  pre_screen_completed: ClipboardCheck,
  voice_call_completed: Phone,
  candidate_assessment_completed: CheckSquare,
  video_call_completed: Video,
  assign_voice_call: Phone,
  assign_video_call: Video,
  assign_pre_screening_stage: ClipboardCheck,
  assign_assessment_stage: CheckSquare,
  candidate_shortlisted: Star,
  candidate_hired: UserCheck,
  candidate_rejected: XCircle,
  candidate_on_hold: PauseCircle,
  send_email: Mail,
  update_hiring_status: RefreshCw,
};

export interface AutomationNodeData extends Record<string, unknown> {
  kind: NodeKind;
  config: Record<string, unknown>;
  onConfigure: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TriggerNode({ id, data, selected }: NodeProps & { data: AutomationNodeData }) {
  const def = TRIGGER_MAP[data.kind as keyof typeof TRIGGER_MAP];
  const Icon = ICONS[data.kind];
  return (
    <div
      className={cn(
        "group relative w-[190px] rounded-xl border-2 bg-white px-3 py-2.5 shadow-sm",
        selected ? "border-brand-500" : "border-violet-300",
      )}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-violet-400 !bg-violet-400" />
      <button
        onClick={(e) => {
          e.stopPropagation();
          data.onDelete(id);
        }}
        className="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-white text-muted shadow group-hover:flex hover:text-accent-rose"
      >
        <X size={12} />
      </button>
      <div className="flex items-start gap-2">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-violet-100 text-violet-600">
          <Icon size={13} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-violet-500">Trigger</p>
          <p className="text-xs font-semibold text-foreground">{def?.label ?? data.kind}</p>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-violet-400 !bg-violet-400" />
    </div>
  );
}

export function ActionNode({ id, data, selected }: NodeProps & { data: AutomationNodeData }) {
  const def = ACTION_MAP[data.kind as keyof typeof ACTION_MAP];
  const Icon = ICONS[data.kind];
  const needsConfig = !NO_CONFIG_ACTIONS.includes(data.kind as never);
  const configured = !needsConfig || Object.keys(data.config ?? {}).length > 0;

  return (
    <div
      className={cn(
        "group relative w-[190px] cursor-pointer rounded-xl border-2 bg-white px-3 py-2.5 shadow-sm",
        selected ? "border-brand-500" : "border-emerald-300",
      )}
      onClick={() => data.onConfigure(id)}
    >
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-emerald-400 !bg-emerald-400" />
      <button
        onClick={(e) => {
          e.stopPropagation();
          data.onDelete(id);
        }}
        className="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-white text-muted shadow group-hover:flex hover:text-accent-rose"
      >
        <X size={12} />
      </button>
      <div className="flex items-start gap-2">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
          <Icon size={13} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-500">Action</p>
          <p className="text-xs font-semibold text-foreground">{def?.label ?? data.kind}</p>
          <p className={cn("text-[10px]", configured ? "text-emerald-600" : "text-amber-600")}>
            {needsConfig ? (configured ? "✓ Configured" : "Needs setup") : " "}
          </p>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-emerald-400 !bg-emerald-400" />
    </div>
  );
}

export const nodeTypes = { trigger: TriggerNode, action: ActionNode };
