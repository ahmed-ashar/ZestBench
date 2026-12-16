"use client";

import { Link as LinkIcon, Linkedin, Twitter } from "lucide-react";
import { CopyButton } from "@/components/ui";

export function BlogShare({ url, title }: { url: string; title: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton text={url} label="Copy link" className="!text-[11px]" />
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="icon-btn h-8 w-8"
        aria-label="Share on X"
      >
        <Twitter className="h-3.5 w-3.5" />
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="icon-btn h-8 w-8"
        aria-label="Share on LinkedIn"
      >
        <Linkedin className="h-3.5 w-3.5" />
      </a>
      <span className="inline-flex items-center gap-1 text-[10px] text-muted">
        <LinkIcon className="h-3 w-3" /> zestbench.vercel.app
      </span>
    </div>
  );
}
