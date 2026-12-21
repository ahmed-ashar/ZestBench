"use client";

import {
  Activity,
  ALargeSmall,
  AlignJustify,
  AlignLeft,
  AppWindow,
  ArrowLeftRight,
  ArrowRightLeft,
  AtSign,
  AudioLines,
  BarChart3,
  Barcode,
  Blend,
  BookOpen,
  Braces,
  Briefcase,
  Calculator,
  CalendarClock,
  CaseSensitive,
  CircleDot,
  Clock,
  Code2,
  Columns2,
  Contrast,
  Cpu,
  Crop,
  Database,
  Eye,
  EyeOff,
  Feather,
  FileCode2,
  FileCog,
  FileImage,
  FileJson,
  FileLock2,
  FileOutput,
  Files,
  FileSearch,
  FileStack,
  FileText,
  FlaskConical,
  Frame,
  Gauge,
  GitCompare,
  Globe,
  Grid3X3,
  Hash,
  Image as ImageIcon,
  KeyRound,
  Landmark,
  Layers,
  Layers3,
  LayoutGrid,
  Lock,
  MessageCircle,
  Monitor,
  Network,
  Palette,
  PenLine,
  PenTool,
  Pipette,
  QrCode,
  Receipt,
  Regex,
  RotateCw,
  Ruler,
  Scan,
  ScanLine,
  Scaling,
  SearchCode,
  Shapes,
  Shield,
  ShieldCheck,
  ShieldOff,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Stamp,
  Table2,
  Terminal,
  Timer,
  Type,
  Video,
  WandSparkles,
  Waves,
  Webhook,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  Activity,
  ALargeSmall,
  AlignJustify,
  AlignLeft,
  AppWindow,
  ArrowLeftRight,
  ArrowRightLeft,
  AtSign,
  AudioLines,
  BarChart3,
  Barcode,
  Blend,
  BookOpen,
  Braces,
  Briefcase,
  Calculator,
  CalendarClock,
  CaseSensitive,
  CircleDot,
  Clock,
  Code2,
  Columns2,
  Contrast,
  Cpu,
  Crop,
  Database,
  Eye,
  EyeOff,
  Feather,
  FileCode2,
  FileCog,
  FileImage,
  FileJson,
  FileLock2,
  FileOutput,
  Files,
  FileSearch,
  FileStack,
  FileText,
  FlaskConical,
  Frame,
  Gauge,
  GitCompare,
  Globe,
  Grid3X3,
  Hash,
  Image: ImageIcon,
  KeyRound,
  Landmark,
  Layers,
  Layers3,
  LayoutGrid,
  Lock,
  MessageCircle,
  Monitor,
  Network,
  Palette,
  PenLine,
  PenTool,
  Pipette,
  QrCode,
  Receipt,
  Regex,
  RotateCw,
  Ruler,
  Scan,
  ScanLine,
  Scaling,
  SearchCode,
  Shapes,
  Shield,
  ShieldCheck,
  ShieldOff,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Stamp,
  Table2,
  Terminal,
  Timer,
  Type,
  Video,
  WandSparkles,
  Waves,
  Webhook,
  Workflow,
};

export function ToolIcon({
  name,
  className,
  strokeWidth = 2,
  style,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}) {
  const Icon = iconMap[name] ?? Blend;
  return (
    <Icon
      className={className}
      strokeWidth={strokeWidth}
      style={style}
      aria-hidden="true"
    />
  );
}

const sizeClasses = {
  xs: { box: "h-8 w-8 rounded-[9px]", icon: "h-4 w-4" },
  sm: { box: "h-10 w-10 rounded-[11px]", icon: "h-[19px] w-[19px]" },
  md: { box: "h-12 w-12 rounded-[13px]", icon: "h-[22px] w-[22px]" },
  lg: { box: "h-[52px] w-[52px] rounded-[14px]", icon: "h-6 w-6" },
};

/**
 * Swiss-Bento matte tinted icon badge: crisp tonal surface + saturated icon,
 * distinct from skeuomorphic glossy squircles.
 */
export function StudioToolIcon({
  icon,
  color,
  size = "lg",
  className,
}: {
  icon: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const s = sizeClasses[size];
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center border-[1.5px] transition duration-200 group-hover/icon-card:-translate-y-0.5 group-hover/icon-card:scale-[1.03]",
        s.box,
        className,
      )}
      style={{
        borderColor: `color-mix(in srgb, ${color} 30%, var(--line))`,
        backgroundColor: `color-mix(in srgb, ${color} 12%, var(--panel))`,
        boxShadow: `0 4px 12px -6px color-mix(in srgb, ${color} 28%, transparent)`,
      }}
      aria-hidden="true"
    >
      <span
        className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full opacity-55"
        style={{ backgroundColor: color }}
      />
      <ToolIcon
        name={icon}
        strokeWidth={2.1}
        className={cn("relative z-10 shrink-0 transition-transform duration-200 group-hover/icon-card:scale-105", s.icon)}
        style={{ color }}
      />
    </span>
  );
}

export const GlossyToolIcon = StudioToolIcon;

export function NewBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-300/70 bg-brand-50 px-2 py-[2px] font-mono text-[9px] font-bold uppercase leading-none tracking-[0.08em] text-brand-700 dark:border-brand-400/35 dark:bg-brand-500/20 dark:text-brand-300",
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-brand-500 dark:bg-brand-300" />
      New
    </span>
  );
}
