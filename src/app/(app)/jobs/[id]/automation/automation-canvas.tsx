"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { nodeTypes, type AutomationNodeData } from "./nodes";
import { edgeTypes, type AutomationEdgeData } from "./edges";
import { Palette } from "./palette";
import { NodeConfigModal } from "./node-config-modal";
import { ConditionModal } from "./condition-modal";
import { saveAutomationGraphAction, toggleAutomationEnabledAction } from "@/actions/automation-graph";
import {
  TRIGGER_MAP,
  type GraphNode,
  type GraphEdge,
  type NodeKind,
  type ActionKind,
  type ConditionOperator,
} from "@/lib/automation-graph-constants";

type RunRow = {
  id: string;
  status: string;
  detail: string | null;
  createdAt: Date | null;
  nodeKind: string;
  candidateName: string;
};

function graphToFlow(nodes: GraphNode[], edges: GraphEdge[]) {
  const flowNodes: Node[] = nodes.map((n) => ({
    id: n.id,
    type: n.nodeType,
    position: { x: n.x, y: n.y },
    data: { kind: n.kind, config: n.config } as AutomationNodeData,
  }));
  const flowEdges: Edge[] = edges.map((e) => ({
    id: e.id,
    source: e.sourceNodeId,
    target: e.targetNodeId,
    type: "condition",
    data: { conditionOperator: e.conditionOperator, conditionValue: e.conditionValue } as AutomationEdgeData,
  }));
  return { flowNodes, flowEdges };
}

let localIdCounter = 0;
function newLocalId() {
  localIdCounter += 1;
  return `local-${Date.now()}-${localIdCounter}`;
}

