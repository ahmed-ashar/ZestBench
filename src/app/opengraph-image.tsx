import { ImageResponse } from "next/og";
import { categoryList, tools } from "@/lib/tools";

export const alt = "ZestBench — 100 Free Online Compilers, Code Visualizer, CSS, PDF & Image Tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          backgroundImage:
            "radial-gradient(circle at 12% 14%, rgba(249,115,22,0.28), transparent 44%), radial-gradient(circle at 88% 82%, rgba(245,158,11,0.22), transparent 42%)",
          color: "#fafafa",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: "#1c1c22",
                border: "2px solid rgba(249,115,22,0.45)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                padding: 10,
                gap: 6,
              }}
            >
              <div style={{ width: 12, height: 12, borderRadius: 3, background: "#f97316" }} />
              <div style={{ width: 12, height: 12, borderRadius: 3, background: "#fb923c" }} />
              <div style={{ width: 12, height: 12, borderRadius: 3, background: "#fbbf24" }} />
              <div style={{ width: 12, height: 12, borderRadius: 3, background: "#ea580c" }} />
            </div>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, letterSpacing: "-0.03em" }}>
              <span>Zest</span>
              <span style={{ color: "#f97316" }}>Bench</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(249,115,22,0.45)",
              background: "rgba(249,115,22,0.14)",
              color: "#fed7aa",
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            {tools.length} Free Browser Tools · {categoryList.length} Categories
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.04em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Online Compilers, CSS,</span>
            <span style={{ color: "#fb923c" }}>PDF &amp; Image Workbench.</span>
          </div>
          <div style={{ fontSize: 24, color: "#a1a1aa", maxWidth: 960, lineHeight: 1.4 }}>
            Run 18 programming languages with step-by-step Code Visualizer, format JSON, merge PDFs,
            craft CSS gradients, and edit images right in your browser.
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
          <div style={{ display: "flex", gap: 12 }}>
            {["18 Compilers", "Code Visualizer", "CSS & Images", "PDF Tools", "Zero Sign-up"].map(
              (tag) => (
                <span
                  key={tag}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    fontSize: 16,
                    fontWeight: 600,
                  }}
                >
                  {tag}
                </span>
              ),
            )}
          </div>
          <span style={{ color: "#fb923c", fontWeight: 700 }}>zestbench.vercel.app</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
