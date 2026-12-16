"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { cn } from "@/lib/utils";

const presets = [
  {
    name: "Email",
    pattern: "([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})",
    flags: "g",
    sample: "Contact hello@zestbench.com or support@example.org for API access.",
  },
  {
    name: "URL",
    pattern: "https?:\\/\\/[\\w.-]+(?:\\/[\\w./?%&=-]*)?",
    flags: "g",
    sample: "Visit https://zestbench.vercel.app/tools and http://localhost:3000/test.",
  },
  {
    name: "Hex Color",
    pattern: "#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b",
    flags: "g",
    sample: "Theme colors: #ea580c, #f97316, #111215, and #fff.",
  },
  {
    name: "ISO Date",
    pattern: "(\\d{4})-(\\d{2})-(\\d{2})",
    flags: "g",
    sample: "Releases: 2026-10-31, 2026-12-16, and planned 2027-01-15.",
  },
  {
    name: "IPv4",
    pattern: "\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b",
    flags: "g",
    sample: "Servers: 192.168.0.103, 127.0.0.1, and gateway 10.0.0.1.",
  },
];

const ALL_FLAGS = ["g", "i", "m", "s", "u"] as const;

export function RegexTesterTool() {
  const [pattern, setPattern] = useState(presets[0].pattern);
  const [flags, setFlags] = useState<string[]>(["g"]);
  const [text, setText] = useState(presets[0].sample);
  const [replacement, setReplacement] = useState("$1 [at] $2");

  const flagStr = flags.join("");

  const evaluation = useMemo(() => {
    if (!pattern) return { ok: true as const, matches: [], replaced: text };
    try {
      const safeFlags = flagStr.includes("g") ? flagStr : `${flagStr}g`;
      const re = new RegExp(pattern, safeFlags);
      const matches: Array<{ match: string; index: number; groups: string[] }> = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard < 300) {
        matches.push({
          match: m[0],
          index: m.index,
          groups: m.slice(1),
        });
        if (m[0] === "") re.lastIndex++;
        guard++;
        if (!flagStr.includes("g")) break;
      }
      const userRe = new RegExp(pattern, flagStr);
      const replaced = text.replace(userRe, replacement);
      return { ok: true as const, matches, replaced };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid regular expression",
      };
    }
  }, [flagStr, pattern, replacement, text]);

  const highlightedParts = useMemo(() => {
    if (!evaluation.ok || evaluation.matches.length === 0) {
      return [{ text, hit: false }];
    }
    const out: Array<{ text: string; hit: boolean }> = [];
    let cursor = 0;
    evaluation.matches.forEach((m) => {
      if (m.index > cursor) out.push({ text: text.slice(cursor, m.index), hit: false });
      out.push({ text: m.match, hit: true });
      cursor = m.index + m.match.length;
    });
    if (cursor < text.length) out.push({ text: text.slice(cursor), hit: false });
    return out;
  }, [evaluation, text]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Pattern & test string"
            meta="JavaScript RegExp engine with live match highlighting"
            actions={
              <CopyButton text={`/${pattern}/${flagStr}`} label="Copy /regex/" variant="primary" />
            }
            footer={
              <PreviewFooter>
                {evaluation.ok
                  ? `${evaluation.matches.length} match${evaluation.matches.length === 1 ? "" : "es"} found`
                  : evaluation.error}
              </PreviewFooter>
            }
          >
            <div className="flex items-center gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2 font-mono text-sm">
              <span className="select-none text-muted">/</span>
              <input
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                spellCheck={false}
                aria-label="Regular expression pattern"
                placeholder="Enter regex pattern..."
                className="w-full bg-transparent outline-none"
              />
              <span className="select-none text-muted">/{flagStr}</span>
            </div>

            {!evaluation.ok ? (
              <p className="mt-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-600 dark:text-red-300">
                {evaluation.error}
              </p>
            ) : null}

            <div className="mt-4 space-y-2">
              <label className="field-label">Test input</label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                spellCheck={false}
                className="input font-mono text-[12.5px] leading-relaxed"
              />
            </div>

            <div className="mt-4 space-y-1.5">
              <span className="field-label">Highlighted matches</span>
              <div className="min-h-[76px] whitespace-pre-wrap break-words rounded-xl border border-line bg-bg p-3.5 font-mono text-[12.5px] leading-relaxed">
                {highlightedParts.map((part, idx) =>
                  part.hit ? (
                    <mark
                      key={idx}
                      className="rounded bg-brand-500/25 px-0.5 text-ink ring-1 ring-brand-500/50"
                    >
                      {part.text || "∅"}
                    </mark>
                  ) : (
                    <span key={idx}>{part.text}</span>
                  ),
                )}
              </div>
            </div>
          </PreviewCard>

          <PreviewCard
            title="Match inspector & replace preview"
            meta="Capture groups ($1, $2…) and live string replacement"
            actions={
              evaluation.ok ? <CopyButton text={evaluation.replaced} label="Copy replaced" /> : null
            }
          >
            {evaluation.ok && evaluation.matches.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Match</th>
                      <th className="px-3 py-2">Index</th>
                      <th className="px-3 py-2">Groups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {evaluation.matches.slice(0, 30).map((m, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 text-muted">{idx + 1}</td>
                        <td className="px-3 py-2 font-bold text-accent">{m.match}</td>
                        <td className="px-3 py-2 text-muted">{m.index}</td>
                        <td className="px-3 py-2 text-muted">
                          {m.groups.length > 0 ? m.groups.join(" | ") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-muted">No matches yet. Adjust the pattern or test string.</p>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="field-label">Replace template</label>
                <input
                  value={replacement}
                  onChange={(e) => setReplacement(e.target.value)}
                  className="input font-mono text-xs"
                  placeholder="$1 [at] $2"
                />
              </div>
              <div>
                <span className="field-label">Replace output</span>
                <div className="min-h-[38px] whitespace-pre-wrap break-all rounded-xl border border-line bg-panel-2 px-3 py-2 font-mono text-xs">
                  {evaluation.ok ? evaluation.replaced : "—"}
                </div>
              </div>
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Regex controls"
          subtitle="Flags & ready-made patterns"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPattern(presets[0].pattern);
                setFlags(["g"]);
                setText(presets[0].sample);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Flags">
            <div className="grid grid-cols-5 gap-1.5">
              {ALL_FLAGS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => toggleFlag(f)}
                  className={cn(
                    "rounded-lg border py-1.5 font-mono text-xs font-bold transition",
                    flags.includes(f)
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-muted hover:border-line-strong",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Common patterns">
            <div className="grid grid-cols-2 gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setPattern(p.pattern);
                    setFlags(p.flags.split(""));
                    setText(p.sample);
                  }}
                  className="rounded-xl border border-line bg-panel px-3 py-2 text-left text-xs font-bold text-ink transition hover:border-accent hover:text-accent"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat
                label="Matches"
                value={evaluation.ok ? evaluation.matches.length : "Err"}
              />
              <MiniStat label="Flags" value={flagStr || "none"} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
