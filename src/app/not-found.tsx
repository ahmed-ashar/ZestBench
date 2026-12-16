import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="container-fb flex min-h-[65vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-accent">404 · Not found</p>
      <h1 className="display mt-4 max-w-2xl text-[clamp(3rem,8vw,6rem)]">This page went missing.</h1>
      <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-muted">
        The link may be old, the tool may have moved, or a character in the URL is wrong. The good stuff is still one
        click away.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link href="/tools" className="btn btn-primary">
          <Search className="h-4 w-4" /> Browse all tools
        </Link>
        <Link href="/" className="btn">
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>
        <Link href="/blog" className="btn btn-ghost">
          Read the blog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}
