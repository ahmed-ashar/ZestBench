"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { CopyButton, NumberField, SelectField, Slider } from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

type CurrencyCode = "USD" | "PKR" | "EUR" | "GBP" | "AED";

const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string; defaultIncome: number; defaultExpense: number }> = {
  USD: { symbol: "$", label: "USD — US Dollar", defaultIncome: 75000, defaultExpense: 400 },
  PKR: { symbol: "Rs. ", label: "PKR — Pakistani Rupee", defaultIncome: 4800000, defaultExpense: 35000 },
  EUR: { symbol: "€", label: "EUR — Euro", defaultIncome: 68000, defaultExpense: 350 },
  GBP: { symbol: "£", label: "GBP — British Pound", defaultIncome: 60000, defaultExpense: 300 },
  AED: { symbol: "AED ", label: "AED — UAE Dirham", defaultIncome: 240000, defaultExpense: 1500 },
};

function fmtCurrency(amount: number, currency: CurrencyCode): string {
  return `${CURRENCIES[currency].symbol}${Math.round(amount).toLocaleString("en-US")}`;
}

export function FreelanceRateTool() {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [targetNetAnnual, setTargetNetAnnual] = useState(75000);
  const [monthlyExpenses, setMonthlyExpenses] = useState(400);
  const [taxRate, setTaxRate] = useState(20);
  const [billableHoursPerWeek, setBillableHoursPerWeek] = useState(28);
  const [workingWeeksPerYear, setWorkingWeeksPerYear] = useState(46);
  const [projectHours, setProjectHours] = useState(40);
  const [bufferPct, setBufferPct] = useState(20);

  const calc = useMemo(() => {
    const annualExpenses = monthlyExpenses * 12;
    const taxFactor = Math.max(0.1, 1 - taxRate / 100);
    const grossAnnualNeeded = (targetNetAnnual + annualExpenses) / taxFactor;
    const annualTax = grossAnnualNeeded - (targetNetAnnual + annualExpenses);
    const totalBillableHours = Math.max(1, billableHoursPerWeek * workingWeeksPerYear);

    const minHourly = grossAnnualNeeded / totalBillableHours;
    const recHourly = minHourly * (1 + bufferPct / 100);
    const dayRate = recHourly * 8;
    const weeklyRetainer = recHourly * billableHoursPerWeek;
    const fixedProjectQuote = recHourly * projectHours;

    const netPct = grossAnnualNeeded > 0 ? Math.round((targetNetAnnual / grossAnnualNeeded) * 100) : 0;
    const taxPct = grossAnnualNeeded > 0 ? Math.round((annualTax / grossAnnualNeeded) * 100) : 0;
    const expPct = Math.max(0, 100 - netPct - taxPct);

    return {
      grossAnnualNeeded,
      annualExpenses,
      annualTax,
      totalBillableHours,
      minHourly,
      recHourly,
      dayRate,
      weeklyRetainer,
      fixedProjectQuote,
      netPct,
      taxPct,
      expPct,
    };
  }, [
    billableHoursPerWeek,
    bufferPct,
    monthlyExpenses,
    projectHours,
    targetNetAnnual,
    taxRate,
    workingWeeksPerYear,
  ]);

  const quoteSummary = `Freelance Rate Card (${currency})\n- Minimum Hourly Rate: ${fmtCurrency(calc.minHourly, currency)}/hr\n- Recommended Hourly Rate (+${bufferPct}% buffer): ${fmtCurrency(calc.recHourly, currency)}/hr\n- Day Rate (8h): ${fmtCurrency(calc.dayRate, currency)}/day\n- Project Quote (${projectHours}h): ${fmtCurrency(calc.fixedProjectQuote, currency)}`;

  return (
    <ToolLayout
      preview={
        <>
          <PreviewCard
            title="Recommended freelance pricing & project quote"
            meta="Accounts for non-billable time, overhead expenses, taxes, and scope buffer"
            actions={<CopyButton text={quoteSummary} label="Copy rate card" variant="primary" />}
            footer={
              <PreviewFooter>
                Based on {calc.totalBillableHours.toLocaleString()} billable hours/year ({billableHoursPerWeek}h × {workingWeeksPerYear} wks)
              </PreviewFooter>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-brand-300/60 bg-brand-50/70 p-4 dark:border-brand-500/35 dark:bg-brand-500/10">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                  Recommended Hourly (+{bufferPct}% buffer)
                </p>
                <p className="mt-1 font-heading text-3xl font-extrabold text-ink">
                  {fmtCurrency(calc.recHourly, currency)}
                  <span className="text-sm font-bold text-muted"> / hr</span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Floor break-even: <strong className="text-ink">{fmtCurrency(calc.minHourly, currency)}/hr</strong>
                </p>
              </div>

              <div className="rounded-xl border border-line bg-panel-2 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted">
                  Fixed Project Quote ({projectHours} hrs)
                </p>
                <p className="mt-1 font-heading text-3xl font-extrabold text-ink">
                  {fmtCurrency(calc.fixedProjectQuote, currency)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Day Rate (8h): <strong className="text-ink">{fmtCurrency(calc.dayRate, currency)}</strong>
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <MiniStat label="Weekly Retainer" value={fmtCurrency(calc.weeklyRetainer, currency)} />
              <MiniStat label="Gross Annual Target" value={fmtCurrency(calc.grossAnnualNeeded, currency)} />
              <MiniStat label="Monthly Net Take-Home" value={fmtCurrency(targetNetAnnual / 12, currency)} />
            </div>

            {/* Visual Revenue Split Bar */}
            <div className="mt-5 space-y-2 rounded-xl border border-line bg-panel-2 p-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Annual Revenue Breakdown</span>
                <span className="font-mono text-muted">{fmtCurrency(calc.grossAnnualNeeded, currency)}</span>
              </div>
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-panel">
                <div style={{ width: `${calc.netPct}%` }} className="bg-emerald-500" title="Net Take-Home" />
                <div style={{ width: `${calc.taxPct}%` }} className="bg-brand-500" title="Estimated Tax" />
                <div style={{ width: `${calc.expPct}%` }} className="bg-slate-400" title="Business Expenses" />
              </div>
              <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-muted">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Take-Home: {fmtCurrency(targetNetAnnual, currency)} ({calc.netPct}%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
                  Tax: {fmtCurrency(calc.annualTax, currency)} ({calc.taxPct}%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                  Expenses: {fmtCurrency(calc.annualExpenses, currency)} ({calc.expPct}%)
                </span>
              </div>
            </div>
          </PreviewCard>
        </>
      }
      controls={
        <ControlCard
          title="Financial inputs"
          subtitle="Income target, overhead & hours"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCurrency("USD");
                setTargetNetAnnual(75000);
                setMonthlyExpenses(400);
                setTaxRate(20);
                setBillableHoursPerWeek(28);
                setWorkingWeeksPerYear(46);
                setProjectHours(40);
                setBufferPct(20);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Currency & targets">
            <SelectField
              label="Currency"
              value={currency}
              onChange={(v) => {
                const next = v as CurrencyCode;
                setCurrency(next);
                setTargetNetAnnual(CURRENCIES[next].defaultIncome);
                setMonthlyExpenses(CURRENCIES[next].defaultExpense);
              }}
              options={(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => ({
                value: c,
                label: CURRENCIES[c].label,
              }))}
            />
            <NumberField
              label="Target net annual income"
              value={targetNetAnnual}
              min={0}
              step={1000}
              onChange={setTargetNetAnnual}
            />
            <NumberField
              label="Monthly business expenses"
              value={monthlyExpenses}
              min={0}
              step={50}
              onChange={setMonthlyExpenses}
            />
            <Slider label="Estimated tax rate" value={taxRate} min={0} max={50} unit="%" onChange={setTaxRate} />
          </ControlSection>

          <ControlSection title="Capacity & project scope">
            <Slider
              label="Billable hours / week"
              value={billableHoursPerWeek}
              min={5}
              max={50}
              unit="h"
              onChange={setBillableHoursPerWeek}
            />
            <Slider
              label="Working weeks / year"
              value={workingWeeksPerYear}
              min={20}
              max={52}
              unit="w"
              onChange={setWorkingWeeksPerYear}
            />
            <Slider
              label="Scope buffer / profit"
              value={bufferPct}
              min={0}
              max={60}
              step={5}
              unit="%"
              onChange={setBufferPct}
            />
            <NumberField
              label="Project estimate (hours)"
              value={projectHours}
              min={1}
              max={2000}
              unit="h"
              onChange={setProjectHours}
            />
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
