"use client";

import {
  BadgeCheck,
  BarChart2,
  Bookmark,
  Clipboard,
  Download,
  Heart,
  MessageCircle,
  Repeat2,
  RotateCcw,
  Share,
  Upload,
} from "lucide-react";
import { useState } from "react";
import {
  ColorField,
  Segmented,
  Slider,
  Tabs,
  Toggle,
  useToast,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import {
  canvasToBlob,
  copyBlobToClipboard,
  createCanvas,
  downloadBlob,
  loadImageFromFile,
} from "@/lib/image";
import { cn } from "@/lib/utils";

type TabId = "post" | "author" | "layout" | "theme";
type XTheme = "light" | "dim" | "dark";
type VerifiedType = "blue" | "gold" | "gray" | "none";
type ExportFormat = "png" | "jpg" | "webp" | "pdf";

const backdrops = [
  { id: "terracotta", label: "Terracotta", c1: "#efa87b", c2: "#c95f2e" },
  { id: "sky", label: "X Sky", c1: "#38bdf8", c2: "#0284c7" },
  { id: "violet", label: "Violet", c1: "#a855f7", c2: "#4f46e5" },
  { id: "slate", label: "Minimal", c1: "#f8fafc", c2: "#e2e8f0" },
];

function renderRichText(text: string) {
  const tokens = text.split(/(\s+)/);
  return tokens.map((tok, i) => {
    if (/^(#|@|https?:\/\/)\S+/.test(tok)) {
      return (
        <span key={i} className="text-[#1d9bf0]">
          {tok}
        </span>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  paragraphs.forEach((p) => {
    const words = p.split(" ");
    let current = "";
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    });
    lines.push(current);
  });
  return lines;
}

export function FakeTwitterPostTool() {
  const toast = useToast();
  const [tab, setTab] = useState<TabId>("post");

  const [name, setName] = useState("Alex Rivera");
  const [handle, setHandle] = useState("zestbench");
  const [verified, setVerified] = useState<VerifiedType>("blue");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarColor, setAvatarColor] = useState("#0d9488");

  const [postText, setPostText] = useState(
    "Just shipped 26 local-first browser tools on @zestbench 🚀\n\nNo accounts, no server uploads — craft mesh gradients, beautify screenshots, and edit images straight in your browser.\n\n#webdev #designsystems #frontend",
  );
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  const [showPoll, setShowPoll] = useState(false);
  const [pollOpts, setPollOpts] = useState([
    { label: "CSS Generators", pct: 48 },
    { label: "Image Tools", pct: 32 },
    { label: "Social Mockups", pct: 20 },
  ]);

  const [showQuote, setShowQuote] = useState(false);
  const [quoteAuthor, setQuoteAuthor] = useState("ZestBench");
  const [quoteHandle, setQuoteHandle] = useState("zestbench");
  const [quoteText, setQuoteText] = useState(
    "Fast, focused utilities built for people who ship on the web.",
  );

  const [showNote, setShowNote] = useState(false);
  const [noteText, setNoteText] = useState(
    "Readers added context: All image and CSS tools run locally in your browser without server uploads.",
  );

  const [timeStr, setTimeStr] = useState("2:48 PM");
  const [dateStr, setDateStr] = useState("Nov 12, 2026");
  const [views, setViews] = useState("142.8K");
  const [replies, setReplies] = useState("128");
  const [reposts, setReposts] = useState("412");
  const [likes, setLikes] = useState("3.4K");
  const [bookmarks, setBookmarks] = useState("890");
  const [showMetrics, setShowMetrics] = useState(true);

  const [xTheme, setXTheme] = useState<XTheme>("light");
  const [cardRadius, setCardRadius] = useState(20);
  const [backdropId, setBackdropId] = useState("terracotta");
  const [padding, setPadding] = useState(44);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<1 | 2 | 3>(2);

  const backdrop = backdrops.find((b) => b.id === backdropId) ?? backdrops[0];

  const themePalette =
    xTheme === "light"
      ? { card: "#ffffff", fg: "#0f1419", muted: "#536471", border: "#eff3f4", sub: "#f7f9f9" }
      : xTheme === "dim"
        ? { card: "#15202b", fg: "#f7f9f9", muted: "#8b98a5", border: "#38444d", sub: "#1e2732" }
        : { card: "#000000", fg: "#e7e9ea", muted: "#71767b", border: "#2f3336", sub: "#16181c" };

  const badgeColor =
    verified === "blue"
      ? "#1d9bf0"
      : verified === "gold"
        ? "#e2b719"
        : verified === "gray"
          ? "#829aab"
          : null;

  const handleAvatarUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const img = await loadImageFromFile(file);
    setAvatarUrl(img.src);
  };

  const handleMediaUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const img = await loadImageFromFile(file);
    setMediaUrl(img.src);
  };

  const renderExportCanvas = async (scale: number): Promise<HTMLCanvasElement> => {
    const cardW = 580;
    const pad = padding;
    const tmp = createCanvas(cardW, 200);
    const mctx = tmp.getContext("2d")!;
    mctx.font = "400 16px 'DM Sans', system-ui, sans-serif";
    const bodyLines = wrapLines(mctx, postText, cardW - 48);

    let cardH = 92 + bodyLines.length * 23;
    if (mediaUrl) cardH += 250;
    if (showPoll) cardH += 24 + pollOpts.length * 36;
    if (showQuote) cardH += 94;
    if (showNote) cardH += 76;
    cardH += 44; // timestamp
    if (showMetrics) cardH += 48;
    cardH += 18;

    const W = cardW + pad * 2;
    const H = cardH + pad * 2;
    const canvas = createCanvas(W * scale, H * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);

    // Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, backdrop.c1);
    bgGrad.addColorStop(1, backdrop.c2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Card
    ctx.save();
    ctx.shadowColor = "rgba(15,23,42,0.22)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = themePalette.card;
    drawRoundedRect(ctx, pad, pad, cardW, cardH, cardRadius);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = themePalette.border;
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, pad, pad, cardW, cardH, cardRadius);
    ctx.stroke();

    const x0 = pad + 24;
    let y = pad + 24;

    // Avatar
    ctx.save();
    ctx.beginPath();
    ctx.arc(x0 + 22, y + 22, 22, 0, Math.PI * 2);
    ctx.clip();
    if (avatarUrl) {
      const av = new Image();
      av.src = avatarUrl;
      await new Promise((r) => {
        if (av.complete) r(null);
        else {
          av.onload = () => r(null);
          av.onerror = () => r(null);
        }
      });
      ctx.drawImage(av, x0, y, 44, 44);
    } else {
      ctx.fillStyle = avatarColor;
      ctx.fillRect(x0, y, 44, 44);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "700 18px 'Space Grotesk', system-ui, sans-serif";
      ctx.fillText(name.slice(0, 1).toUpperCase(), x0 + 22, y + 28);
      ctx.textAlign = "left";
    }
    ctx.restore();

    // Name + handle + verified dot
    ctx.fillStyle = themePalette.fg;
    ctx.font = "700 15px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(name, x0 + 54, y + 18);
    if (badgeColor) {
      const nw = ctx.measureText(name).width;
      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.arc(x0 + 54 + nw + 11, y + 13, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 9px system-ui";
      ctx.fillText("✓", x0 + 54 + nw + 7.5, y + 16.5);
    }
    ctx.fillStyle = themePalette.muted;
    ctx.font = "400 13.5px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(`@${handle}`, x0 + 54, y + 38);

    // X logo mark
    ctx.fillStyle = themePalette.fg;
    ctx.font = "800 18px 'Space Grotesk', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("𝕏", pad + cardW - 24, y + 24);
    ctx.textAlign = "left";

    y += 66;

    // Post body
    ctx.font = "400 16px 'DM Sans', system-ui, sans-serif";
    bodyLines.forEach((line) => {
      let cx = x0;
      const parts = line.split(/(\s+)/);
      parts.forEach((p) => {
        ctx.fillStyle = /^(#|@|https?:\/\/)\S+/.test(p) ? "#1d9bf0" : themePalette.fg;
        ctx.fillText(p, cx, y);
        cx += ctx.measureText(p).width;
      });
      y += 23;
    });

    // Media
    if (mediaUrl) {
      y += 8;
      const mImg = new Image();
      mImg.src = mediaUrl;
      await new Promise((r) => {
        if (mImg.complete) r(null);
        else {
          mImg.onload = () => r(null);
          mImg.onerror = () => r(null);
        }
      });
      ctx.save();
      drawRoundedRect(ctx, x0, y, cardW - 48, 230, 14);
      ctx.clip();
      ctx.drawImage(mImg, x0, y, cardW - 48, 230);
      ctx.restore();
      y += 242;
    }

    // Poll
    if (showPoll) {
      y += 8;
      pollOpts.forEach((opt) => {
        ctx.fillStyle = themePalette.sub;
        drawRoundedRect(ctx, x0, y, cardW - 48, 30, 8);
        ctx.fill();
        ctx.fillStyle = "rgba(29, 155, 240, 0.22)";
        drawRoundedRect(ctx, x0, y, ((cardW - 48) * opt.pct) / 100, 30, 8);
        ctx.fill();
        ctx.fillStyle = themePalette.fg;
        ctx.font = "600 13px 'DM Sans', system-ui, sans-serif";
        ctx.fillText(opt.label, x0 + 12, y + 19);
        ctx.textAlign = "right";
        ctx.fillText(`${opt.pct}%`, pad + cardW - 36, y + 19);
        ctx.textAlign = "left";
        y += 36;
      });
      y += 8;
    }

    // Quoted post
    if (showQuote) {
      y += 8;
      ctx.strokeStyle = themePalette.border;
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, x0, y, cardW - 48, 80, 14);
      ctx.stroke();
      ctx.fillStyle = themePalette.fg;
      ctx.font = "700 13px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(`${quoteAuthor} @${quoteHandle}`, x0 + 14, y + 24);
      ctx.fillStyle = themePalette.muted;
      ctx.font = "400 13px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(quoteText.slice(0, 66), x0 + 14, y + 48);
      y += 90;
    }

    // Community note
    if (showNote) {
      y += 8;
      ctx.fillStyle = themePalette.sub;
      drawRoundedRect(ctx, x0, y, cardW - 48, 62, 12);
      ctx.fill();
      ctx.fillStyle = themePalette.fg;
      ctx.font = "700 12px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("Community Note", x0 + 12, y + 20);
      ctx.fillStyle = themePalette.muted;
      ctx.font = "400 12px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(noteText.slice(0, 74), x0 + 12, y + 42);
      y += 72;
    }

    // Timestamp
    y += 14;
    ctx.fillStyle = themePalette.muted;
    ctx.font = "400 13px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(`${timeStr} · ${dateStr} · ${views} Views`, x0, y);
    y += 16;

    if (showMetrics) {
      ctx.strokeStyle = themePalette.border;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(pad + cardW - 24, y);
      ctx.stroke();
      y += 28;
      ctx.fillStyle = themePalette.muted;
      ctx.font = "500 13px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(
        `💬 ${replies}     🔁 ${reposts}     ♥ ${likes}     🔖 ${bookmarks}`,
        x0,
        y,
      );
    }

    return canvas;
  };

  const handleCopy = async () => {
    const c = await renderExportCanvas(exportScale);
    const blob = await canvasToBlob(c, "image/png");
    const ok = await copyBlobToClipboard(blob);
    toast(ok ? "Copied X post image to clipboard" : "Clipboard image copy unsupported");
  };

  const handleExport = async () => {
    const c = await renderExportCanvas(exportScale);
    if (exportFormat === "pdf") {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: c.width >= c.height ? "landscape" : "portrait",
        unit: "px",
        format: [c.width, c.height],
      });
      pdf.addImage(c.toDataURL("image/png"), "PNG", 0, 0, c.width, c.height);
      pdf.save("x-post-mockup.pdf");
      toast(`Downloaded PDF (${exportScale}×)`);
      return;
    }
    const mime =
      exportFormat === "jpg"
        ? "image/jpeg"
        : exportFormat === "webp"
          ? "image/webp"
          : "image/png";
    const blob = await canvasToBlob(c, mime, 0.94);
    await downloadBlob(blob, `x-post-mockup.${exportFormat}`);
    toast(`Downloaded ${exportFormat.toUpperCase()} (${exportScale}×)`);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="X (Twitter) post mockup"
          meta="Live preview with Light, Dim & Dark card themes"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="chip capitalize">{xTheme} mode</span>
              <button type="button" className="btn btn-sm" onClick={handleCopy}>
                <Clipboard className="h-3.5 w-3.5" /> Copy image
              </button>
              <button type="button" className="btn btn-accent btn-sm" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" /> Export {exportFormat.toUpperCase()}
              </button>
            </div>
          }
          footer={<PreviewFooter>Fictional mockup studio · Exports up to 3× Retina HD</PreviewFooter>}
        >
          <div
            className="flex justify-center overflow-x-auto rounded-xl border border-line"
            style={{
              padding: Math.max(14, Math.round(padding * 0.72)),
              background: `linear-gradient(135deg, ${backdrop.c1}, ${backdrop.c2})`,
            }}
          >
            <div
              className="w-full max-w-[580px] border p-5 shadow-[0_24px_60px_rgba(15,23,42,0.22)] transition-all sm:p-6"
              style={{
                backgroundColor: themePalette.card,
                color: themePalette.fg,
                borderColor: themePalette.border,
                borderRadius: cardRadius,
              }}
            >
              {/* Author header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={name}
                      className="h-11 w-11 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-heading text-base font-bold text-white"
                      style={{ background: avatarColor }}
                    >
                      {name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="text-[15px] font-bold leading-tight">{name}</span>
                      {badgeColor ? (
                        <BadgeCheck
                          className="h-4 w-4 shrink-0 text-white"
                          style={{ fill: badgeColor }}
                        />
                      ) : null}
                    </div>
                    <p className="text-[13px]" style={{ color: themePalette.muted }}>
                      @{handle}
                    </p>
                  </div>
                </div>
                <span className="font-heading text-xl font-bold leading-none">𝕏</span>
              </div>

              {/* Post Copy */}
              <div className="mt-4 whitespace-pre-wrap text-[15.5px] leading-[1.48]">
                {renderRichText(postText)}
              </div>

              {/* Optional Media */}
              {mediaUrl ? (
                <div className="mt-3 overflow-hidden rounded-2xl border" style={{ borderColor: themePalette.border }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl} alt="" className="max-h-72 w-full object-cover" />
                </div>
              ) : null}

              {/* Optional Poll */}
              {showPoll ? (
                <div className="mt-3 space-y-2">
                  {pollOpts.map((opt, idx) => (
                    <div
                      key={idx}
                      className="relative flex items-center justify-between overflow-hidden rounded-lg px-3 py-2 text-[13px] font-semibold"
                      style={{ backgroundColor: themePalette.sub }}
                    >
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-[#1d9bf0]/25"
                        style={{ width: `${opt.pct}%` }}
                      />
                      <span className="relative z-10">{opt.label}</span>
                      <span className="relative z-10 font-mono text-xs">{opt.pct}%</span>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Optional Quoted Post */}
              {showQuote ? (
                <div
                  className="mt-3 rounded-2xl border p-3.5 text-[13px]"
                  style={{ borderColor: themePalette.border }}
                >
                  <p className="font-bold">
                    {quoteAuthor}{" "}
                    <span className="font-normal" style={{ color: themePalette.muted }}>
                      @{quoteHandle}
                    </span>
                  </p>
                  <p className="mt-1 opacity-90">{quoteText}</p>
                </div>
              ) : null}

              {/* Optional Community Note */}
              {showNote ? (
                <div
                  className="mt-3 rounded-xl border p-3 text-[12px]"
                  style={{
                    backgroundColor: themePalette.sub,
                    borderColor: themePalette.border,
                  }}
                >
                  <p className="font-bold">Community Note</p>
                  <p className="mt-1" style={{ color: themePalette.muted }}>
                    {noteText}
                  </p>
                </div>
              ) : null}

              {/* Timestamp */}
              <div
                className="mt-4 flex flex-wrap items-center gap-1.5 text-[13px]"
                style={{ color: themePalette.muted }}
              >
                <span>{timeStr}</span>
                <span>·</span>
                <span>{dateStr}</span>
                <span>·</span>
                <span>
                  <strong style={{ color: themePalette.fg }}>{views}</strong> Views
                </span>
              </div>

              {/* Engagement bar */}
              {showMetrics ? (
                <div
                  className="mt-3 flex items-center justify-between border-t pt-3 text-[13px]"
                  style={{
                    borderColor: themePalette.border,
                    color: themePalette.muted,
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4" /> {replies}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Repeat2 className="h-4 w-4" /> {reposts}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Heart className="h-4 w-4" /> {likes}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Bookmark className="h-4 w-4" /> {bookmarks}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BarChart2 className="h-4 w-4" />
                    <Share className="h-4 w-4" />
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="X post studio"
          subtitle="Post, author, layout & backdrop"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setXTheme("light");
                setVerified("blue");
                setShowPoll(false);
                setShowQuote(false);
                setShowNote(false);
                setMediaUrl(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <div className="px-3 pt-2">
            <Tabs
              value={tab}
              onChange={setTab}
              tabs={[
                { value: "post", label: "Post" },
                { value: "author", label: "Author" },
                { value: "layout", label: "Layout" },
                { value: "theme", label: "Theme" },
              ]}
            />
          </div>

          {tab === "post" ? (
            <ControlSection>
              <div className="space-y-1.5">
                <label className="field-label">Post content</label>
                <textarea
                  rows={5}
                  className="input text-xs leading-relaxed"
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                />
              </div>

              <div className="flex gap-2">
                <label className="btn btn-sm flex-1 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Attach image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleMediaUpload(e.target.files)}
                  />
                </label>
                {mediaUrl ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setMediaUrl(null)}
                  >
                    Remove
                  </button>
                ) : null}
              </div>

              <Toggle label="Include Poll" checked={showPoll} onChange={setShowPoll} />
              {showPoll ? (
                <div className="space-y-2 rounded-xl border border-line bg-panel-2/60 p-2.5">
                  {pollOpts.map((opt, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_68px] gap-1.5">
                      <input
                        className="input text-xs"
                        value={opt.label}
                        onChange={(e) =>
                          setPollOpts((prev) =>
                            prev.map((o, i) => (i === idx ? { ...o, label: e.target.value } : o)),
                          )
                        }
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="input font-mono text-xs"
                        value={opt.pct}
                        onChange={(e) =>
                          setPollOpts((prev) =>
                            prev.map((o, i) =>
                              i === idx ? { ...o, pct: Number(e.target.value) || 0 } : o,
                            ),
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : null}

              <Toggle label="Include Quoted Post" checked={showQuote} onChange={setShowQuote} />
              {showQuote ? (
                <div className="space-y-2 rounded-xl border border-line bg-panel-2/60 p-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      className="input text-xs"
                      value={quoteAuthor}
                      onChange={(e) => setQuoteAuthor(e.target.value)}
                      placeholder="Author"
                    />
                    <input
                      className="input text-xs"
                      value={quoteHandle}
                      onChange={(e) => setQuoteHandle(e.target.value)}
                      placeholder="handle"
                    />
                  </div>
                  <textarea
                    rows={2}
                    className="input text-xs"
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                  />
                </div>
              ) : null}

              <Toggle label="Include Community Note" checked={showNote} onChange={setShowNote} />
              {showNote ? (
                <textarea
                  rows={2}
                  className="input text-xs"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="field-label">Time</label>
                  <input
                    className="input text-xs"
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Date</label>
                  <input
                    className="input text-xs"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                  />
                </div>
              </div>

              <Toggle
                label="Show engagement metrics"
                checked={showMetrics}
                onChange={setShowMetrics}
              />
              {showMetrics ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <div>
                    <label className="field-label">Views</label>
                    <input
                      className="input text-xs"
                      value={views}
                      onChange={(e) => setViews(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label">Replies</label>
                    <input
                      className="input text-xs"
                      value={replies}
                      onChange={(e) => setReplies(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label">Reposts</label>
                    <input
                      className="input text-xs"
                      value={reposts}
                      onChange={(e) => setReposts(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label">Likes</label>
                    <input
                      className="input text-xs"
                      value={likes}
                      onChange={(e) => setLikes(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label">Saved</label>
                    <input
                      className="input text-xs"
                      value={bookmarks}
                      onChange={(e) => setBookmarks(e.target.value)}
                    />
                  </div>
                </div>
              ) : null}
            </ControlSection>
          ) : null}

          {tab === "author" ? (
            <ControlSection>
              <div className="space-y-1.5">
                <label className="field-label">Display name</label>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="field-label">Handle (without @)</label>
                <input
                  className="input"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.replace(/^@/, ""))}
                />
              </div>
              <div className="space-y-1.5">
                <span className="field-label">Verified badge</span>
                <Segmented
                  value={verified}
                  onChange={setVerified}
                  options={[
                    { value: "blue", label: "Blue" },
                    { value: "gold", label: "Gold" },
                    { value: "gray", label: "Gray" },
                    { value: "none", label: "None" },
                  ]}
                />
              </div>
              <ColorField label="Avatar color" value={avatarColor} onChange={setAvatarColor} />
              <div className="flex gap-2">
                <label className="btn btn-sm flex-1 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Upload avatar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleAvatarUpload(e.target.files)}
                  />
                </label>
                {avatarUrl ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setAvatarUrl(null)}
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </ControlSection>
          ) : null}

          {tab === "layout" ? (
            <ControlSection>
              <div className="space-y-1.5">
                <span className="field-label">Card appearance</span>
                <Segmented
                  value={xTheme}
                  onChange={setXTheme}
                  options={[
                    { value: "light", label: "Light" },
                    { value: "dim", label: "Dim" },
                    { value: "dark", label: "Dark" },
                  ]}
                />
              </div>
              <Slider
                label="Card radius"
                value={cardRadius}
                min={0}
                max={32}
                unit="px"
                onChange={setCardRadius}
              />
            </ControlSection>
          ) : null}

          {tab === "theme" ? (
            <ControlSection>
              <span className="field-label">Backdrop theme</span>
              <div className="grid grid-cols-2 gap-2">
                {backdrops.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBackdropId(b.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border p-2 text-xs font-semibold transition",
                      backdropId === b.id
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-panel text-muted",
                    )}
                  >
                    <span
                      className="h-5 w-5 rounded-md border border-black/10"
                      style={{ background: `linear-gradient(135deg, ${b.c1}, ${b.c2})` }}
                    />
                    {b.label}
                  </button>
                ))}
              </div>
              <Slider
                label="Padding"
                value={padding}
                min={16}
                max={80}
                unit="px"
                onChange={setPadding}
              />
            </ControlSection>
          ) : null}

          <ControlSection title="Export mockup">
            <Segmented
              value={exportFormat}
              onChange={setExportFormat}
              options={[
                { value: "png", label: "PNG" },
                { value: "jpg", label: "JPG" },
                { value: "webp", label: "WebP" },
                { value: "pdf", label: "PDF" },
              ]}
            />
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setExportScale(s)}
                  className={cn(
                    "rounded-lg border py-1.5 font-mono text-xs font-bold transition",
                    exportScale === s
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-panel text-muted hover:border-line-strong",
                  )}
                >
                  {s}×
                </button>
              ))}
            </div>
            <button type="button" onClick={handleExport} className="btn btn-accent w-full">
              <Download className="h-4 w-4" />
              Download {exportFormat.toUpperCase()} ({exportScale}×)
            </button>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
