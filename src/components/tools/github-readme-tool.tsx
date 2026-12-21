"use client";

import { Download, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn, downloadText } from "@/lib/utils";

type ViewTab = "preview" | "markdown";

const SKILL_BADGES = [
  { id: "TypeScript", color: "3178C6", logo: "typescript" },
  { id: "JavaScript", color: "F7DF1E", logo: "javascript", logoColor: "black" },
  { id: "Next.js", color: "000000", logo: "nextdotjs" },
  { id: "React", color: "61DAFB", logo: "react", logoColor: "black" },
  { id: "Tailwind_CSS", label: "Tailwind CSS", color: "06B6D4", logo: "tailwindcss" },
  { id: "Node.js", color: "339933", logo: "nodedotjs" },
  { id: "Python", color: "3776AB", logo: "python" },
  { id: "Go", color: "00ADD8", logo: "go" },
  { id: "Rust", color: "000000", logo: "rust" },
  { id: "PostgreSQL", color: "4169E1", logo: "postgresql" },
  { id: "Docker", color: "2496ED", logo: "docker" },
  { id: "Git", color: "F05032", logo: "git" },
];

export function GithubReadmeTool() {
  const toast = useToast();
  const [name, setName] = useState("Ahmed Ashar");
  const [username, setUsername] = useState("ahmed-ashar");
  const [subtitle, setSubtitle] = useState("Full-Stack Developer building fast, local-first web apps");
  const [workingOn, setWorkingOn] = useState("ZestBench — 80+ free browser-native developer & creative tools");
  const [learning, setLearning] = useState("WebAssembly, Rust & Systems Architecture");
  const [website, setWebsite] = useState("https://zestbench.vercel.app");
  const [email, setEmail] = useState("hello@zestbench.app");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([
    "TypeScript",
    "Next.js",
    "React",
    "Tailwind_CSS",
    "Node.js",
    "Python",
  ]);
  const [includeStats, setIncludeStats] = useState(true);
  const [tab, setTab] = useState<ViewTab>("preview");

  const toggleSkill = (id: string) => {
    setSelectedSkills((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const markdown = useMemo(() => {
    const lines: string[] = [];
    lines.push(`<h1 align="center">Hi 👋, I'm ${name || "Developer"}</h1>`);
    if (subtitle.trim()) {
      lines.push(`<h3 align="center">${subtitle}</h3>`);
    }
    lines.push("");

    if (workingOn.trim()) lines.push(`- 🔭 I’m currently working on **${workingOn}**`);
    if (learning.trim()) lines.push(`- 🌱 I’m currently learning **${learning}**`);
    if (website.trim()) lines.push(`- 🌐 Portfolio & projects: [${website}](${website})`);
    if (email.trim()) lines.push(`- 📫 Reach me at: **${email}**`);

    if (selectedSkills.length > 0) {
      lines.push("");
      lines.push("### 🛠️ Tech Stack");
      lines.push("");
      const badgeLinks = selectedSkills.map((id) => {
        const badge = SKILL_BADGES.find((b) => b.id === id);
        if (!badge) return "";
        const lc = badge.logoColor ? `&logoColor=${badge.logoColor}` : "&logoColor=white";
        const label = badge.label ?? badge.id;
        return `![${label}](https://img.shields.io/badge/${encodeURIComponent(badge.id)}-${badge.color}?style=for-the-badge&logo=${badge.logo}${lc})`;
      });
      lines.push(badgeLinks.filter(Boolean).join(" "));
    }

    if (includeStats && username.trim()) {
      lines.push("");
      lines.push("### 📊 GitHub Stats");
      lines.push("");
      lines.push(
        `![GitHub Stats](https://github-readme-stats.vercel.app/api?username=${encodeURIComponent(username.trim())}&show_icons=true&theme=tokyonight)`,
      );
      lines.push(
        `![Top Languages](https://github-readme-stats.vercel.app/api/top-langs/?username=${encodeURIComponent(username.trim())}&layout=compact&theme=tokyonight)`,
      );
    }

    return lines.join("\n");
  }, [email, includeStats, learning, name, selectedSkills, subtitle, username, website, workingOn]);

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="GitHub profile README studio"
          meta="Create a polished profile README with shields.io tech badges and GitHub stat cards"
          actions={
            <div className="flex items-center gap-1.5">
              <CopyButton text={markdown} label="Copy Markdown" variant="primary" />
              <button
                type="button"
                onClick={() => {
                  downloadText(markdown, "README.md", "text/markdown");
                  toast("Downloaded README.md");
                }}
                className="btn btn-sm"
              >
                <Download className="h-3.5 w-3.5" /> README.md
              </button>
            </div>
          }
          footer={
            <PreviewFooter>
              Paste into github.com/{username || "username"}/{username || "username"}/README.md
            </PreviewFooter>
          }
        >
          <Tabs<ViewTab>
            value={tab}
            onChange={setTab}
            className="mb-4"
            tabs={[
              { value: "preview", label: "Visual Preview" },
              { value: "markdown", label: "Raw README.md" },
            ]}
          />

          {tab === "preview" ? (
            <div className="space-y-5 rounded-xl border border-line bg-bg p-6">
              <div className="border-b border-line pb-4 text-center">
                <h2 className="font-heading text-2xl font-extrabold text-ink">
                  Hi 👋, I&apos;m {name || "Developer"}
                </h2>
                <p className="mt-1 text-sm font-medium text-muted">{subtitle}</p>
              </div>

              <ul className="space-y-2 text-sm text-ink">
                {workingOn.trim() ? <li>🔭 I’m currently working on <strong>{workingOn}</strong></li> : null}
                {learning.trim() ? <li>🌱 I’m currently learning <strong>{learning}</strong></li> : null}
                {website.trim() ? (
                  <li>
                    🌐 Portfolio &amp; projects:{" "}
                    <span className="font-semibold text-accent underline">{website}</span>
                  </li>
                ) : null}
                {email.trim() ? <li>📫 Reach me at: <strong>{email}</strong></li> : null}
              </ul>

              {selectedSkills.length > 0 ? (
                <div>
                  <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-muted">
                    🛠️ Tech Stack
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map((id) => {
                      const badge = SKILL_BADGES.find((b) => b.id === id);
                      if (!badge) return null;
                      return (
                        <span
                          key={id}
                          style={{
                            backgroundColor: `#${badge.color}`,
                            color: badge.logoColor === "black" ? "#111215" : "#ffffff",
                          }}
                          className="rounded-md px-2.5 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wide shadow-sm"
                        >
                          {badge.label ?? badge.id}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {includeStats && username.trim() ? (
                <div className="rounded-xl border border-line bg-panel-2 p-4">
                  <p className="text-xs font-extrabold text-ink">📊 GitHub Stats Cards Enabled</p>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    Includes live GitHub Stats + Top Languages badges for @{username.trim()} in exported Markdown.
                  </p>
                </div>
              ) : null}
            </div>
          ) : (
            <CodeBlock code={markdown} label="README.MD" language="markdown" maxHeight={480} />
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Profile details"
          subtitle="Bio, tech badges & stats"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setName("Ahmed Ashar");
                setUsername("ahmed-ashar");
                setSubtitle("Full-Stack Developer building fast, local-first web apps");
                setSelectedSkills(["TypeScript", "Next.js", "React", "Tailwind_CSS", "Node.js", "Python"]);
                setIncludeStats(true);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Identity & links">
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="input text-xs font-bold" />
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="GitHub username" className="input font-mono text-xs" />
            <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Tagline" className="input text-xs" />
            <input type="text" value={workingOn} onChange={(e) => setWorkingOn(e.target.value)} placeholder="Currently working on..." className="input text-xs" />
            <input type="text" value={learning} onChange={(e) => setLearning(e.target.value)} placeholder="Currently learning..." className="input text-xs" />
            <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Portfolio URL" className="input font-mono text-xs" />
            <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="input font-mono text-xs" />
          </ControlSection>

          <ControlSection title="Tech stack badges">
            <div className="flex flex-wrap gap-1.5">
              {SKILL_BADGES.map((b) => {
                const active = selectedSkills.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => toggleSkill(b.id)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-[11px] font-bold transition",
                      active
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-panel text-muted hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {b.label ?? b.id}
                  </button>
                );
              })}
            </div>
            <Toggle
              label="Include GitHub stats cards"
              hint="Appends live stats & top languages widgets"
              checked={includeStats}
              onChange={setIncludeStats}
            />
          </ControlSection>

          <ControlSection title="Summary">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Badges" value={selectedSkills.length} />
              <MiniStat label="Lines" value={markdown.split("\n").length} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
