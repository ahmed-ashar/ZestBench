"use client";

import {
  ArrowDown,
  ArrowUp,
  Battery,
  Check,
  CheckCheck,
  ChevronLeft,
  Clipboard,
  Download,
  Mic,
  MoreVertical,
  Phone,
  Plus,
  RotateCcw,
  Signal,
  Trash2,
  Upload,
  Video,
  Wifi,
} from "lucide-react";
import { useCallback, useState } from "react";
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

type TabId = "messages" | "contact" | "phone" | "theme";
type ChatItemKind = "incoming" | "outgoing" | "date";
type TickState = "none" | "sent" | "delivered" | "read";
type PhoneOS = "ios" | "android";
type ChatTheme = "light" | "dark";
type ExportFormat = "png" | "jpg" | "webp" | "pdf";

type ChatItem = {
  id: string;
  kind: ChatItemKind;
  text: string;
  time: string;
  ticks: TickState;
  reaction?: string;
  replyTo?: string;
  voiceDuration?: string;
  imageUrl?: string;
};

const initialItems: ChatItem[] = [
  { id: "d1", kind: "date", text: "Today", time: "", ticks: "none" },
  {
    id: "m1",
    kind: "incoming",
    text: "Hey! I'm Alex 👋 Product designer & frontend engineer.",
    time: "5:12 PM",
    ticks: "none",
  },
  {
    id: "m2",
    kind: "outgoing",
    text: "Nice to meet you! What are you building right now? 🙂",
    time: "5:14 PM",
    ticks: "read",
  },
  {
    id: "m3",
    kind: "incoming",
    text: "26 free browser-based tools for devs & creators — gradients, screenshot mockups, and image utilities 🚀",
    time: "5:15 PM",
    ticks: "none",
  },
  {
    id: "m4",
    kind: "outgoing",
    text: "I'll check it out. Bookmarked! 🙌",
    time: "5:16 PM",
    ticks: "read",
    reaction: "👍",
  },
];

