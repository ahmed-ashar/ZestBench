"use client";

import { Copy, Download, RefreshCw, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CodeBlock,
  CopyButton,
  NumberField,
  Segmented,
  SelectField,
  Slider,
  Toggle,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { copyText, downloadText } from "@/lib/utils";

const corpus =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis et commodo pharetra est eros bibendum elit nec luctus magna felis sollicitudin mauris integer in mauris eu nibh euismod gravida duis ac tellus et risus vulputate vehicula donec lobortis risus a elit etiam tempor".split(
    " ",
  );

type Mode = "paragraphs" | "sentences" | "words";
type Markup = "plain" | "paragraphs" | "headings" | "list";

const classic =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

function pickWord(): string {
  return corpus[Math.floor(Math.random() * corpus.length)];
}

function makeSentence(min = 7, max = 15): string {
  const length = min + Math.floor(Math.random() * (max - min + 1));
  const words = Array.from({ length }, pickWord);
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return `${words.join(" ")}.`;
}

function makeParagraph(sentences: number): string {
  return Array.from({ length: sentences }, () => makeSentence()).join(" ");
}

function buildLorem(mode: Mode, count: number, startLorem: boolean): string {
  if (mode === "words") {
    const words = Array.from({ length: count }, pickWord);
    if (startLorem) {
      const opening = "lorem ipsum dolor sit amet consectetur adipiscing elit".split(" ");
      for (let index = 0; index < Math.min(opening.length, words.length); index += 1) {
        words[index] = opening[index];
      }
    }
    words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
    return `${words.join(" ")}.`;
  }
  if (mode === "sentences") {
    const sentences = Array.from({ length: count }, () => makeSentence());
    if (startLorem) sentences[0] = classic.split(". ")[0];
    return sentences.join(" ");
  }
  const paragraphs = Array.from({ length: count }, () =>
    makeParagraph(3 + Math.floor(Math.random() * 3)),
  );
  if (startLorem) paragraphs[0] = `${classic} ${paragraphs[0]}`;
  return paragraphs.join("\n\n");
}

function wrapMarkup(text: string, markup: Markup, mode: Mode): string {
  if (markup === "plain") return text;
  const paragraphs = mode === "paragraphs" ? text.split("\n\n") : [text];
  if (markup === "paragraphs") return paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join("\n\n");
  if (markup === "headings") {
    return paragraphs
      .map((paragraph, index) => `<h2>Section ${index + 1}</h2>\n<p>${paragraph}</p>`)
      .join("\n\n");
  }
  const items = mode === "paragraphs" ? text.split(/(?<=\.)\s+/) : text.split(/(?<=\.)\s+/);
  return `<ul>\n${items.filter(Boolean).map((item) => `  <li>${item.trim()}</li>`).join("\n")}\n</ul>`;
}

export function DummyTextTool() {
  const [mode, setMode] = useState<Mode>("paragraphs");
  const [count, setCount] = useState(3);
  const [startLorem, setStartLorem] = useState(true);
  const [markup, setMarkup] = useState<Markup>("plain");
  const [text, setText] = useState(() => buildLorem("paragraphs", 3, true));
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => wrapMarkup(text, markup, mode), [markup, mode, text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const characters = text.length;
  const sentences = (text.match(/[.!?](\s|$)/g) ?? []).length;

  const generate = () => {
    setText(buildLorem(mode, count, startLorem));
  };

  const copyHtml = async () => {
    const ok = await copyText(html);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          meta={`${words} words · ${sentences} sentences · ${characters} characters`}
          actions={
            <>
              <button type="button" className="btn btn-sm" onClick={() => void copyHtml()}>
                <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : markup === "plain" ? "Copy text" : "Copy HTML"}
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={generate}>
                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
              </button>
            </>
          }
          footer={<PreviewFooter>Original Latin filler, generated in your browser.</PreviewFooter>}
        >
          <div className="max-h-[460px] overflow-y-auto rounded-xl border border-line bg-panel-2 p-5">
            <pre className="whitespace-pre-wrap font-body text-[13px] leading-7 text-ink">{text}</pre>
          </div>
          <div className="mt-3 flex items-center justify-between text-[10.5px] text-muted">
            <span>{markup === "plain" ? "Plain text" : `HTML · ${markup}`}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => downloadText(text, "placeholder-text.txt")}
            >
              <Download className="h-3 w-3" /> Download .txt
            </button>
          </div>
          {markup !== "plain" ? (
            <div className="mt-3">
              <CodeBlock label="HTML output" code={html} language="html" maxHeight={150} />
            </div>
          ) : null}
        </PreviewCard>
      }
      controls={
        <ControlCard subtitle="Copy for layouts, wireframes, and content tests.">
          <ControlSection title="Output">
            <Segmented
              value={mode}
              onChange={(next) => {
                setMode(next);
                const nextCount = next === "paragraphs" ? 3 : next === "sentences" ? 5 : 50;
                setCount(nextCount);
                setText(buildLorem(next, nextCount, startLorem));
              }}
              options={[
                { value: "paragraphs", label: "Paragraphs" },
                { value: "sentences", label: "Sentences" },
                { value: "words", label: "Words" },
              ]}
              ariaLabel="Text unit"
            />
            {mode === "words" ? (
              <NumberField label="Word count" value={count} min={5} max={2000} step={5} onChange={setCount} />
            ) : (
              <Slider
                label={mode === "paragraphs" ? "Paragraphs" : "Sentences"}
                value={count}
                min={1}
                max={mode === "paragraphs" ? 20 : 30}
                onChange={setCount}
              />
            )}
            <Toggle label="Start with “Lorem ipsum”" checked={startLorem} onChange={setStartLorem} />
            <SelectField
              label="Markup"
              value={markup}
              onChange={(value) => setMarkup(value as Markup)}
              options={[
                { value: "plain", label: "Plain text" },
                { value: "paragraphs", label: "Paragraph tags" },
                { value: "headings", label: "Headings + paragraphs" },
                { value: "list", label: "Unordered list" },
              ]}
            />
            <button type="button" className="btn btn-primary w-full" onClick={generate}>
              <Wand2 className="h-4 w-4" /> Generate placeholder text
            </button>
          </ControlSection>

          <ControlSection title="Output actions">
            <div className="grid grid-cols-2 gap-2">
              <CopyButton text={text} label="Copy text" className="w-full" />
              <CopyButton text={html} label="Copy HTML" className="w-full" />
            </div>
            <button
              type="button"
              className="btn btn-sm w-full"
              onClick={() => downloadText(text, "placeholder-text.txt")}
            >
              <Download className="h-3.5 w-3.5" /> Download text file
            </button>
          </ControlSection>

          <ControlSection title="Stats">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ["Words", words],
                ["Characters", characters],
                ["Sentences", sentences],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-line bg-panel-2 px-2 py-2">
                  <p className="text-[8.5px] font-bold uppercase tracking-wider text-muted">{label}</p>
                  <p className="mt-1 font-mono text-[12px] font-bold">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] leading-relaxed text-muted">
              Lorem ipsum is scrambled Latin used as neutral filler so reviewers focus on layout, not copy.
            </p>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
