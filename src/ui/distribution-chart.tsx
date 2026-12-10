"use client";

import * as React from "react";
import { Cell, Pie, PieChart } from "recharts";

import type { CipherLinkTarget } from "../lib/link";
import { cn } from "../lib/utils";
import { ChartContainer, chartSeries } from "./chart";
import { HalftoneDensity, HalftoneSwatch } from "./chart-halftone";
import { RowLink } from "./row-link";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow
} from "./table";

import styles from "./distribution-chart.module.css";

export type DistributionChartItem = {
  id: string;
  label: string;
  value: number;
  /** Any CSS colour. Defaults to the chart series in order, chart-1 to chart-8. */
  color?: string;
  /** Renders the label as a link, such as to a list filtered to this segment. */
  link?: CipherLinkTarget;
};

export type DistributionChartProps = Omit<React.ComponentProps<"div">, "children"> & {
  items: readonly DistributionChartItem[];
  /** Heads the label column and names the table, as in "Issuing CA". */
  label: string;
  /** Formats every count. Defaults to grouped digits below one million and compact notation (48.2B) from there up; a count the format shortens keeps its exact value in the cell title. */
  format?: (value: number) => string;
  /** Segments shown before the smallest items fold into one Other segment. Defaults to 8, the number of chart series, so no two segments share a colour. */
  max?: number;
  otherLabel?: string;
  /** Adds a Total row under the table. */
  showTotal?: boolean;
  empty?: React.ReactNode;
  /** remainder draws Other and the empty ring as halftone; density draws items without their own color in ink at falling densities; halftone textures every segment in its own color. */
  texture?: "remainder" | "density" | "halftone";
};

const densityRamp = [1, 0.69, 0.44, 0.25, 0.13];

const SIZE = 128;

const fullNumber = new Intl.NumberFormat();
const compactNumber = new Intl.NumberFormat(undefined, {
  notation: "compact",
  maximumFractionDigits: 1
});

const defaultFormat = (value: number) =>
  (value >= 1_000_000 ? compactNumber : fullNumber).format(value);

function Count({ value, format }: { value: number; format: (value: number) => string }) {
  const text = format(value);
  const exact = fullNumber.format(value);
  return (
    <TableCell className={styles.number} title={text === exact ? undefined : exact}>
      {text}
    </TableCell>
  );
}

const percent = (value: number, total: number) => {
  if (value <= 0 || total <= 0) return "0%";
  const share = (value / total) * 100;
  if (share < 1) return "<1%";
  if (share > 99 && value < total) return ">99%";
  return `${Math.round(share)}%`;
};

