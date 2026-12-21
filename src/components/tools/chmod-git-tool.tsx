"use client";

import { RotateCcw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton, Tabs } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

type ModeTab = "chmod" | "git";

interface PermBits {
  r: boolean;
  w: boolean;
  x: boolean;
}

const CHMOD_PRESETS: Array<{ label: string; octal: string; owner: PermBits; group: PermBits; other: PermBits }> = [
  { label: "644 · Standard Files", octal: "644", owner: { r: true, w: true, x: false }, group: { r: true, w: false, x: false }, other: { r: true, w: false, x: false } },
  { label: "755 · Scripts & Dirs", octal: "755", owner: { r: true, w: true, x: true }, group: { r: true, w: false, x: true }, other: { r: true, w: false, x: true } },
  { label: "600 · SSH Keys", octal: "600", owner: { r: true, w: true, x: false }, group: { r: false, w: false, x: false }, other: { r: false, w: false, x: false } },
  { label: "700 · Private Folder", octal: "700", owner: { r: true, w: true, x: true }, group: { r: false, w: false, x: false }, other: { r: false, w: false, x: false } },
  { label: "400 · Read-Only Key", octal: "400", owner: { r: true, w: false, x: false }, group: { r: false, w: false, x: false }, other: { r: false, w: false, x: false } },
];

const GIT_RECIPES = [
  {
    title: "Undo last commit (keep file changes staged)",
    tag: "Undo",
    cmd: "git reset --soft HEAD~1",
    note: "Moves HEAD back one commit without losing any edited files.",
  },
  {
    title: "Fix commit message or author on latest commit",
    tag: "Amend",
    cmd: 'git commit --amend -m "New commit message"',
    note: "Rewrites only the most recent local commit.",
  },
  {
    title: "Temporarily stash uncommitted work (including untracked)",
    tag: "Stash",
    cmd: 'git stash push -u -m "wip"',
    note: "Restore later with `git stash pop`.",
  },
  {
    title: "Squash last 3 commits into one clean commit",
    tag: "Rebase",
    cmd: "git rebase -i HEAD~3",
    note: "Change `pick` to `squash` (or `s`) on commits 2 and 3.",
  },
  {
    title: "Sync current branch cleanly onto latest main",
    tag: "Sync",
    cmd: "git fetch origin && git rebase origin/main",
    note: "Avoids unnecessary merge commits before opening a PR.",
  },
  {
    title: "Cherry-pick a single commit onto current branch",
    tag: "Branch",
    cmd: "git cherry-pick <commit-hash>",
    note: "Applies only that specific commit's diff.",
  },
  {
    title: "Delete a merged branch locally and on GitHub",
    tag: "Cleanup",
    cmd: "git branch -d feature/my-branch && git push origin --delete feature/my-branch",
    note: "Safe delete (-d) prevents losing unmerged work.",
  },
  {
    title: "Discard all local unstaged edits in a single file",
    tag: "Undo",
    cmd: "git restore path/to/file.ts",
    note: "Modern replacement for `git checkout -- file`.",
  },
];

function bitsToDigit(b: PermBits): number {
  return (b.r ? 4 : 0) + (b.w ? 2 : 0) + (b.x ? 1 : 0);
}

function bitsToSym(b: PermBits): string {
  return `${b.r ? "r" : "-"}${b.w ? "w" : "-"}${b.x ? "x" : "-"}`;
}

