import { ImageResponse } from "next/og";
import { getTool, tools } from "@/lib/tools";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return tools.map(({ slug }) => ({ slug }));
}

export default async function ToolOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getTool(slug);
  const accent = tool?.accent[0] ?? "#ea580c";
  const name = tool?.name ?? "ZestBench Tool";
  const category = tool?.category ?? "Browser Tool";
  const tagline =
    tool?.tagline ?? "Fast, free browser-native utility on ZestBench. No sign-ups required.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#111215",
          backgroundImage: `radial-gradient(circle at 14% 16%, ${accent}38, transparent 48%)`,
          color: "#fafafa",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "#1c1c22",
                border: "2px solid rgba(249,115,22,0.45)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                padding: 8,
                gap: 5,
              }}
            >
              <div style={{ width: 10, height: 10, borderRadius: 2, background: "#f97316" }} />
              <div style={{ width: 10, height: 10, borderRadius: 2, background: "#fb923c" }} />
              <div style={{ width: 10, height: 10, borderRadius: 2, background: "#fbbf24" }} />
              <div style={{ width: 10, height: 10, borderRadius: 2, background: "#ea580c" }} />
            </div>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em" }}>
              <span>Zest</span>
              <span style={{ color: "#f97316" }}>Bench</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: `1px solid ${accent}88`,
              background: `${accent}24`,
              color: "#fafafa",
              fontSize: 18,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            {category}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
            }}
          >
            {name}
          </div>
          <div style={{ fontSize: 26, color: "#a1a1aa", maxWidth: 980, lineHeight: 1.4 }}>
            {tagline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: 22,
            fontSize: 20,
            color: "#d4d4d8",
          }}
        >
          <span>Free · Instant · No sign-up required</span>
          <span style={{ color: "#fb923c", fontWeight: 700 }}>zestbench.vercel.app/{slug}</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
