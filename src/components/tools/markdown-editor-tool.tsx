"use client";

import {
  Bold,
  CheckSquare,
  Code2,
  Download,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  Printer,
  RotateCcw,
  Table,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { CodeBlock, CopyButton, Segmented, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText } from "@/lib/utils";

type ViewMode = "split" | "editor" | "preview" | "html";

const SAMPLE_MARKDOWN = `# ZestBench Release Notes

Welcome to the **Markdown Live Editor**. Write GitHub-Flavored Markdown on the left and watch clean, export-ready HTML update in real time.

## Key Highlights

- **100% Client-Side:** Nothing leaves your browser memory.
- **Formatting Toolbar:** Insert headings, bold/italic text, tables, links, and checklists in one click.
- **Instant Exports:** Copy raw HTML, download \`.md\` or standalone \`.html\`, or print straight to PDF.

### Release Checklist

- [x] Real-time GFM Markdown preview
- [x] Tables, blockquotes, and fenced code blocks
- [ ] Export styled HTML or print PDF

> Tip: Use the toolbar buttons above or write standard Markdown syntax directly.

\`\`\`ts
export function greet(studio: string): string {
  return \`Hello from \${studio}!\`;
}
\`\`\`

| Format | Extension | Use Case |
| :--- | :--- | :--- |
| Markdown | \`.md\` | Docs, READMEs, wikis |
| HTML | \`.html\` | Email & web publishing |
| PDF | \`.pdf\` | Print-ready specs & reports |

Learn more at [ZestBench](https://zestbench.vercel.app/).
`;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(url: string): string {
  const trimmed = url.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) return trimmed;
  return "#";
}