const backdropOptions = [
  { id: "clean", label: "Clean", bg: "#f1f5f9", c1: "#f1f5f9", c2: "#e2e8f0" },
  { id: "emerald", label: "Emerald", bg: "#10b981", c1: "#10b981", c2: "#047857" },
  { id: "warm", label: "Terracotta", bg: "#efa87b", c1: "#efa87b", c2: "#c95f2e" },
  { id: "midnight", label: "Midnight", bg: "#1e293b", c1: "#1e293b", c2: "#0f172a" },
];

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
  paragraphs.forEach((para) => {
    const words = para.split(" ");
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

export function FakeWhatsAppChatTool() {
  const toast = useToast();
  const [tab, setTab] = useState<TabId>("messages");
  const [items, setItems] = useState<ChatItem[]>(initialItems);
  const [selectedId, setSelectedId] = useState<string>("m1");

  const [contactName, setContactName] = useState("Alex Rivera");
  const [contactStatus, setContactStatus] = useState("online");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarColor, setAvatarColor] = useState("#16a34a");
  const [unreadCount, setUnreadCount] = useState("12");

  const [os, setOs] = useState<PhoneOS>("ios");
  const [chatTheme, setChatTheme] = useState<ChatTheme>("light");
  const [statusTime, setStatusTime] = useState("9:41");
  const [showEncryption, setShowEncryption] = useState(true);
  const [showInputBar, setShowInputBar] = useState(true);
  const [showPhoneFrame, setShowPhoneFrame] = useState(true);

  const [backdropId, setBackdropId] = useState("warm");
  const [padding, setPadding] = useState(36);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportScale, setExportScale] = useState<1 | 2 | 3>(2);

  const selectedItem = items.find((item) => item.id === selectedId) ?? items[0];

  const updateItem = useCallback((id: string, patch: Partial<ChatItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const addItem = (kind: ChatItemKind) => {
    const next: ChatItem = {
      id: `item-${Date.now()}`,
      kind,
      text:
        kind === "date"
          ? "Yesterday"
          : kind === "incoming"
            ? "New incoming message"
            : "New outgoing reply",
      time: "5:18 PM",
      ticks: kind === "outgoing" ? "read" : "none",
    };
    setItems((prev) => [...prev, next]);
    setSelectedId(next.id);
  };

  const moveItem = (id: string, dir: -1 | 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const deleteItem = (id: string) => {
    if (items.length <= 1) {
      toast("Keep at least one item in the chat");
      return;
    }
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (selectedId === id && next[0]) setSelectedId(next[0].id);
      return next;
    });
  };

  const handleAvatarUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const img = await loadImageFromFile(file);
    setAvatarUrl(img.src);
  };

  const handleAttachmentUpload = async (id: string, files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const img = await loadImageFromFile(file);
    updateItem(id, { imageUrl: img.src });
  };

  const backdrop = backdropOptions.find((b) => b.id === backdropId) ?? backdropOptions[2];
  const isDark = chatTheme === "dark";

  const renderCanvasExport = async (scale: number): Promise<HTMLCanvasElement> => {
    const phoneW = 390;
    const pad = padding;
    // Measure total height first
    const measureCanvas = createCanvas(phoneW, 200);
    const mctx = measureCanvas.getContext("2d")!;
    mctx.font = "400 14px 'DM Sans', system-ui, sans-serif";

    let chatBodyH = 18;
    if (showEncryption) chatBodyH += 56;
    const measuredBlocks: Array<{ item: ChatItem; lines: string[]; blockH: number }> = items.map(
      (item) => {
        if (item.kind === "date") {
          const blockH = 34;
          chatBodyH += blockH;
          return { item, lines: [], blockH };
        }
        const lines = wrapLines(mctx, item.text, 232);
        let h = 24 + lines.length * 19;
        if (item.replyTo) h += 36;
        if (item.voiceDuration) h += 34;
        if (item.imageUrl) h += 130;
        if (item.reaction) h += 12;
        h += 10;
        chatBodyH += h;
        return { item, lines, blockH: h };
      },
    );

    const headerH = os === "ios" ? 96 : 92;
    const footerH = showInputBar ? 58 : 14;
    const phoneH = Math.max(540, headerH + chatBodyH + footerH + 20);
    const W = phoneW + pad * 2;
    const H = phoneH + pad * 2;

    const canvas = createCanvas(W * scale, H * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);

    // Outer backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, backdrop.c1);
    bgGrad.addColorStop(1, backdrop.c2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Phone shell
    const px = pad;
    const py = pad;
    ctx.save();
    if (showPhoneFrame) {
      ctx.shadowColor = "rgba(15,23,42,0.28)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
    }
    ctx.fillStyle = isDark ? "#0b141a" : "#efeae2";
    drawRoundedRect(ctx, px, py, phoneW, phoneH, showPhoneFrame ? 34 : 16);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, px, py, phoneW, phoneH, showPhoneFrame ? 34 : 16);
    ctx.clip();

    // Wallpaper tint
    ctx.fillStyle = isDark ? "#0b141a" : "#efeae2";
    ctx.fillRect(px, py, phoneW, phoneH);

    // Header
    ctx.fillStyle = os === "android" ? (isDark ? "#1f2c34" : "#008069") : isDark ? "#1f2c34" : "#f6f6f6";
    ctx.fillRect(px, py, phoneW, headerH);

    // Status bar
    const headerFg = os === "android" || isDark ? "#ffffff" : "#0f172a";
    ctx.fillStyle = headerFg;
    ctx.font = "700 12px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(statusTime, px + 24, py + 24);
    ctx.textAlign = "right";
    ctx.fillText("5G  100%", px + phoneW - 22, py + 24);
    ctx.textAlign = "left";

    // Contact row
    const cy = py + 62;
    if (os === "ios" && unreadCount) {
      ctx.fillStyle = "#007aff";
      ctx.font = "600 14px 'DM Sans', system-ui, sans-serif";
      ctx.fillText(`‹ ${unreadCount}`, px + 14, cy + 5);
    }
    const avX = os === "ios" ? px + 62 : px + 36;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX, cy, 18, 0, Math.PI * 2);
    ctx.clip();
    if (avatarUrl) {
      const avImg = new Image();
      avImg.src = avatarUrl;
      await new Promise((r) => {
        if (avImg.complete) r(null);
        else {
          avImg.onload = () => r(null);
          avImg.onerror = () => r(null);
        }
      });
      ctx.drawImage(avImg, avX - 18, cy - 18, 36, 36);
    } else {
      ctx.fillStyle = avatarColor;
      ctx.fillRect(avX - 18, cy - 18, 36, 36);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "700 15px 'Space Grotesk', system-ui, sans-serif";
      ctx.fillText(contactName.slice(0, 1).toUpperCase(), avX, cy + 5);
      ctx.textAlign = "left";
    }
    ctx.restore();

    ctx.fillStyle = headerFg;
    ctx.font = "700 15px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(contactName, avX + 26, cy - 2);
    ctx.globalAlpha = 0.72;
    ctx.font = "500 11.5px 'DM Sans', system-ui, sans-serif";
    ctx.fillText(contactStatus, avX + 26, cy + 14);
    ctx.globalAlpha = 1;

    // Chat stream
    let curY = py + headerH + 14;
    if (showEncryption) {
      ctx.fillStyle = isDark ? "#182229" : "#ffeecd";
      drawRoundedRect(ctx, px + 26, curY, phoneW - 52, 42, 10);
      ctx.fill();
      ctx.fillStyle = isDark ? "#ffd279" : "#54656f";
      ctx.textAlign = "center";
      ctx.font = "500 10.5px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("🔒 Messages and calls are end-to-end encrypted.", px + phoneW / 2, curY + 24);
      ctx.textAlign = "left";
      curY += 54;
    }

    for (const block of measuredBlocks) {
      const { item, lines } = block;
      if (item.kind === "date") {
        ctx.font = "600 11px 'DM Sans', system-ui, sans-serif";
        const tw = ctx.measureText(item.text).width + 24;
        ctx.fillStyle = isDark ? "#182229" : "#ffffff";
        drawRoundedRect(ctx, px + (phoneW - tw) / 2, curY, tw, 24, 8);
        ctx.fill();
        ctx.fillStyle = isDark ? "#8696a0" : "#54656f";
        ctx.textAlign = "center";
        ctx.fillText(item.text, px + phoneW / 2, curY + 16);
        ctx.textAlign = "left";
        curY += 34;
        continue;
      }

      const isOut = item.kind === "outgoing";
      ctx.font = "400 14px 'DM Sans', system-ui, sans-serif";
      const longestLine = Math.max(
        110,
        ...lines.map((l) => ctx.measureText(l).width),
        item.replyTo ? 180 : 0,
        item.voiceDuration ? 180 : 0,
      );
      const bubbleW = Math.min(280, longestLine + 32);
      const bx = isOut ? px + phoneW - 14 - bubbleW : px + 14;
      let bh = 28 + lines.length * 19;
      if (item.replyTo) bh += 36;
      if (item.voiceDuration) bh += 34;

      ctx.fillStyle = isOut
        ? isDark
          ? "#005c4b"
          : "#d9fdd3"
        : isDark
          ? "#202c33"
          : "#ffffff";
      drawRoundedRect(ctx, bx, curY, bubbleW, bh, 12);
      ctx.fill();

      let innerY = curY + 14;
      if (item.replyTo) {
        ctx.fillStyle = isDark ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.05)";
        drawRoundedRect(ctx, bx + 8, curY + 6, bubbleW - 16, 28, 6);
        ctx.fill();
        ctx.fillStyle = "#16a34a";
        ctx.fillRect(bx + 8, curY + 6, 3, 28);
        ctx.fillStyle = isDark ? "#d1d5db" : "#475569";
        ctx.font = "500 11px 'DM Sans', system-ui, sans-serif";
        ctx.fillText(item.replyTo.slice(0, 36), bx + 16, curY + 24);
        innerY += 36;
      }

      if (item.voiceDuration) {
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.arc(bx + 20, innerY + 6, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
        ctx.fillRect(bx + 36, innerY + 5, 110, 3);
        ctx.font = "600 11px 'DM Sans', system-ui, sans-serif";
        ctx.fillText(item.voiceDuration, bx + 154, innerY + 10);
        innerY += 32;
      }

      ctx.fillStyle = isDark ? "#e9edef" : "#111b21";
      ctx.font = "400 14px 'DM Sans', system-ui, sans-serif";
      lines.forEach((line, li) => {
        ctx.fillText(line, bx + 12, innerY + 6 + li * 19);
      });

      // Time + ticks
      ctx.textAlign = "right";
      ctx.fillStyle = isDark ? "#8696a0" : "#667781";
      ctx.font = "500 10px 'DM Sans', system-ui, sans-serif";
      const tickLabel =
        isOut && item.ticks !== "none"
          ? item.ticks === "sent"
            ? " ✓"
            : " ✓✓"
          : "";
      ctx.fillText(`${item.time}${tickLabel}`, bx + bubbleW - 10, curY + bh - 8);
      ctx.textAlign = "left";

      if (item.reaction) {
        ctx.fillStyle = isDark ? "#202c33" : "#ffffff";
        drawRoundedRect(ctx, bx + 10, curY + bh - 8, 24, 20, 10);
        ctx.fill();
        ctx.font = "12px system-ui";
        ctx.fillText(item.reaction, bx + 14, curY + bh + 6);
        curY += 12;
      }

      curY += bh + 10;
    }

    if (showInputBar) {
      const iy = py + phoneH - footerH;
      ctx.fillStyle = isDark ? "#1f2c34" : "#f0f2f5";
      ctx.fillRect(px, iy, phoneW, footerH);
      ctx.fillStyle = isDark ? "#2a3942" : "#ffffff";
      drawRoundedRect(ctx, px + 46, iy + 11, phoneW - 106, 36, 18);
      ctx.fill();
      ctx.fillStyle = isDark ? "#8696a0" : "#667781";
      ctx.font = "400 13px 'DM Sans', system-ui, sans-serif";
      ctx.fillText("Message", px + 62, iy + 34);
      ctx.fillStyle = "#00a884";
      ctx.beginPath();
      ctx.arc(px + phoneW - 28, iy + 29, 17, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return canvas;
  };

  const handleCopy = async () => {
    const c = await renderCanvasExport(exportScale);
    const blob = await canvasToBlob(c, "image/png");
    const ok = await copyBlobToClipboard(blob);
    toast(ok ? "Copied chat image to clipboard" : "Clipboard image copy unsupported");
  };

  const handleExport = async () => {
    const c = await renderCanvasExport(exportScale);
    if (exportFormat === "pdf") {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: [c.width, c.height],
      });
      pdf.addImage(c.toDataURL("image/png"), "PNG", 0, 0, c.width, c.height);
      pdf.save("whatsapp-chat-mockup.pdf");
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
    await downloadBlob(blob, `whatsapp-chat-mockup.${exportFormat}`);
    toast(`Downloaded ${exportFormat.toUpperCase()} (${exportScale}×)`);
  };

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title={`WhatsApp chat mockup (${os === "ios" ? "iOS" : "Android"} · ${isDark ? "Dark" : "Light"})`}
          meta="Click any bubble below to edit it in the sidebar"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="chip">{items.length} items</span>
              <button type="button" className="btn btn-sm" onClick={handleCopy}>
                <Clipboard className="h-3.5 w-3.5" /> Copy image
              </button>
              <button type="button" className="btn btn-accent btn-sm" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" /> Export {exportFormat.toUpperCase()}
              </button>
            </div>
          }
          footer={<PreviewFooter>Click any bubble to select &amp; edit · Exports up to 3× HD</PreviewFooter>}
        >
          <div
            className="flex justify-center overflow-x-auto rounded-xl border border-line"
            style={{
              padding: Math.max(12, Math.round(padding * 0.7)),
              background: `linear-gradient(135deg, ${backdrop.c1}, ${backdrop.c2})`,
            }}
          >
            {/* Interactive Phone Mockup */}
            <div
              className={cn(
                "w-full max-w-[390px] overflow-hidden transition-all",
                showPhoneFrame
                  ? "rounded-[34px] border-[6px] border-slate-900 shadow-[0_24px_60px_rgba(15,23,42,0.34)]"
                  : "rounded-2xl border border-black/10 shadow-xl",
                isDark ? "bg-[#0b141a] text-[#e9edef]" : "bg-[#efeae2] text-[#111b21]",
              )}
            >
              {/* Status Bar */}
              <div
                className={cn(
                  "flex items-center justify-between px-6 pb-1 pt-3 text-[11px] font-bold",
                  os === "android"
                    ? isDark
                      ? "bg-[#1f2c34] text-white"
                      : "bg-[#008069] text-white"
                    : isDark
                      ? "bg-[#1f2c34] text-white"
                      : "bg-[#f6f6f6] text-slate-900",
                )}
              >
                <span>{statusTime}</span>
                <span className="flex items-center gap-1.5">
                  <Signal className="h-3 w-3" />
                  <Wifi className="h-3 w-3" />
                  <Battery className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Chat Header */}
              <div
                className={cn(
                  "flex items-center gap-2.5 border-b px-3 py-2.5",
                  os === "android"
                    ? isDark
                      ? "border-white/5 bg-[#1f2c34] text-white"
                      : "border-transparent bg-[#008069] text-white"
                    : isDark
                      ? "border-white/5 bg-[#1f2c34] text-white"
                      : "border-slate-200 bg-[#f6f6f6] text-slate-900",
                )}
              >
                <span className={cn("flex items-center text-sm font-semibold", os === "ios" && "text-[#007aff]")}>
                  <ChevronLeft className="h-5 w-5" />
                  {os === "ios" && unreadCount ? <span className="text-xs">{unreadCount}</span> : null}
                </span>

                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={contactName}
                    className="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold text-white"
                    style={{ background: avatarColor }}
                  >
                    {contactName.slice(0, 1).toUpperCase()}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold leading-tight">{contactName}</p>
                  <p className="truncate text-[11px] opacity-75">{contactStatus}</p>
                </div>

                <div className={cn("flex items-center gap-3", os === "ios" && !isDark && "text-[#007aff]")}>
                  <Video className="h-4 w-4" />
                  <Phone className="h-4 w-4" />
                  {os === "android" ? <MoreVertical className="h-4 w-4" /> : null}
                </div>
              </div>

              {/* Messages Stream */}
              <div className="space-y-2.5 px-3 py-3.5 text-[13.5px]">
                {showEncryption ? (
                  <div
                    className={cn(
                      "mx-3 rounded-lg px-3 py-2 text-center text-[10.5px] leading-snug shadow-xs",
                      isDark ? "bg-[#182229] text-[#ffd279]" : "bg-[#ffeecd] text-[#54656f]",
                    )}
                  >
                    🔒 Messages and calls are end-to-end encrypted. No one outside of this chat can read or listen to them.
                  </div>
                ) : null}

                {items.map((item) => {
                  const isSelected = item.id === selectedId;
                  if (item.kind === "date") {
                    return (
                      <div key={item.id} className="flex justify-center py-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(item.id);
                            setTab("messages");
                          }}
                          className={cn(
                            "rounded-lg px-3 py-1 text-[11px] font-semibold shadow-xs transition",
                            isDark ? "bg-[#182229] text-[#8696a0]" : "bg-white text-[#54656f]",
                            isSelected && "ring-2 ring-accent",
                          )}
                        >
                          {item.text}
                        </button>
                      </div>
                    );
                  }

                  const isOut = item.kind === "outgoing";
                  return (
                    <div
                      key={item.id}
                      className={cn("flex", isOut ? "justify-end" : "justify-start")}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setTab("messages");
                        }}
                        className={cn(
                          "relative max-w-[82%] rounded-xl px-3 py-2 text-left shadow-xs transition",
                          isOut
                            ? isDark
                              ? "bg-[#005c4b] text-[#e9edef]"
                              : "bg-[#d9fdd3] text-[#111b21]"
                            : isDark
                              ? "bg-[#202c33] text-[#e9edef]"
                              : "bg-white text-[#111b21]",
                          isSelected && "ring-2 ring-accent",
                          item.reaction && "mb-2.5",
                        )}
                      >
                        {item.replyTo ? (
                          <div
                            className={cn(
                              "mb-1.5 rounded-md border-l-[3px] border-[#16a34a] px-2 py-1 text-[11px]",
                              isDark ? "bg-black/25 text-slate-300" : "bg-black/5 text-slate-600",
                            )}
                          >
                            {item.replyTo}
                          </div>
                        ) : null}
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="mb-1.5 max-h-40 w-full rounded-lg object-cover"
                          />
                        ) : null}
                        {item.voiceDuration ? (
                          <div className="mb-1 flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16a34a] text-white">
                              ▶
                            </span>
                            <span className="h-1 flex-1 rounded-full bg-current/25" />
                            <span className="font-mono text-[10px] opacity-75">{item.voiceDuration}</span>
                          </div>
                        ) : null}

                        <p className="whitespace-pre-wrap leading-snug">{item.text}</p>
                        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-65">
                          <span>{item.time}</span>
                          {isOut && item.ticks === "sent" ? <Check className="h-3 w-3" /> : null}
                          {isOut && item.ticks === "delivered" ? <CheckCheck className="h-3 w-3" /> : null}
                          {isOut && item.ticks === "read" ? (
                            <CheckCheck className="h-3 w-3 text-[#53bdeb]" />
                          ) : null}
                        </div>

                        {item.reaction ? (
                          <span
                            className={cn(
                              "absolute -bottom-3 left-2 rounded-full border px-1.5 py-0.5 text-[11px] shadow-sm",
                              isDark ? "border-white/10 bg-[#202c33]" : "border-slate-200 bg-white",
                            )}
                          >
                            {item.reaction}
                          </span>
                        ) : null}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Input Bar */}
              {showInputBar ? (
                <div
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5",
                    isDark ? "bg-[#1f2c34]" : "bg-[#f0f2f5]",
                  )}
                >
                  <Plus className="h-5 w-5 opacity-65" />
                  <div
                    className={cn(
                      "flex-1 rounded-full px-3.5 py-1.5 text-xs opacity-65",
                      isDark ? "bg-[#2a3942]" : "bg-white",
                    )}
                  >
                    Message
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00a884] text-white">
                    <Mic className="h-4 w-4" />
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="WhatsApp studio"
          subtitle="Messages, contact, device & backdrop"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setItems(initialItems);
                setSelectedId("m1");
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
                { value: "messages", label: "Messages", count: items.length },
                { value: "contact", label: "Contact" },
                { value: "phone", label: "Phone" },
                { value: "theme", label: "Theme" },
              ]}
            />
          </div>

          {tab === "messages" ? (
            <ControlSection>
              <div className="grid grid-cols-3 gap-1.5">
                <button type="button" className="btn btn-sm" onClick={() => addItem("incoming")}>
                  + Incoming
                </button>
                <button type="button" className="btn btn-sm" onClick={() => addItem("outgoing")}>
                  + Outgoing
                </button>
                <button type="button" className="btn btn-sm" onClick={() => addItem("date")}>
                  + Date pill
                </button>
              </div>

              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {items.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setSelectedId(it.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition",
                      it.id === selectedId
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-panel text-muted hover:border-line-strong",
                    )}
                  >
                    <span className="truncate font-semibold">
                      [{it.kind}] {it.text}
                    </span>
                    <span className="shrink-0 font-mono text-[10px]">{it.time || "pill"}</span>
                  </button>
                ))}
              </div>

              {selectedItem ? (
                <div className="space-y-2.5 rounded-xl border border-line bg-panel-2/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold capitalize">
                      Edit {selectedItem.kind}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="icon-btn h-7 w-7"
                        onClick={() => moveItem(selectedItem.id, -1)}
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn h-7 w-7"
                        onClick={() => moveItem(selectedItem.id, 1)}
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn h-7 w-7 hover:!text-red-500"
                        onClick={() => deleteItem(selectedItem.id)}
                        aria-label="Delete item"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    className="input text-xs"
                    value={selectedItem.text}
                    onChange={(e) => updateItem(selectedItem.id, { text: e.target.value })}
                  />

                  {selectedItem.kind !== "date" ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="field-label">Time</label>
                          <input
                            className="input text-xs"
                            value={selectedItem.time}
                            onChange={(e) => updateItem(selectedItem.id, { time: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="field-label">Reaction</label>
                          <input
                            className="input text-xs"
                            placeholder="👍 ❤️ 😂"
                            value={selectedItem.reaction ?? ""}
                            onChange={(e) =>
                              updateItem(selectedItem.id, { reaction: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      {selectedItem.kind === "outgoing" ? (
                        <div className="space-y-1">
                          <span className="field-label">Delivery ticks</span>
                          <Segmented
                            value={selectedItem.ticks}
                            onChange={(ticks) => updateItem(selectedItem.id, { ticks })}
                            options={[
                              { value: "none", label: "None" },
                              { value: "sent", label: "Sent" },
                              { value: "delivered", label: "2×" },
                              { value: "read", label: "Blue" },
                            ]}
                          />
                        </div>
                      ) : null}

                      <div>
                        <label className="field-label">Quoted reply (optional)</label>
                        <input
                          className="input text-xs"
                          placeholder="Replying to…"
                          value={selectedItem.replyTo ?? ""}
                          onChange={(e) =>
                            updateItem(selectedItem.id, { replyTo: e.target.value })
                          }
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="field-label">Voice note</label>
                          <input
                            className="input text-xs"
                            placeholder="0:18"
                            value={selectedItem.voiceDuration ?? ""}
                            onChange={(e) =>
                              updateItem(selectedItem.id, { voiceDuration: e.target.value })
                            }
                          />
                        </div>
                        <div className="flex flex-col justify-end">
                          <label className="btn btn-sm cursor-pointer">
                            <Upload className="h-3.5 w-3.5" /> Photo
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleAttachmentUpload(selectedItem.id, e.target.files)
                              }
                            />
                          </label>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}
            </ControlSection>
          ) : null}

          {tab === "contact" ? (
            <ControlSection>
              <div className="space-y-1.5">
                <label className="field-label">Contact name</label>
                <input
                  className="input"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="field-label">Status / subtitle</label>
                <input
                  className="input"
                  value={contactStatus}
                  onChange={(e) => setContactStatus(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="field-label">Unread badge (iOS)</label>
                <input
                  className="input"
                  value={unreadCount}
                  onChange={(e) => setUnreadCount(e.target.value)}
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

          {tab === "phone" ? (
            <ControlSection>
              <div className="space-y-1.5">
                <span className="field-label">Device OS</span>
                <Segmented
                  value={os}
                  onChange={setOs}
                  options={[
                    { value: "ios", label: "iOS" },
                    { value: "android", label: "Android" },
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <span className="field-label">Appearance</span>
                <Segmented
                  value={chatTheme}
                  onChange={setChatTheme}
                  options={[
                    { value: "light", label: "Light" },
                    { value: "dark", label: "Dark" },
                  ]}
                />
              </div>
              <div className="space-y-1.5">
                <label className="field-label">Status bar clock</label>
                <input
                  className="input"
                  value={statusTime}
                  onChange={(e) => setStatusTime(e.target.value)}
                />
              </div>
              <Toggle
                label="Encryption notice"
                checked={showEncryption}
                onChange={setShowEncryption}
              />
              <Toggle label="Message input bar" checked={showInputBar} onChange={setShowInputBar} />
              <Toggle label="Phone bezel frame" checked={showPhoneFrame} onChange={setShowPhoneFrame} />
            </ControlSection>
          ) : null}

          {tab === "theme" ? (
            <ControlSection>
              <span className="field-label">Export backdrop</span>
              <div className="grid grid-cols-2 gap-2">
                {backdropOptions.map((b) => (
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
                min={12}
                max={72}
                unit="px"
                onChange={setPadding}
              />
            </ControlSection>
          ) : null}

          <ControlSection title="Export screenshot">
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
