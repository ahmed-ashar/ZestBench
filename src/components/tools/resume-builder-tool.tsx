"use client";

import { Download, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";
import { downloadText } from "@/lib/utils";

interface ExperienceEntry {
  id: number;
  role: string;
  company: string;
  period: string;
  bullets: string;
}

interface EducationEntry {
  id: number;
  degree: string;
  school: string;
  period: string;
}

interface ResumeState {
  fullName: string;
  headline: string;
  contact: string;
  summary: string;
  skills: string;
  projects: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
}

const DEFAULT_RESUME: ResumeState = {
  fullName: "Ahmed Ashar",
  headline: "Full-Stack Software Engineer",
  contact: "hello@zestbench.app  |  Karachi, Pakistan  |  github.com/ahmed-ashar  |  zestbench.vercel.app",
  summary:
    "Product-focused software engineer specializing in Next.js, TypeScript, and browser-native web tools. Built ZestBench, a suite of 80+ local-first utilities and online compilers with zero-latency UX.",
  skills:
    "TypeScript, JavaScript, Next.js, React, Tailwind CSS, Node.js, Python, SQL, PostgreSQL, WebAssembly, Git, Vercel",
  projects:
    "ZestBench (zestbench.vercel.app) — Built 80+ privacy-first developer, CSS, PDF, and image tools plus 18 online compilers with step-by-step code visualization.",
  experience: [
    {
      id: 1,
      role: "Senior Frontend Engineer",
      company: "Northstar Digital Labs",
      period: "2024 – Present",
      bullets:
        "Architected design system and component primitives adopted across 6 production web apps.\nReduced initial bundle size by 38% via dynamic imports and static site generation.\nMentored 4 junior developers on TypeScript strictness and accessibility.",
    },
    {
      id: 2,
      role: "Full-Stack Developer",
      company: "Crescent Tech Studio",
      period: "2022 – 2024",
      bullets:
        "Built customer-facing analytics dashboards and REST APIs serving 50K+ monthly active users.\nAutomated PDF invoice generation and CSV data import pipelines in TypeScript.",
    },
  ],
  education: [
    {
      id: 1,
      degree: "B.S. in Computer Science",
      school: "FAST National University",
      period: "2018 – 2022",
    },
  ],
};

export function ResumeBuilderTool() {
  const toast = useToast();
  const [data, setData] = useState<ResumeState>(DEFAULT_RESUME);
  const [busy, setBusy] = useState(false);

  const patch = (next: Partial<ResumeState>) => setData((prev) => ({ ...prev, ...next }));

  const updateExp = (id: number, p: Partial<ExperienceEntry>) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.map((e) => (e.id === id ? { ...e, ...p } : e)),
    }));
  };

  const addExp = () => {
    const id = Math.max(0, ...data.experience.map((e) => e.id)) + 1;
    setData((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        { id, role: "Software Engineer", company: "Company Name", period: "2024 – 2026", bullets: "Delivered measurable impact on key product goals." },
      ],
    }));
  };

  const removeExp = (id: number) => {
    if (data.experience.length <= 1) return;
    setData((prev) => ({ ...prev, experience: prev.experience.filter((e) => e.id !== id) }));
  };

  const updateEdu = (id: number, p: Partial<EducationEntry>) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.map((e) => (e.id === id ? { ...e, ...p } : e)),
    }));
  };

  const addEdu = () => {
    const id = Math.max(0, ...data.education.map((e) => e.id)) + 1;
    setData((prev) => ({
      ...prev,
      education: [...prev.education, { id, degree: "Certification / Degree", school: "Institution", period: "2025" }],
    }));
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ResumeState;
        if (parsed && typeof parsed.fullName === "string") {
          setData(parsed);
          toast("Imported resume JSON draft");
        }
      } catch {
        toast("Invalid resume JSON file");
      }
    };
    reader.readAsText(file);
  };

  const handleExportPdf = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 16;
      const contentW = pageW - margin * 2;
      let y = 16;

      const checkPage = (needed = 12) => {
        if (y + needed > pageH - 14) {
          doc.addPage();
          y = 16;
        }
      };

      const sectionTitle = (label: string) => {
        checkPage(14);
        y += 4;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(17, 18, 21);
        doc.text(label.toUpperCase(), margin, y);
        y += 1.5;
        doc.setDrawColor(210, 213, 220);
        doc.line(margin, y, pageW - margin, y);
        y += 5;
      };

      // Name & Contact
      doc.setFont("helvetica", "bold");
      doc.setFontSize(19);
      doc.setTextColor(17, 18, 21);
      doc.text(data.fullName || "Full Name", margin, y);
      y += 5.5;

      if (data.headline.trim()) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(234, 88, 12);
        doc.text(data.headline, margin, y);
        y += 5;
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);
      doc.setTextColor(80, 85, 95);
      const contactLines = doc.splitTextToSize(data.contact, contentW);
      doc.text(contactLines, margin, y);
      y += contactLines.length * 4 + 2;

      // Summary
      if (data.summary.trim()) {
        sectionTitle("Professional Summary");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(35, 38, 45);
        const lines = doc.splitTextToSize(data.summary, contentW);
        doc.text(lines, margin, y);
        y += lines.length * 4.4 + 2;
      }

      // Experience
      if (data.experience.length > 0) {
        sectionTitle("Work Experience");
        for (const exp of data.experience) {
          checkPage(18);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(10);
          doc.setTextColor(17, 18, 21);
          doc.text(`${exp.role} — ${exp.company}`, margin, y);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(100, 105, 115);
          doc.text(exp.period, pageW - margin, y, { align: "right" });
          y += 4.8;

          doc.setFontSize(9.2);
          doc.setTextColor(40, 44, 52);
          const bullets = exp.bullets
            .split("\n")
            .map((b) => b.trim())
            .filter(Boolean);
          for (const b of bullets) {
            const wrapped = doc.splitTextToSize(`• ${b}`, contentW - 2);
            checkPage(wrapped.length * 4.2 + 2);
            doc.text(wrapped, margin + 2, y);
            y += wrapped.length * 4.2 + 1;
          }
          y += 2;
        }
      }

      // Projects
      if (data.projects.trim()) {
        sectionTitle("Key Projects");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.3);
        doc.setTextColor(40, 44, 52);
        const lines = doc.splitTextToSize(data.projects, contentW);
        checkPage(lines.length * 4.4);
        doc.text(lines, margin, y);
        y += lines.length * 4.4 + 2;
      }

      // Skills
      if (data.skills.trim()) {
        sectionTitle("Technical Skills");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.3);
        doc.setTextColor(40, 44, 52);
        const lines = doc.splitTextToSize(data.skills, contentW);
        checkPage(lines.length * 4.4);
        doc.text(lines, margin, y);
        y += lines.length * 4.4 + 2;
      }

      // Education
      if (data.education.length > 0) {
        sectionTitle("Education");
        for (const edu of data.education) {
          checkPage(10);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9.8);
          doc.setTextColor(17, 18, 21);
          doc.text(`${edu.degree} — ${edu.school}`, margin, y);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(100, 105, 115);
          doc.text(edu.period, pageW - margin, y, { align: "right" });
          y += 5.5;
        }
      }

      const slug = (data.fullName || "resume").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      doc.save(`${slug}-ats-resume.pdf`);
      toast("Downloaded ATS-friendly PDF resume");
    } catch {
      toast("Failed to export PDF resume.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Live ATS-friendly A4 preview"
            meta="Clean single-column typography built to pass Applicant Tracking Systems"
            actions={
              <button
                type="button"
                disabled={busy}
                onClick={handleExportPdf}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {busy ? "Generating PDF…" : "Download ATS PDF"}
              </button>
            }
            footer={
              <PreviewFooter>
                100% browser-side jsPDF export · Zero watermarks · Single-column ATS layout
              </PreviewFooter>
            }
          >
            <div className="dot-grid rounded-xl border border-line bg-bg p-3 sm:p-5">
              <div className="mx-auto max-w-[700px] space-y-5 rounded-xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-soft sm:p-8">
                <div>
                  <h2 className="font-heading text-2xl font-extrabold tracking-tight text-neutral-900">
                    {data.fullName || "Your Full Name"}
                  </h2>
                  <p className="text-sm font-bold text-brand-600">{data.headline}</p>
                  <p className="mt-1 font-mono text-[11px] text-neutral-500">{data.contact}</p>
                </div>

                {data.summary.trim() ? (
                  <div>
                    <h3 className="border-b border-neutral-200 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">
                      Professional Summary
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-700">{data.summary}</p>
                  </div>
                ) : null}

                <div>
                  <h3 className="border-b border-neutral-200 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">
                    Work Experience
                  </h3>
                  <div className="mt-2.5 space-y-3.5">
                    {data.experience.map((exp) => (
                      <div key={exp.id}>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-xs font-extrabold text-neutral-900">
                            {exp.role} <span className="font-medium text-neutral-500">— {exp.company}</span>
                          </p>
                          <span className="font-mono text-[11px] text-neutral-500">{exp.period}</span>
                        </div>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-neutral-700">
                          {exp.bullets
                            .split("\n")
                            .map((b) => b.trim())
                            .filter(Boolean)
                            .map((line, i) => (
                              <li key={i}>{line}</li>
                            ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {data.projects.trim() ? (
                  <div>
                    <h3 className="border-b border-neutral-200 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">
                      Key Projects
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-neutral-700">
                      {data.projects}
                    </p>
                  </div>
                ) : null}

                {data.skills.trim() ? (
                  <div>
                    <h3 className="border-b border-neutral-200 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">
                      Technical Skills
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-700">{data.skills}</p>
                  </div>
                ) : null}

                <div>
                  <h3 className="border-b border-neutral-200 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-neutral-800">
                    Education
                  </h3>
                  <div className="mt-2 space-y-1.5">
                    {data.education.map((edu) => (
                      <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <p className="font-bold text-neutral-900">
                          {edu.degree} <span className="font-normal text-neutral-500">— {edu.school}</span>
                        </p>
                        <span className="font-mono text-[11px] text-neutral-500">{edu.period}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </PreviewCard>

          <PreviewCard
            title="Work experience entries"
            meta="One bullet point per line"
            actions={
              <button type="button" onClick={addExp} className="btn btn-sm">
                <Plus className="h-3.5 w-3.5" /> Add role
              </button>
            }
          >
            <div className="space-y-3">
              {data.experience.map((exp) => (
                <div key={exp.id} className="space-y-2 rounded-xl border border-line bg-panel-2 p-3">
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_140px_auto]">
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => updateExp(exp.id, { role: e.target.value })}
                      placeholder="Job Title"
                      className="input text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => updateExp(exp.id, { company: e.target.value })}
                      placeholder="Company"
                      className="input text-xs"
                    />
                    <input
                      type="text"
                      value={exp.period}
                      onChange={(e) => updateExp(exp.id, { period: e.target.value })}
                      placeholder="2024 – Present"
                      className="input font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={data.experience.length <= 1}
                      onClick={() => removeExp(exp.id)}
                      className="icon-btn h-9 w-9 hover:!border-red-400 hover:!text-red-500 disabled:opacity-40"
                      aria-label="Remove role"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={exp.bullets}
                    onChange={(e) => updateExp(exp.id, { bullets: e.target.value })}
                    placeholder="Achievement bullet per line..."
                    className="input text-xs leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Resume content"
          subtitle="Header, skills, education & JSON backup"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setData(DEFAULT_RESUME)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Header & summary">
            <input
              type="text"
              value={data.fullName}
              onChange={(e) => patch({ fullName: e.target.value })}
              placeholder="Full Name"
              className="input text-xs font-bold"
            />
            <input
              type="text"
              value={data.headline}
              onChange={(e) => patch({ headline: e.target.value })}
              placeholder="Target Role Headline"
              className="input text-xs"
            />
            <input
              type="text"
              value={data.contact}
              onChange={(e) => patch({ contact: e.target.value })}
              placeholder="Email | Phone | Location | GitHub"
              className="input font-mono text-[11px]"
            />
            <textarea
              rows={3}
              value={data.summary}
              onChange={(e) => patch({ summary: e.target.value })}
              placeholder="Professional summary..."
              className="input text-xs"
            />
          </ControlSection>

          <ControlSection title="Skills & projects">
            <textarea
              rows={2}
              value={data.skills}
              onChange={(e) => patch({ skills: e.target.value })}
              placeholder="Comma-separated skills..."
              className="input text-xs"
            />
            <textarea
              rows={3}
              value={data.projects}
              onChange={(e) => patch({ projects: e.target.value })}
              placeholder="Notable projects..."
              className="input text-xs"
            />
          </ControlSection>

          <ControlSection
            title="Education"
            action={
              <button type="button" onClick={addEdu} className="btn btn-ghost btn-sm">
                <Plus className="h-3 w-3" /> Add
              </button>
            }
          >
            {data.education.map((edu) => (
              <div key={edu.id} className="space-y-1.5 rounded-xl border border-line bg-panel-2 p-2.5">
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) => updateEdu(edu.id, { degree: e.target.value })}
                  className="input text-xs font-bold"
                  placeholder="Degree"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={edu.school}
                    onChange={(e) => updateEdu(edu.id, { school: e.target.value })}
                    className="input text-xs"
                    placeholder="University"
                  />
                  <input
                    type="text"
                    value={edu.period}
                    onChange={(e) => updateEdu(edu.id, { period: e.target.value })}
                    className="input font-mono text-xs"
                    placeholder="2018 – 2022"
                  />
                </div>
              </div>
            ))}
          </ControlSection>

          <ControlSection title="Save / Load draft">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadText(JSON.stringify(data, null, 2), "resume-draft.json", "application/json");
                  toast("Saved resume-draft.json");
                }}
                className="btn btn-sm w-full"
              >
                <Download className="h-3.5 w-3.5" /> Save JSON
              </button>
              <label className="btn btn-sm w-full cursor-pointer justify-center">
                <Upload className="h-3.5 w-3.5" /> Load JSON
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    handleImportJson(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Roles" value={data.experience.length} />
              <MiniStat label="Format" value="ATS A4" />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
