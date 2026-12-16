"use client";

import {
  Download,
  Eraser,
  Maximize2,
  Minimize2,
  Monitor,
  Play,
  RotateCcw,
  Share2,
  Smartphone,
  Tablet,
  Terminal,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CompilerSwitcherBar } from "@/components/tools/compiler-nav";
import { CopyButton, Toggle, useToast } from "@/components/ui";
import { buildShareUrl, readShareFromHash } from "@/lib/code-share";
import { cn, copyText, downloadText } from "@/lib/utils";

type WebTemplate = {
  label: string;
  html: string;
  css: string;
  js: string;
};

type ConsoleEntry = {
  level: "log" | "warn" | "error";
  text: string;
};

const TEMPLATES: WebTemplate[] = [
  {
    label: "Interactive Card",
    html: `<main class="card">
  <span class="pill">ZestBench Live HTML</span>
  <h1>Interactive Counter</h1>
  <p>Edit HTML, CSS, or JavaScript — your preview updates live inside a sandboxed iframe.</p>
  <div class="counter">
    <button id="dec">−</button>
    <strong id="count">0</strong>
    <button id="inc">+</button>
  </div>
</main>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, -apple-system, sans-serif;
  background: radial-gradient(circle at top left, #fff7ed, #f4f4f5);
  color: #18181b;
  padding: 24px;
}
.card {
  width: 100%;
  max-width: 400px;
  background: #ffffff;
  border: 1px solid #e4e4e7;
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 20px 50px -24px rgba(234, 88, 12, 0.25);
  text-align: center;
}
.pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #c2410c;
  background: #ffedd5;
  padding: 5px 12px;
  border-radius: 999px;
}
h1 { margin-top: 14px; font-size: 24px; }
p { margin-top: 8px; font-size: 14px; color: #52525b; line-height: 1.5; }
.counter {
  margin-top: 22px;
  display: inline-flex;
  align-items: center;
  gap: 18px;
  background: #fafafa;
  border: 1px solid #e4e4e7;
  padding: 8px 14px;
  border-radius: 14px;
}
button {
  width: 36px; height: 36px;
  border: none; border-radius: 10px;
  background: #ea580c; color: #fff;
  font-size: 20px; font-weight: 700;
  cursor: pointer;
}
button:hover { background: #c2410c; }
strong { font-size: 24px; min-width: 36px; }`,
    js: `let value = 0;
const countEl = document.getElementById("count");

function render() {
  countEl.textContent = value;
  console.log("Counter updated:", value);
}

document.getElementById("inc").addEventListener("click", () => {
  value++;
  render();
});

document.getElementById("dec").addEventListener("click", () => {
  value--;
  render();
});`,
  },
  {
    label: "Pricing Grid",
    html: `<section class="grid">
  <article class="tier">
    <h3>Starter</h3>
    <p class="price">$0<span>/mo</span></p>
    <ul><li>All 57 browser tools</li><li>Zero uploads</li><li>Instant exports</li></ul>
    <button>Get Started</button>
  </article>
  <article class="tier featured">
    <h3>Studio Pro</h3>
    <p class="price">$19<span>/mo</span></p>
    <ul><li>Team presets</li><li>Custom themes</li><li>Priority support</li></ul>
    <button>Start Trial</button>
  </article>
</section>`,
    css: `body {
  font-family: system-ui, sans-serif;
  background: #0f1117;
  color: #f4f4f5;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
}
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; width: 100%; max-width: 520px; }
.tier { background: #18181b; border: 1px solid #27272a; border-radius: 18px; padding: 22px; }
.featured { border-color: #f97316; box-shadow: 0 0 0 1px rgba(249,115,22,0.3); }
.price { font-size: 32px; font-weight: 800; margin: 10px 0 14px; }
.price span { font-size: 13px; color: #a1a1aa; font-weight: 500; }
ul { list-style: none; padding: 0; margin: 0 0 18px; font-size: 13px; color: #d4d4d8; display: grid; gap: 6px; }
button { width: 100%; padding: 10px; border-radius: 10px; border: none; background: #ea580c; color: #fff; font-weight: 700; cursor: pointer; }`,
    js: `document.querySelectorAll("button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const plan = btn.parentElement.querySelector("h3").textContent;
    console.log("Selected plan:", plan);
    btn.textContent = "Selected ✓";
  });
});`,
  },
  {
    label: "CSS Orbit Loader",
    html: `<div class="stage">
  <div class="orbit">
    <div class="dot"></div>
  </div>
  <p>Pure CSS Keyframe Animation</p>
</div>`,
    css: `body {
  margin: 0; min-height: 100vh;
  display: grid; place-items: center;
  background: #111215; color: #e4e4e7;
  font-family: system-ui, sans-serif;
}
.stage { text-align: center; }
.orbit {
  width: 96px; height: 96px; margin: 0 auto 18px;
  border-radius: 50%;
  border: 2px dashed rgba(249, 115, 22, 0.35);
  position: relative;
  animation: spin 2.2s linear infinite;
}
.dot {
  width: 20px; height: 20px; border-radius: 50%;
  background: linear-gradient(135deg, #f97316, #fbbf24);
  box-shadow: 0 0 24px #f97316;
  position: absolute; top: -10px; left: 50%; transform: translateX(-50%);
}
@keyframes spin { to { transform: rotate(360deg); } }`,
    js: `console.log("Orbit animation running smoothly at 60fps");`,
  },
];