export function DistributionChart({
  items,
  label,
  format = defaultFormat,
  max = chartSeries.length,
  otherLabel = "Other",
  showTotal = true,
  empty = "No data",
  texture,
  className,
  ...props
}: DistributionChartProps) {
  const patternId = `${React.useId()}-other`;
  const plotted = items.filter((item) => Number.isFinite(item.value) && item.value > 0);
  const total = plotted.reduce((sum, item) => sum + item.value, 0);
  const limit = Math.max(
    2,
    Math.floor(texture === "density" ? Math.min(max, densityRamp.length) : max)
  );
  const folded =
    plotted.length > limit
      ? new Set(
          [...plotted]
            .sort((a, b) => b.value - a.value)
            .slice(limit - 1)
            .map((item) => item.id)
        )
      : new Set<string>();
  const shown = plotted.filter((item) => !folded.has(item.id));
  const rest = plotted.filter((item) => folded.has(item.id));
  const rows = [
    ...shown.map((item, index) => ({
      ...item,
      key: `item:${item.id}`,
      other: false,
      color: item.color ?? chartSeries[index % chartSeries.length]
    })),
    ...(rest.length
      ? [
          {
            id: "other",
            key: "other",
            other: true,
            label: `${otherLabel} (${rest.length})`,
            value: rest.reduce((sum, item) => sum + item.value, 0),
            color: `url(#${patternId})`,
            link: undefined
          }
        ]
      : [])
  ];
  const isEmpty = total === 0;
  const texturePrefix = `${patternId}-texture`;
  const textures = rows.map((row, index) => {
    if (!texture) return undefined;
    if (row.other) return { color: "var(--cipher-muted)", density: texture === "density" ? 0.13 : 0.5 };
    const own = shown[index]?.color;
    if (texture === "remainder") return undefined;
    if (texture === "density")
      return own ? undefined : { color: "var(--cipher-ink)", density: densityRamp[Math.min(index, densityRamp.length - 1)] };
    return { color: row.color, density: Math.max(0.44, 1 - index * 0.14) };
  });
  const fillFor = (index: number) =>
    textures[index] ? `url(#${texturePrefix}-${index})` : rows[index].color;
  const emptyFill = texture ? `url(#${texturePrefix}-empty)` : "var(--cipher-line-soft)";

  return (
    <div data-slot="distribution-chart" className={cn(styles.root, className)} {...props}>
      <div className={styles.layout} data-empty={isEmpty || undefined}>
        <ChartContainer
          config={{}}
          aria-hidden="true"
          className={styles.donut}
          height={SIZE}
          aspect={1}
          style={{ width: SIZE }}
          initialDimension={{ width: SIZE, height: SIZE }}
        >
          <PieChart accessibilityLayer={false}>
            <defs>
              <pattern
                id={patternId}
                width="4"
                height="4"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="4" height="4" fill="var(--cipher-tint)" />
                <rect width="2" height="4" fill="var(--cipher-faint)" />
              </pattern>
              {textures.map(
                (entry, index) =>
                  entry && (
                    <HalftoneDensity
                      key={index}
                      id={`${texturePrefix}-${index}`}
                      color={entry.color}
                      density={entry.density}
                      cell={4}
                    />
                  )
              )}
              {texture && (
                <HalftoneDensity
                  id={`${texturePrefix}-empty`}
                  color="var(--cipher-muted)"
                  density={0.25}
                />
              )}
            </defs>
            <Pie
              data={isEmpty ? [{ id: "empty", value: 1 }] : rows}
              dataKey="value"
              nameKey="id"
              innerRadius={SIZE / 2 - 24}
              outerRadius={SIZE / 2}
              paddingAngle={rows.length > 1 ? 2 : 0}
              minAngle={3}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              isAnimationActive={false}
            >
              {isEmpty ? (
                <Cell fill={emptyFill} />
              ) : (
                rows.map((row, index) => <Cell key={row.key} fill={fillFor(index)} />)
              )}
            </Pie>
          </PieChart>
        </ChartContainer>
        {isEmpty ? (
          <p className={styles.empty}>{empty}</p>
        ) : (
          <Table aria-label={label} className={styles.table}>
            <TableHeader>
              <TableRow>
                <TableHead className={styles.labelCell}>{label}</TableHead>
                <TableHead className={styles.number}>Share</TableHead>
                <TableHead className={styles.number}>Count</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key}>
                  <TableCell className={styles.labelCell}>
                    <span className={styles.name}>
                      {textures[rows.indexOf(row)] ? (
                        <HalftoneSwatch fill={fillFor(rows.indexOf(row))} />
                      ) : (
                      <span
                        aria-hidden="true"
                        className={styles.swatch}
                        data-other={row.other || undefined}
                        style={row.other ? undefined : { background: row.color }}
                      />
                      )}
                      {row.link ? (
                        <RowLink link={row.link} chevron={false} title={row.label}>
                          {row.label}
                        </RowLink>
                      ) : (
                        <span
                          className={styles.text}
                          title={row.other ? rest.map((item) => item.label).join(", ") : row.label}
                        >
                          {row.label}
                        </span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className={styles.number}>{percent(row.value, total)}</TableCell>
                  <Count value={row.value} format={format} />
                </TableRow>
              ))}
            </TableBody>
            {showTotal && (
              <TableFooter>
                <TableRow>
                  <TableCell className={styles.labelCell}>Total</TableCell>
                  <TableCell />
                  <Count value={total} format={format} />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        )}
      </div>
    </div>
  );
}
DistributionChart.displayName = "DistributionChart";