function CanvasInner({
  jobId,
  initialGraph,
  runs,
}: {
  jobId: string;
  initialGraph: { nodes: GraphNode[]; edges: GraphEdge[]; enabled: boolean };
  runs: RunRow[];
}) {
  const { flowNodes: initFlowNodes, flowEdges: initFlowEdges } = useMemo(
    () => graphToFlow(initialGraph.nodes, initialGraph.edges),
    [initialGraph],
  );
  const [nodes, setNodes, onNodesChange] = useNodesState(initFlowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initFlowEdges);
  const [enabled, setEnabled] = useState(initialGraph.enabled);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [configuringNodeId, setConfiguringNodeId] = useState<string | null>(null);
  const [configuringEdgeId, setConfiguringEdgeId] = useState<string | null>(null);
  const { fitView } = useReactFlow();

  const markDirty = useCallback(() => setDirty(true), []);

  const handleDeleteNode = useCallback(
    (id: string) => {
      setNodes((nds) => nds.filter((n) => n.id !== id));
      setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
      markDirty();
    },
    [setNodes, setEdges, markDirty],
  );

  const handleConfigureNode = useCallback((id: string) => setConfiguringNodeId(id), []);
  const handleConfigureEdge = useCallback((id: string) => setConfiguringEdgeId(id), []);

  // Inject the callbacks into every node/edge's data (React Flow re-renders
  // nodes when their `data` object identity changes, so this stays cheap).
  const displayNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: { ...n.data, onConfigure: handleConfigureNode, onDelete: handleDeleteNode },
      })),
    [nodes, handleConfigureNode, handleDeleteNode],
  );
  const displayEdges = useMemo(
    () => edges.map((e) => ({ ...e, data: { ...e.data, onConfigure: handleConfigureEdge } })),
    [edges, handleConfigureEdge],
  );

  const usedKinds = useMemo(() => new Set(nodes.map((n) => n.data.kind as NodeKind)), [nodes]);

  function handleAddFromPalette(nodeType: "trigger" | "action", kind: NodeKind) {
    const id = newLocalId();
    const offset = nodes.length * 24;
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: nodeType,
        position: { x: 400 + (offset % 200), y: 80 + offset },
        data: { kind, config: {} } as AutomationNodeData,
      },
    ]);
    markDirty();
  }

  const onConnect = useCallback(
    (connection: Connection) => {
      const sourceNode = nodes.find((n) => n.id === connection.source);
      const isTrigger = sourceNode?.type === "trigger";
      const id = newLocalId();
      setEdges((eds) => [
        ...eds,
        {
          id,
          source: connection.source!,
          target: connection.target!,
          type: "condition",
          data: isTrigger
            ? { conditionOperator: "gte", conditionValue: 40 }
            : { conditionOperator: null, conditionValue: null },
        },
      ]);
      markDirty();
      if (isTrigger) setConfiguringEdgeId(id);
    },
    [nodes, setEdges, markDirty],
  );

  async function handleSave() {
    setSaving(true);
    const graphNodes: GraphNode[] = nodes.map((n) => ({
      id: n.id,
      nodeType: n.type as "trigger" | "action",
      kind: n.data.kind as NodeKind,
      x: n.position.x,
      y: n.position.y,
      config: n.data.config as Record<string, unknown>,
    }));
    const graphEdges: GraphEdge[] = edges.map((e) => ({
      id: e.id,
      sourceNodeId: e.source,
      targetNodeId: e.target,
      conditionField: null,
      conditionOperator: (e.data?.conditionOperator as ConditionOperator | null) ?? null,
      conditionValue: (e.data?.conditionValue as number | null) ?? null,
    }));
    await saveAutomationGraphAction(jobId, graphNodes, graphEdges);
    window.location.reload();
  }

  function handleReset() {
    window.location.reload();
  }

  async function handleToggle() {
    const next = !enabled;
    setEnabled(next);
    await toggleAutomationEnabledAction(jobId, next);
  }

  const configuringNode = nodes.find((n) => n.id === configuringNodeId);
  const configuringEdge = edges.find((e) => e.id === configuringEdgeId);
  const configuringEdgeSourceTrigger = configuringEdge
    ? nodes.find((n) => n.id === configuringEdge.source)
    : undefined;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="flex items-center justify-between border-b border-border bg-surface px-8 py-3">
        <Link
          href={`/jobs/${jobId}/settings`}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground"
        >
          <ChevronLeft size={16} />
        </Link>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            Automation
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={handleToggle}
              className={`relative h-5 w-9 rounded-full transition ${enabled ? "bg-brand-500" : "bg-gray-200"}`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  enabled ? "translate-x-[18px]" : "translate-x-0.5"
                }`}
              />
            </button>
            <span className={enabled ? "text-emerald-600" : "text-muted"}>{enabled ? "On" : "Off"}</span>
          </label>
          <button
            onClick={() => fitView({ duration: 300 })}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:bg-gray-50"
          >
            Fit
          </button>
          <button
            onClick={handleReset}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:bg-gray-50"
          >
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="rounded-lg bg-brand-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <Palette usedKinds={usedKinds} onAdd={handleAddFromPalette} />

        <div className="relative flex-1">
          <ReactFlow
            nodes={displayNodes}
            edges={displayEdges}
            onNodesChange={(changes) => {
              onNodesChange(changes);
              if (changes.some((c) => c.type !== "select")) markDirty();
            }}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={16} color="#e5e7eb" />
            <Controls showInteractive={false} />
          </ReactFlow>

          <div className="pointer-events-none absolute bottom-4 left-4 max-w-xs rounded-lg border border-border bg-white/95 p-3 text-xs text-muted shadow-sm">
            <p>
              <span className="font-semibold text-foreground">Connecting:</span> drag from a trigger to an action to
              set a score condition. Drag from an action to a trigger to show what happens next — that link waits
              for the real event, it doesn&apos;t fire anything itself.
            </p>
          </div>
        </div>
      </div>

      {runs.length > 0 && (
        <div className="border-t border-border bg-white px-8 py-3">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Recent activity</p>
          <div className="flex gap-4 overflow-x-auto text-xs">
            {runs.slice(-8).map((r) => (
              <div key={r.id} className="shrink-0 whitespace-nowrap">
                <span className={r.status === "success" ? "text-emerald-600" : "text-accent-rose"}>●</span>{" "}
                <span className="font-medium">{r.candidateName}</span>{" "}
                <span className="text-muted">— {r.detail ?? r.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {configuringNode && configuringNode.type === "action" && (
        <NodeConfigModal
          kind={configuringNode.data.kind as ActionKind}
          initialConfig={configuringNode.data.config as Record<string, unknown>}
          onClose={() => setConfiguringNodeId(null)}
          onSave={(config) => {
            setNodes((nds) =>
              nds.map((n) => (n.id === configuringNodeId ? { ...n, data: { ...n.data, config } } : n)),
            );
            markDirty();
            setConfiguringNodeId(null);
          }}
        />
      )}

      {configuringEdge && (
        <ConditionModal
          scoreLabel={
            configuringEdgeSourceTrigger
              ? (TRIGGER_MAP[configuringEdgeSourceTrigger.data.kind as keyof typeof TRIGGER_MAP]?.scoreLabel ?? "score")
              : "score"
          }
          initialOperator={(configuringEdge.data?.conditionOperator as ConditionOperator | null) ?? null}
          initialValue={(configuringEdge.data?.conditionValue as number | null) ?? null}
          onClose={() => setConfiguringEdgeId(null)}
          onSave={(operator, value) => {
            setEdges((eds) =>
              eds.map((e) =>
                e.id === configuringEdgeId
                  ? { ...e, data: { ...e.data, conditionOperator: operator, conditionValue: value } }
                  : e,
              ),
            );
            markDirty();
            setConfiguringEdgeId(null);
          }}
          onRemove={() => {
            setEdges((eds) => eds.filter((e) => e.id !== configuringEdgeId));
            markDirty();
            setConfiguringEdgeId(null);
          }}
        />
      )}
    </div>
  );
}

export function AutomationCanvas(props: {
  jobId: string;
  initialGraph: { nodes: GraphNode[]; edges: GraphEdge[]; enabled: boolean };
  runs: RunRow[];
}) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
