import type { PointerEvent } from "react";
import { rToNumber, type Rational } from "../math/rational.ts";
import type { GraphLine, Stimulus } from "../content/types.ts";

interface Point {
  x: number;
  y: number;
  label?: string;
}

interface Props {
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  lines?: GraphLine[];
  fixedPoints?: Point[];
  triangle?: { x: number; y: number; run: number; rise: number };
  showTriangle?: boolean;
  interactive?: boolean;
  selected?: Point[];
  maxPoints?: number;
  onChange?: (points: Point[]) => void;
  label?: string;
}

const SIZE = 320;
const PAD = 28;

export function CoordPlane({
  xMin = -5,
  xMax = 5,
  yMin = -5,
  yMax = 5,
  lines = [],
  fixedPoints = [],
  triangle,
  showTriangle = false,
  interactive = false,
  selected = [],
  maxPoints = 2,
  onChange,
  label = "Coordinate plane",
}: Props) {
  const plot = SIZE - PAD * 2;
  const X = (x: number) => PAD + ((x - xMin) / (xMax - xMin)) * plot;
  const Y = (y: number) => PAD + ((yMax - y) / (yMax - yMin)) * plot;
  const ticks: number[] = [];
  for (let n = Math.ceil(xMin); n <= Math.floor(xMax); n += 1) ticks.push(n);

  function toggle(point: Point) {
    if (!onChange) return;
    const exists = selected.findIndex((item) => item.x === point.x && item.y === point.y);
    if (exists >= 0) {
      onChange(selected.filter((_, index) => index !== exists));
      return;
    }
    const next = [...selected, point];
    onChange(next.length > maxPoints ? next.slice(next.length - maxPoints) : next);
  }

  function onPointer(event: PointerEvent<SVGSVGElement>) {
    if (!interactive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * SIZE;
    const py = ((event.clientY - rect.top) / rect.height) * SIZE;
    const mx = xMin + ((px - PAD) / plot) * (xMax - xMin);
    const my = yMax - ((py - PAD) / plot) * (yMax - yMin);
    const x = Math.round(mx);
    const y = Math.round(my);
    if (Math.abs(mx - x) > 0.62 || Math.abs(my - y) > 0.62) return;
    if (x < xMin || x > xMax || y < yMin || y > yMax) return;
    toggle({ x, y });
  }

  const preview = selected.length >= 2 ? extend(selected[0]!, selected[1]!, xMin, xMax, yMin, yMax) : null;

  return (
    <div className="graph-wrap">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label} onPointerDown={onPointer} className={interactive ? "interactive" : ""}>
        <rect x="0" y="0" width={SIZE} height={SIZE} className="plot-bg" rx="18" />
        {ticks.map((tick) => (
          <g key={`g${tick}`}>
            <line x1={X(tick)} y1={PAD} x2={X(tick)} y2={SIZE - PAD} className={tick === 0 ? "axis" : "grid"} />
            <line x1={PAD} y1={Y(tick)} x2={SIZE - PAD} y2={Y(tick)} className={tick === 0 ? "axis" : "grid"} />
          </g>
        ))}
        {ticks.map((tick) =>
          tick === 0 ? null : (
            <g key={`t${tick}`}>
              <text x={X(tick)} y={Y(0) + 14} textAnchor="middle" className="tick">{tick}</text>
              <text x={X(0) - 8} y={Y(tick) + 4} textAnchor="end" className="tick">{tick}</text>
            </g>
          ),
        )}
        {lines.map((line, index) => {
          const segment = line.kind === "vertical" ? vertical(line.x, xMin, xMax, yMin, yMax) : slopeSegment(line.m, line.b, xMin, xMax, yMin, yMax);
          if (!segment) return null;
          return <line key={index} x1={X(segment[0])} y1={Y(segment[1])} x2={X(segment[2])} y2={Y(segment[3])} className="equation-line" />;
        })}
        {showTriangle && triangle ? (
          <path
            d={`M ${X(triangle.x)} ${Y(triangle.y)} L ${X(triangle.x + triangle.run)} ${Y(triangle.y)} L ${X(triangle.x + triangle.run)} ${Y(triangle.y + triangle.rise)}`}
            className="triangle"
          />
        ) : null}
        {preview ? <line x1={X(preview[0])} y1={Y(preview[1])} x2={X(preview[2])} y2={Y(preview[3])} className="preview-line" /> : null}
        {fixedPoints.map((point, index) => (
          <g key={`f${index}`}>
            <circle cx={X(point.x)} cy={Y(point.y)} r="5.5" className="fixed-point" />
            {point.label ? <text x={X(point.x) + 8} y={Y(point.y) - 8} className="point-label">{point.label}</text> : null}
          </g>
        ))}
        {selected.map((point, index) => (
          <circle key={`s${index}`} cx={X(point.x)} cy={Y(point.y)} r="7" className="selected-point" />
        ))}
        <text x={SIZE - PAD} y={Y(0) - 8} textAnchor="end" className="axis-name">x</text>
        <text x={X(0) + 8} y={PAD + 12} className="axis-name">y</text>
      </svg>
    </div>
  );
}

