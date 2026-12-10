import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis
} from "recharts";

import { Card } from "@infisical/cipher/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from "@infisical/cipher/ui/chart";
import { halftoneBar, HalftoneUnder } from "@infisical/cipher/ui/chart-halftone";
import {
  DistributionChart,
  type DistributionChartItem
} from "@infisical/cipher/ui/distribution-chart";
import { EmptyState } from "@infisical/cipher/ui/empty";

const axisTick = { fill: "var(--cipher-text2)", style: { fill: "var(--cipher-text2)" } };

export function States({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid w-full min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] items-start gap-x-6 gap-y-8">
      {children}
    </div>
  );
}

export function State({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="m-0 flex w-full min-w-0 flex-col gap-3">
      {children}
      <figcaption className="text-muted-foreground text-xs">{caption}</figcaption>
    </figure>
  );
}

export type TrendSeries = { key: string; label: string; color: string; dashed?: boolean };
export type TrendTreatment = "none" | "primary" | "lattice" | "bold";

export const certSeries: TrendSeries[] = [
  { key: "issued", label: "Issued", color: "var(--chart-1)" },
  { key: "expired", label: "Expired", color: "var(--cipher-bad)", dashed: true },
  { key: "revoked", label: "Revoked", color: "var(--chart-2)", dashed: true },
  { key: "renewed", label: "Renewed", color: "var(--cipher-ok)" }
];

export const longSeries: TrendSeries[] = [
  { key: "issued", label: "Issued through ACME enrollment", color: "var(--chart-1)" },
  { key: "expired", label: "Expired without a renewal", color: "var(--cipher-bad)", dashed: true },
  { key: "revoked", label: "Revoked by an administrator", color: "var(--chart-2)", dashed: true },
  { key: "renewed", label: "Renewed automatically", color: "var(--cipher-ok)" }
];

const days = (count: number, start = new Date(2026, 10, 10)) =>
  Array.from({ length: count }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  });

const wave = (index: number, seed: number, scale: number) =>
  Math.max(
    0,
    Math.round(
      scale * (0.5 + 0.5 * Math.sin(index / 2.3 + seed) * Math.cos(index / 5.1 + seed * 2))
    )
  );

export const trendEmpty = days(30).map((period) => ({
  period,
  issued: 0,
  expired: 0,
  revoked: 0,
  renewed: 0
}));
export const trendTypical = days(30).map((period, index) => ({
  period,
  issued: wave(index, 0.3, 6),
  expired: index === 16 ? 1 : index === 22 ? 2 : 0,
  revoked: index === 9 ? 1 : 0,
  renewed: wave(index, 2.1, 4)
}));
export const trendStressed = days(26, new Date(2026, 5, 10)).map((period, index) => ({
  period,
  issued: index === 17 ? 1240 : 180 + wave(index, 0.4, 220),
  expired: 120 + wave(index, 1.2, 260),
  revoked: 90 + wave(index, 2.6, 240),
  renewed: 150 + wave(index, 3.4, 250)
}));

