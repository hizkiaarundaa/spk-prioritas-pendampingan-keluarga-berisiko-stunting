import { featureLabel } from "@/lib/model";
import type { TreeNode } from "@/lib/c45";

export function TreeView({ node }: { node: TreeNode }) {
  if (node.kind === "leaf") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${
          node.label === "V"
            ? "bg-rose-50 text-rose-700 ring-1 ring-rose-100"
            : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
        }`}
      >
        → {node.label === "V" ? "Berisiko" : "Tidak berisiko"}
        <span className="font-normal text-slate-400">n={node.n}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs font-semibold text-slate-800">
          {featureLabel(node.feature)}
        </span>
        <span className="text-[10px] text-slate-400">
          gain ratio {node.gainRatio.toFixed(3)} · n={node.n}
        </span>
      </div>
      <div className="mt-1 space-y-1 border-l border-slate-200 pl-3">
        {node.branches.map((branch) => (
          <div key={branch.value}>
            <div className="flex items-start gap-1.5">
              <span
                className={`mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  branch.value === "V"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {branch.value === "V" ? "Ya" : branch.value === "X" ? "Tidak" : branch.value}
              </span>
              <div className="min-w-0 flex-1">
                <TreeView node={branch.node} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