export function StimulusView({ stimulus, showTriangle = false }: { stimulus: Stimulus; showTriangle?: boolean }) {
  if (stimulus.type === "graph") {
    return (
      <CoordPlane
        xMin={stimulus.xMin}
        xMax={stimulus.xMax}
        yMin={stimulus.yMin}
        yMax={stimulus.yMax}
        lines={stimulus.lines}
        fixedPoints={stimulus.points}
        triangle={stimulus.triangle}
        showTriangle={stimulus.hideTriangleUntilHint ? showTriangle : Boolean(stimulus.triangle)}
        label="Graph for this problem"
      />
    );
  }
  if (stimulus.type === "table") {
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{stimulus.xHeader}</th>
              <th>{stimulus.yHeader}</th>
            </tr>
          </thead>
          <tbody>
            {stimulus.rows.map((row, index) => (
              <tr key={index}>
                <td>{row.x}</td>
                <td>{row.y}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}

function slopeSegment(m: Rational, b: Rational, xMin: number, xMax: number, yMin: number, yMax: number): [number, number, number, number] | null {
  const slope = rToNumber(m);
  const intercept = rToNumber(b);
  const yAt = (x: number) => slope * x + intercept;
  const points: [number, number][] = [];
  const push = (x: number, y: number) => {
    if (x >= xMin - 0.01 && x <= xMax + 0.01 && y >= yMin - 0.01 && y <= yMax + 0.01) points.push([x, y]);
  };
  push(xMin, yAt(xMin));
  push(xMax, yAt(xMax));
  if (slope !== 0) {
    push((yMin - intercept) / slope, yMin);
    push((yMax - intercept) / slope, yMax);
  }
  const unique: [number, number][] = [];
  for (const point of points) {
    if (!unique.some((item) => Math.abs(item[0] - point[0]) < 0.01 && Math.abs(item[1] - point[1]) < 0.01)) unique.push(point);
  }
  if (unique.length < 2) return null;
  return [unique[0]![0], unique[0]![1], unique[1]![0], unique[1]![1]];
}

function vertical(x: number, xMin: number, xMax: number, yMin: number, yMax: number): [number, number, number, number] | null {
  if (x < xMin || x > xMax) return null;
  return [x, yMin, x, yMax];
}

function extend(p: Point, q: Point, xMin: number, xMax: number, yMin: number, yMax: number): [number, number, number, number] | null {
  if (p.x === q.x && p.y === q.y) return null;
  if (p.x === q.x) return vertical(p.x, xMin, xMax, yMin, yMax);
  const slope = (q.y - p.y) / (q.x - p.x);
  const intercept = p.y - slope * p.x;
  return slopeSegment({ n: slope, d: 1 }, { n: intercept, d: 1 }, xMin, xMax, yMin, yMax);
}
