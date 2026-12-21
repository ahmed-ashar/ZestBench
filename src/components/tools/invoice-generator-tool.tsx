"use client";

import { Download, Plus, RotateCcw, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { NumberField, SelectField, useToast } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

type CurrencyCode = "PKR" | "USD" | "EUR" | "GBP" | "AED";

interface LineItem {
  id: number;
  description: string;
  qty: number;
  rate: number;
}

const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string }> = {
  PKR: { symbol: "Rs. ", label: "PKR — Pakistani Rupee" },
  USD: { symbol: "$", label: "USD — US Dollar" },
  EUR: { symbol: "€", label: "EUR — Euro" },
  GBP: { symbol: "£", label: "GBP — British Pound" },
  AED: { symbol: "AED ", label: "AED — UAE Dirham" },
};

const INITIAL_ITEMS: LineItem[] = [
  { id: 1, description: "Web Application Design & UI Architecture", qty: 1, rate: 850 },
  { id: 2, description: "Next.js Frontend Implementation & SEO Setup", qty: 1, rate: 1200 },
  { id: 3, description: "Performance Audit & Deployment Handover", qty: 2, rate: 150 },
];

function formatMoney(amount: number, currency: CurrencyCode): string {
  const sym = CURRENCIES[currency].symbol;
  return `${sym}${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function InvoiceGeneratorTool() {
  const toast = useToast();
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [invoiceNo, setInvoiceNo] = useState("INV-2026-0042");
  const [issueDate, setIssueDate] = useState("2026-12-21");
  const [dueDate, setDueDate] = useState("2027-01-05");

  const [fromName, setFromName] = useState("ZestBench Studio");
  const [fromDetails, setFromDetails] = useState("hello@zestbench.app\nKarachi, Pakistan");

  const [toName, setToName] = useState("Acme Product Labs");
  const [toDetails, setToDetails] = useState("billing@acmelabs.example\nSan Francisco, CA");

  const [items, setItems] = useState<LineItem[]>(INITIAL_ITEMS);
  const [taxRate, setTaxRate] = useState(5);
  const [discountRate, setDiscountRate] = useState(0);
  const [notes, setNotes] = useState(
    "Thank you for your business! Please transfer payment within 15 days.\nBank / IBAN: PK00 DEMO 0000 0012 3456 7890",
  );
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
    const discountAmount = (subtotal * Math.max(0, Math.min(100, discountRate))) / 100;
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = (taxable * Math.max(0, Math.min(100, taxRate))) / 100;
    const total = taxable + taxAmount;
    return { subtotal, discountAmount, taxAmount, total };
  }, [discountRate, items, taxRate]);

  const updateItem = (id: number, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    const nextId = Math.max(0, ...items.map((i) => i.id)) + 1;
    setItems((prev) => [...prev, { id: nextId, description: "New service item", qty: 1, rate: 100 }]);
  };

  const removeItem = (id: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleLogoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
        toast("Logo attached to invoice");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportPdf = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const margin = 18;
      let y = 18;

      // Top accent strip
      doc.setFillColor(234, 88, 12);
      doc.rect(0, 0, pageW, 4, "F");

      // Logo + Sender
      let headerLeftX = margin;
      if (logoDataUrl) {
        try {
          const fmt = logoDataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
          doc.addImage(logoDataUrl, fmt, margin, y, 18, 18);
          headerLeftX = margin + 22;
        } catch {
          // Ignore incompatible image format
        }
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.setTextColor(17, 18, 21);
      doc.text(fromName || "Company Name", headerLeftX, y + 6);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(100, 105, 115);
      const fromLines = doc.splitTextToSize(fromDetails || "", 82);
      doc.text(fromLines, headerLeftX, y + 12);

      // Right side: INVOICE title & metadata
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(234, 88, 12);
      doc.text("INVOICE", pageW - margin, y + 7, { align: "right" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(70, 75, 85);
      doc.text(`Invoice #: ${invoiceNo}`, pageW - margin, y + 14, { align: "right" });
      doc.text(`Issued: ${issueDate}`, pageW - margin, y + 19, { align: "right" });
      doc.text(`Due: ${dueDate}`, pageW - margin, y + 24, { align: "right" });

      y += Math.max(30, fromLines.length * 4.5 + 18);

      // Divider
      doc.setDrawColor(230, 232, 236);
      doc.line(margin, y, pageW - margin, y);
      y += 8;

      // Bill To
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(120, 125, 135);
      doc.text("BILL TO", margin, y);
      y += 5;
      doc.setFontSize(11);
      doc.setTextColor(17, 18, 21);
      doc.text(toName || "Client Name", margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(90, 95, 105);
      const toLines = doc.splitTextToSize(toDetails || "", 95);
      doc.text(toLines, margin, y);
      y += Math.max(12, toLines.length * 4.5 + 6);

      // Table Header
      doc.setFillColor(246, 247, 249);
      doc.rect(margin, y, pageW - margin * 2, 8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(80, 85, 95);
      doc.text("DESCRIPTION", margin + 3, y + 5.5);
      doc.text("QTY", pageW - margin - 62, y + 5.5, { align: "right" });
      doc.text("RATE", pageW - margin - 34, y + 5.5, { align: "right" });
      doc.text("AMOUNT", pageW - margin - 3, y + 5.5, { align: "right" });
      y += 12;

      // Line Items
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(17, 18, 21);

      for (const item of items) {
        const descLines = doc.splitTextToSize(item.description || "Item", 96);
        doc.text(descLines, margin + 3, y);
        doc.text(String(item.qty), pageW - margin - 62, y, { align: "right" });
        doc.text(formatMoney(item.rate, currency), pageW - margin - 34, y, { align: "right" });
        doc.text(formatMoney(item.qty * item.rate, currency), pageW - margin - 3, y, { align: "right" });
        y += Math.max(8, descLines.length * 4.8 + 4);
        doc.setDrawColor(238, 240, 244);
        doc.line(margin, y - 2.5, pageW - margin, y - 2.5);
      }

      y += 6;
      const sumLabelX = pageW - margin - 52;
      const sumValX = pageW - margin - 3;

      doc.setFontSize(9.5);
      doc.setTextColor(90, 95, 105);
      doc.text("Subtotal", sumLabelX, y);
      doc.setTextColor(17, 18, 21);
      doc.text(formatMoney(totals.subtotal, currency), sumValX, y, { align: "right" });
      y += 6;

      if (discountRate > 0) {
        doc.setTextColor(90, 95, 105);
        doc.text(`Discount (${discountRate}%)`, sumLabelX, y);
        doc.setTextColor(17, 18, 21);
        doc.text(`-${formatMoney(totals.discountAmount, currency)}`, sumValX, y, { align: "right" });
        y += 6;
      }

      if (taxRate > 0) {
        doc.setTextColor(90, 95, 105);
        doc.text(`Tax (${taxRate}%)`, sumLabelX, y);
        doc.setTextColor(17, 18, 21);
        doc.text(formatMoney(totals.taxAmount, currency), sumValX, y, { align: "right" });
        y += 6;
      }

      // Grand Total Box
      y += 2;
      doc.setFillColor(17, 18, 21);
      doc.roundedRect(sumLabelX - 4, y - 5.5, 58, 10, 2, 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(255, 255, 255);
      doc.text("TOTAL", sumLabelX, y + 0.8);
      doc.text(formatMoney(totals.total, currency), sumValX, y + 0.8, { align: "right" });

      // Notes
      if (notes.trim()) {
        y += 18;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(120, 125, 135);
        doc.text("NOTES & PAYMENT DETAILS", margin, y);
        y += 5;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(80, 85, 95);
        const noteLines = doc.splitTextToSize(notes, pageW - margin * 2);
        doc.text(noteLines, margin, y);
      }

      doc.save(`${invoiceNo || "invoice"}.pdf`);
      toast(`Downloaded ${invoiceNo || "invoice"}.pdf`);
    } catch {
      toast("Failed to export invoice PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout
      preview={
        <>
          {/* Live A4 Invoice Preview */}
          <PreviewCard
            title="Live A4 invoice preview"
            meta="Print-ready layout — generated locally as a crisp PDF via jsPDF"
            actions={
              <button
                type="button"
                disabled={busy}
                onClick={handleExportPdf}
                className="btn btn-primary btn-sm"
              >
                <Download className="h-3.5 w-3.5" />
                {busy ? "Generating PDF…" : "Download PDF"}
              </button>
            }
            footer={
              <PreviewFooter>
                Zero watermarks · Supports PKR, USD, EUR, GBP & AED · 100% browser-side
              </PreviewFooter>
            }
          >
            <div className="dot-grid rounded-xl border border-line bg-bg p-3 sm:p-5">
              <div className="mx-auto max-w-[700px] overflow-hidden rounded-xl border border-neutral-200 bg-white text-neutral-900 shadow-soft">
                <div className="h-1.5 w-full bg-brand-600" />
                <div className="space-y-6 p-5 sm:p-8">
                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {logoDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoDataUrl}
                          alt="Company logo"
                          className="h-12 w-12 rounded-lg border border-neutral-200 object-contain p-1"
                        />
                      ) : null}
                      <div>
                        <p className="font-heading text-lg font-extrabold text-neutral-900">
                          {fromName || "Your Company"}
                        </p>
                        <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-neutral-500">
                          {fromDetails}
                        </p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-heading text-2xl font-extrabold tracking-tight text-brand-600">
                        INVOICE
                      </p>
                      <p className="mt-1 font-mono text-xs font-bold text-neutral-700">
                        {invoiceNo}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                        Issued: {issueDate} · Due: {dueDate}
                      </p>
                    </div>
                  </div>

                  {/* Bill To */}
                  <div className="border-t border-neutral-200 pt-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                      Bill To
                    </p>
                    <p className="mt-1 text-sm font-bold text-neutral-900">{toName || "Client Name"}</p>
                    <p className="mt-0.5 whitespace-pre-line text-xs text-neutral-500">{toDetails}</p>
                  </div>

                  {/* Items table */}
                  <div className="overflow-x-auto rounded-lg border border-neutral-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 text-[10px] font-bold uppercase text-neutral-500">
                        <tr>
                          <th className="px-3 py-2">Description</th>
                          <th className="px-3 py-2 text-right">Qty</th>
                          <th className="px-3 py-2 text-right">Rate</th>
                          <th className="px-3 py-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {items.map((item) => (
                          <tr key={item.id}>
                            <td className="px-3 py-2.5 font-medium text-neutral-800">
                              {item.description || "Item"}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-neutral-600">
                              {item.qty}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-neutral-600">
                              {formatMoney(item.rate, currency)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-bold text-neutral-900">
                              {formatMoney(item.qty * item.rate, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals */}
                  <div className="flex justify-end">
                    <div className="w-full max-w-[260px] space-y-1.5 text-xs">
                      <div className="flex justify-between text-neutral-500">
                        <span>Subtotal</span>
                        <span className="font-mono font-semibold text-neutral-800">
                          {formatMoney(totals.subtotal, currency)}
                        </span>
                      </div>
                      {discountRate > 0 ? (
                        <div className="flex justify-between text-neutral-500">
                          <span>Discount ({discountRate}%)</span>
                          <span className="font-mono font-semibold text-neutral-800">
                            -{formatMoney(totals.discountAmount, currency)}
                          </span>
                        </div>
                      ) : null}
                      {taxRate > 0 ? (
                        <div className="flex justify-between text-neutral-500">
                          <span>Tax ({taxRate}%)</span>
                          <span className="font-mono font-semibold text-neutral-800">
                            {formatMoney(totals.taxAmount, currency)}
                          </span>
                        </div>
                      ) : null}
                      <div className="mt-2 flex items-center justify-between rounded-lg bg-neutral-900 px-3 py-2 text-white">
                        <span className="font-bold uppercase tracking-wider">Total</span>
                        <span className="font-mono text-sm font-extrabold">
                          {formatMoney(totals.total, currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  {notes.trim() ? (
                    <div className="border-t border-neutral-200 pt-4">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400">
                        Notes & Payment Details
                      </p>
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-neutral-600">
                        {notes}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </PreviewCard>

          {/* Line items editor */}
          <PreviewCard
            title="Line items"
            meta="Add services, quantities, and unit rates"
            actions={
              <button type="button" onClick={addItem} className="btn btn-sm">
                <Plus className="h-3.5 w-3.5" /> Add item
              </button>
            }
          >
            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-panel-2 p-3 sm:grid-cols-[minmax(0,1fr)_80px_110px_auto]"
                >
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Service or product description"
                    className="input text-xs"
                    aria-label="Item description"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={item.qty}
                    onChange={(e) => updateItem(item.id, { qty: Math.max(0, Number(e.target.value) || 0) })}
                    className="input font-mono text-xs"
                    aria-label="Quantity"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={item.rate}
                    onChange={(e) => updateItem(item.id, { rate: Math.max(0, Number(e.target.value) || 0) })}
                    className="input font-mono text-xs"
                    aria-label="Unit rate"
                  />
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove line item"
                    className="icon-btn h-9 w-9 hover:!border-red-400 hover:!text-red-500 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Invoice details"
          subtitle="Sender, client, currency & tax"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setLogoDataUrl(null);
                setCurrency("USD");
                setInvoiceNo("INV-2026-0042");
                setItems(INITIAL_ITEMS);
                setTaxRate(5);
                setDiscountRate(0);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Brand & currency">
            <label className="btn btn-sm w-full cursor-pointer justify-center">
              <Upload className="h-3.5 w-3.5" />
              {logoDataUrl ? "Replace company logo" : "Upload company logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleLogoUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <SelectField
              label="Currency"
              value={currency}
              onChange={(v) => setCurrency(v as CurrencyCode)}
              options={(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => ({
                value: code,
                label: CURRENCIES[code].label,
              }))}
            />
            <div className="grid grid-cols-1 gap-2">
              <input
                type="text"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                placeholder="INV-2026-001"
                className="input font-mono text-xs font-bold"
                aria-label="Invoice number"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="input font-mono text-[11px]"
                  aria-label="Issue date"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="input font-mono text-[11px]"
                  aria-label="Due date"
                />
              </div>
            </div>
          </ControlSection>

          <ControlSection title="From (Your business)">
            <input
              type="text"
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="Your company name"
              className="input text-xs font-semibold"
            />
            <textarea
              rows={2}
              value={fromDetails}
              onChange={(e) => setFromDetails(e.target.value)}
              placeholder="Email, phone, address"
              className="input text-xs"
            />
          </ControlSection>

          <ControlSection title="Bill To (Client)">
            <input
              type="text"
              value={toName}
              onChange={(e) => setToName(e.target.value)}
              placeholder="Client name"
              className="input text-xs font-semibold"
            />
            <textarea
              rows={2}
              value={toDetails}
              onChange={(e) => setToDetails(e.target.value)}
              placeholder="Client email & address"
              className="input text-xs"
            />
          </ControlSection>

          <ControlSection title="Tax, discount & notes">
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="Tax %" value={taxRate} min={0} max={100} unit="%" onChange={setTaxRate} />
              <NumberField
                label="Discount %"
                value={discountRate}
                min={0}
                max={100}
                unit="%"
                onChange={setDiscountRate}
              />
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Payment terms, IBAN, or bank details"
              className="input text-xs"
            />
          </ControlSection>

          <ControlSection title="Invoice total">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Items" value={items.length} />
              <MiniStat label="Grand Total" value={formatMoney(totals.total, currency)} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
