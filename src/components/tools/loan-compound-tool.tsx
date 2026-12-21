"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CopyButton,
  NumberField,
  SelectField,
  Slider,
  Tabs,
} from "@/components/ui";
import {
  ControlCard,
  ControlSection,
  MiniStat,
  PreviewCard,
  PreviewFooter,
  ToolLayout,
} from "@/components/tools/shared";

type CalcTab = "emi" | "compound";
type CurrencyCode = "USD" | "PKR" | "EUR" | "GBP" | "AED";

const CURRENCIES: Record<CurrencyCode, { symbol: string; label: string; loan: number; deposit: number; monthly: number }> = {
  USD: { symbol: "$", label: "USD — US Dollar", loan: 250000, deposit: 10000, monthly: 500 },
  PKR: { symbol: "Rs. ", label: "PKR — Pakistani Rupee", loan: 5000000, deposit: 500000, monthly: 50000 },
  EUR: { symbol: "€", label: "EUR — Euro", loan: 200000, deposit: 10000, monthly: 400 },
  GBP: { symbol: "£", label: "GBP — British Pound", loan: 200000, deposit: 10000, monthly: 400 },
  AED: { symbol: "AED ", label: "AED — UAE Dirham", loan: 800000, deposit: 50000, monthly: 3000 },
};

function fmtMoney(val: number, currency: CurrencyCode): string {
  return `${CURRENCIES[currency].symbol}${Math.round(val).toLocaleString("en-US")}`;
}