export function Trend({
  title = "Certificate activity",
  data,
  series = certSeries,
  treatment
}: {
  title?: string;
  data: Record<string, string | number>[];
  series?: TrendSeries[];
  treatment: TrendTreatment;
}) {
  const config: ChartConfig = Object.fromEntries(
    series.map((entry) => [entry.key, { label: entry.label, color: entry.color }])
  );
  const hasData = data.some((point) => series.some((entry) => Number(point[entry.key]) > 0));
  const textured = (index: number) =>
    treatment === "lattice" || treatment === "bold" || (treatment === "primary" && index === 0);
  return (
    <Card variant="framed" title={title}>
      {hasData ? (
        <ChartContainer
          config={config}
          className="aspect-auto h-64 w-full"
          initialDimension={{ width: 640, height: 256 }}
        >
          <LineChart
            accessibilityLayer
            data={data}
            margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} stroke="var(--cipher-line)" />
            <XAxis
              dataKey="period"
              tickLine={false}
              axisLine={false}
              minTickGap={24}
              tick={axisTick}
            />
            <YAxis
              width={40}
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={axisTick}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {series.map(
              (entry, index) =>
                textured(index) && (
                  <HalftoneUnder
                    key={`texture-${entry.key}`}
                    data={data}
                    xKey="period"
                    dataKey={entry.key}
                    color={entry.color}
                    lattice={treatment === "primary" ? undefined : { index }}
                    peak={treatment === "bold" ? 1 : treatment === "lattice" ? 0.7 : 0.55}
                    gamma={treatment === "bold" ? 0.6 : treatment === "lattice" ? 1.2 : 1.5}
                    clearance={treatment === "bold" ? 0 : 1}
                  />
                )
            )}
            {series.map((entry) => (
              <Line
                key={entry.key}
                type="monotone"
                dataKey={entry.key}
                stroke={`var(--color-${entry.key})`}
                strokeWidth={treatment === "bold" ? 1.25 : 2}
                strokeDasharray={entry.dashed ? "4 2" : undefined}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartContainer>
      ) : (
        <EmptyState size="sm" icon="history" title="No certificate activity in this period" />
      )}
    </Card>
  );
}

export type BarTreatment = "none" | "restrained" | "fade" | "density";

const renewalConfig: ChartConfig = { renewals: { label: "Renewals", color: "var(--chart-2)" } };

export function Renewals({ active, treatment }: { active: number; treatment: BarTreatment }) {
  const data = [
    { label: "Current", renewals: active },
    { label: "200-day", renewals: Math.ceil((365 / 200) * active) },
    { label: "100-day", renewals: Math.ceil((365 / 100) * active) },
    { label: "47-day", renewals: Math.ceil((365 / 47) * active) }
  ];
  const max = Math.max(...data.map((entry) => entry.renewals), 1);
  const color = (index: number) => (index === 0 ? "var(--chart-1)" : "var(--chart-2)");
  const shape =
    treatment === "fade"
      ? halftoneBar({ mode: "fade", cap: 2, color })
      : treatment === "density"
        ? halftoneBar({
            mode: "flat",
            cap: 2,
            color,
            density: (_, value) => 0.25 + (0.75 * value) / max
          })
        : treatment === "restrained"
          ? halftoneBar({
              mode: "flat",
              cap: 2,
              color,
              density: (index) => (index === 0 ? 1 : 0.5)
            })
          : undefined;
  return (
    <Card variant="framed" title="Projected annual renewals">
      <ChartContainer
        config={renewalConfig}
        className="aspect-auto h-44 w-full"
        initialDimension={{ width: 320, height: 176 }}
      >
        <BarChart accessibilityLayer data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--cipher-line)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
          <YAxis
            width={40}
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
          />
          <Bar
            dataKey="renewals"
            fill="var(--color-renewals)"
            maxBarSize={48}
            isAnimationActive={false}
            shape={shape}
          >
            {data.map((entry, index) => (
              <Cell key={entry.label} fill={color(index)} />
            ))}
            <LabelList
              dataKey="renewals"
              position="top"
              fill="var(--cipher-ink)"
              formatter={(value) => Number(value).toLocaleString()}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </Card>
  );
}

export type Algorithm = { label: string; count: number; pqc?: boolean };
export const algorithmsTypical: Algorithm[] = [
  { label: "RSA 2048", count: 29 },
  { label: "ECDSA P-256", count: 12 },
  { label: "ML-DSA-65", count: 4, pqc: true }
];
export const algorithmsStressed: Algorithm[] = [
  { label: "RSA 2048 (legacy import from the previous CA)", count: 18420 },
  { label: "ECDSA P-256", count: 640 },
  { label: "RSA 4096", count: 310 },
  { label: "ECDSA P-384", count: 122 },
  { label: "ML-DSA-65", count: 40, pqc: true },
  { label: "Ed25519", count: 12 },
  { label: "ML-DSA-87", count: 3, pqc: true },
  { label: "RSA 3072", count: 1 }
];

export function Algorithms({ items, treatment }: { items: Algorithm[]; treatment: BarTreatment }) {
  const max = Math.max(...items.map((entry) => entry.count), 1);
  const color = (index: number) => (items[index]?.pqc ? "var(--cipher-ok)" : "var(--chart-2)");
  const shape =
    treatment === "fade"
      ? halftoneBar({ mode: "fade", cap: 2, color, layout: "horizontal" })
      : treatment === "density"
        ? halftoneBar({
            mode: "flat",
            cap: 2,
            color,
            layout: "horizontal",
            density: (index) => Math.max(0.25, 1 - index * 0.12)
          })
        : undefined;
  void max;
  return (
    <Card variant="framed" title="Most used key algorithms">
      {items.length ? (
        <ChartContainer
          config={{ count: { label: "Certificates", color: "var(--chart-2)" } }}
          className="aspect-auto w-full"
          style={{ height: Math.max(64, items.length * 28) }}
          initialDimension={{ width: 480, height: 160 }}
        >
          <BarChart
            accessibilityLayer
            layout="vertical"
            data={items}
            margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
            barCategoryGap={6}
          >
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="label"
              width={112}
              tickLine={false}
              axisLine={false}
              tick={axisTick}
            />
            <ChartTooltip content={<ChartTooltipContent hideLabel={false} />} />
            <Bar dataKey="count" isAnimationActive={false} shape={shape}>
              {items.map((entry, index) => (
                <Cell key={entry.label} fill={color(index)} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      ) : (
        <EmptyState size="sm" icon="shield" title="No certificates yet" />
      )}
    </Card>
  );
}

export function Weekly({ weeks, treatment }: { weeks: number[]; treatment: BarTreatment }) {
  const data = weeks.map((created, index) => ({
    week: `W${index + 1}`,
    created,
    partial: index === weeks.length - 1
  }));
  const color = () => "var(--chart-1)";
  const shape =
    treatment === "fade"
      ? halftoneBar({ mode: "fade", cap: 2, color })
      : treatment === "density"
        ? halftoneBar({
            mode: "flat",
            cap: 2,
            color,
            density: (_, value) => 0.25 + (0.75 * value) / Math.max(...weeks, 1)
          })
        : treatment === "restrained"
          ? halftoneBar({
              mode: "flat",
              cap: 0,
              color,
              density: (index) => (index === weeks.length - 1 ? 0.5 : 1)
            })
          : undefined;
  return (
    <Card variant="framed" title="New secrets per week">
      <ChartContainer
        config={{ created: { label: "Created", color: "var(--chart-1)" } }}
        className="aspect-auto h-40 w-full"
        initialDimension={{ width: 480, height: 160 }}
      >
        <BarChart accessibilityLayer data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--cipher-line)" />
          <XAxis dataKey="week" tickLine={false} axisLine={false} minTickGap={16} tick={axisTick} />
          <YAxis
            width={40}
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
          />
          <Bar dataKey="created" maxBarSize={32} isAnimationActive={false} shape={shape}>
            {data.map((entry) => (
              <Cell
                key={entry.week}
                fill="var(--color-created)"
                fillOpacity={treatment === "none" && entry.partial ? 0.35 : 1}
                stroke={treatment === "none" && entry.partial ? "var(--color-created)" : undefined}
                strokeDasharray={treatment === "none" && entry.partial ? "3 2" : undefined}
              />
            ))}
          </Bar>
          <ReferenceLine y={0} stroke="var(--cipher-line)" />
        </BarChart>
      </ChartContainer>
    </Card>
  );
}

export function Mandate({
  total,
  within,
  treatment
}: {
  total: number;
  within: number[];
  treatment: BarTreatment;
}) {
  const data = ["200 days", "100 days", "47 days"].map((label, index) => ({
    label,
    within: within[index],
    over: total - within[index]
  }));
  const overShape =
    treatment === "none"
      ? undefined
      : halftoneBar({
          mode: "flat",
          layout: "horizontal",
          color: () => "var(--cipher-bad)",
          density: 0.44
        });
  return (
    <Card variant="framed" title="Of the TLS certificates, how many fit each limit">
      <ChartContainer
        config={{
          within: { label: "Within", color: "var(--cipher-ok)" },
          over: { label: "Over", color: "var(--cipher-bad)" }
        }}
        className="aspect-auto h-28 w-full"
        initialDimension={{ width: 320, height: 112 }}
      >
        <BarChart
          accessibilityLayer
          layout="vertical"
          data={data}
          margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
          barCategoryGap={8}
        >
          <XAxis type="number" hide domain={[0, total]} />
          <YAxis
            type="category"
            dataKey="label"
            width={72}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
          />
          <Bar
            dataKey="within"
            stackId="limit"
            fill="var(--color-within)"
            isAnimationActive={false}
          >
            <LabelList dataKey="within" position="insideLeft" fill="var(--cipher-black)" />
          </Bar>
          <Bar
            dataKey="over"
            stackId="limit"
            fill="var(--color-over)"
            isAnimationActive={false}
            shape={overShape}
          />
        </BarChart>
      </ChartContainer>
    </Card>
  );
}

export const donutTypical: DistributionChartItem[] = [
  { id: "api", label: "API", value: 16 },
  { id: "acme", label: "ACME", value: 15 },
  { id: "est", label: "EST", value: 4 }
];
export const expiryTypical: DistributionChartItem[] = [
  { id: "under7", label: "Under 7 days", value: 19, color: "var(--cipher-bad)" },
  { id: "under30", label: "7 to 30 days", value: 6, color: "var(--cipher-warn)" },
  { id: "over30", label: "Over 30 days", value: 10, color: "var(--cipher-ok)" }
];
export const donutStressed: DistributionChartItem[] = [
  {
    id: "a",
    label: "Production issuing CA for payments-ledger, Europe and Asia Pacific",
    value: 48210
  },
  { id: "b", label: "Internal services root", value: 610 },
  { id: "c", label: "Staging intermediate", value: 220 },
  { id: "d", label: "Partner mTLS", value: 140 },
  { id: "e", label: "Device fleet", value: 90 },
  { id: "f", label: "Legacy import", value: 40 },
  { id: "g", label: "Kubernetes ingress", value: 21 },
  { id: "h", label: "Lab", value: 6 },
  { id: "i", label: "Retired CA", value: 2 },
  { id: "j", label: "Test", value: 1 }
];

export function Donut({
  title,
  label,
  items,
  texture
}: {
  title: string;
  label: string;
  items: DistributionChartItem[];
  texture?: "remainder" | "density" | "halftone";
}) {
  return (
    <Card variant="framed" title={title}>
      <DistributionChart label={label} items={items} texture={texture} />
    </Card>
  );
}
