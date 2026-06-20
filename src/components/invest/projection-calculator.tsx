"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Label } from "@/components/ui/label";
import { projectGrowth } from "@/lib/finance/projection";
import { formatMoney } from "@/lib/finance/format";

export function ProjectionCalculator({
  currency,
  initial,
  defaultMonthly,
}: {
  currency: string;
  initial: number;
  defaultMonthly: number;
}) {
  const [monthly, setMonthly] = useState(Math.max(0, Math.round(defaultMonthly)));
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(7);

  const result = useMemo(
    () =>
      projectGrowth({
        initial,
        monthlyContribution: monthly,
        years,
        annualRatePct: rate,
      }),
    [initial, monthly, years, rate],
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Slider
          label="Monthly contribution"
          value={monthly}
          min={0}
          max={5000}
          step={50}
          display={formatMoney(monthly, currency)}
          onChange={setMonthly}
        />
        <Slider
          label="Years"
          value={years}
          min={1}
          max={40}
          step={1}
          display={`${years} yr`}
          onChange={setYears}
        />
        <Slider
          label="Expected return"
          value={rate}
          min={0}
          max={15}
          step={0.5}
          display={`${rate}% / yr`}
          onChange={setRate}
        />
      </div>

      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={result.points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="bal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="year" fontSize={12} stroke="var(--muted-foreground)" />
          <YAxis fontSize={12} stroke="var(--muted-foreground)" width={56} />
          <Tooltip
            formatter={(v) => formatMoney(Number(v), currency)}
            labelFormatter={(y) => `Year ${y}`}
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area
            type="monotone"
            dataKey="invested"
            name="Invested"
            stroke="#6b7280"
            fill="none"
            strokeWidth={1.5}
          />
          <Area
            type="monotone"
            dataKey="balance"
            name="Projected balance"
            stroke="#10b981"
            fill="url(#bal)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>

      <div className="grid grid-cols-3 gap-4 text-sm">
        <Stat label="Total invested" value={formatMoney(result.totalInvested, currency)} />
        <Stat label="Projected balance" value={formatMoney(result.finalBalance, currency)} />
        <Stat label="Growth" value={formatMoney(result.totalGrowth, currency)} />
      </div>

      <p className="text-xs text-muted-foreground">
        Projections are illustrative, deterministic math — not a guarantee.
        Returns vary and capital is at risk.
      </p>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <span className="text-sm font-medium tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-emerald-600"
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-base font-semibold tabular-nums">{value}</p>
    </div>
  );
}