export function LoanCompoundTool() {
  const [tab, setTab] = useState<CalcTab>("emi");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");

  // Loan EMI state
  const [principal, setPrincipal] = useState(250000);
  const [loanRate, setLoanRate] = useState(6.5);
  const [loanYears, setLoanYears] = useState(15);

  // Compound interest state
  const [initialDeposit, setInitialDeposit] = useState(10000);
  const [monthlyAdd, setMonthlyAdd] = useState(500);
  const [annualReturn, setAnnualReturn] = useState(9);
  const [investYears, setInvestYears] = useState(15);

  const emiData = useMemo(() => {
    const months = Math.max(1, loanYears * 12);
    const monthlyRate = loanRate / 100 / 12;
    const emi =
      monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate * (1 + monthlyRate) ** months) /
          ((1 + monthlyRate) ** months - 1);
    const totalPayment = emi * months;
    const totalInterest = Math.max(0, totalPayment - principal);
    const principalPct = totalPayment > 0 ? Math.round((principal / totalPayment) * 100) : 100;

    // Yearly amortization breakdown
    const schedule: Array<{ year: number; principalPaid: number; interestPaid: number; balance: number }> = [];
    let bal = principal;
    for (let y = 1; y <= loanYears; y++) {
      let yPrin = 0;
      let yInt = 0;
      for (let m = 0; m < 12 && bal > 0; m++) {
        const interest = bal * monthlyRate;
        const prin = Math.min(bal, Math.max(0, emi - interest));
        bal = Math.max(0, bal - prin);
        yPrin += prin;
        yInt += interest;
      }
      schedule.push({ year: y, principalPaid: yPrin, interestPaid: yInt, balance: bal });
    }

    return { emi, totalPayment, totalInterest, principalPct, schedule };
  }, [loanRate, loanYears, principal]);

  const compoundData = useMemo(() => {
    const r = annualReturn / 100 / 12;
    const yearly: Array<{ year: number; contributed: number; interest: number; total: number }> = [];
    let balance = initialDeposit;
    let contributed = initialDeposit;

    for (let y = 1; y <= investYears; y++) {
      for (let m = 0; m < 12; m++) {
        balance = balance * (1 + r) + monthlyAdd;
        contributed += monthlyAdd;
      }
      yearly.push({
        year: y,
        contributed,
        interest: Math.max(0, balance - contributed),
        total: balance,
      });
    }

    const finalBalance = yearly[yearly.length - 1]?.total ?? initialDeposit;
    const totalContributed = yearly[yearly.length - 1]?.contributed ?? initialDeposit;
    const totalEarned = Math.max(0, finalBalance - totalContributed);
    return { finalBalance, totalContributed, totalEarned, yearly };
  }, [annualReturn, initialDeposit, investYears, monthlyAdd]);

  const copySummary =
    tab === "emi"
      ? `Loan EMI Summary (${currency})\nPrincipal: ${fmtMoney(principal, currency)}\nRate: ${loanRate}% · Tenure: ${loanYears} years\nMonthly EMI: ${fmtMoney(emiData.emi, currency)}\nTotal Interest: ${fmtMoney(emiData.totalInterest, currency)}\nTotal Payable: ${fmtMoney(emiData.totalPayment, currency)}`
      : `Compound Growth Summary (${currency})\nInitial: ${fmtMoney(initialDeposit, currency)} + ${fmtMoney(monthlyAdd, currency)}/mo @ ${annualReturn}% for ${investYears} yrs\nFinal Balance: ${fmtMoney(compoundData.finalBalance, currency)}\nTotal Contributed: ${fmtMoney(compoundData.totalContributed, currency)}\nInterest Earned: ${fmtMoney(compoundData.totalEarned, currency)}`;

  return (
    <ToolLayout
      preview={
        <PreviewCard
          title="Loan EMI & compound interest calculator"
          meta="Compare monthly loan schedules or project long-term compound savings growth"
          actions={<CopyButton text={copySummary} label="Copy summary" variant="primary" />}
          footer={
            <PreviewFooter>
              Supports PKR, USD, EUR, GBP & AED · Instant client-side financial modeling
            </PreviewFooter>
          }
        >
          <Tabs<CalcTab>
            value={tab}
            onChange={setTab}
            className="mb-4"
            tabs={[
              { value: "emi", label: "Loan / Mortgage EMI" },
              { value: "compound", label: "Compound Interest & Savings" },
            ]}
          />

          {tab === "emi" ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-brand-300/60 bg-brand-50/70 p-4 dark:border-brand-500/35 dark:bg-brand-500/10">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                    Monthly EMI
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                    {fmtMoney(emiData.emi, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-panel-2 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                    Total Interest
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                    {fmtMoney(emiData.totalInterest, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-panel-2 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                    Total Payment
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                    {fmtMoney(emiData.totalPayment, currency)}
                  </p>
                </div>
              </div>

              {/* Split bar */}
              <div className="space-y-1.5 rounded-xl border border-line bg-panel-2 p-3.5">
                <div className="flex justify-between text-xs font-bold">
                  <span>Principal ({emiData.principalPct}%)</span>
                  <span>Interest ({100 - emiData.principalPct}%)</span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-panel">
                  <div style={{ width: `${emiData.principalPct}%` }} className="bg-emerald-500" />
                  <div style={{ width: `${100 - emiData.principalPct}%` }} className="bg-brand-500" />
                </div>
              </div>

              {/* Yearly Amortization Table */}
              <div className="max-h-[300px] overflow-auto rounded-xl border border-line">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="sticky top-0 border-b border-line bg-panel-2 text-[10px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2">Year</th>
                      <th className="px-3 py-2 text-right">Principal</th>
                      <th className="px-3 py-2 text-right">Interest</th>
                      <th className="px-3 py-2 text-right">Remaining</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {emiData.schedule.map((row) => (
                      <tr key={row.year}>
                        <td className="px-3 py-2 font-bold text-muted">Yr {row.year}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-emerald-600 dark:text-emerald-400">
                          {fmtMoney(row.principalPaid, currency)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right text-accent">
                          {fmtMoney(row.interestPaid, currency)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-bold text-ink">
                          {fmtMoney(row.balance, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-brand-300/60 bg-brand-50/70 p-4 dark:border-brand-500/35 dark:bg-brand-500/10">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                    Future Value
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                    {fmtMoney(compoundData.finalBalance, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-panel-2 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                    Total Contributed
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
                    {fmtMoney(compoundData.totalContributed, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-panel-2 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">
                    Compound Interest
                  </p>
                  <p className="mt-1 font-heading text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    +{fmtMoney(compoundData.totalEarned, currency)}
                  </p>
                </div>
              </div>

              {/* Yearly Stacked Bar Growth Chart */}
              <div className="rounded-xl border border-line bg-panel-2 p-4">
                <p className="mb-3 text-[10.5px] font-extrabold uppercase tracking-wider text-muted">
                  Projected Growth Over {investYears} Years
                </p>
                <div className="flex h-[200px] items-end gap-1.5">
                  {compoundData.yearly.map((pt) => {
                    const max = Math.max(1, compoundData.finalBalance);
                    const totalPct = Math.max(4, Math.round((pt.total / max) * 100));
                    const contribRatio = pt.total > 0 ? Math.round((pt.contributed / pt.total) * 100) : 100;
                    return (
                      <div
                        key={pt.year}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                        title={`Year ${pt.year}: ${fmtMoney(pt.total, currency)}`}
                      >
                        <div
                          style={{ height: `${totalPct}%` }}
                          className="flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-brand-500"
                        >
                          <div
                            style={{ height: `${contribRatio}%` }}
                            className="w-full bg-ink/80 dark:bg-ink/70"
                          />
                        </div>
                        {compoundData.yearly.length <= 20 || pt.year % 5 === 0 ? (
                          <span className="font-mono text-[9px] text-muted">{pt.year}</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-semibold text-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-ink/80" /> Contributions
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-brand-500" /> Compound Interest Earned
                  </span>
                </div>
              </div>
            </div>
          )}
        </PreviewCard>
      }
      controls={
        <ControlCard
          title="Calculator inputs"
          subtitle="Currency, rate & duration"
          actions={
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setCurrency("USD");
                setPrincipal(250000);
                setLoanRate(6.5);
                setLoanYears(15);
                setInitialDeposit(10000);
                setMonthlyAdd(500);
                setAnnualReturn(9);
                setInvestYears(15);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          }
        >
          <ControlSection title="Currency">
            <SelectField
              label="Display currency"
              value={currency}
              onChange={(v) => {
                const next = v as CurrencyCode;
                setCurrency(next);
                setPrincipal(CURRENCIES[next].loan);
                setInitialDeposit(CURRENCIES[next].deposit);
                setMonthlyAdd(CURRENCIES[next].monthly);
              }}
              options={(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => ({
                value: code,
                label: CURRENCIES[code].label,
              }))}
            />
          </ControlSection>

          {tab === "emi" ? (
            <ControlSection title="Loan terms">
              <NumberField label="Loan amount" value={principal} min={0} step={5000} onChange={setPrincipal} />
              <Slider label="Annual interest rate" value={loanRate} min={0} max={30} step={0.25} unit="%" onChange={setLoanRate} />
              <Slider label="Loan tenure" value={loanYears} min={1} max={40} step={1} unit=" yrs" onChange={setLoanYears} />
            </ControlSection>
          ) : (
            <ControlSection title="Investment inputs">
              <NumberField label="Initial deposit" value={initialDeposit} min={0} step={1000} onChange={setInitialDeposit} />
              <NumberField label="Monthly contribution" value={monthlyAdd} min={0} step={100} onChange={setMonthlyAdd} />
              <Slider label="Annual return" value={annualReturn} min={0} max={25} step={0.5} unit="%" onChange={setAnnualReturn} />
              <Slider label="Time horizon" value={investYears} min={1} max={40} step={1} unit=" yrs" onChange={setInvestYears} />
            </ControlSection>
          )}

          <ControlSection title="Snapshot">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Currency" value={currency} />
              <MiniStat label="Horizon" value={`${tab === "emi" ? loanYears : investYears} yrs`} />
            </div>
          </ControlSection>
        </ControlCard>
      }
    />
  );
}