function parseInline(raw: string): string {
  const codeSpans: string[] = [];
  let text = escapeHtml(raw).replace(/`([^`]+)`/g, (_match, code: string) => {
    const idx = codeSpans.length;
    codeSpans.push(
      `<code class="rounded bg-panel-2 border border-line px-1.5 py-0.5 font-mono text-[0.86em]">${code}</code>`,
    );
    return `\u0000CODE${idx}\u0000`;
  });

  // Images ![alt](url)
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, url: string) => {
    return `<img src="${escapeHtml(sanitizeUrl(url))}" alt="${alt}" class="my-2 max-w-full rounded-lg border border-line" />`;
  });

  // Links [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
    return `<a href="${escapeHtml(sanitizeUrl(url))}" target="_blank" rel="noopener noreferrer" class="font-semibold text-accent underline underline-offset-2">${label}</a>`;
  });

  // Bold + italic
  text = text.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  text = text.replace(/_([^_]+)_/g, "<em>$1</em>");
  text = text.replace(/~~([^~]+)~~/g, "<del class=\"opacity-70\">$1</del>");

  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx: string) => codeSpans[Number(idx)] ?? "");
  return text;
}

function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = escapeHtml(fenceMatch[1] || "text");
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      html.push(
        `<pre class="my-3 overflow-x-auto rounded-xl border border-line bg-code-bg p-3.5 font-mono text-xs leading-relaxed text-code-ink"><code data-language="${lang}">${escapeHtml(codeLines.join("\n"))}</code></pre>`,
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line.trim())) {
      html.push('<hr class="my-4 border-line" />');
      i++;
      continue;
    }

    // Headings H1 - H6
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = parseInline(headingMatch[2].trim());
      const cls =
        level === 1
          ? "mt-2 mb-3 font-heading text-2xl font-extrabold tracking-tight border-b border-line pb-2"
          : level === 2
            ? "mt-5 mb-2 font-heading text-xl font-extrabold tracking-tight"
            : level === 3
              ? "mt-4 mb-1.5 font-heading text-base font-bold"
              : "mt-3 mb-1 font-heading text-sm font-bold";
      html.push(`<h${level} class="${cls}">${content}</h${level}>`);
      i++;
      continue;
    }

    // GFM Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim());

      const headers = splitRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const thead = headers
        .map((h) => `<th class="px-3 py-2 text-left text-xs font-bold">${parseInline(h)}</th>`)
        .join("");
      const tbody = rows
        .map(
          (r) =>
            `<tr class="border-t border-line">${headers
              .map((_, idx) => `<td class="px-3 py-2 text-xs">${parseInline(r[idx] ?? "")}</td>`)
              .join("")}</tr>`,
        )
        .join("");
      html.push(
        `<div class="my-3 overflow-x-auto rounded-xl border border-line"><table class="w-full border-collapse"><thead class="bg-panel-2"><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`,
      );
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      html.push(
        `<blockquote class="my-3 border-l-4 border-accent bg-panel-2 px-4 py-2.5 text-sm italic text-muted">${quoteLines.map(parseInline).join("<br />")}</blockquote>`,
      );
      continue;
    }

    // Unordered / checklist list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*[-*+]\s+/, "");
        const checkMatch = itemText.match(/^\[([ xX])\]\s+(.*)$/);
        if (checkMatch) {
          const checked = checkMatch[1].toLowerCase() === "x";
          items.push(
            `<li class="flex items-start gap-2 list-none"><input type="checkbox" disabled ${checked ? "checked" : ""} class="mt-1 accent-brand-600" /><span>${parseInline(checkMatch[2])}</span></li>`,
          );
        } else {
          items.push(`<li class="ml-5 list-disc">${parseInline(itemText)}</li>`);
        }
        i++;
      }
      html.push(`<ul class="my-2.5 space-y-1 text-sm leading-relaxed">${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const itemText = lines[i].replace(/^\s*\d+\.\s+/, "");
        items.push(`<li class="ml-5 list-decimal">${parseInline(itemText)}</li>`);
        i++;
      }
      html.push(`<ol class="my-2.5 space-y-1 text-sm leading-relaxed">${items.join("")}</ol>`);
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,6}\s|```|>\s?|\s*[-*+]\s+|\s*\d+\.\s+|(-{3,}|\*{3,}|_{3,})\s*$)/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    html.push(`<p class="my-2.5 text-sm leading-relaxed">${parseInline(paraLines.join(" "))}</p>`);
  }

  return html.join("\n");
}

function buildStandaloneHtml(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 780px; margin: 40px auto; padding: 0 24px; color: #111215; line-height: 1.65; }
    h1, h2, h3 { line-height: 1.25; }
    h1 { border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
    pre { background: #111215; color: #fafafa; padding: 14px 16px; border-radius: 10px; overflow-x: auto; font-size: 13px; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    p code, li code, td code { background: #f3f4f6; padding: 2px 6px; border-radius: 5px; font-size: 0.9em; }
    blockquote { border-left: 4px solid #ea580c; margin: 16px 0; padding: 8px 16px; background: #fff7ed; color: #3f3f46; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
    th { background: #f9fafb; }
    a { color: #ea580c; }
    @media print { body { margin: 12mm auto; } }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export function MarkdownEditorTool() {
  const toast = useToast();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [docTitle, setDocTitle] = useState("zestbench-document");

  const renderedHtml = useMemo(() => renderMarkdownToHtml(markdown), [markdown]);

  const stats = useMemo(() => {
    const trimmed = markdown.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = markdown.length;
    const lines = markdown ? markdown.split("\n").length : 0;
    const readMin = Math.max(1, Math.ceil(words / 200));
    return { words, chars, lines, readMin };
  }, [markdown]);

  const insertSnippet = (before: string, after = "", placeholder = "text") => {
    const el = textareaRef.current;
    if (!el) {
      setMarkdown((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = markdown.slice(start, end) || placeholder;
    const next = markdown.slice(0, start) + before + selected + after + markdown.slice(end);
    setMarkdown(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const handlePrintPdf = () => {
    const fullDoc = buildStandaloneHtml(docTitle || "Document", renderedHtml);
    const popup = window.open("", "_blank", "width=900,height=700");
    if (!popup) {
      toast("Allow pop-ups to print or save as PDF");
      return;
    }
    popup.document.open();
    popup.document.write(fullDoc);
    popup.document.close();
    popup.focus();
    setTimeout(() => {
      popup.print();
    }, 250);
  };

  const toolbarActions = [
    { label: "H1", icon: Heading1, run: () => insertSnippet("# ", "", "Heading 1") },
    { label: "H2", icon: Heading2, run: () => insertSnippet("## ", "", "Heading 2") },
    { label: "H3", icon: Heading3, run: () => insertSnippet("### ", "", "Heading 3") },
    { label: "Bold", icon: Bold, run: () => insertSnippet("**", "**", "bold text") },
    { label: "Italic", icon: Italic, run: () => insertSnippet("*", "*", "italic text") },
    { label: "Code", icon: Code2, run: () => insertSnippet("\n```ts\n", "\n```\n", "console.log('hi');") },
    { label: "Checklist", icon: CheckSquare, run: () => insertSnippet("\n- [ ] ", "", "Task item") },
    {
      label: "Table",
      icon: Table,
      run: () =>
        insertSnippet(
          "\n| Column A | Column B |\n| :--- | :--- |\n| Value 1 | Value 2 |\n",
          "",
          "",
        ),
    },
    { label: "Link", icon: Link2, run: () => insertSnippet("[", "](https://zestbench.vercel.app)", "link text") },
  ];

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Markdown editor & live GFM preview"
          meta="GitHub-Flavored Markdown with live split preview, HTML output, and PDF print export"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <CopyButton text={renderedHtml} label="Copy HTML" variant="primary" />
              <button
                type="button"
                className="btn btn-sm"
                onClick={handlePrintPdf}
              >
                <Printer className="h-3.5 w-3.5" /> Print / PDF
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMarkdown("")}
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
          }
          footer={
            <PreviewFooter>
              {stats.words} words · ~{stats.readMin} min read · Sanitized local GFM renderer
            </PreviewFooter>
          }
        >
          {/* Quick formatting toolbar */}
          <div className="mb-3 flex flex-wrap items-center gap-1 rounded-xl border border-line bg-panel-2 p-1.5">
            {toolbarActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.run}
                  title={item.label}
                  className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2 py-1 text-[11px] font-bold text-muted transition hover:border-line hover:bg-panel hover:text-ink"
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>

          {viewMode === "html" ? (
            <CodeBlock
              code={renderedHtml || "<!-- Empty document -->"}
              label="GENERATED HTML"
              language="html"
              maxHeight={520}
            />
          ) : (
            <div
              className={
                viewMode === "split"
                  ? "grid gap-4 lg:grid-cols-2"
                  : "grid grid-cols-1 gap-4"
              }
            >
              {viewMode !== "preview" ? (
                <div className="min-w-0 space-y-1.5">
                  <label htmlFor="md-editor" className="field-label">
                    Markdown Source
                  </label>
                  <textarea
                    id="md-editor"
                    ref={textareaRef}
                    value={markdown}
                    onChange={(e) => setMarkdown(e.target.value)}
                    rows={20}
                    spellCheck={false}
                    placeholder="Write Markdown here..."
                    className="input min-h-[440px] resize-y font-mono text-[12.5px] leading-relaxed"
                  />
                </div>
              ) : null}

              {viewMode !== "editor" ? (
                <div className="min-w-0 space-y-1.5">
                  <span className="field-label">Rendered Preview</span>
                  <div
                    className="min-h-[440px] max-h-[560px] overflow-y-auto rounded-xl border border-line bg-bg p-5 text-ink"
                    dangerouslySetInnerHTML={{
                      __html:
                        renderedHtml ||
                        '<p class="text-sm text-muted">Start typing Markdown to preview formatted output…</p>',
                    }}
                  />
                </div>
              ) : null}
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Document controls"
          subtitle="Layout, stats & export files"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setMarkdown(SAMPLE_MARKDOWN);
                setViewMode("split");
                setDocTitle("zestbench-document");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="View layout">
            <Segmented<ViewMode>
              ariaLabel="Editor view mode"
              value={viewMode}
              onChange={setViewMode}
              className="grid grid-cols-2"
              options={[
                { value: "split", label: "Split" },
                { value: "editor", label: "Editor" },
                { value: "preview", label: "Preview" },
                { value: "html", label: "HTML" },
              ]}
            />
          </ControlSection>

          <ControlSection title="Export filename">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="document-name"
              className="input font-mono text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn btn-sm w-full"
                onClick={() => {
                  const name = (docTitle.trim() || "document").replace(/\.(md|html)$/i, "");
                  downloadText(markdown, `${name}.md`, "text/markdown");
                  toast(`Downloaded ${name}.md`);
                }}
              >
                <Download className="h-3.5 w-3.5" /> .md
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm w-full"
                onClick={() => {
                  const name = (docTitle.trim() || "document").replace(/\.(md|html)$/i, "");
                  downloadText(
                    buildStandaloneHtml(name, renderedHtml),
                    `${name}.html`,
                    "text/html",
                  );
                  toast(`Downloaded ${name}.html`);
                }}
              >
                <Download className="h-3.5 w-3.5" /> .html
              </button>
            </div>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={handlePrintPdf}
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save as PDF
            </button>
          </ControlSection>

          <ControlSection title="Document stats">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Words" value={stats.words.toLocaleString()} />
              <MiniStat label="Characters" value={stats.chars.toLocaleString()} />
              <MiniStat label="Lines" value={stats.lines.toLocaleString()} />
              <MiniStat label="Read time" value={`${stats.readMin} min`} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
