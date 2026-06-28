"use client";

import { Stage } from "@/lib/graph/state";
import { CollapsibleSection } from "@/components/CollapsibleSection";

interface PipelineNode {
  id: Stage | "competitor_map";
  name: string;
  model: string;
  group: number; // for parallel grouping
}

const nodes: PipelineNode[] = [
  { id: "researching", name: "Web Research", model: "Tavily API", group: 0 },
  { id: "checking_data_quality", name: "Quality Gate", model: "Heuristic", group: 1 },
  { id: "synthesizing", name: "Synthesize", model: "Llama 8B", group: 2 },
  { id: "bull_case", name: "Bull Case", model: "Llama 70B", group: 3 },
  { id: "bear_case", name: "Bear Case", model: "Llama 70B", group: 3 },
  { id: "competitor_map", name: "Competitor Map", model: "Llama 8B", group: 3 },
  { id: "deciding", name: "Adjudicator", model: "Llama 70B", group: 4 },
  { id: "evaluating", name: "Self-Consistency", model: "Llama 70B ×5", group: 5 },
  { id: "done", name: "Judge", model: "Llama 70B", group: 5 },
];

function getNodeStatus(nodeId: Stage | "competitor_map", currentStage: Stage | null): "pending" | "active" | "complete" {
  if (!currentStage) return "pending";
  // For parallel nodes (same group), they're active/complete together
  const nodeGroup = nodes.find(n => n.id === nodeId)?.group ?? -1;
  const currentGroup = nodes.find(n => n.id === currentStage)?.group ?? -1;
  
  if (currentStage === "done") return "complete";
  if (nodeGroup < currentGroup) return "complete";
  if (nodeGroup === currentGroup) return "active";
  return "pending";
}

function NodeCard({ node, status }: { node: PipelineNode; status: "pending" | "active" | "complete" }) {
  const borderClass = status === "complete" ? "border-teal-500/40 bg-teal-950/20"
    : status === "active" ? "border-amber-500/40 bg-amber-950/20 animate-pulse"
    : "border-white/10 bg-white/[0.02]";
  const textClass = status === "complete" ? "text-teal-400" : status === "active" ? "text-amber-400" : "text-muted/50";

  return (
    <div className={`relative rounded-xl border p-3 transition-all duration-500 ${borderClass} min-w-[120px]`}>
      <div className="flex items-center gap-2">
        {status === "complete" ? (
          <svg className="h-4 w-4 stroke-teal-400 shrink-0" viewBox="0 0 24 24" fill="none" strokeWidth="2.5">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : status === "active" ? (
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
        ) : (
          <span className="h-2 w-2 rounded-full bg-white/20 shrink-0" />
        )}
        <span className={`text-xs font-semibold ${textClass}`}>{node.name}</span>
      </div>
      <span className="mt-1.5 block text-[9px] text-muted/50 font-medium uppercase tracking-wider">{node.model}</span>
    </div>
  );
}

function Arrow({ active }: { active: boolean }) {
  return (
    <div className="flex items-center px-1">
      <div className={`h-[2px] w-4 transition-colors duration-500 ${active ? "bg-teal-500/60" : "bg-white/10"}`} />
      <svg className={`h-3 w-3 -ml-0.5 transition-colors duration-500 ${active ? "fill-teal-500/60" : "fill-white/10"}`} viewBox="0 0 12 12">
        <path d="M2 1l8 5-8 5z" />
      </svg>
    </div>
  );
}

export function PipelineDiagram({ currentStage }: { currentStage: Stage | null }) {
  // Group nodes by their group number
  const groups = Array.from(new Set(nodes.map(n => n.group))).sort((a, b) => a - b);

  return (
    <CollapsibleSection title="Pipeline Architecture Diagram">
      <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-2">
        {groups.map((group, gIdx) => {
          const groupNodes = nodes.filter(n => n.group === group);
          const isParallel = groupNodes.length > 1;
          const firstNodeStatus = getNodeStatus(groupNodes[0].id, currentStage);
          const prevGroupComplete = gIdx > 0 && getNodeStatus(
            nodes.filter(n => n.group === groups[gIdx - 1])[0].id,
            currentStage
          ) === "complete";

          return (
            <div key={group} className="flex items-center gap-0">
              {gIdx > 0 && <Arrow active={prevGroupComplete} />}
              {isParallel ? (
                <div className="flex flex-col gap-1.5 rounded-xl border border-dashed border-white/10 p-2">
                  <span className="text-[8px] text-muted/40 font-semibold uppercase tracking-widest text-center">Parallel</span>
                  {groupNodes.map(node => (
                    <NodeCard key={node.id} node={node} status={getNodeStatus(node.id, currentStage)} />
                  ))}
                </div>
              ) : (
                <NodeCard node={groupNodes[0]} status={firstNodeStatus} />
              )}
            </div>
          );
        })}
      </div>
    </CollapsibleSection>
  );
}
