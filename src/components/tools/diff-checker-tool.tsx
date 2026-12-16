"use client";

import { ArrowLeftRight, RotateCcw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton, Segmented, Toggle } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

type DiffOp = {
  type: "same" | "add" | "del";
  text: string;
  leftLine?: number;
  rightLine?: number;
};

const sampleOriginal = `export const config = {
  siteName: "OldSite",
  theme: "teal",
  maxWidth: 1280,
  analytics: true,
  tools: 22,
};`;

const sampleModified = `export const config = {
  siteName: "ZestBench",
  theme: "signal-orange",
  maxWidth: 1440,
  localFirst: true,
  tools: 39,
};`;

function computeLineDiff(
  aLines: string[],
  bLines: string[],
  norm: (s: string) => string,
): DiffOp[] {
  const n = aLines.length;
  const m = bLines.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (norm(aLines[i]) === norm(bLines[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (norm(aLines[i]) === norm(bLines[j])) {
      ops.push({ type: "same", text: bLines[j], leftLine: i + 1, rightLine: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: "del", text: aLines[i], leftLine: i + 1 });
      i++;
    } else {
      ops.push({ type: "add", text: bLines[j], rightLine: j + 1 });
      j++;
    }
  }
  while (i < n) {
    ops.push({ type: "del", text: aLines[i], leftLine: i + 1 });
    i++;
  }
  while (j < m) {
    ops.push({ type: "add", text: bLines[j], rightLine: j + 1 });
    j++;
  }
  return ops;
}

export function DiffCheckerTool() {
  const [original, setOriginal] = useState(sampleOriginal);
  const [modified, setModified] = useState(sampleModified);
  const [view, setView] = useState<"unified" | "split">("unified");
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreSpace, setIgnoreSpace] = useState(false);

  const ops = useMemo(() => {
    const norm = (s: string) => {
      let out = s;
      if (ignoreSpace) out = out.trim().replace(/\s+/g, " ");
      if (ignoreCase) out = out.toLowerCase();
      return out;
    };
    return computeLineDiff(original.split("\n"), modified.split("\n"), norm);
  }, [ignoreCase, ignoreSpace, modified, original]);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    let unchanged = 0;
    ops.forEach((op) => {
      if (op.type === "add") added++;
      else if (op.type === "del") removed++;
      else unchanged++;
    });
    return { added, removed, unchanged };
  }, [ops]);

  const unifiedPatch = useMemo(
    () =>
      ops
        .map((op) =>
          op.type === "add" ? `+ ${op.text}` : op.type === "del" ? `- ${op.text}` : `  ${op.text}`,
        )
        .join("\n"),
    [ops],
  );

  return (
    <ToolLayout
      preview={
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <PreviewCard title="Original text / code">
              <textarea
                value={original}
                onChange={(e) => setOriginal(e.target.value)}
                rows={8}
                spellCheck={false}
                aria-label="Original text"
                className="input font-mono text-[12px] leading-relaxed"
              />
            </PreviewCard>
            <PreviewCard title="Modified text / code">
              <textarea
                value={modified}
                onChange={(e) => setModified(e.target.value)}
                rows={8}
                spellCheck={false}
                aria-label="Modified text"
                className="input font-mono text-[12px] leading-relaxed"
              />
            </PreviewCard>
          </div>

          <PreviewCard
            title="Diff result"
            meta={`${stats.added} added · ${stats.removed} removed · ${stats.unchanged} unchanged`}
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                <CopyButton text={unifiedPatch} label="Copy patch" variant="primary" />
              </div>
            }
            footer={<PreviewFooter>Computed locally via LCS diff · Zero data sent</PreviewFooter>}
          >
            {view === "unified" ? (
              <div className="overflow-x-auto rounded-xl border border-line bg-bg font-mono text-[12px]">
                {ops.map((op, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex items-start gap-2 border-b border-line/50 px-3 py-1 last:border-0",
                      op.type === "add" && "bg-emerald-500/12 text-emerald-800 dark:text-emerald-200",
                      op.type === "del" && "bg-red-500/12 text-red-800 dark:text-red-200",
                    )}
                  >
                    <span className="w-7 shrink-0 select-none text-right text-[10px] text-muted">
                      {op.leftLine ?? ""}
                    </span>
                    <span className="w-7 shrink-0 select-none text-right text-[10px] text-muted">
                      {op.rightLine ?? ""}
                    </span>
                    <span className="w-3 shrink-0 select-none font-bold">
                      {op.type === "add" ? "+" : op.type === "del" ? "−" : " "}
                    </span>
                    <span className="whitespace-pre-wrap break-all">{op.text || " "}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-bg font-mono text-[12px]">
                <div className="divide-y divide-line/50 border-r border-line">
                  {ops.map((op, idx) => (
                    <div
                      key={`l-${idx}`}
                      className={cn(
                        "flex min-h-[26px] items-start gap-2 px-2.5 py-1",
                        op.type === "del" && "bg-red-500/12 text-red-800 dark:text-red-200",
                        op.type === "add" && "bg-panel-2/40 text-transparent",
                      )}
                    >
                      <span className="w-6 shrink-0 select-none text-right text-[10px] text-muted">
                        {op.leftLine ?? ""}
                      </span>
                      <span className="whitespace-pre-wrap break-all">
                        {op.type === "add" ? "·" : op.text || " "}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="divide-y divide-line/50">
                  {ops.map((op, idx) => (
                    <div
                      key={`r-${idx}`}
                      className={cn(
                        "flex min-h-[26px] items-start gap-2 px-2.5 py-1",
                        op.type === "add" && "bg-emerald-500/12 text-emerald-800 dark:text-emerald-200",
                        op.type === "del" && "bg-panel-2/40 text-transparent",
                      )}
                    >
                      <span className="w-6 shrink-0 select-none text-right text-[10px] text-muted">
                        {op.rightLine ?? ""}
                      </span>
                      <span className="whitespace-pre-wrap break-all">
                        {op.type === "del" ? "·" : op.text || " "}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Diff controls"
          subtitle="View mode & comparison rules"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setOriginal(sampleOriginal);
                setModified(sampleModified);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Layout">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "unified", label: "Unified" },
                { value: "split", label: "Split" },
              ]}
            />
            <Toggle label="Ignore whitespace" checked={ignoreSpace} onChange={setIgnoreSpace} />
            <Toggle label="Ignore case" checked={ignoreCase} onChange={setIgnoreCase} />
          </ControlSection>

          <ControlSection title="Quick actions">
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => {
                const a = original;
                setOriginal(modified);
                setModified(a);
              }}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> Swap sides
            </button>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => {
                setOriginal(sampleOriginal);
                setModified(sampleModified);
              }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Load sample
            </button>
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-3 gap-2">
              <MiniStat label="Added" value={`+${stats.added}`} />
              <MiniStat label="Removed" value={`-${stats.removed}`} />
              <MiniStat label="Same" value={stats.unchanged} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