export function ChmodGitTool() {
  const [tab, setTab] = useState<ModeTab>("chmod");
  const [owner, setOwner] = useState<PermBits>({ r: true, w: true, x: true });
  const [group, setGroup] = useState<PermBits>({ r: true, w: false, x: true });
  const [other, setOther] = useState<PermBits>({ r: true, w: false, x: true });
  const [targetPath, setTargetPath] = useState("deploy.sh");
  const [recursive, setRecursive] = useState(false);
  const [gitSearch, setGitSearch] = useState("");

  const octal = `${bitsToDigit(owner)}${bitsToDigit(group)}${bitsToDigit(other)}`;
  const symbolic = `-${bitsToSym(owner)}${bitsToSym(group)}${bitsToSym(other)}`;
  const chmodCommand = `chmod ${recursive ? "-R " : ""}${octal} ${targetPath.trim() || "file"}`;

  const filteredRecipes = useMemo(() => {
    const q = gitSearch.trim().toLowerCase();
    if (!q) return GIT_RECIPES;
    return GIT_RECIPES.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.cmd.toLowerCase().includes(q) ||
        r.tag.toLowerCase().includes(q),
    );
  }, [gitSearch]);

  const roles: Array<{
    key: string;
    label: string;
    bits: PermBits;
    set: React.Dispatch<React.SetStateAction<PermBits>>;
  }> = [
    { key: "owner", label: "Owner (u)", bits: owner, set: setOwner },
    { key: "group", label: "Group (g)", bits: group, set: setGroup },
    { key: "other", label: "Public (o)", bits: other, set: setOther },
  ];

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Linux chmod permissions & Git recipe studio"
          meta="Interactive rwx permission calculator plus safe, copy-ready Git commands"
          actions={
            tab === "chmod" ? <CopyButton text={chmodCommand} label="Copy command" variant="primary" /> : null
          }
          footer={
            <PreviewFooter>
              {tab === "chmod" ? `${octal} (${symbolic})` : `${filteredRecipes.length} curated Git recipes`}
            </PreviewFooter>
          }
        >
          <Tabs<ModeTab>
            value={tab}
            onChange={setTab}
            className="mb-4"
            tabs={[
              { value: "chmod", label: "Linux chmod Calculator" },
              { value: "git", label: "Git Recipe Builder", count: filteredRecipes.length },
            ]}
          />

          {tab === "chmod" ? (
            <div className="space-y-4">
              {/* Live command banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-300/60 bg-brand-50/70 px-4 py-3 dark:border-brand-500/35 dark:bg-brand-500/10">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                    Ready-to-run command
                  </p>
                  <p className="mt-0.5 break-all font-mono text-base font-extrabold text-ink">
                    {chmodCommand}
                  </p>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="rounded-lg border border-line bg-panel px-2.5 py-1 text-sm font-extrabold text-accent">
                    {octal}
                  </span>
                  <span className="rounded-lg border border-line bg-panel px-2.5 py-1 text-xs font-bold text-muted">
                    {symbolic}
                  </span>
                </div>
              </div>

              {/* Permission matrix */}
              <div className="grid gap-3 sm:grid-cols-3">
                {roles.map((role) => (
                  <div key={role.key} className="rounded-xl border border-line bg-panel-2 p-3.5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-ink">{role.label}</span>
                      <span className="rounded bg-panel px-2 py-0.5 font-mono text-xs font-extrabold text-accent">
                        {bitsToDigit(role.bits)}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {(
                        [
                          { k: "r", name: "Read (4)" },
                          { k: "w", name: "Write (2)" },
                          { k: "x", name: "Execute (1)" },
                        ] as const
                      ).map((perm) => (
                        <button
                          key={perm.k}
                          type="button"
                          onClick={() =>
                            role.set((prev) => ({ ...prev, [perm.k]: !prev[perm.k] }))
                          }
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold transition",
                            role.bits[perm.k]
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-line bg-panel text-muted hover:border-line-strong",
                          )}
                        >
                          <span>{perm.name}</span>
                          <span className="font-mono">{role.bits[perm.k] ? "ON" : "OFF"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={gitSearch}
                  onChange={(e) => setGitSearch(e.target.value)}
                  placeholder="Search Git recipes (undo, squash, stash, rebase, branch)..."
                  className="input pl-8 text-xs"
                />
              </div>

              <div className="space-y-2.5">
                {filteredRecipes.map((r) => (
                  <div key={r.title} className="rounded-xl border border-line bg-panel-2 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-brand-500/15 px-2 py-0.5 font-mono text-[10px] font-extrabold text-brand-700 dark:text-brand-300">
                          {r.tag}
                        </span>
                        <span className="text-xs font-extrabold text-ink">{r.title}</span>
                      </div>
                      <CopyButton text={r.cmd} label="Copy" variant="ghost" className="!px-2 !py-1" />
                    </div>
                    <p className="mt-2 select-all break-all rounded-lg border border-line bg-panel px-3 py-2 font-mono text-xs font-bold text-ink">
                      {r.cmd}
                    </p>
                    <p className="mt-1.5 text-[11px] text-muted">{r.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Quick controls"
          subtitle="Target file & common chmod presets"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setOwner({ r: true, w: true, x: true });
                setGroup({ r: true, w: false, x: true });
                setOther({ r: true, w: false, x: true });
                setTargetPath("deploy.sh");
                setRecursive(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Target path">
            <input
              type="text"
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="deploy.sh"
              className="input font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => setRecursive((r) => !r)}
              className={cn(
                "w-full rounded-xl border px-3 py-2 text-left text-xs font-bold transition",
                recursive
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-line bg-panel text-muted hover:border-line-strong",
              )}
            >
              Recursive (-R): {recursive ? "Enabled" : "Off"}
            </button>
          </ControlSection>

          <ControlSection title="Common chmod presets">
            <div className="grid grid-cols-1 gap-1.5">
              {CHMOD_PRESETS.map((p) => (
                <button
                  key={p.octal}
                  type="button"
                  onClick={() => {
                    setTab("chmod");
                    setOwner(p.owner);
                    setGroup(p.group);
                    setOther(p.other);
                  }}
                  className="flex items-center justify-between rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs transition hover:border-accent"
                >
                  <span className="font-bold text-ink">{p.label}</span>
                  <span className="font-mono text-[11px] font-bold text-accent">{p.octal}</span>
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Octal" value={octal} />
              <MiniStat label="Symbolic" value={symbolic} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
