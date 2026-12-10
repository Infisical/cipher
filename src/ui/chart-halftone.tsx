"use client";

import * as React from "react";
import { usePlotArea, useXAxisScale, useYAxisScale } from "recharts";
import { area as d3Area, curveLinear, curveMonotoneX } from "victory-vendor/d3-shape";

const matrix = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
].map((row) => row.map((value) => (value + 0.5) / 16));

const threshold = (column: number, row: number) => matrix[row & 3][column & 3];

const square = (x: number, y: number, size: number) => `M${x} ${y}h${size}v${size}h-${size}z`;

/** Fill opacity for halftone squares in data. Light reads strong at full alpha; dark pulls back so colored squares on the near-black surface don't glare. */
const opacityFor = (step: number) =>
  `calc(${step.toFixed(3)} * var(--cipher-chart-halftone-peak, 1))`;

export type HalftoneDensityProps = {
  id: string;
  color: string;
  /** Share of cells drawn, 0 to 1, by a 4x4 ordered dither. */
  density: number;
  cell?: number;
};

/** A flat ordered-dither pattern of square dots, aligned to the page so neighbouring shapes share one grid. Use it as fill="url(#id)". */
export function HalftoneDensity({ id, color, density, cell = 4 }: HalftoneDensityProps) {
  const d: string[] = [];
  for (let row = 0; row < 4; row += 1)
    for (let column = 0; column < 4; column += 1)
      if (density > threshold(column, row)) d.push(square(column * cell, row * cell, cell - 1));
  return (
    <pattern id={id} width={cell * 4} height={cell * 4} patternUnits="userSpaceOnUse">
      <path d={d.join("")} fill={color} />
    </pattern>
  );
}

export type HalftoneUnderProps = {
  data: readonly Record<string, unknown>[];
  xKey: string;
  dataKey: string;
  color: string;
  /** monotone matches a recharts Line or Area with type="monotone". */
  curve?: "monotone" | "linear";
  /** Splits the grid into four interleaved lattices, so up to four series can overlap without their squares landing on each other. */
  lattice?: { index: number };
  /** Strongest alpha, right under the line. */
  peak?: number;
  /** Above 1 thins the squares faster away from the line. */
  gamma?: number;
  /** Cells left empty right under the line, so the stroke never sits on its own texture. */
  clearance?: number;
  cell?: number;
};

let probe: CanvasRenderingContext2D | null | undefined;
const context = () => {
  if (probe === undefined) probe = document.createElement("canvas").getContext("2d");
  return probe;
};

/** Ordered-dither squares under one series of a recharts LineChart or AreaChart, thinning from the line to the zero baseline. Render it as a child of the chart, before the Line so the stroke paints on top. */
export function HalftoneUnder({
  data,
  xKey,
  dataKey,
  color,
  curve = "monotone",
  lattice,
  peak = 1,
  gamma = 1,
  clearance = 1,
  cell = 4
}: HalftoneUnderProps) {
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  const plot = usePlotArea();
  const steps = React.useMemo(() => {
    const ctx = context();
    if (!xScale || !yScale || !plot || !ctx || data.length < 2) return [];
    const base = Number(yScale(0));
    const points = data.map((point) => {
      const x = Number(xScale(point[xKey] as string));
      const y = Number(yScale(Number(point[dataKey] ?? 0)));
      return [x, y] as const;
    });
    const d = d3Area<readonly [number, number]>()
      .x((point) => point[0])
      .y0(base)
      .y1((point) => point[1])
      .curve(curve === "monotone" ? curveMonotoneX : curveLinear)(points);
    if (!d) return [];
    const shape = new Path2D(d);
    const first = Math.ceil(plot.x / cell);
    const last = Math.floor((plot.x + plot.width) / cell);
    const top = Math.ceil(plot.y / cell);
    const bottom = Math.floor(base / cell);
    const levels = new Map<number, string[]>();
    for (let column = first; column < last; column += 1) {
      const cx = column * cell + cell / 2;
      let lineRow: number | undefined;
      for (let row = top; row < bottom; row += 1) {
        const cy = row * cell + cell / 2;
        if (!ctx.isPointInPath(shape, cx, cy)) continue;
        lineRow ??= row;
        if (row < lineRow + clearance) continue;
        const span = Math.max(1, bottom - lineRow - clearance);
        const falloff = Math.max(0, 1 - (row - lineRow - clearance) / span);
        let gridColumn = column;
        let gridRow = row;
        if (lattice) {
          const owner = (column & 1) + 2 * (row & 1);
          if (owner !== lattice.index % 4) continue;
          gridColumn = column >> 1;
          gridRow = row >> 1;
        }
        if (falloff ** gamma <= threshold(gridColumn, gridRow)) continue;
        const level = Math.max(1, Math.round(falloff * 4));
        const list = levels.get(level) ?? [];
        list.push(square(column * cell, row * cell, cell - 1));
        levels.set(level, list);
      }
    }
    return [...levels].map(([level, list]) => ({ level, d: list.join("") }));
  }, [xScale, yScale, plot, data, xKey, dataKey, curve, lattice, gamma, clearance, cell]);
  return (
    <g aria-hidden="true" data-slot="halftone-under" shapeRendering="crispEdges">
      {steps.map((step) => (
        <path
          key={step.level}
          d={step.d}
          fill={color}
          style={{ fillOpacity: opacityFor(peak * (0.4 + (0.6 * step.level) / 4)) }}
        />
      ))}
    </g>
  );
}