function buildSrcDoc(html: string, css: string, js: string) {
  const safeJs = js.replace(/<\/script>/gi, "<\\/script>");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>${css}</style>
</head>
<body>
${html}
<script>
(function(){
  function send(level, args) {
    try {
      var text = Array.prototype.map.call(args, function(a){
        if (typeof a === "string") return a;
        try { return JSON.stringify(a); } catch(e) { return String(a); }
      }).join(" ");
      parent.postMessage({ __zbHtmlConsole: true, level: level, text: text }, "*");
    } catch(e) {}
  }
  ["log","warn","error"].forEach(function(lvl){
    var orig = console[lvl];
    console[lvl] = function(){ send(lvl, arguments); if (orig) orig.apply(console, arguments); };
  });
  window.addEventListener("error", function(ev){
    send("error", [ev.message + (ev.lineno ? " (line " + ev.lineno + ")" : "")]);
  });
})();
</script>
<script>
try {
${safeJs}
} catch (err) {
  console.error(err && err.message ? err.message : String(err));
}
</script>
</body>
</html>`;
}

export function HtmlOnlineEditorTool() {
  const toast = useToast();
  const [activeFile, setActiveFile] = useState<"html" | "css" | "js">("html");
  const [html, setHtml] = useState(TEMPLATES[0].html);
  const [css, setCss] = useState(TEMPLATES[0].css);
  const [js, setJs] = useState(TEMPLATES[0].js);
  const [autoRun, setAutoRun] = useState(true);
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [runCounter, setRunCounter] = useState(0);
  const [doc, setDoc] = useState(() => buildSrcDoc(TEMPLATES[0].html, TEMPLATES[0].css, TEMPLATES[0].js));
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const shared = readShareFromHash();
    if (shared && (shared.html || shared.css || shared.js)) {
      setHtml(shared.html ?? "");
      setCss(shared.css ?? "");
      setJs(shared.js ?? "");
    }
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const handleShare = async () => {
    const url = buildShareUrl({ html, css, js });
    if (!url) return;
    window.history.replaceState(null, "", url);
    const ok = await copyText(url);
    toast(ok ? "Shareable HTML/CSS/JS link copied!" : "URL hash updated");
  };

  const runPreview = useCallback(() => {
    setLogs([]);
    setDoc(buildSrcDoc(html, css, js));
    setRunCounter((c) => c + 1);
  }, [html, css, js]);

  useEffect(() => {
    if (!autoRun) return;
    const t = setTimeout(runPreview, 260);
    return () => clearTimeout(t);
  }, [autoRun, html, css, js, runPreview]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (ev.data && ev.data.__zbHtmlConsole) {
        setLogs((prev) => [...prev.slice(-49), { level: ev.data.level, text: ev.data.text }]);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const standaloneExport = useMemo(
    () => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ZestBench HTML Export</title>
  <style>
${css}
  </style>
</head>
<body>
${html}
  <script>
${js}
  </script>
</body>
</html>`,
    [html, css, js],
  );

  const activeCode = activeFile === "html" ? html : activeFile === "css" ? css : js;
  const setActiveCode = (val: string) => {
    if (activeFile === "html") setHtml(val);
    else if (activeFile === "css") setCss(val);
    else setJs(val);
  };

  const applyTemplate = (tpl: WebTemplate) => {
    setHtml(tpl.html);
    setCss(tpl.css);
    setJs(tpl.js);
    toast(`Loaded "${tpl.label}" template`);
  };

  const iframeMaxWidth =
    viewport === "mobile" ? "375px" : viewport === "tablet" ? "768px" : "100%";

  return (
    <div className={cn("space-y-4", fullscreen && "fixed inset-0 z-50 flex flex-col bg-bg p-3 sm:p-4")}>
      {!fullscreen ? <CompilerSwitcherBar activeSlug="html-online-editor" /> : null}

      <section
        className={cn(
          "overflow-hidden rounded-2xl border border-line bg-panel shadow-soft",
          fullscreen && "flex min-h-0 flex-1 flex-col",
        )}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel-2/70 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "html", label: "index.html", dot: "#ea580c" },
                { id: "css", label: "style.css", dot: "#2563eb" },
                { id: "js", label: "script.js", dot: "#eab308" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFile(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-[12px] font-bold transition",
                  activeFile === tab.id
                    ? "border-brand-500 bg-panel text-ink shadow-xs"
                    : "border-transparent text-muted hover:bg-panel/60 hover:text-ink",
                )}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tab.dot }} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="rounded-lg border border-line bg-panel px-2 py-1 text-[11px] font-semibold text-muted hover:border-brand-400 hover:text-ink"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <div className="hidden h-5 w-px bg-line sm:block" />

            <div className="flex items-center gap-2">
              <Toggle label="Auto-run" checked={autoRun} onChange={setAutoRun} />
            </div>

            <CopyButton text={standaloneExport} label="Copy HTML" />

            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                downloadText(standaloneExport, "index.html", "text/html");
                toast("Downloaded standalone index.html");
              }}
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleShare}
              title="Copy shareable link"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => applyTemplate(TEMPLATES[0])}
              title="Reset"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              className="icon-btn h-8 w-8"
              onClick={() => setFullscreen((v) => !v)}
              title={fullscreen ? "Exit fullscreen (Esc)" : "Fullscreen"}
            >
              {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={runPreview}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 font-heading text-xs font-bold text-white shadow-sm hover:bg-brand-700"
            >
              <Play className="h-3.5 w-3.5 fill-current" /> Run
            </button>
          </div>
        </div>

        {/* Split Editor + Live Preview */}
        <div className={cn("grid grid-cols-1 lg:grid-cols-2", fullscreen && "min-h-0 flex-1")}>
          {/* Code pane */}
          <div className="flex min-w-0 flex-col border-b border-line bg-[#0f1117] lg:border-b-0 lg:border-r">
            <textarea
              value={activeCode}
              onChange={(e) => setActiveCode(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  runPreview();
                } else if (e.key === "Tab") {
                  e.preventDefault();
                  const t = e.currentTarget;
                  const s = t.selectionStart;
                  const end = t.selectionEnd;
                  setActiveCode(activeCode.slice(0, s) + "  " + activeCode.slice(end));
                  requestAnimationFrame(() => {
                    t.selectionStart = t.selectionEnd = s + 2;
                  });
                }
              }}
              spellCheck={false}
              aria-label={`Edit ${activeFile}`}
              className="min-h-[460px] w-full flex-1 resize-none border-0 bg-transparent p-4 font-mono text-[13px] leading-[1.6] text-zinc-100 !outline-none focus:!outline-none focus-visible:!outline-none focus:ring-0"
            />
          </div>

          {/* Preview + Console pane */}
          <div className="flex min-w-0 flex-col bg-panel-2/40">
            <div className="flex items-center justify-between gap-2 border-b border-line bg-panel px-4 py-2">
              <span className="text-[12px] font-extrabold text-ink">Live Preview</span>
              <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-panel-2 p-0.5">
                {(
                  [
                    { id: "desktop", icon: Monitor, title: "Desktop width" },
                    { id: "tablet", icon: Tablet, title: "Tablet 768px" },
                    { id: "mobile", icon: Smartphone, title: "Mobile 375px" },
                  ] as const
                ).map(({ id, icon: Icon, title }) => (
                  <button
                    key={id}
                    type="button"
                    title={title}
                    onClick={() => setViewport(id)}
                    className={cn(
                      "rounded-md p-1.5 transition",
                      viewport === id ? "bg-brand-600 text-white" : "text-muted hover:text-ink",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-1 items-stretch justify-center bg-bg/80 p-2 min-h-[340px]">
              <iframe
                key={runCounter}
                title="HTML Live Preview"
                sandbox="allow-scripts allow-modals"
                srcDoc={doc}
                style={{ width: iframeMaxWidth, maxWidth: "100%" }}
                className="min-h-[330px] rounded-xl border border-line bg-white shadow-sm transition-all"
              />
            </div>

            {/* Live Console */}
            <div className="border-t border-line bg-[#111215] text-zinc-200">
              <div className="flex items-center justify-between border-b border-zinc-800 px-3.5 py-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                  <Terminal className="h-3.5 w-3.5 text-brand-400" /> Console ({logs.length})
                </span>
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400 hover:text-white"
                >
                  <Eraser className="h-3 w-3" /> Clear
                </button>
              </div>
              <div className="max-h-[110px] overflow-y-auto px-3.5 py-2 font-mono text-[11.5px]">
                {logs.length === 0 ? (
                  <p className="text-zinc-500">console.log() output appears here.</p>
                ) : (
                  logs.map((entry, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "py-0.5",
                        entry.level === "error" && "text-red-400",
                        entry.level === "warn" && "text-amber-300",
                        entry.level === "log" && "text-emerald-300",
                      )}
                    >
                      › {entry.text}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-2 px-4 py-2.5 text-[11px] text-muted">
          <span>100% browser-native sandbox · Zero server uploads</span>
          <span>Shortcut: Ctrl+Enter to refresh preview</span>
        </div>
      </section>
    </div>
  );
}