export type HalftoneBarOptions = {
  /** flat draws every bar at density; fade thins from the bar's end toward the axis. */
  mode: "flat" | "fade";
  /** For flat, the share of cells drawn, or a function of the bar's index and value. */
  density?: number | ((index: number, value: number) => number);
  /** A solid edge at the bar's value end, in pixels. */
  cap?: number;
  layout?: "vertical" | "horizontal";
  color?: string | ((index: number) => string);
  cell?: number;
};

type BarShapeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  index?: number;
  value?: number | number[];
};

/** A recharts Bar shape that draws the bar as halftone squares aligned to one page grid, with an optional solid cap at its value end. */
export function halftoneBar({
  mode,
  density = 1,
  cap = 0,
  layout = "vertical",
  color,
  cell = 4
}: HalftoneBarOptions) {
  return function HalftoneBarShape(props: unknown) {
    const { x = 0, y = 0, width = 0, height = 0, fill, index = 0, value } = props as BarShapeProps;
    const tint = typeof color === "function" ? color(index) : (color ?? fill ?? "currentColor");
    if (width <= 0 || height <= 0) return <g />;
    const raw = Array.isArray(value) ? value[1] - value[0] : Number(value ?? 0);
    const level = typeof density === "function" ? density(index, raw) : density;
    const horizontal = layout === "horizontal";
    if ((mode === "flat" && level >= 1) || (horizontal ? width : height) < cell * 2)
      return <rect x={x} y={y} width={width} height={height} fill={tint} />;
    const paths = new Map<number, string[]>();
    const firstColumn = Math.ceil(x / cell);
    const lastColumn = Math.floor((x + width) / cell);
    const firstRow = Math.ceil(y / cell);
    const lastRow = Math.floor((y + height) / cell);
    const length = horizontal ? lastColumn - firstColumn : lastRow - firstRow;
    for (let row = firstRow; row < lastRow; row += 1)
      for (let column = firstColumn; column < lastColumn; column += 1) {
        const along = horizontal ? lastColumn - 1 - column : row - firstRow;
        const falloff = mode === "fade" ? 1 - along / Math.max(1, length) : 1;
        const strength = mode === "fade" ? falloff : level;
        if (strength <= threshold(column, row)) continue;
        const step = mode === "fade" ? Math.max(1, Math.round(falloff * 4)) : 4;
        const list = paths.get(step) ?? [];
        list.push(square(column * cell, row * cell, cell - 1));
        paths.set(step, list);
      }
    return (
      <g shapeRendering="crispEdges">
        {[...paths].map(([step, list]) => (
          <path
            key={step}
            d={list.join("")}
            fill={tint}
            style={{ fillOpacity: opacityFor(0.4 + (0.6 * step) / 4) }}
          />
        ))}
        {cap > 0 &&
          (horizontal ? (
            <rect x={x + width - cap} y={y} width={cap} height={height} fill={tint} />
          ) : (
            <rect x={x} y={y} width={width} height={cap} fill={tint} />
          ))}
      </g>
    );
  };
}

/** A legend swatch drawing the same pattern as its series. */
export function HalftoneSwatch({ fill, size = 12 }: { fill: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      style={{ flex: "none" }}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill={fill} />
    </svg>
  );
}
